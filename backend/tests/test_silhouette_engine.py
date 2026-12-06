import io
import json
from pathlib import Path
import xml.etree.ElementTree as ET

import numpy as np
import pytest
from PIL import Image
from fastapi.testclient import TestClient

from main import app
from engines.frames.silhouette import SILHOUETTE_SPECS, apply_silhouette_frame
from services.qr_service import (
    _compute_cache_key,
    generate_qr_gif,
    generate_qr_image,
    generate_qr_svg,
    get_silhouette_preview,
)
from services.scan_service import deep_scan_qr


ROOT_DIR = Path(__file__).resolve().parents[2]
PREVIEW_DIR = ROOT_DIR / "frontend" / "public" / "previews" / "silhouettes"


client = TestClient(app)


@pytest.mark.parametrize(
    "silhouette_style,dot_style,gradient_type,color_mode",
    [
        ("thumbs_up", "rounded", "Solid Color", "match_dots"),
        ("coffee_cup", "circle", "Solid Color", "match_dots"),
        ("wildflower_scatter", "circle", "Diagonal (TL to BR)", "match_dots"),
        ("paw_print", "squircle", "Solid Color", "custom"),
        ("home_roof", "rounded", "Vertical Gradient", "match_dots"),
        ("heart_bloom", "heart", "Solid Color", "match_frame"),
        ("tshirt_tag", "rounded", "Horizontal Gradient", "match_dots"),
        ("crown_crest", "diamond", "Solid Color", "custom"),
    ],
)
def test_all_silhouettes_render_and_decode(
    silhouette_style, dot_style, gradient_type, color_mode
):
    payload = "https://generatecustomqr.com/silhouette-check"
    params = {
        "silhouette_style": silhouette_style,
        "silhouette_color_mode": color_mode,
        "silhouette_color": "#1d4ed8",
        "silhouette_outline": True,
        "silhouette_density": 0.48,
        "dots_style": dot_style,
        "dots_color": "#1e293b",
        "dots_color_end": "#7c3aed",
        "gradient_type": gradient_type,
        "bg_color": "#ffffff",
        "eye_frame_style": "rounded",
        "eyeball_style": "squircle",
        "eye_color": "#1e293b",
        "eyeball_color": "#1e293b",
        "error_correction": "H",
        "target_size": 480,
    }
    buf = generate_qr_image(payload, params)
    raw = buf.getvalue()
    assert len(raw) > 0
    assert deep_scan_qr(raw) == payload


def test_silhouette_quiet_zone_moat_is_strictly_protected():
    """No faux dots may encroach inside the 4-module quiet-zone moat around the real matrix."""
    s = 10
    qz = 4
    modules_count = 25
    qr_px = (modules_count + 2 * qz) * s
    # Pure white QR canvas with dark 1px sentinel border only inside data region [qz*s..(qz+N)*s)
    mock_qr = Image.new("RGBA", (qr_px, qr_px), (255, 255, 255, 255))
    arr = np.array(mock_qr)
    d0 = qz * s
    d1 = (qz + modules_count) * s
    arr[d0:d1, d0:d1] = (15, 23, 42, 255)
    mock_qr = Image.fromarray(arr, mode="RGBA")

    out = apply_silhouette_frame(
        mock_qr,
        silhouette_style="thumbs_up",
        modules_count=modules_count,
        box_size=s,
        quiet_zone=qz,
        dot_style="square",
        dots_color="#000000",
        bg_color="#ffffff",
        silhouette_density=0.70,
    )
    out_arr = np.array(out)
    # Locate the pasted dark block in out_arr
    dark_mask = out_arr[..., 0] < 100
    # Compute bounding box of dark pixels near center by searching center 60%
    h, w = dark_mask.shape
    center_slice = out_arr[int(h * 0.35) : int(h * 0.85), int(w * 0.35) : int(w * 0.85)]
    assert np.any(center_slice[..., 0] == 15)

    # Check the 4-module white ring immediately inside qr_img edges contains ZERO faux black pixels
    ys, xs = np.where((out_arr[..., 0] == 15) & (out_arr[..., 1] == 23))
    by0, by1 = int(ys.min()), int(ys.max())
    bx0, bx1 = int(xs.min()), int(xs.max())
    # Check 3-module outer collar surrounding data block
    ring_pad = 3 * s
    top_strip = out_arr[by0 - ring_pad : by0 - 1, bx0 : bx1 + 1]
    left_strip = out_arr[by0 : by1 + 1, bx0 - ring_pad : bx0 - 1]
    assert np.all(top_strip[..., 0] > 240), "Quiet-zone top buffer contaminated by faux dots"
    assert np.all(left_strip[..., 0] > 240), "Quiet-zone left buffer contaminated by faux dots"


@pytest.mark.parametrize("target_size", [1024, 4096])
def test_silhouette_high_res_scaling_preserves_aspect_ratio(target_size):
    base_params = {
        "silhouette_style": "coffee_cup",
        "dots_style": "circle",
        "dots_color": "#78350f",
        "text_style": "floating_pill",
        "frame_text": "FREE WI-FI",
        "frame_color": "#78350f",
        "no_stretching": True,
    }
    base_img = Image.open(generate_qr_image("https://example.com", base_params))
    base_aspect = base_img.height / base_img.width

    hi_params = {**base_params, "target_size": target_size}
    hi_img = Image.open(generate_qr_image("https://example.com", hi_params))
    assert max(hi_img.width, hi_img.height) == target_size
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.015


def test_silhouette_cache_keys_and_svg_pdf_routes():
    p1 = {"silhouette_style": "paw_print", "silhouette_density": 0.40}
    p2 = {"silhouette_style": "paw_print", "silhouette_density": 0.60}
    p3 = {"silhouette_style": "crown_crest", "silhouette_outline": True}
    p4 = {"silhouette_style": "crown_crest", "silhouette_outline": False}
    assert len({
        _compute_cache_key("https://example.com", p)
        for p in (p1, p2, p3, p4)
    }) == 4

    svg_bytes = generate_qr_svg("https://example.com", p1)
    assert b"<svg" in svg_bytes

    for st in SILHOUETTE_SPECS:
        prev = get_silhouette_preview(st)
        assert len(prev) > 0

    resp_png = client.post(
        "/api/generator/generate",
        json={"data": "https://example.com", "silhouette_style": "heart_bloom", "dots_style": "rounded"},
    )
    assert resp_png.status_code == 200
    assert resp_png.headers["content-type"] == "image/png"

    resp_pdf = client.post(
        "/api/generator/generate/pdf",
        json={"data": "https://example.com", "silhouette_style": "home_roof"},
    )
    assert resp_pdf.status_code == 200
    assert resp_pdf.headers["content-type"] == "application/pdf"

    resp_prev = client.get("/api/generator/preview/silhouette/thumbs_up")
    assert resp_prev.status_code == 200
    assert resp_prev.headers["content-type"] == "image/png"


def test_silhouette_manifest_parity_and_static_previews():
    assert len(SILHOUETTE_SPECS) == 24
    backend_manifest = json.loads(
        (ROOT_DIR / "backend" / "assets" / "silhouettes_manifest.json").read_text(encoding="utf-8")
    )
    frontend_manifest = json.loads(
        (ROOT_DIR / "frontend" / "src" / "engines" / "clientQR" / "silhouetteManifest.json").read_text(encoding="utf-8")
    )
    assert backend_manifest == frontend_manifest
    assert set(backend_manifest.keys()) == set(SILHOUETTE_SPECS.keys())

    assert (PREVIEW_DIR / "none.png").exists()
    for sid in SILHOUETTE_SPECS:
        prev_file = PREVIEW_DIR / f"{sid}.png"
        assert prev_file.exists(), f"Missing silhouette preview: {prev_file}"
        with Image.open(prev_file) as im:
            assert im.size == (200, 200)
            assert im.mode == "RGBA"


@pytest.mark.parametrize(
    "silhouette_style",
    [
        "gift_box",
        "shopping_bag",
        "speech_bubble",
        "wifi_beacon",
        "camera_shutter",
        "shield_badge",
        "cloud_burst",
        "map_pin_drop",
        "cat_head",
        "butterfly_bloom",
        "botanical_leaf",
        "boba_cup",
        "apple_crest",
        "flame_spark",
        "rocket_launch",
        "diamond_gem",
    ],
)
def test_wave_silhouettes_render_decode_and_vector_svg(silhouette_style):
    payload = "https://example.com/wave-shape"
    raw = generate_qr_image(
        payload,
        {
            "silhouette_style": silhouette_style,
            "dots_style": "rounded",
            "dots_color": "#0f172a",
            "bg_color": "#ffffff",
            "silhouette_surface": "tinted",
            "target_size": 520,
        },
    ).getvalue()
    assert deep_scan_qr(raw) == payload

    svg_text = generate_qr_svg(
        payload,
        {
            "silhouette_style": silhouette_style,
            "dots_style": "rounded",
            "dots_color": "#0f172a",
            "bg_color": "#ffffff",
        },
    ).decode("utf-8")
    assert "data:image/png;base64" not in svg_text
    assert "<clipPath" in svg_text
    assert "<path" in svg_text
    ET.fromstring(svg_text)


def test_silhouette_surfaces_weights_transparent_box_size_1_and_shadow():
    payload = "https://example.com/silhouette-pro"

    # Transparent background + default canvas_radius=16 must preserve outer corner transparency
    trans_bytes = generate_qr_image(
        payload,
        {
            "silhouette_style": "gift_box",
            "dots_color": "#0f172a",
            "bg_color": "#ffffff",
            "bg_transparent": True,
            "canvas_radius": 16,
            "silhouette_faux_scale": "bold",
            "silhouette_outline_weight": "bold",
        },
    ).getvalue()
    with Image.open(io.BytesIO(trans_bytes)) as im:
        assert im.mode == "RGBA"
        assert im.getpixel((0, 0))[3] == 0
        assert im.getpixel((im.width - 1, im.height - 1))[3] == 0

    # Sticker surface + contour drop shadow + bold outline decodes cleanly
    sticker_bytes = generate_qr_image(
        payload,
        {
            "silhouette_style": "shield_badge",
            "silhouette_surface": "sticker",
            "silhouette_outline_weight": "bold",
            "effect_shadow": "elevated",
            "dots_style": "rounded",
            "dots_color": "#1e3a8a",
            "target_size": 520,
        },
    ).getvalue()
    assert deep_scan_qr(sticker_bytes) == payload

    # box_size=1 edge case must not divide by zero
    tiny_base = Image.new("RGBA", (37, 37), (255, 255, 255, 255))
    tiny_out = apply_silhouette_frame(tiny_base, silhouette_style="heart_bloom", modules_count=29, box_size=1, quiet_zone=4)
    assert tiny_out.width > 37 and tiny_out.height > 37

    # Bitmap fallback in SVG when Risograph is enabled
    riso_svg = generate_qr_svg(
        payload,
        {"silhouette_style": "boba_cup", "effect_risograph": True},
    ).decode("utf-8")
    assert "data:image/png;base64" in riso_svg


def test_silhouette_snug_cta_and_heartbeat_gif_and_api_validation():
    payload = "https://example.com/kinetic-silhouette"

    # Snug floating_pill height on heart_bloom (< bottom tip height without tuck)
    without_cta = Image.open(
        generate_qr_image(payload, {"silhouette_style": "heart_bloom", "dots_color": "#9f1239", "box_size": 8})
    )
    with_pill = Image.open(
        generate_qr_image(
            payload,
            {
                "silhouette_style": "heart_bloom",
                "dots_color": "#9f1239",
                "box_size": 8,
                "text_style": "floating_pill",
                "frame_text": "SCAN ME",
                "frame_color": "#be123c",
            },
        )
    )
    assert with_pill.width == without_cta.width
    assert with_pill.height > without_cta.height
    assert deep_scan_qr(
        generate_qr_image(
            payload,
            {
                "silhouette_style": "heart_bloom",
                "dots_color": "#9f1239",
                "text_style": "floating_pill",
                "frame_text": "SCAN ME",
                "frame_color": "#be123c",
                "target_size": 520,
            },
        ).getvalue()
    ) == payload

    # Kinetic heartbeat_pulse GIF traces silhouette contour & decodes on frames
    gif_io = generate_qr_gif(
        payload,
        {
            "silhouette_style": "heart_bloom",
            "silhouette_color_mode": "custom",
            "silhouette_color": "#e11d48",
            "animation_style": "heartbeat_pulse",
            "dots_color": "#9f1239",
            "target_size": 460,
        },
    )
    with Image.open(gif_io) as gif:
        assert gif.format == "GIF"
        assert getattr(gif, "n_frames", 1) == 20
        gif.seek(10)
        buf = io.BytesIO()
        gif.convert("RGB").save(buf, format="PNG")
        assert deep_scan_qr(buf.getvalue()) == payload

    # API route validation accepts new shapes + rejects invalid silhouette_style
    ok_resp = client.post(
        "/api/generator/generate",
        json={
            "data": payload,
            "silhouette_style": "boba_cup",
            "silhouette_surface": "sticker",
            "silhouette_faux_scale": "bold",
            "silhouette_outline_weight": "bold",
        },
    )
    assert ok_resp.status_code == 200
    assert ok_resp.headers["content-type"] == "image/png"

    bad_resp = client.post(
        "/api/generator/generate",
        json={"data": payload, "silhouette_style": "nonexistent_shape_xyz"},
    )
    assert bad_resp.status_code == 422
