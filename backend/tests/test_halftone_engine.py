import base64
import io
import numpy as np
import pytest
from PIL import Image, ImageDraw
from fastapi.testclient import TestClient
from qrcode import util as qr_util

from main import app
from engines.halftone import (
    ALIGNMENT_CENTERS,
    HALFTONE_PRESETS,
    ZONE_ALIGNMENT,
    ZONE_DATA,
    ZONE_FINDER,
    ZONE_TIMING_FORMAT,
    build_qr_with_min_version,
    classify_qr_zones,
    verify_and_tune_halftone,
)
from services.qr_service import generate_qr_image, generate_qr_svg
from services.scan_service import deep_scan_qr

client = TestClient(app)


def _decode_png(png_bytes: bytes) -> str | None:
    try:
        res = deep_scan_qr(png_bytes)
        if res:
            return res
    except Exception:
        pass
    import cv2
    from pyzbar.pyzbar import decode

    nparr = np.frombuffer(png_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    objs = decode(gray) or decode(cv2.bitwise_not(gray))
    return objs[0].data.decode("utf-8") if objs else None


def _make_photo_b64(pattern: str = "gradient", size: int = 320) -> str:
    img = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    draw = ImageDraw.Draw(img)
    if pattern == "dark":
        draw.rectangle([0, 0, size, size], fill=(20, 24, 38, 255))
        draw.ellipse([size * 0.2, size * 0.2, size * 0.8, size * 0.8], fill=(88, 28, 135, 255))
    elif pattern == "bright":
        draw.rectangle([0, 0, size, size], fill=(248, 250, 252, 255))
        draw.ellipse([size * 0.2, size * 0.2, size * 0.8, size * 0.8], fill=(254, 240, 138, 255))
    else:
        for y in range(size):
            r = int(255 * y / size)
            g = int(180 * (1 - y / size))
            b = 200
            draw.line([(0, y), (size, y)], fill=(r, g, b, 255))
        draw.rectangle([size * 0.25, size * 0.25, size * 0.75, size * 0.75], fill=(15, 118, 110, 255))

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")


def test_alignment_centers_match_iso_qrcode_table():
    for version in range(1, 41):
        expected = tuple(qr_util.pattern_position(version))
        assert ALIGNMENT_CENTERS[version - 1] == expected


def test_classify_qr_zones_structural_positions():
    # Version 1 (21x21) has no alignment pattern
    z1 = classify_qr_zones(21)
    assert z1.shape == (21, 21)
    assert z1[0, 0] == ZONE_FINDER
    assert z1[7, 7] == ZONE_FINDER
    assert z1[6, 10] == ZONE_TIMING_FORMAT
    assert z1[10, 6] == ZONE_TIMING_FORMAT
    assert np.sum(z1 == ZONE_ALIGNMENT) == 0
    assert z1[12, 12] == ZONE_DATA

    # Version 5 (37x37) has one 5x5 alignment marker centered at (30, 30)
    z5 = classify_qr_zones(37)
    assert z5[30, 30] == ZONE_ALIGNMENT
    assert z5[28, 28] == ZONE_ALIGNMENT
    assert z5[32, 32] == ZONE_ALIGNMENT
    assert np.sum(z5 == ZONE_ALIGNMENT) == 25

    # Version 7 (45x45) includes version info strips
    z7 = classify_qr_zones(45)
    assert z7[0, 45 - 11] == ZONE_TIMING_FORMAT
    assert z7[45 - 11, 0] == ZONE_TIMING_FORMAT


def test_build_qr_with_min_version_padding_and_no_overflow():
    qr_padded = build_qr_with_min_version("https://example.com", "H", 10, 4, min_version=5)
    assert qr_padded.version == 5
    assert len(qr_padded.modules) == 37

    long_payload = "https://example.com/path?" + ("x=1&" * 100)
    qr_large = build_qr_with_min_version(long_payload, "H", 10, 4, min_version=2)
    assert qr_large.version > 2
    assert len(qr_large.modules) > 25


@pytest.mark.parametrize("preset", [p for p in HALFTONE_PRESETS if p != "none"])
@pytest.mark.parametrize("mode", ["smooth", "mosaic"])
def test_all_halftone_presets_decode_cleanly(preset, mode):
    payload = "https://generatecustomqr.com/halftone"
    params = {
        "halftone_mode": mode,
        "halftone_preset": preset,
        "halftone_core_ratio": 0.40,
        "halftone_pip_shape": "circle",
        "halftone_adaptive": True,
        "halftone_protect_alignment": True,
        "halftone_min_version": 4,
        "error_correction": "H",
        "target_size": 600,
    }
    img_io = generate_qr_image(payload, params)
    decoded = _decode_png(img_io.getvalue())
    assert decoded == payload, f"Halftone preset={preset}, mode={mode} failed to decode"


@pytest.mark.parametrize("pattern", ["dark", "bright", "gradient"])
@pytest.mark.parametrize("mode", ["smooth", "mosaic"])
def test_halftone_uploaded_photos_decode_cleanly(pattern, mode):
    payload = "https://example.com/photo-halftone"
    params = {
        "bg_image": _make_photo_b64(pattern),
        "halftone_mode": mode,
        "halftone_core_ratio": 0.42,
        "halftone_pip_shape": "rounded",
        "halftone_adaptive": True,
        "halftone_protect_alignment": True,
        "halftone_min_version": 5,
        "error_correction": "H",
        "target_size": 600,
    }
    img_io = generate_qr_image(payload, params)
    decoded = _decode_png(img_io.getvalue())
    assert decoded == payload, f"Uploaded photo pattern={pattern}, mode={mode} failed to decode"


def test_halftone_transparent_background_preserves_quiet_zone_transparency_and_pips():
    params = {
        "halftone_mode": "smooth",
        "halftone_preset": "prism_orbit",
        "halftone_core_ratio": 0.42,
        "bg_transparent": True,
        "error_correction": "H",
        "box_size": 12,
        "quiet_zone": 4,
    }
    img_io = generate_qr_image("TRANSPARENT_HT", params)
    img = Image.open(img_io).convert("RGBA")
    # Quiet zone corner pixel must remain transparent
    assert img.getpixel((4, 4))[3] == 0
    # Center matrix module pixel must stay opaque
    cx = img.width // 2
    assert img.getpixel((cx, cx))[3] > 200
    assert _decode_png(img_io.getvalue()) == "TRANSPARENT_HT"


def test_halftone_svg_vector_mosaic_and_raster_uploaded_fallback():
    svg_vector = generate_qr_svg(
        "SVG_MOSAIC",
        {
            "halftone_mode": "mosaic",
            "halftone_preset": "map_pin",
            "halftone_core_ratio": 0.40,
            "halftone_min_version": 4,
        },
    )
    assert b"<svg" in svg_vector
    assert b"<circle" in svg_vector
    assert b"data:image/png;base64" not in svg_vector

    svg_photo = generate_qr_svg(
        "SVG_PHOTO",
        {
            "bg_image": _make_photo_b64("gradient"),
            "halftone_mode": "smooth",
            "halftone_core_ratio": 0.40,
        },
    )
    assert b"<svg" in svg_photo
    assert b"data:image/png;base64" in svg_photo


def test_halftone_high_res_and_no_stretching():
    params = {
        "halftone_mode": "mosaic",
        "halftone_preset": "wifi_waves",
        "halftone_core_ratio": 0.42,
        "halftone_min_version": 5,
        "target_size": 1024,
        "no_stretching": True,
    }
    img_io = generate_qr_image("https://example.com/1k", params)
    img = Image.open(img_io)
    assert img.size == (1024, 1024)
    assert _decode_png(img_io.getvalue()) == "https://example.com/1k"


def test_halftone_verify_endpoint_and_auto_tune():
    payload = {
        "data": "https://example.com/verify",
        "halftone_mode": "smooth",
        "halftone_preset": "star_burst",
        "halftone_core_ratio": 0.36,
        "halftone_min_version": 4,
        "error_correction": "H",
    }
    resp = client.post("/api/generator/halftone/verify", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["decoded"] is True
    assert body["contrast_ok"] is True
    assert 0.36 <= body["recommended_core_ratio"] <= 0.60

    # Verify verify_and_tune_halftone converges directly
    res = verify_and_tune_halftone(
        "https://example.com/tune",
        {
            "halftone_mode": "smooth",
            "halftone_preset": "play_crimson",
            "halftone_core_ratio": 0.32,
            "halftone_min_version": 4,
            "error_correction": "H",
            "target_size": 600,
        },
        generate_qr_image,
    )
    assert res["decoded"] is True


@pytest.mark.parametrize("logo_name", ["instagram", "spotify", "vimeo", "amazon", "snapchat", "github"])
@pytest.mark.parametrize(
    "mask_style",
    [
        "soft_card",
        "bold_badge",
        "clean_glyph",
        "contour_echo",
        "sticker_pop",
        "silhouette_glow",
        "etched_aura",
    ],
)
@pytest.mark.parametrize("mode", ["smooth", "mosaic"])
def test_halftone_preset_logo_masks_decode_cleanly(logo_name, mask_style, mode):
    payload = f"https://example.com/logo/{logo_name}/{mask_style}"
    params = {
        "halftone_mode": mode,
        "halftone_mask_type": "logo",
        "halftone_logo_name": logo_name,
        "halftone_mask_style": mask_style,
        "halftone_mask_color_mode": "brand",
        "halftone_core_ratio": 0.42,
        "halftone_pip_shape": "circle",
        "halftone_adaptive": True,
        "halftone_protect_alignment": True,
        "halftone_min_version": 4,
        "error_correction": "H",
        "target_size": 500,
    }
    img_io = generate_qr_image(payload, params)
    decoded = _decode_png(img_io.getvalue())
    assert decoded == payload, f"Logo mask logo={logo_name}, style={mask_style}, mode={mode} failed to decode"


@pytest.mark.parametrize(
    "text,font_name,mask_style",
    [
        ("A", "Outfit (Modern)", "soft_card"),
        ("QR", "Playfair Display (Elegant)", "bold_badge"),
        ("VIP", "Space Grotesk (Tech)", "clean_glyph"),
        ("IG", "Poppins (Friendly)", "contour_echo"),
        ("SP", "Outfit (Modern)", "sticker_pop"),
        ("FX", "Space Grotesk (Tech)", "silhouette_glow"),
        ("ET", "Playfair Display (Elegant)", "etched_aura"),
    ],
)
@pytest.mark.parametrize("mode", ["smooth", "mosaic"])
def test_halftone_monogram_masks_decode_cleanly(text, font_name, mask_style, mode):
    payload = f"https://example.com/monogram/{text}"
    params = {
        "halftone_mode": mode,
        "halftone_mask_type": "monogram",
        "halftone_monogram_text": text,
        "halftone_monogram_font": font_name,
        "halftone_mask_style": mask_style,
        "halftone_mask_color_mode": "custom",
        "halftone_mask_color": "#4338ca",
        "halftone_core_ratio": 0.40,
        "halftone_min_version": 4,
        "error_correction": "H",
        "target_size": 500,
    }
    img_io = generate_qr_image(payload, params)
    decoded = _decode_png(img_io.getvalue())
    assert decoded == payload, f"Monogram mask text={text}, font={font_name}, style={mask_style}, mode={mode} failed to decode"


def test_halftone_logo_and_monogram_vector_mosaic_svg_and_cache_uniqueness():
    svg_logo = generate_qr_svg(
        "SVG_LOGO_MASK",
        {
            "halftone_mode": "mosaic",
            "halftone_mask_type": "logo",
            "halftone_logo_name": "Spotify",
            "halftone_mask_style": "soft_card",
            "halftone_core_ratio": 0.42,
            "halftone_min_version": 4,
        },
    )
    svg_monogram = generate_qr_svg(
        "SVG_MONO_MASK",
        {
            "halftone_mode": "mosaic",
            "halftone_mask_type": "monogram",
            "halftone_monogram_text": "QR",
            "halftone_monogram_font": "Playfair Display (Elegant)",
            "halftone_mask_style": "bold_badge",
            "halftone_core_ratio": 0.42,
            "halftone_min_version": 4,
        },
    )
    assert b"<svg" in svg_logo and b"<circle" in svg_logo
    assert b"data:image/png;base64" not in svg_logo
    assert b"<svg" in svg_monogram and b"<circle" in svg_monogram
    assert b"data:image/png;base64" not in svg_monogram
    assert svg_logo != svg_monogram

    # Ensure cache keys distinguish different logos/texts reliably
    img_ig = generate_qr_image(
        "CACHE_TEST",
        {"halftone_mode": "smooth", "halftone_mask_type": "logo", "halftone_logo_name": "Instagram"},
    ).getvalue()
    img_yt = generate_qr_image(
        "CACHE_TEST",
        {"halftone_mode": "smooth", "halftone_mask_type": "logo", "halftone_logo_name": "YouTube"},
    ).getvalue()
    assert img_ig != img_yt


def test_halftone_verify_endpoint_with_logo_and_monogram():
    resp_logo = client.post(
        "/api/generator/halftone/verify",
        json={
            "data": "https://example.com/logo-verify",
            "halftone_mode": "smooth",
            "halftone_mask_type": "logo",
            "halftone_logo_name": "Instagram",
            "halftone_mask_style": "soft_card",
            "halftone_core_ratio": 0.42,
            "halftone_min_version": 4,
            "error_correction": "H",
        },
    )
    assert resp_logo.status_code == 200
    assert resp_logo.json()["decoded"] is True

    resp_mono = client.post(
        "/api/generator/halftone/verify",
        json={
            "data": "https://example.com/mono-verify",
            "halftone_mode": "mosaic",
            "halftone_mask_type": "monogram",
            "halftone_monogram_text": "QR",
            "halftone_monogram_font": "Playfair Display (Elegant)",
            "halftone_core_ratio": 0.40,
            "halftone_min_version": 4,
            "error_correction": "H",
        },
    )
    assert resp_mono.status_code == 200
    assert resp_mono.json()["decoded"] is True


@pytest.mark.parametrize("mode", ["variable_dots", "liquid_fluid", "glass_mosaic", "duotone_etch"])
@pytest.mark.parametrize("pip_shape", ["diamond", "plus"])
def test_new_halftone_art_styles_and_pip_shapes_decode_cleanly(mode, pip_shape):
    payload = f"https://example.com/{mode}/{pip_shape}"
    params = {
        "halftone_mode": mode,
        "halftone_preset": "vinyl_groove" if mode in ("liquid_fluid", "duotone_etch") else "botanical_mist",
        "halftone_core_ratio": 0.42,
        "halftone_pip_shape": pip_shape,
        "halftone_adaptive": True,
        "halftone_protect_alignment": True,
        "halftone_min_version": 5,
        "error_correction": "H",
        "target_size": 500,
    }
    img_io = generate_qr_image(payload, params)
    decoded = _decode_png(img_io.getvalue())
    assert decoded == payload, f"New halftone mode={mode}, pip_shape={pip_shape} failed to decode"


def test_halftone_emblem_clarity_bleed_and_refinements_decode_cleanly():
    for clarity in ("soft_ghost", "clean_cutout"):
        payload = f"https://example.com/clarity/{clarity}"
        params = {
            "halftone_mode": "glass_mosaic",
            "halftone_mask_type": "logo",
            "halftone_logo_name": "Instagram",
            "halftone_mask_style": "soft_card",
            "halftone_mask_color_mode": "brand",
            "halftone_emblem_clarity": clarity,
            "halftone_bleed_quiet_zone": True,
            "halftone_art_blur": 1.5,
            "halftone_art_contrast": 120,
            "halftone_vignette": 30,
            "halftone_core_ratio": 0.44,
            "halftone_min_version": 5,
            "error_correction": "H",
            "target_size": 520,
        }
        img_io = generate_qr_image(payload, params)
        assert _decode_png(img_io.getvalue()) == payload

    # Verify transparent quiet zone + bleed keeps corner alpha transparent and still scans
    trans_io = generate_qr_image(
        "https://example.com/transparent-bleed",
        {
            "halftone_mode": "variable_dots",
            "halftone_preset": "vinyl_groove",
            "halftone_bleed_quiet_zone": True,
            "bg_transparent": True,
            "halftone_core_ratio": 0.42,
            "halftone_min_version": 4,
            "error_correction": "H",
            "target_size": 460,
        },
    )
    img = Image.open(io.BytesIO(trans_io.getvalue())).convert("RGBA")
    assert img.getpixel((0, 0))[3] == 0
    assert _decode_png(trans_io.getvalue()) == "https://example.com/transparent-bleed"


def test_halftone_api_routes_accept_new_styles_and_vector_glass_mosaic():
    resp_png = client.post(
        "/api/generator/generate",
        json={
            "data": "https://example.com/api-new",
            "halftone_mode": "liquid_fluid",
            "halftone_mask_type": "logo",
            "halftone_logo_name": "Instagram",
            "halftone_mask_style": "bold_badge",
            "halftone_emblem_clarity": "soft_ghost",
            "halftone_bleed_quiet_zone": True,
            "halftone_art_blur": 1.0,
            "halftone_art_contrast": 115,
            "halftone_vignette": 20,
            "halftone_core_ratio": 0.42,
            "halftone_pip_shape": "diamond",
            "halftone_min_version": 5,
            "error_correction": "H",
        },
    )
    assert resp_png.status_code == 200
    assert _decode_png(resp_png.content) == "https://example.com/api-new"

    resp_svg = client.post(
        "/api/generator/generate/svg",
        json={
            "data": "https://example.com/api-svg-glass",
            "halftone_mode": "glass_mosaic",
            "halftone_mask_type": "logo",
            "halftone_logo_name": "Spotify",
            "halftone_mask_style": "clean_glyph",
            "halftone_emblem_clarity": "clean_cutout",
            "halftone_bleed_quiet_zone": True,
            "halftone_pip_shape": "plus",
            "halftone_core_ratio": 0.44,
            "halftone_min_version": 5,
            "error_correction": "H",
        },
    )
    assert resp_svg.status_code == 200
    assert b"<svg" in resp_svg.content
    assert b"data:image/png;base64" not in resp_svg.content


def test_halftone_default_bleed_and_mask_scale_customization():
    # Quiet-zone bleed defaults to True when omitted, bleeding edge tones on wifi_waves while scanning cleanly
    resp_default_bleed = client.post(
        "/api/generator/generate",
        json={
            "data": "https://example.com/bleed-default",
            "halftone_mode": "smooth",
            "halftone_preset": "wifi_waves",
            "halftone_min_version": 4,
            "error_correction": "H",
            "target_size": 460,
        },
    )
    assert resp_default_bleed.status_code == 200
    assert _decode_png(resp_default_bleed.content) == "https://example.com/bleed-default"
    img_bleed = Image.open(io.BytesIO(resp_default_bleed.content)).convert("RGB")
    assert img_bleed.getpixel((2, 2)) != (255, 255, 255)

    # Explicit disable keeps pure white quiet-zone corner
    resp_no_bleed = client.post(
        "/api/generator/generate",
        json={
            "data": "https://example.com/bleed-default",
            "halftone_mode": "smooth",
            "halftone_preset": "wifi_waves",
            "halftone_bleed_quiet_zone": False,
            "halftone_min_version": 4,
            "error_correction": "H",
            "target_size": 460,
        },
    )
    assert resp_no_bleed.status_code == 200
    assert _decode_png(resp_no_bleed.content) == "https://example.com/bleed-default"
    img_plain = Image.open(io.BytesIO(resp_no_bleed.content)).convert("RGB")
    assert img_plain.getpixel((2, 2)) == (255, 255, 255)

    # Custom icon & monogram mask scale produces distinct outputs and remains scannable
    outputs = []
    for scale in (0.55, 1.0, 1.25):
        resp_logo = client.post(
            "/api/generator/generate",
            json={
                "data": "https://example.com/mask-scale",
                "halftone_mode": "smooth",
                "halftone_mask_type": "logo",
                "halftone_logo_name": "Instagram",
                "halftone_mask_style": "soft_card",
                "halftone_mask_scale": scale,
                "halftone_core_ratio": 0.42,
                "halftone_min_version": 5,
                "error_correction": "H",
                "target_size": 500,
            },
        )
        assert resp_logo.status_code == 200
        assert _decode_png(resp_logo.content) == "https://example.com/mask-scale"
        outputs.append(resp_logo.content)

    assert len(set(outputs)) == 3

    mono_small = generate_qr_image(
        "MONO_SCALE",
        {
            "halftone_mode": "smooth",
            "halftone_mask_type": "monogram",
            "halftone_monogram_text": "QR",
            "halftone_mask_scale": 0.60,
            "halftone_core_ratio": 0.42,
            "halftone_min_version": 4,
            "error_correction": "H",
        },
    ).getvalue()
    assert _decode_png(mono_small) == "MONO_SCALE"


def test_prism_orbit_artwork_has_open_cutout_pure_white_bg_and_scans_all_modes():
    from engines.halftone.presets import render_halftone_preset
    import math

    art = render_halftone_preset("prism_orbit", 512).convert("RGB")
    # Crisp white backdrop so quiet-zone bleed aligns cleanly with white cards
    assert art.getpixel((8, 8)) == (255, 255, 255)
    # Upper-right notch (~335 deg along mid-ring radius) must remain open white
    mid_r = 512 * (0.345 - 0.145 * 0.5)
    ang = math.radians(335)
    nx = int(round(256 + mid_r * math.cos(ang)))
    ny = int(round(256 + mid_r * math.sin(ang)))
    assert art.getpixel((nx, ny)) == (255, 255, 255)
    # Horizontal blue crossbar must be filled at center-right
    bx = int(round(256 + 512 * 0.18))
    assert art.getpixel((bx, 256))[2] > 200

    for mode in ("smooth", "mosaic", "variable_dots", "liquid_fluid", "glass_mosaic", "duotone_etch"):
        payload = f"https://example.com/prism/{mode}"
        img_io = generate_qr_image(
            payload,
            {
                "halftone_mode": mode,
                "halftone_preset": "prism_orbit",
                "halftone_core_ratio": 0.40,
                "halftone_min_version": 5,
                "error_correction": "H",
                "target_size": 500,
            },
        )
        assert _decode_png(img_io.getvalue()) == payload, f"prism_orbit failed in mode={mode}"

