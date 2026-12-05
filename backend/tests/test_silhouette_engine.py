import io
import numpy as np
import pytest
from PIL import Image
from fastapi.testclient import TestClient

from main import app
from engines.frames.silhouette import SILHOUETTE_SPECS, apply_silhouette_frame
from services.qr_service import (
    _compute_cache_key,
    generate_qr_image,
    generate_qr_svg,
    get_silhouette_preview,
)
from services.scan_service import deep_scan_qr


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
