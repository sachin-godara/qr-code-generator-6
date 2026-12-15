import io
import xml.etree.ElementTree as ET
import pytest
from PIL import Image, ImageFilter
from fastapi.testclient import TestClient

from main import app
from engines.frames.realworld_frames import DEFAULT_CTAS, REALWORLD_BATCH3_STYLES, REALWORLD_TEXT_STYLES
from services.qr_service import _compute_cache_key, generate_qr_image, generate_qr_svg, generate_qr_svg_with_meta
from services.scan_service import deep_scan_qr

client = TestClient(app)


@pytest.mark.parametrize("text_style", sorted(REALWORLD_TEXT_STYLES))
def test_realworld_all_46_decode_clean_and_blurred(text_style):
    payload = "https://example.com/pay?order=12345"
    params = {
        "dots_style": "rounded",
        "dots_color": "#111827",
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "squircle",
        "eye_color": "#111827",
        "eyeball_color": "#111827",
        "text_style": text_style,
        "frame_color": "#2563eb",
        "frame_text": DEFAULT_CTAS[text_style],
        "frame_text_color": "#ffffff",
        "frame_text_size": 46,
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
    [
        "flash_sale_tag",
        "bar_coaster_ring",
        "hotel_door_hanger",
        "pay_here_stand",
        "event_wristband",
        "real_estate_yard_sign",
        "pet_collar_tag",
        "quickstart_manual",
        "step_123_guide",
        "dual_tone_cradle",
    ],
)
@pytest.mark.parametrize("frame_color", ["#18181b", "#facc15", "#dc2626"])
def test_realworld_frames_palettes_and_decodability(text_style, frame_color):
    payload = "https://example.com/menu"
    params = {
        "dots_style": "square",
        "dots_color": "#111827",
        "bg_color": "#ffffff",
        "text_style": text_style,
        "frame_color": frame_color,
        "frame_text": DEFAULT_CTAS[text_style],
        "frame_text_color": "#ffffff",
        "error_correction": "H",
        "target_size": 480,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert deep_scan_qr(raw) == payload


@pytest.mark.parametrize("text_style", sorted(REALWORLD_TEXT_STYLES))
def test_realworld_all_46_svg_export_valid_xml(text_style):
    svg_raw = generate_qr_svg(
        "https://example.com/realworld",
        {
            "text_style": text_style,
            "frame_color": "#2563eb",
            "frame_text": DEFAULT_CTAS[text_style],
            "dots_style": "rounded",
        },
    )
    svg_str = svg_raw.decode("utf-8") if isinstance(svg_raw, (bytes, bytearray)) else str(svg_raw)
    assert "<svg" in svg_str
    root = ET.fromstring(svg_str)
    assert root.tag.endswith("svg")
    if text_style in ("hotel_door_hanger", "pet_collar_tag"):
        assert 'clip-rule="evenodd"' in svg_str


def test_transparent_cutout_holes_png():
    # 1. hotel_door_hanger doorknob hole
    raw_hanger = generate_qr_image(
        "https://example.com/room",
        {
            "text_style": "hotel_door_hanger",
            "frame_color": "#2563eb",
            "frame_text": "ROOM SERVICE",
            "target_size": 480,
        },
    ).getvalue()
    img_h = Image.open(io.BytesIO(raw_hanger)).convert("RGBA")
    assert img_h.getpixel((img_h.width // 2, int(img_h.height * 0.16)))[3] == 0

    # 2. pet_collar_tag keyring hole
    raw_pet = generate_qr_image(
        "https://example.com/pet",
        {
            "text_style": "pet_collar_tag",
            "frame_color": "#2563eb",
            "frame_text": "IF FOUND · SCAN",
            "target_size": 480,
        },
    ).getvalue()
    assert len(raw_hanger) > 0  # guard
    img_p = Image.open(io.BytesIO(raw_pet)).convert("RGBA")
    assert img_p.getpixel((img_p.width // 2, int(img_p.height * 0.08)))[3] == 0


@pytest.mark.parametrize("text_style", sorted(REALWORLD_BATCH3_STYLES))
@pytest.mark.parametrize("frame_color", ["#18181b", "#facc15", "#dc2626", "#e2e8f0"])
def test_batch3_all_13_palettes_and_bright_contrast(text_style, frame_color):
    payload = "https://example.com/signage-pack"
    raw = generate_qr_image(
        payload,
        {
            "dots_style": "rounded",
            "dots_color": "#111827",
            "bg_color": "#ffffff",
            "text_style": text_style,
            "frame_color": frame_color,
            "frame_text": DEFAULT_CTAS[text_style],
            "frame_text_color": "#ffffff",
            "error_correction": "H",
            "target_size": 480,
        },
    ).getvalue()
    assert deep_scan_qr(raw) == payload


@pytest.mark.parametrize("text_style", sorted(REALWORLD_BATCH3_STYLES))
@pytest.mark.parametrize("target_size", [240, 1024, 4096])
@pytest.mark.parametrize("no_stretching", [True, False])
def test_batch3_all_13_resolutions_aspect_preservation(text_style, target_size, no_stretching):
    base_params = {
        "text_style": text_style,
        "frame_text": DEFAULT_CTAS[text_style],
        "frame_color": "#2563eb",
        "no_stretching": True,
    }
    base_img = Image.open(generate_qr_image("https://example.com/b3-res", base_params))
    base_aspect = base_img.height / base_img.width

    hi_img = Image.open(
        generate_qr_image(
            "https://example.com/b3-res",
            {**base_params, "target_size": target_size, "no_stretching": no_stretching},
        )
    )
    assert max(hi_img.width, hi_img.height) == target_size
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.025


@pytest.mark.parametrize("text_style", sorted(REALWORLD_BATCH3_STYLES))
def test_batch3_extreme_sliders_and_vector_primitives(text_style):
    payload = "https://example.com/b3-extreme"
    ext_raw = generate_qr_image(
        payload,
        {
            "text_style": text_style,
            "frame_color": "#2563eb",
            "frame_padding": 0,
            "frame_radius": 50,
            "frame_border": 50,
            "frame_text_size": 100,
            "frame_text": DEFAULT_CTAS[text_style],
            "target_size": 600,
        },
    ).getvalue()
    assert deep_scan_qr(ext_raw) == payload

    svg_str = generate_qr_svg(
        payload,
        {
            "text_style": text_style,
            "frame_color": "#2563eb",
            "frame_text": DEFAULT_CTAS[text_style],
            "frame_sublabel": "ÖFFNUNGSZEITEN|Schritt 1",
        },
    ).decode("utf-8")
    ET.fromstring(svg_str)
    if text_style in ("quickstart_manual", "assembly_video_box", "software_license_card", "business_hours_plaque", "hardware_support_sticker"):
        assert 'text-anchor="start"' in svg_str
    if text_style == "tamper_authenticity_seal":
        assert "stroke-dasharray=" in svg_str
    if text_style == "pet_collar_tag":
        assert 'clip-rule="evenodd"' in svg_str


def test_localized_frame_sublabel_svg_rendering():
    svg_raw = generate_qr_svg(
        "https://example.com/guide",
        {
            "text_style": "step_123_guide",
            "frame_color": "#2563eb",
            "frame_text": "SCAN ME",
            "frame_sublabel": "Kamera|Scannen|Öffnen",
        },
    )
    svg_str = svg_raw.decode("utf-8")
    assert "Kamera" in svg_str
    assert "Scannen" in svg_str


@pytest.mark.parametrize(
    "text_style",
    [
        "pay_here_stand",
        "bar_coaster_ring",
        "flash_sale_tag",
        "hotel_door_hanger",
        "event_wristband",
        "real_estate_yard_sign",
        "pet_collar_tag",
        "quickstart_manual",
        "perforated_tear_tab",
        "step_123_guide",
        "dual_tone_cradle",
    ],
)
@pytest.mark.parametrize("target_size", [240, 1024, 4096])
@pytest.mark.parametrize("no_stretching", [True, False])
def test_realworld_frames_all_resolutions_aspect_preservation(text_style, target_size, no_stretching):
    base_params = {
        "text_style": text_style,
        "frame_text": DEFAULT_CTAS[text_style],
        "frame_color": "#2563eb",
        "no_stretching": True,
    }
    base_img = Image.open(generate_qr_image("https://example.com/hi", base_params))
    base_aspect = base_img.height / base_img.width

    hi_img = Image.open(
        generate_qr_image(
            "https://example.com/hi",
            {**base_params, "target_size": target_size, "no_stretching": no_stretching},
        )
    )
    assert max(hi_img.width, hi_img.height) == target_size
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.025


def test_realworld_8k_pure_svg_pdf_and_extreme_sliders():
    buf_8k = generate_qr_image(
        "https://example.com/8k-realworld",
        {"text_style": "pay_here_stand", "frame_text": "SCAN TO PAY", "target_size": 8192, "no_stretching": True},
    )
    img_8k = Image.open(buf_8k)
    assert max(img_8k.width, img_8k.height) == 8192

    keys = {_compute_cache_key("https://example.com", {"text_style": st}) for st in REALWORLD_TEXT_STYLES}
    assert len(keys) == len(REALWORLD_TEXT_STYLES)

    for st in sorted(REALWORLD_TEXT_STYLES):
        _, vmode = generate_qr_svg_with_meta("https://example.com/svg", {"text_style": st, "frame_color": "#2563eb"})
        assert vmode == "pure"

    # Extreme frame slider values must still clamp cleanly without distortion or decode failure
    ext_raw = generate_qr_image(
        "https://example.com/extreme",
        {
            "text_style": "perforated_tear_tab",
            "frame_color": "#2563eb",
            "frame_padding": 0,
            "frame_radius": 50,
            "frame_text_size": 100,
            "target_size": 600,
        },
    ).getvalue()
    assert deep_scan_qr(ext_raw) == "https://example.com/extreme"

    resp_png = client.post(
        "/api/generator/generate",
        json={"data": "https://example.com", "text_style": "pay_here_stand", "frame_text": "SCAN TO PAY"},
    )
    assert resp_png.status_code == 200

    resp_pdf = client.post(
        "/api/generator/generate/pdf",
        json={"data": "https://example.com", "text_style": "dual_tone_cradle", "frame_text": "SCAN NOW"},
    )
    assert resp_pdf.status_code == 200
    assert resp_pdf.headers["content-type"] == "application/pdf"
