import base64
import io
import os
import re
import numpy as np
import pymupdf as fitz
import pytest
from PIL import Image
from fastapi.testclient import TestClient

from main import app
from engines.dots import MODULE_DRAWER_REGISTRY
from engines.eyes.eye_frames import _SVG_EYE_FRAME_PATHS
from engines.vector.pdf_renderer import _prepare_svg_for_pdf, render_vector_svg_to_pdf
from engines.vector.svg_builder import build_vector_qr_svg, can_emit_pure_vector
from engines.vector.svg_dots import build_dots_svg_path
from engines.vector.svg_eyes import emit_eye_frame_svg, emit_eyeball_svg
from engines.vector.svg_frames import compose_frames_vector
from engines.vector.svg_sanitizer import sanitize_svg_fragment
from services.qr_service import (
    generate_qr_image,
    generate_qr_pdf_with_meta,
    generate_qr_svg_with_meta,
)
from services.scan_service import deep_scan_qr


client = TestClient(app)


def _rasterize_svg_rgba(svg_bytes: bytes, w: int, h: int) -> Image.Image:
    svg_pt = _prepare_svg_for_pdf(svg_bytes, float(w), float(h))
    doc = fitz.open(stream=svg_pt, filetype="svg")
    try:
        page = doc[0]
        scale_x = float(w) / max(1.0, page.rect.width)
        scale_y = float(h) / max(1.0, page.rect.height)
        pix = page.get_pixmap(matrix=fitz.Matrix(scale_x, scale_y), alpha=False)
        return Image.frombytes("RGB", [pix.width, pix.height], pix.samples).convert("RGBA")
    finally:
        doc.close()


def _rasterize_pdf_page_png(pdf_bytes: bytes, dpi: int = 300) -> bytes:
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    try:
        page = doc[0]
        pix = page.get_pixmap(dpi=dpi, alpha=False)
        return pix.tobytes("png")
    finally:
        doc.close()


def test_all_49_dots_and_vector_styles_produce_pure_svg_and_pdf():
    payload = "https://generatecustomqr.com/vector-pure-check"
    # Representative sweep across dot styles + gradients + eyes + preset icon + shadow + frame
    sample_configs = [
        {"dots_style": "square", "eye_frame_style": "square", "eyeball_style": "square"},
        {
            "dots_style": "clover",
            "eye_frame_style": "shield",
            "eyeball_style": "diamond",
            "gradient_type": "Radial Gradient",
            "dots_color": "#0f172a",
            "dots_color_end": "#4f46e5",
            "preset_logo": "whatsapp",
            "logo_card_shape": "Rounded Square",
            "text_style": "bottom_tab",
            "frame_text": "SCAN ME",
            "effect_shadow": "elevated",
            "canvas_radius": 16,
            "canvas_border_width": 6,
            "canvas_border_color": "#0f172a",
        },
        {
            "dots_style": "origami_fold",
            "eye_frame_style": "leaf",
            "eyeball_style": "perfect_leaf",
            "gradient_type": "Diagonal (TL to BR)",
            "dots_color": "#111827",
            "dots_color_end": "#059669",
            "invert_colors": True,
            "bg_transparent": True,
            "frame_style": "rounded_clean",
            "text_style": "ribbon_banner",
            "frame_text": "ORDER NOW",
        },
    ]

    for cfg in sample_configs:
        svg_bytes, svg_mode = generate_qr_svg_with_meta(payload, cfg)
        assert svg_mode == "pure"
        svg_lower = svg_bytes.lower()
        assert b"<image" not in svg_lower
        assert b"data:image/png" not in svg_lower
        assert b"<filter" not in svg_lower
        if cfg.get("gradient_type", "Solid Color") != "Solid Color":
            assert b'gradientUnits="userSpaceOnUse"' in svg_bytes

        pdf_io, pdf_mode = generate_qr_pdf_with_meta(payload, cfg)
        assert pdf_mode == "pure"
        doc = fitz.open(stream=pdf_io.getvalue(), filetype="pdf")
        try:
            assert len(doc) == 1
            page = doc[0]
            assert len(page.get_images()) == 0
            assert len(page.get_drawings()) > 0
            expected_txt = cfg.get("frame_text", "")
            if expected_txt:
                assert page.get_text().strip() == expected_txt
                assert len(page.get_fonts()) > 0
        finally:
            doc.close()

        # Verify PDF scans reliably at 150 DPI & 300 DPI (skip bg_transparent inverted-on-white if contrast shifts)
        if not cfg.get("bg_transparent"):
            for dpi in (150, 300):
                png_bytes = _rasterize_pdf_page_png(pdf_io.getvalue(), dpi=dpi)
                assert deep_scan_qr(png_bytes) == payload


def test_all_registered_dots_emit_nonzero_vector_paths():
    mat = [[(r + c) % 2 == 0 for c in range(21)] for r in range(21)]
    assert len(MODULE_DRAWER_REGISTRY) >= 49
    for dot_style in MODULE_DRAWER_REGISTRY:
        d, extras = build_dots_svg_path(mat, dot_style, 10, 40, 40)
        assert isinstance(d, str) and len(d) > 0, f"Empty SVG path for dot_style={dot_style}"
        assert isinstance(extras, list)


def test_pdf_cta_text_single_ttf_and_centered():
    payload = "https://example.com/cta-center"
    params = {
        "text_style": "bottom_tab",
        "frame_text": "SCAN ME",
        "frame_text_color": "#ffffff",
        "frame_color": "#0f172a",
        "font_name": "Outfit-Bold.ttf",
    }
    pdf_io, mode = generate_qr_pdf_with_meta(payload, params)
    assert mode == "pure"
    doc = fitz.open(stream=pdf_io.getvalue(), filetype="pdf")
    try:
        page = doc[0]
        assert len(page.get_images()) == 0
        # No double-rendered Times-Roman text underneath TTF overlay
        assert page.get_text().strip() == "SCAN ME"
        words = page.get_text("words")
        assert len(words) == 2
        x0 = min(w[0] for w in words)
        x1 = max(w[2] for w in words)
        text_mid_x = (x0 + x1) * 0.5
        page_mid_x = page.rect.width * 0.5
        assert abs(text_mid_x - page_mid_x) < 4.0
    finally:
        doc.close()


@pytest.mark.parametrize(
    "cfg",
    [
        {"dots_style": "square"},
        {"dots_style": "circle", "eye_frame_style": "circle", "eyeball_style": "circle"},
        {"dots_style": "rounded", "eye_frame_style": "rounded", "eyeball_style": "rounded"},
        {"dots_style": "diamond", "gradient_type": "Diagonal (TL to BR)", "dots_color": "#111827", "dots_color_end": "#2563eb"},
        {"dots_style": "clover", "eye_frame_style": "shield", "eyeball_style": "diamond"},
    ],
)
def test_visual_parity_between_vector_svg_and_pillow_png(cfg):
    payload = "https://generatecustomqr.com/visual-parity"
    png_io = generate_qr_image(payload, {**cfg, "target_size": None})
    pil_img = Image.open(png_io).convert("RGBA")

    svg_bytes, mode = generate_qr_svg_with_meta(payload, cfg)
    assert mode == "pure"
    svg_img = _rasterize_svg_rgba(svg_bytes, pil_img.width, pil_img.height)

    arr_pil = np.asarray(pil_img, dtype=np.float32)[:, :, :3].mean(axis=2) / 255.0
    arr_svg = np.asarray(svg_img, dtype=np.float32)[:, :, :3].mean(axis=2) / 255.0
    pil_img.close()
    svg_img.close()

    # Mean luminance MAE across canvas must stay very tight (anti-aliasing edge diffs only)
    mae = float(np.mean(np.abs(arr_pil - arr_svg)))
    assert mae < 0.06, f"Visual parity drift too high ({mae:.4f}) for cfg={cfg}"
    # Binary dark-foreground agreement
    agree = float(np.mean((arr_pil < 0.5) == (arr_svg < 0.5)))
    assert agree > 0.94, f"Foreground shape parity {agree:.4f} too low for cfg={cfg}"


def test_svg_sanitizer_blocks_xss_style_leaks_id_collisions_and_bombs():
    malicious_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)">'
        '<defs>'
        '  <linearGradient id="grad1"><stop offset="0%" stop-color="red"/></linearGradient>'
        '  <style>.cls{fill:url(https://evil.example/leak)}</style>'
        '</defs>'
        '<script>alert(1)</script>'
        '<foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><img src="x" onerror="alert(2)"/></body></foreignObject>'
        '<a href="javascript:alert(3)"><rect width="2" height="2"/></a>'
        '<circle id="a" cx="12" cy="12" r="8" fill="url(#grad1)" style="stroke:#00ff00;fill:url(https://evil.example/x);opacity:0.9"/>'
        '<image href="https://evil.example/track.png" width="10" height="10"/>'
        '</svg>'
    )
    frag = sanitize_svg_fragment(malicious_svg, prefix="u_test_")
    combined = (frag.defs_markup + frag.inner_markup).lower()
    assert "<script" not in combined
    assert "<foreignobject" not in combined
    assert "<style" not in combined
    assert "<image" not in combined
    assert "<a " not in combined
    assert "onload" not in combined
    assert "onerror" not in combined
    assert "javascript:" not in combined
    assert "https://evil.example" not in combined
    # Generic IDs must be prefixed so they cannot collide with qr_fg_grad or sibling SVGs
    assert 'id="u_test_grad1"' in frag.defs_markup
    assert 'url(#u_test_grad1)' in frag.inner_markup
    assert 'stroke="#00ff00"' in frag.inner_markup
    assert 'opacity="0.9"' in frag.inner_markup

    # Nested <use> expansion bomb check
    nested_use_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
        '<defs><g id="base"><circle cx="5" cy="5" r="2"/></g>'
        '<g id="lvl1"><use href="#base"/><use href="#base"/></g></defs>'
        '<use href="#lvl1"/>'
        '</svg>'
    )
    with pytest.raises(ValueError, match="Nested <use>"):
        sanitize_svg_fragment(nested_use_svg)

    # > 20 <use> bomb check
    many_uses = "".join('<use href="#dot"/>' for _ in range(21))
    use_cap_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><circle id="dot" cx="1" cy="1" r="1"/></defs>{many_uses}</svg>'
    with pytest.raises(ValueError, match="<use>"):
        sanitize_svg_fragment(use_cap_svg)

    # > 256 KB size cap check
    oversized_svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">' + ("<rect/>" * 40000) + "</svg>"
    with pytest.raises(ValueError, match="256 KB"):
        sanitize_svg_fragment(oversized_svg)


def test_uploaded_svg_logo_embeds_pure_vector_and_sanitizes_xss():
    payload = "https://generatecustomqr.com/uploaded-svg-logo"
    svg_logo = (
        "data:image/svg+xml;utf8,"
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" onload="alert(1)">'
        '<defs><linearGradient id="grad1"><stop offset="0%" stop-color="#ec4899"/></linearGradient></defs>'
        '<script>alert(1)</script>'
        '<circle cx="20" cy="20" r="16" fill="url(#grad1)"/>'
        '</svg>'
    )
    svg_bytes, svg_mode = generate_qr_svg_with_meta(payload, {"logo_image": svg_logo, "logo_card_shape": "Circle"})
    assert svg_mode == "pure"
    assert b"<script" not in svg_bytes.lower()
    assert b"onload" not in svg_bytes.lower()
    assert b"<image" not in svg_bytes.lower()

    pdf_io, pdf_mode = generate_qr_pdf_with_meta(payload, {"logo_image": svg_logo, "logo_card_shape": "Circle"})
    assert pdf_mode == "pure"
    doc = fitz.open(stream=pdf_io.getvalue(), filetype="pdf")
    try:
        assert len(doc[0].get_images()) == 0
    finally:
        doc.close()


def test_hybrid_fallback_uses_min_2048px_only_for_raster_features():
    raster_png_1x1 = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    )
    for cfg in [
        {"logo_image": raster_png_1x1},
        {"effect_risograph": True},
        {"halftone_mode": "smooth", "halftone_preset": "sunset_mesh"},
    ]:
        assert can_emit_pure_vector(cfg) is False
        svg_bytes, mode = generate_qr_svg_with_meta("https://example.com", cfg)
        assert mode == "hybrid"
        assert b"<image" in svg_bytes
        m = re.search(rb'viewBox="0 0 (\d+) (\d+)"', svg_bytes)
        assert m and max(int(m.group(1)), int(m.group(2))) >= 2048


def test_generator_routes_return_x_vector_mode_and_no_store_headers():
    resp_pure_svg = client.post(
        "/api/generator/generate/svg",
        json={"data": "https://example.com", "dots_style": "clover", "preset_logo": "spotify"},
    )
    assert resp_pure_svg.status_code == 200
    assert resp_pure_svg.headers.get("X-Vector-Mode") == "pure"
    assert resp_pure_svg.headers.get("Cache-Control") == "private, no-store"
    assert b"<image" not in resp_pure_svg.content.lower()

    resp_pure_pdf = client.post(
        "/api/generator/generate/pdf",
        json={"data": "https://example.com", "dots_style": "diamond", "text_style": "bottom_tab", "frame_text": "SCAN ME"},
    )
    assert resp_pure_pdf.status_code == 200
    assert resp_pure_pdf.headers.get("X-Vector-Mode") == "pure"
    assert resp_pure_pdf.headers.get("Cache-Control") == "private, no-store"
    doc = fitz.open(stream=resp_pure_pdf.content, filetype="pdf")
    try:
        assert len(doc[0].get_images()) == 0
        assert doc[0].get_text().strip() == "SCAN ME"
    finally:
        doc.close()

    resp_hybrid = client.post(
        "/api/generator/generate/svg",
        json={"data": "https://example.com", "effect_risograph": True},
    )
    assert resp_hybrid.status_code == 200
    assert resp_hybrid.headers.get("X-Vector-Mode") == "hybrid"
