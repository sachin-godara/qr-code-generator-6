"""
PyMuPDF (fitz) Pure Vector PDF Renderer.

Converts `omit_text=True` pure vector SVGs into native print-ready PDF paths (`0` embedded
raster images) with explicit physical `pt` dimensions matching the SVG viewBox, then
embeds exact TTF fonts from `assets/fonts/` centered horizontally via `font.text_length(...)`
and positioned vertically using Pillow's recorded baseline coordinates.
"""

from __future__ import annotations

import io
import os
import re
from typing import Dict, List

import pymupdf as fitz

from engines.vector.pil_svg_recorder import TextOverlaySpec

_FONTS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "assets", "fonts")
)
_DEFAULT_FONT_FILE = os.path.join(_FONTS_DIR, "Outfit-Bold.ttf")


def _resolve_font_path(font_name_or_path: str) -> str:
    if font_name_or_path:
        if os.path.isfile(font_name_or_path):
            return font_name_or_path
        base = os.path.basename(font_name_or_path)
        cand = os.path.join(_FONTS_DIR, base)
        if os.path.isfile(cand):
            return cand
    return _DEFAULT_FONT_FILE


def _prepare_svg_for_pdf(svg_bytes: bytes, pt_w: float, pt_h: float) -> bytes:
    """
    Set explicit `width="{pt_w:.4f}pt" height="{pt_h:.4f}pt"` on root `<svg>` matching its viewBox,
    and defensively strip any residual `<text>...</text>` nodes so MuPDF never emits fallback Times text.
    """
    svg_str = svg_bytes.decode("utf-8")
    svg_str = re.sub(r"<text\b[^>]*>[\s\S]*?</text>", "", svg_str, flags=re.IGNORECASE)

    def _rewrite_root(match: re.Match) -> str:
        tag = match.group(0)
        tag = re.sub(r'\s+width="[^"]*"', "", tag)
        tag = re.sub(r'\s+height="[^"]*"', "", tag)
        tag = re.sub(r'\s+style="[^"]*"', "", tag)
        return tag[:-1] + f' width="{pt_w:.4f}pt" height="{pt_h:.4f}pt">'

    svg_str = re.sub(r"<svg\b[^>]*>", _rewrite_root, svg_str, count=1)
    return svg_str.encode("utf-8")


def render_vector_svg_to_pdf(
    svg_bytes_omit_text: bytes,
    text_overlays: List[TextOverlaySpec],
    vb_w: float,
    vb_h: float,
    dpi: float = 300.0,
) -> io.BytesIO:
    """
    Convert a vector SVG stream (with `<text>` omitted) into a single-page pure vector PDF
    and composite crisp embedded TTF text overlays.
    """
    vb_w = max(1.0, float(vb_w))
    vb_h = max(1.0, float(vb_h))
    scale = 72.0 / float(dpi)
    pt_w = vb_w * scale
    pt_h = vb_h * scale

    pdf_ready_svg = _prepare_svg_for_pdf(svg_bytes_omit_text, pt_w, pt_h)

    svg_doc = fitz.open(stream=pdf_ready_svg, filetype="svg")
    try:
        pdf_bytes = svg_doc.convert_to_pdf()
    finally:
        svg_doc.close()

    pdf_doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    try:
        if text_overlays and len(pdf_doc) > 0:
            page = pdf_doc[0]
            loaded_fonts: Dict[str, fitz.Font] = {}
            font_aliases: Dict[str, str] = {}

            for idx, ov in enumerate(text_overlays):
                if not ov.text:
                    continue
                fpath = _resolve_font_path(ov.font_name)
                if fpath not in loaded_fonts:
                    alias = f"qr_f_{idx}"
                    loaded_fonts[fpath] = fitz.Font(fontfile=fpath)
                    font_aliases[fpath] = alias
                    page.insert_font(fontname=alias, fontfile=fpath)

                font_obj = loaded_fonts[fpath]
                alias = font_aliases[fpath]
                fs_pt = max(1.0, float(ov.font_size_vb) * scale)
                tw_pt = float(font_obj.text_length(ov.text, fontsize=fs_pt))

                cx_pt = float(ov.center_x_vb) * scale
                baseline_pt = float(ov.baseline_y_vb) * scale
                mid_pt = float(ov.mid_y_vb) * scale
                x_pt = cx_pt - tw_pt * 0.5
                y_pt = baseline_pt

                morph = None
                if abs(ov.angle_deg) > 1e-3:
                    morph = (fitz.Point(cx_pt, mid_pt), fitz.Matrix(-float(ov.angle_deg)))

                page.insert_text(
                    fitz.Point(x_pt, y_pt),
                    ov.text,
                    fontsize=fs_pt,
                    fontname=alias,
                    color=ov.color_rgb_01,
                    fill_opacity=max(0.0, min(1.0, float(ov.alpha))),
                    morph=morph,
                )

        out = io.BytesIO()
        pdf_doc.save(out, garbage=4, deflate=True)
        out.seek(0)
        return out
    finally:
        pdf_doc.close()
