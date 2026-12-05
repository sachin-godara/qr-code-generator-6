import io
import os
import pytest
from PIL import Image, ImageFilter
from fastapi.testclient import TestClient

from main import app
from engines.dots import MODULE_DRAWER_REGISTRY
from engines.animation import ANIMATION_SPEED_MS, extract_gif_frames
from services.qr_service import (
    _compute_cache_key,
    generate_qr_image,
    generate_qr_svg,
    generate_qr_gif,
)
from services.scan_service import deep_scan_qr


client = TestClient(app)


MOTIF_EYES = [
    "basketball",
    "soccer_ball",
    "vinyl_disc",
    "compass_rose",
    "target_crosshair",
    "coffee_bean_eye",
]

CREATIVE_DOTS = [
    "love_gifts",
    "music_notes",
    "binary_bits",
    "crypto_glyphs",
    "isometric_3d",
]


@pytest.mark.parametrize("eye_style", MOTIF_EYES)
def test_motif_eyes_decode_clean_and_blurred(eye_style):
    payload = f"https://generatecustomqr.com/eye/{eye_style}"
    params = {
        "dots_style": "rounded",
        "dots_color": "#0f172a",
        "bg_color": "#ffffff",
        "eye_frame_style": eye_style,
        "eyeball_style": eye_style,
        "eye_color": "#1e3a8a",
        "eyeball_color": "#0f172a",
        "error_correction": "H",
        "target_size": 420,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert deep_scan_qr(raw) == payload

    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    blur_buf = io.BytesIO()
    img.filter(ImageFilter.GaussianBlur(0.9)).save(blur_buf, format="PNG")
    assert deep_scan_qr(blur_buf.getvalue()) == payload


@pytest.mark.parametrize("dot_style", CREATIVE_DOTS)
def test_glyph_and_3d_dots_decode_clean_and_blurred(dot_style):
    assert dot_style in MODULE_DRAWER_REGISTRY
    payload = f"https://generatecustomqr.com/dot/{dot_style}"
    params = {
        "dots_style": dot_style,
        "dots_color": "#111827",
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "rounded",
        "eye_color": "#111827",
        "eyeball_color": "#111827",
        "error_correction": "H",
        "target_size": 460,
    }
    raw = generate_qr_image(payload, params).getvalue()
    assert deep_scan_qr(raw) == payload

    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    blur_buf = io.BytesIO()
    img.filter(ImageFilter.GaussianBlur(0.8)).save(blur_buf, format="PNG")
    assert deep_scan_qr(blur_buf.getvalue()) == payload


@pytest.mark.parametrize("bg_transparent", [False, True])
def test_risograph_cmyk_print_effect_renders_and_decodes(bg_transparent):
    payload = "https://generatecustomqr.com/risograph-print"
    base_params = {
        "dots_style": "love_gifts",
        "dots_color": "#831843",
        "bg_color": "#ffffff",
        "bg_transparent": bg_transparent,
        "eye_frame_style": "rounded",
        "eyeball_style": "heart",
        "effect_risograph": False,
        "error_correction": "H",
        "target_size": 440,
    }
    riso_params = {**base_params, "effect_risograph": True}

    assert _compute_cache_key(payload, base_params) != _compute_cache_key(payload, riso_params)

    base_raw = generate_qr_image(payload, base_params).getvalue()
    riso_raw = generate_qr_image(payload, riso_params).getvalue()
    assert base_raw != riso_raw

    # Check scannability when flattened on white
    im = Image.open(io.BytesIO(riso_raw)).convert("RGBA")
    comp = Image.new("RGB", im.size, (255, 255, 255))
    comp.paste(im, (0, 0), im)
    check_buf = io.BytesIO()
    comp.save(check_buf, format="PNG")
    assert deep_scan_qr(check_buf.getvalue()) == payload

    svg_bytes = generate_qr_svg(payload, riso_params)
    assert b"<svg" in svg_bytes and b"data:image/png;base64," in svg_bytes


@pytest.mark.parametrize(
    "animation_style",
    ["equalizer_pulse", "orbiting_seal", "liquid_shimmer", "heartbeat_pulse", "cyber_glitch"],
)
def test_option_d_gif_every_frame_is_scannable(animation_style):
    payload = f"https://generatecustomqr.com/gif/{animation_style}"
    params = {
        "dots_style": "rounded",
        "dots_color": "#111827",
        "dots_color_end": "#0ea5e9",
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "squircle",
        "frame_text": "SCAN ME",
        "animation_style": animation_style,
        "animation_speed": "normal",
        "error_correction": "H",
        "target_size": 420,
    }
    gif_bytes = generate_qr_gif(payload, params).getvalue()
    assert gif_bytes.startswith(b"GIF89a")

    with Image.open(io.BytesIO(gif_bytes)) as gif_img:
        assert getattr(gif_img, "n_frames", 1) == 20
        assert gif_img.info.get("loop", 0) == 0

    frames = extract_gif_frames(gif_bytes)
    assert len(frames) == 20
    # Verify every single animation frame decodes accurately
    for idx, frame in enumerate(frames):
        buf = io.BytesIO()
        frame.save(buf, format="PNG")
        decoded = deep_scan_qr(buf.getvalue())
        assert decoded == payload, f"{animation_style} failed decode at frame {idx}"

    # Verify keyframes survive mild optical camera blur
    for key_idx in (0, 5, 10, 15):
        blur_buf = io.BytesIO()
        frames[key_idx].filter(ImageFilter.GaussianBlur(0.8)).save(blur_buf, format="PNG")
        assert deep_scan_qr(blur_buf.getvalue()) == payload


@pytest.mark.parametrize("speed,expected_ms", list(ANIMATION_SPEED_MS.items()))
def test_gif_endpoint_and_speed_timings(speed, expected_ms):
    payload = {
        "data": "https://generatecustomqr.com/api-gif-test",
        "dots_style": "isometric_3d",
        "dots_color": "#0f172a",
        "bg_color": "#ffffff",
        "effect_risograph": True,
        "animation_style": "cyber_glitch",
        "animation_speed": speed,
        "target_size": 360,
    }
    resp = client.post("/api/generator/generate/gif", json=payload)
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "image/gif"
    assert resp.headers.get("x-frame-count") == "20"
    assert resp.content.startswith(b"GIF89a")

    with Image.open(io.BytesIO(resp.content)) as gif:
        assert getattr(gif, "n_frames", 1) == 20
        assert gif.info.get("duration") == expected_ms


def test_option_d_static_preview_assets_exist():
    previews_root = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "previews")
    )
    for dot in CREATIVE_DOTS:
        assert os.path.isfile(os.path.join(previews_root, "dots", f"{dot}.png"))
    for eye in MOTIF_EYES:
        assert os.path.isfile(os.path.join(previews_root, "eye_frames", f"{eye}.png"))
        assert os.path.isfile(os.path.join(previews_root, "eyeballs", f"{eye}.png"))


@pytest.mark.parametrize(
    "animation_style",
    ["equalizer_pulse", "orbiting_seal", "liquid_shimmer", "heartbeat_pulse", "cyber_glitch"],
)
def test_gif_invert_colors_and_dark_theme_scannability(animation_style):
    payload = f"https://generatecustomqr.com/dark/{animation_style}"
    # Inverted classic colors: black background, white modules
    inv_params = {
        "dots_style": "rounded",
        "dots_color": "#000000",
        "dots_color_end": "#06b6d4",
        "bg_color": "#ffffff",
        "invert_colors": True,
        "animation_style": animation_style,
        "animation_speed": "fast",
        "frame_text": "SCAN DARK",
        "error_correction": "H",
        "target_size": 360,
    }
    gif_bytes = generate_qr_gif(payload, inv_params).getvalue()
    frames = extract_gif_frames(gif_bytes)
    assert len(frames) == 20
    # Dark inverted background must be dark at corner pixels
    corner = frames[0].getpixel((2, 2))
    assert max(corner) < 40, f"{animation_style} inverted bg corner not dark: {corner}"

    for idx in (0, 5, 10, 15):
        buf = io.BytesIO()
        frames[idx].save(buf, format="PNG")
        assert deep_scan_qr(buf.getvalue()) == payload, f"{animation_style} inverted failed at frame {idx}"


def test_cyber_glitch_emits_visible_chromatic_echo_around_modules():
    import numpy as np

    payload = "https://generatecustomqr.com/cyber-echo"
    params = {
        "dots_style": "square",
        "dots_color": "#0f172a",
        "bg_color": "#ffffff",
        "animation_style": "cyber_glitch",
        "error_correction": "H",
        "quiet_zone": 4,
        "target_size": 400,
    }
    frames = extract_gif_frames(generate_qr_gif(payload, params).getvalue())
    arr = np.asarray(frames[5], dtype=np.int16)
    H = arr.shape[0]
    # Inspect middle module band (excluding outer telemetry & moving laser line neighborhood)
    mid_band = arr[int(H * 0.25):int(H * 0.75), :]
    cyan_pixels = np.sum((mid_band[:, :, 2] - mid_band[:, :, 0] > 45) & (mid_band[:, :, 1] - mid_band[:, :, 0] > 45))
    magenta_pixels = np.sum((mid_band[:, :, 0] - mid_band[:, :, 1] > 45) & (mid_band[:, :, 2] - mid_band[:, :, 1] > 20))
    assert int(cyan_pixels) > 300, f"Expected visible cyan echo around modules, found {cyan_pixels}"
    assert int(magenta_pixels) > 300, f"Expected visible magenta echo around modules, found {magenta_pixels}"


def test_liquid_shimmer_preserves_colored_frame_and_logo_artwork():
    import base64
    import numpy as np

    # Red square logo (distinct from dark QR dots)
    logo = Image.new("RGB", (80, 80), (220, 38, 38))
    logo_buf = io.BytesIO()
    logo.save(logo_buf, format="PNG")
    logo_b64 = "data:image/png;base64," + base64.b64encode(logo_buf.getvalue()).decode("ascii")

    payload = "https://generatecustomqr.com/shimmer-preserve"
    params = {
        "dots_style": "rounded",
        "dots_color": "#0f172a",
        "dots_color_end": "#06b6d4",
        "bg_color": "#ffffff",
        "frame_style": "border",
        "frame_color": "#eab308",  # Vivid yellow/gold frame border
        "frame_border": 12,
        "frame_padding": 18,
        "logo_image": logo_b64,
        "logo_card_shape": "Rounded Square",
        "logo_size_ratio": 0.22,
        "animation_style": "liquid_shimmer",
        "error_correction": "H",
        "target_size": 420,
    }
    frames = extract_gif_frames(generate_qr_gif(payload, params).getvalue())
    arr5 = np.asarray(frames[5], dtype=np.int16)

    # Gold/yellow outer border pixels must stay yellow (high R, high G, low B)
    yellow_mask = (arr5[:, :, 0] > 190) & (arr5[:, :, 1] > 140) & (arr5[:, :, 2] < 70)
    assert int(np.sum(yellow_mask)) > 500, "liquid_shimmer overwrote yellow frame border!"

    # Red center logo pixels must stay red (high R, low G, low B)
    red_mask = (arr5[:, :, 0] > 180) & (arr5[:, :, 1] < 80) & (arr5[:, :, 2] < 80)
    assert int(np.sum(red_mask)) > 400, "liquid_shimmer overwrote red custom logo!"

    # QR must still decode on every keyframe
    for idx in (0, 5, 10, 15):
        buf = io.BytesIO()
        frames[idx].save(buf, format="PNG")
        assert deep_scan_qr(buf.getvalue()) == payload


def test_orbiting_seal_long_text_and_bordered_qr_corner_clearance():
    import numpy as np

    payload = "https://generatecustomqr.com/orbit-bordered"
    params = {
        "dots_style": "square",
        "dots_color": "#1e3a8a",
        "dots_color_end": "#0ea5e9",
        "bg_color": "#ffffff",
        "frame_style": "border",
        "frame_color": "#f59e0b",
        "frame_border": 10,
        "frame_padding": 12,
        "frame_radius": 0,
        "quiet_zone": 2,
        "frame_text": "FOLLOW US ON INSTAGRAM EVERY SINGLE DAY",
        "animation_style": "orbiting_seal",
        "error_correction": "H",
        "target_size": 420,
    }
    frames = extract_gif_frames(generate_qr_gif(payload, params).getvalue())
    arr = np.asarray(frames[0], dtype=np.int16)
    H, W = arr.shape[:2]
    # Amber/orange sharp outer square frame corners sit inside clean circular inner seal opening;
    # at least 4 yellow corner segments must remain visible (not overwritten by navy orbiting ring)
    amber_mask = (arr[:, :, 0] > 200) & (arr[:, :, 1] > 120) & (arr[:, :, 2] < 60)
    assert int(np.sum(amber_mask[: H // 3, : W // 3])) > 80, "orbiting_seal clipped top-left square border!"

    buf = io.BytesIO()
    frames[5].save(buf, format="PNG")
    assert deep_scan_qr(buf.getvalue()) == payload


def test_equalizer_pulse_guards_invisible_white_end_color():
    import numpy as np

    payload = "https://generatecustomqr.com/eq-contrast"
    params = {
        "dots_style": "square",
        "dots_color": "#000000",
        "dots_color_end": "#ffffff",  # Accent matching background would make right bars invisible!
        "bg_color": "#ffffff",
        "animation_style": "equalizer_pulse",
        "error_correction": "H",
        "target_size": 400,
    }
    frames = extract_gif_frames(generate_qr_gif(payload, params).getvalue())
    arr = np.asarray(frames[5], dtype=np.int16)
    H, W = arr.shape[:2]
    # Inspect bottom rightmost equalizer bar quadrant strictly inside bar band (y >= 91% H, x >= 78% W)
    right_band = arr[int(H * 0.91):, int(W * 0.78):int(W * 0.94)]
    dark_pixels = np.sum(np.max(255 - right_band, axis=2) > 40)
    assert int(dark_pixels) > 30, "Equalizer rightmost bars washed out into white background!"


def test_transparent_white_dots_gif_auto_contrasts_background():
    payload = "https://generatecustomqr.com/transparent-white"
    params = {
        "dots_style": "rounded",
        "dots_color": "#ffffff",
        "bg_color": "#ffffff",
        "bg_transparent": True,
        "animation_style": "liquid_shimmer",
        "error_correction": "H",
        "target_size": 360,
    }
    frames = extract_gif_frames(generate_qr_gif(payload, params).getvalue())
    assert len(frames) == 20
    corner = frames[0].getpixel((2, 2))
    assert max(corner) < 80, f"Expected dark auto-contrasted flatten bg for white dots, got {corner}"
    buf = io.BytesIO()
    frames[5].save(buf, format="PNG")
    assert deep_scan_qr(buf.getvalue()) == payload


