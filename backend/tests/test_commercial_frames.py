import io
import pytest
from PIL import Image, ImageFilter
from fastapi.testclient import TestClient

from main import app
from engines.frames.commercial_frames import COMMERCIAL_TEXT_STYLES
from services.qr_service import (
    _compute_cache_key,
    generate_qr_image,
    generate_qr_svg,
    get_text_frame_preview,
)
from services.scan_service import deep_scan_qr


client = TestClient(app)


@pytest.mark.parametrize(
    "text_style,frame_color,dots_color,frame_text,text_color",
    [
        ("google_review_card", "#4285f4", "#111827", "REVIEW US ON GOOGLE", "#1f2937"),
        ("unbox_shipping_box", "#78350f", "#292524", "UNBOX & SCAN", "#ffffff"),
        ("kraft_hang_tag", "#9f1239", "#1c1917", "HANDMADE GIFT", "#3e2723"),
        ("satin_ribbon_box", "#e11d48", "#18181b", "BLACK FRIDAY", "#ffffff"),
        ("sticky_note_taped", "#fef08a", "#18181b", "SCAN ME", "#18181b"),
        ("latte_art_cup", "#78350f", "#3e2723", "FREE WI-FI", "#3e2723"),
    ],
)
def test_commercial_frames_decode_clean_and_blurred(
    text_style, frame_color, dots_color, frame_text, text_color
):
    payload = "https://search.google.com/local/writereview?placeid=ChIJTestPlaceId"
    params = {
        "dots_style": "rounded",
        "dots_color": dots_color,
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "squircle",
        "eye_color": dots_color,
        "eyeball_color": dots_color,
        "text_style": text_style,
        "frame_color": frame_color,
        "frame_text": frame_text,
        "frame_text_color": text_color,
        "frame_text_size": 46,
        "error_correction": "H",
        "target_size": 480,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert len(raw) > 0
    assert deep_scan_qr(raw) == payload

    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    blur_buf = io.BytesIO()
    img.filter(ImageFilter.GaussianBlur(1.0)).save(blur_buf, format="PNG")
    assert deep_scan_qr(blur_buf.getvalue()) == payload


@pytest.mark.parametrize("text_style", sorted(COMMERCIAL_TEXT_STYLES))
@pytest.mark.parametrize("target_size", [1024, 2048, 4096])
def test_commercial_frames_high_res_aspect_preservation(text_style, target_size):
    base_params = {
        "text_style": text_style,
        "frame_text": "SCAN NOW",
        "frame_color": "#4285f4" if text_style == "google_review_card" else "#78350f",
        "no_stretching": True,
    }
    base_img = Image.open(generate_qr_image("https://example.com/shop", base_params))
    base_aspect = base_img.height / base_img.width

    hi_params = {**base_params, "target_size": target_size}
    hi_img = Image.open(generate_qr_image("https://example.com/shop", hi_params))
    assert max(hi_img.width, hi_img.height) == target_size
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.025


def test_commercial_frames_8k_routes_and_cache_isolation():
    buf_8k = generate_qr_image(
        "https://example.com/8k-commercial",
        {"text_style": "sticky_note_taped", "frame_text": "8K NOTE", "target_size": 8192, "no_stretching": True},
    )
    img_8k = Image.open(buf_8k)
    assert max(img_8k.width, img_8k.height) == 8192

    keys = {
        _compute_cache_key("https://example.com", {"text_style": st})
        for st in COMMERCIAL_TEXT_STYLES
    }
    assert len(keys) == len(COMMERCIAL_TEXT_STYLES)

    svg = generate_qr_svg("https://example.com", {"text_style": "kraft_hang_tag", "frame_text": "GIFT"})
    assert b"<svg" in svg

    for st in COMMERCIAL_TEXT_STYLES:
        assert len(get_text_frame_preview(st)) > 0

    resp_png = client.post(
        "/api/generator/generate",
        json={"data": "https://example.com", "text_style": "google_review_card", "frame_text": "REVIEW US"},
    )
    assert resp_png.status_code == 200

    resp_pdf = client.post(
        "/api/generator/generate/pdf",
        json={"data": "https://example.com", "text_style": "latte_art_cup", "frame_text": "FREE WI-FI"},
    )
    assert resp_pdf.status_code == 200
    assert resp_pdf.headers["content-type"] == "application/pdf"
