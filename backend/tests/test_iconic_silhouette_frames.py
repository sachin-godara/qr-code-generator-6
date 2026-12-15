import io
import xml.etree.ElementTree as ET
import pytest
from PIL import Image, ImageFilter
from fastapi.testclient import TestClient

from main import app
from engines.frames.iconic_silhouette_frames import (
    ICONIC_50_STYLES,
    ICONIC_DEFAULT_CTAS,
    ICONIC_LEGACY_ALIASES,
)
from services.qr_service import _compute_cache_key, generate_qr_image, generate_qr_svg
from services.scan_service import deep_scan_qr

client = TestClient(app)


@pytest.mark.parametrize("text_style", sorted(ICONIC_50_STYLES))
def test_iconic_50_decode_clean_and_blurred(text_style):
    payload = "https://example.com/iconic?id=42"
    params = {
        "dots_style": "rounded",
        "dots_color": "#111827",
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "rounded",
        "eye_color": "#111827",
        "eyeball_color": "#111827",
        "text_style": text_style,
        "frame_color": "#2563eb",
        "frame_text": ICONIC_DEFAULT_CTAS[text_style],
        "frame_text_color": "#ffffff",
        "frame_text_size": 44,
        "error_correction": "H",
        "target_size": 520,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert len(raw) > 0
    assert deep_scan_qr(raw) == payload

    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    blur_buf = io.BytesIO()
    img.filter(ImageFilter.GaussianBlur(1.0)).save(blur_buf, format="PNG")
    assert deep_scan_qr(blur_buf.getvalue()) == payload


@pytest.mark.parametrize(
    "text_style",
    ["iced_drink_straw", "cinema_popcorn_tub", "airplane_window", "highway_route_shield"],
)
@pytest.mark.parametrize("frame_color", ["#111827", "#facc15", "#dc2626"])
def test_iconic_masked_frames_palettes_and_decodability(text_style, frame_color):
    payload = "https://example.com/menu"
    params = {
        "dots_style": "square",
        "dots_color": "#111827",
        "bg_color": "#ffffff",
        "text_style": text_style,
        "frame_color": frame_color,
        "frame_text": ICONIC_DEFAULT_CTAS[text_style],
        "frame_text_color": "#ffffff",
        "error_correction": "H",
        "target_size": 480,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert deep_scan_qr(raw) == payload


@pytest.mark.parametrize("text_style", sorted(ICONIC_50_STYLES))
def test_iconic_50_svg_export_valid_xml(text_style):
    svg_raw = generate_qr_svg(
        "https://example.com/iconic-svg",
        {
            "text_style": text_style,
            "frame_color": "#2563eb",
            "frame_text": ICONIC_DEFAULT_CTAS[text_style],
            "dots_style": "rounded",
        },
    )
    svg_str = svg_raw.decode("utf-8") if isinstance(svg_raw, (bytes, bytearray)) else str(svg_raw)
    assert "<svg" in svg_str
    root = ET.fromstring(svg_str)
    assert root.tag.endswith("svg")


def test_iconic_svg_clip_ids_unique_across_renders():
    s1 = generate_qr_svg("https://example.com/a", {"text_style": "iced_drink_straw", "frame_color": "#2563eb"}).decode("utf-8")
    s2 = generate_qr_svg("https://example.com/b", {"text_style": "iced_drink_straw", "frame_color": "#dc2626"}).decode("utf-8")
    import re
    ids1 = set(re.findall(r'clipPath id="([^"]+)"', s1))
    ids2 = set(re.findall(r'clipPath id="([^"]+)"', s2))
    assert ids1 and ids2
    assert ids1.isdisjoint(ids2)


def test_iconic_transparent_cutout_holes_png():
    # Charcuterie paddle top hanging hole
    raw_paddle = generate_qr_image(
        "https://example.com/chef",
        {"text_style": "charcuterie_paddle", "frame_color": "#2563eb", "target_size": 480},
    ).getvalue()
    img_p = Image.open(io.BytesIO(raw_paddle)).convert("RGBA")
    assert img_p.getpixel((img_p.width // 2, int(img_p.height * 0.085)))[3] == 0

    # Hardware key bottom keyring hole
    raw_key = generate_qr_image(
        "https://example.com/key",
        {"text_style": "hardware_security_key", "frame_color": "#2563eb", "target_size": 480},
    ).getvalue()
    img_k = Image.open(io.BytesIO(raw_key)).convert("RGBA")
    assert img_k.getpixel((img_k.width // 2, int(img_k.height * 0.905)))[3] == 0


@pytest.mark.parametrize("legacy_style", sorted(ICONIC_LEGACY_ALIASES))
def test_iconic_legacy_aliases_decode_and_svg(legacy_style):
    payload = "https://example.com/legacy"
    raw = generate_qr_image(
        payload,
        {"text_style": legacy_style, "frame_color": "#2563eb", "target_size": 460},
    ).getvalue()
    assert deep_scan_qr(raw) == payload
    svg = generate_qr_svg(payload, {"text_style": legacy_style, "frame_color": "#2563eb"})
    assert b"<svg" in svg


@pytest.mark.parametrize("text_style", ["lifted_cloche", "highway_route_shield", "hardcover_book", "scalloped_ribbon_seal"])
@pytest.mark.parametrize("target_size", [1024, 2048])
def test_iconic_frames_high_res_aspect_preservation(text_style, target_size):
    base_params = {
        "text_style": text_style,
        "frame_text": ICONIC_DEFAULT_CTAS[text_style],
        "frame_color": "#2563eb",
        "no_stretching": True,
    }
    base_img = Image.open(generate_qr_image("https://example.com/hi", base_params))
    base_aspect = base_img.height / base_img.width

    hi_img = Image.open(generate_qr_image("https://example.com/hi", {**base_params, "target_size": target_size}))
    assert max(hi_img.width, hi_img.height) == target_size
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.03


def test_iconic_cache_isolation_and_pdf_route():
    keys = {
        _compute_cache_key("https://example.com", {"text_style": st})
        for st in ICONIC_50_STYLES
    }
    assert len(keys) == 50

    resp_pdf = client.post(
        "/api/generator/generate/pdf",
        json={"data": "https://example.com", "text_style": "lifted_cloche", "frame_text": "VIEW MENU"},
    )
    assert resp_pdf.status_code == 200
    assert resp_pdf.headers["content-type"] == "application/pdf"
