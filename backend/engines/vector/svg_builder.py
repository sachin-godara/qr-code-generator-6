"""
Unified Pure Vector SVG QR Builder (Track A — Zero Raster Fallback for All Vector Features).

Covers all 49 dot styles, 63 eye frames, 52 eyeballs, 6 gradients (gradientUnits="userSpaceOnUse"),
70 preset vector icons, sanitized uploaded SVGs (via svg_sanitizer.py), 32 layout frames, 57 text/commercial
frames (with omit_text mode for PyMuPDF TTF text overlay), vector logo cards, invert_colors,
bg_transparent, canvas_radius, canvas_border_width, stacked vector effect_shadow (zero <filter>),
halftone vector mosaics, and silhouettes.
"""

from __future__ import annotations

import base64
import math
import os
import re
import urllib.parse
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple
from xml.sax.saxutils import escape

from engines.core.utils import hex_to_rgb
from engines.frames.silhouette import SILHOUETTE_SPECS
from engines.halftone import build_qr_with_min_version, generate_halftone_mosaic_svg, resolve_effective_error_correction
from engines.logo.processor import PRESET_LOGO_BRAND_COLORS
from engines.vector.geometry import _circle_d, _fmt, _rgb_to_hex, _rounded_rect_d
from engines.vector.pil_svg_recorder import TextOverlaySpec
from engines.vector.svg_dots import build_dots_svg_path
from engines.vector.svg_eyes import (
    emit_eye_frame_svg,
    emit_eyeball_svg,
    resolve_auto_aligned_eye_style,
)
from engines.vector.svg_frames import compose_frames_vector
from engines.vector.svg_sanitizer import sanitize_svg_fragment
from qr_engine import sanitize_svg_color

_PRESET_LOGO_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "assets", "preset_logos")
)

_ACTIVE_HALFTONE_MODES = frozenset({
    "smooth",
    "mosaic",
    "variable_dots",
    "liquid_fluid",
    "glass_mosaic",
    "duotone_etch",
})


@dataclass
class VectorSvgResult:
    svg_bytes: bytes
    width_vb: float
    height_vb: float
    text_overlays: List[TextOverlaySpec] = field(default_factory=list)
    is_pure_vector: bool = True


def _is_svg_data_url(raw: Any) -> bool:
    if not isinstance(raw, str):
        return False
    return raw.strip().lower().startswith("data:image/svg+xml")


def _decode_svg_data_url(raw: str) -> bytes:
    """Decode `data:image/svg+xml` payload (base64 or URL-encoded UTF-8)."""
    s = raw.strip()
    if "," not in s:
        raise ValueError("Malformed SVG data URL")
    header, payload = s.split(",", 1)
    if ";base64" in header.lower():
        return base64.b64decode(payload)
    return urllib.parse.unquote_to_bytes(payload)


def _effective_halftone_mode(params: Dict[str, Any]) -> str:
    ht_mode = str(params.get("halftone_mode", "none") or "none").lower()
    ht_preset = str(params.get("halftone_preset", "none") or "none").lower()
    ht_mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    ht_logo_name = str(params.get("halftone_logo_name", "") or "").strip()
    ht_monogram_text = str(params.get("halftone_monogram_text", "") or "").strip()
    has_mask_art = (
        (ht_mask_type == "logo" and bool(ht_logo_name) and ht_logo_name.lower() != "none")
        or (ht_mask_type == "monogram" and bool(ht_monogram_text))
    )
    if ht_mode == "none" and (ht_preset != "none" or has_mask_art):
        return "smooth"
    return ht_mode


def _resolve_colors(params: Dict[str, Any]) -> Tuple[str, str, str, str, str, str]:
    fill_color = str(params.get("dots_color", "#000000") or "#000000")
    back_color = str(params.get("bg_color", "#ffffff") or "#ffffff")
    fill_color_end = str(params.get("dots_color_end") or fill_color)
    eye_col = str(params.get("eye_color") or fill_color)
    eyeball_col = str(params.get("eyeball_color") or eye_col)
    sil_color = str(params.get("silhouette_color") or "#2563eb")

    if params.get("invert_colors", False):
        orig_fill = fill_color
        fill_color, back_color = back_color, fill_color
        if fill_color_end == orig_fill or not params.get("dots_color_end"):
            fill_color_end = fill_color
        eye_col = fill_color if (eye_col == orig_fill or not params.get("eye_color")) else eye_col
        eyeball_col = eye_col if (
            eyeball_col == orig_fill or eyeball_col == eye_col or not params.get("eyeball_color")
        ) else eyeball_col
        if str(params.get("silhouette_color_mode", "match_dots")).lower() == "custom":
            if sil_color.lower() == orig_fill.lower():
                sil_color = fill_color

    return fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_color


def _scale_design_params_for_vector(target_p: Dict[str, Any], d_scale: float) -> None:
    target_p["scale_factor"] = d_scale
    target_p["_pre_scaled"] = True
    if abs(d_scale - 1.0) < 1e-6:
        return
    base_padding = target_p.get("frame_padding", 20)
    target_p["frame_padding"] = int(round(float(base_padding) * d_scale))
    base_radius = target_p.get("frame_radius", 15)
    target_p["frame_radius"] = max(0, int(round(float(base_radius) * d_scale)))
    base_border = target_p.get("frame_border", 10)
    target_p["frame_border"] = max(1, int(round(float(base_border) * d_scale))) if base_border > 0 else 0
    base_text_size = target_p.get("frame_text_size", 40)
    target_p["frame_text_size"] = max(4, int(round(float(base_text_size) * d_scale)))
    if "logo_card_padding" in target_p and isinstance(target_p["logo_card_padding"], (int, float)):
        target_p["logo_card_padding"] = int(round(float(target_p["logo_card_padding"]) * d_scale))
    if "canvas_border_width" in target_p and isinstance(target_p["canvas_border_width"], (int, float)) and target_p["canvas_border_width"] > 0:
        target_p["canvas_border_width"] = max(1, int(round(float(target_p["canvas_border_width"]) * d_scale)))
    if "canvas_radius" in target_p and isinstance(target_p["canvas_radius"], (int, float)) and target_p["canvas_radius"] > 0:
        target_p["canvas_radius"] = max(1, int(round(float(target_p["canvas_radius"]) * d_scale)))


def can_emit_pure_vector(params: Dict[str, Any]) -> bool:
    """Return True when the parameter set can be serialized as 100% vector SVG (0 raster images)."""
    if params.get("bg_image"):
        return False
    if bool(params.get("effect_risograph", False)):
        return False
    if str(params.get("effect_glow", "none") or "none").lower() != "none":
        return False

    # Uploaded raster logos require hybrid high-res raster export; SVG logos stay pure vector
    custom_or_uploaded = params.get("logo_image") or params.get("custom_logo")
    if custom_or_uploaded:
        if not _is_svg_data_url(custom_or_uploaded):
            return False

    ht_mode = _effective_halftone_mode(params)
    ht_preset = str(params.get("halftone_preset", "none") or "none").lower()
    ht_mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    ht_logo_name = str(params.get("halftone_logo_name", "") or "").strip()
    ht_monogram_text = str(params.get("halftone_monogram_text", "") or "").strip()
    has_mask_art = (
        ht_preset != "none"
        or (ht_mask_type == "logo" and bool(ht_logo_name) and ht_logo_name.lower() != "none")
        or (ht_mask_type == "monogram" and bool(ht_monogram_text))
    )

    if ht_mode != "none" or has_mask_art:
        # Pure vector halftone supports mosaic / glass_mosaic without frame/logo/shadow wrappers
        sil_style = str(params.get("silhouette_style", "none") or "none").lower()
        return (
            ht_mode in ("mosaic", "glass_mosaic")
            and has_mask_art
            and ht_mask_type != "upload"
            and sil_style == "none"
            and str(params.get("frame_style", "none") or "none") == "none"
            and str(params.get("text_style", "none") or "none") == "none"
            and str(params.get("preset_logo", "None") or "None") == "None"
            and not custom_or_uploaded
            and str(params.get("effect_shadow", "none") or "none") == "none"
            and int(params.get("canvas_border_width", 0) or 0) == 0
            and bool(params.get("link_eyes", True))
            and str(params.get("eye_frame_style", "square") or "square") in ("square", "rounded")
            and str(params.get("eyeball_style", "square") or "square") in ("square", "rounded", "circle")
        )

    return True


def _build_gradient_def(
    grad_id: str,
    gradient_type: str,
    x: float,
    y: float,
    w: float,
    h: float,
    start_hex: str,
    end_hex: str,
) -> Tuple[Optional[str], str]:
    """Return `(defs_element_or_None, fill_paint)` anchored to matrix bbox using userSpaceOnUse."""
    if gradient_type == "Solid Color" or start_hex.lower() == end_hex.lower():
        return None, start_hex

    if gradient_type in ("Vertical Gradient", "Linear Vertical"):
        g = (
            f'<linearGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'x1="{_fmt(x)}" y1="{_fmt(y)}" x2="{_fmt(x)}" y2="{_fmt(y + h)}">'
            f'<stop offset="0%" stop-color="{escape(start_hex)}"/>'
            f'<stop offset="100%" stop-color="{escape(end_hex)}"/></linearGradient>'
        )
        return g, f"url(#{grad_id})"

    if gradient_type in ("Horizontal Gradient", "Linear Horizontal"):
        g = (
            f'<linearGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'x1="{_fmt(x)}" y1="{_fmt(y)}" x2="{_fmt(x + w)}" y2="{_fmt(y)}">'
            f'<stop offset="0%" stop-color="{escape(start_hex)}"/>'
            f'<stop offset="100%" stop-color="{escape(end_hex)}"/></linearGradient>'
        )
        return g, f"url(#{grad_id})"

    if gradient_type in ("Radial Gradient", "Radial Center"):
        cx = x + w * 0.5
        cy = y + h * 0.5
        r = max(w, h) * 0.5
        g = (
            f'<radialGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'cx="{_fmt(cx)}" cy="{_fmt(cy)}" r="{_fmt(r)}">'
            f'<stop offset="0%" stop-color="{escape(start_hex)}"/>'
            f'<stop offset="100%" stop-color="{escape(end_hex)}"/></radialGradient>'
        )
        return g, f"url(#{grad_id})"

    if gradient_type in ("Diagonal (TL to BR)", "Diagonal Gradient"):
        g = (
            f'<linearGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'x1="{_fmt(x)}" y1="{_fmt(y)}" x2="{_fmt(x + w)}" y2="{_fmt(y + h)}">'
            f'<stop offset="0%" stop-color="{escape(start_hex)}"/>'
            f'<stop offset="100%" stop-color="{escape(end_hex)}"/></linearGradient>'
        )
        return g, f"url(#{grad_id})"

    if gradient_type == "Diagonal (TR to BL)":
        g = (
            f'<linearGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'x1="{_fmt(x + w)}" y1="{_fmt(y)}" x2="{_fmt(x)}" y2="{_fmt(y + h)}">'
            f'<stop offset="0%" stop-color="{escape(start_hex)}"/>'
            f'<stop offset="100%" stop-color="{escape(end_hex)}"/></linearGradient>'
        )
        return g, f"url(#{grad_id})"

    return None, start_hex


def _parse_shadow_rgb(effect_shadow: str, effect_shadow_color: str) -> Tuple[int, int, int]:
    s_color = str(effect_shadow_color or "").strip()
    if s_color.startswith("#"):
        clean_hex = s_color.lstrip("#")[:6]
        if len(clean_hex) == 6 and all(c in "0123456789abcdefABCDEF" for c in clean_hex):
            return hex_to_rgb("#" + clean_hex)
    elif s_color.lower().startswith("rgb"):
        try:
            parts = s_color.split("(")[1].split(")")[0].split(",")
            return (
                max(0, min(255, int(float(parts[0].strip())))),
                max(0, min(255, int(float(parts[1].strip())))),
                max(0, min(255, int(float(parts[2].strip())))),
            )
        except Exception:
            pass
    return (0, 102, 255) if effect_shadow == "neon" else (0, 0, 0)


def _emit_vector_shadow_rings(
    inner_w: float,
    inner_h: float,
    border_r: float,
    effect_shadow: str,
    effect_shadow_color: str,
    scale_ref_w: float,
) -> Tuple[List[str], float, float, float, float]:
    """
    Emulate Pillow Gaussian canvas drop shadow using pure concentric translucent
    rounded-rect vector rings (zero SVG <filter> tags so PyMuPDF stays 100% vector).
    Returns `(elements, full_w, full_h, inner_off_x, inner_off_y)`.
    """
    scale = scale_ref_w / 300.0
    raw_blur = (25.0 if effect_shadow == "soft" else (35.0 if effect_shadow == "elevated" else 30.0)) * scale
    blur_r = max(1, min(160, int(raw_blur)))
    raw_offset = (12.0 if effect_shadow == "elevated" else (6.0 if effect_shadow == "soft" else 0.0)) * scale
    offset_y = max(0, min(80, int(raw_offset)))
    margin = blur_r * 2
    full_w = float(inner_w + margin * 2)
    full_h = float(inner_h + margin * 2 + offset_y)

    s_rgb = _parse_shadow_rgb(effect_shadow, effect_shadow_color)
    s_hex = escape(_rgb_to_hex(s_rgb))
    base_alpha = (100 if effect_shadow == "soft" else (170 if effect_shadow == "elevated" else 220)) / 255.0

    rings = 12
    max_spread = float(blur_r) * 1.45
    step_alpha = (base_alpha * 0.65) / rings
    els: List[str] = []
    for k in range(rings - 1, -1, -1):
        t = k / float(max(1, rings - 1))
        spread = max_spread * (t ** 1.15)
        sx = margin - spread
        sy = margin + offset_y - spread
        sw = inner_w + spread * 2.0
        sh = inner_h + spread * 2.0
        sr = max(0.0, border_r + spread) if border_r > 0 else spread * 0.5
        # Gaussian falloff
        ring_alpha = min(0.45, step_alpha * (1.55 - t) * 1.25)
        rx_attr = f' rx="{_fmt(sr)}" ry="{_fmt(sr)}"' if sr > 0 else ""
        els.append(
            f'<rect x="{_fmt(sx)}" y="{_fmt(sy)}" width="{_fmt(sw)}" height="{_fmt(sh)}"'
            f'{rx_attr} fill="{s_hex}" fill-opacity="{ring_alpha:.4f}"/>'
        )
    return els, full_w, full_h, float(margin), float(margin)


def _load_logo_fragment(
    params: Dict[str, Any],
    fill_color: str,
) -> Optional[Tuple[Any, Optional[str]]]:
    """
    Returns `(SanitizedSvgFragment, secondary_fill_ignored)` for either uploaded SVG or preset SVG.
    """
    raw_uploaded = params.get("logo_image") or params.get("custom_logo")
    if raw_uploaded:
        if not _is_svg_data_url(raw_uploaded):
            return None
        raw_bytes = _decode_svg_data_url(raw_uploaded)
        frag = sanitize_svg_fragment(raw_bytes)
        return frag, None

    preset_name = str(params.get("preset_logo", "None") or "None")
    if preset_name != "None":
        safe_name = os.path.basename(preset_name).lower()
        svg_path = os.path.join(_PRESET_LOGO_DIR, f"{safe_name}.svg")
        if not os.path.exists(svg_path):
            return None
        with open(svg_path, "rb") as f:
            raw_bytes = f.read()
        brand_color = PRESET_LOGO_BRAND_COLORS.get(safe_name)
        explicit_color = params.get("preset_logo_color")
        chosen_color = sanitize_svg_color(explicit_color or brand_color or fill_color, fill_color)
        sec_to = chosen_color if (explicit_color and safe_name == "amazon") else None
        frag = sanitize_svg_fragment(
            raw_bytes,
            current_color=chosen_color,
            secondary_replace_from="#FF9900" if sec_to else None,
            secondary_replace_to=sec_to,
        )
        return frag, None

    return None


def _build_vector_logo_elements(
    qr_w: float,
    qr_h: float,
    params: Dict[str, Any],
    fill_color: str,
    back_color: str,
    defs_out: List[str],
) -> List[str]:
    loaded = _load_logo_fragment(params, fill_color)
    if loaded is None:
        return []
    frag, _ = loaded
    if frag.defs_markup:
        defs_out.append(frag.defs_markup)

    logo_size_ratio = float(params.get("logo_size_ratio", 0.18) or 0.18)
    logo_card_shape = str(params.get("logo_card_shape", "None") or "None")
    logo_card_padding = float(params.get("logo_card_padding", 10) or 0.0)
    logo_bg_color = str(params.get("logo_bg_color", "#ffffff") or "#ffffff")

    # Preset logos occupy roughly a square target box; uploaded SVGs preserve viewBox aspect ratio
    base_w = qr_w * logo_size_ratio
    scale = base_w / max(1e-3, frag.vb_w)
    draw_w = base_w
    draw_h = frag.vb_h * scale

    cx = qr_w * 0.5
    cy = qr_h * 0.5
    lx = cx - draw_w * 0.5
    ly = cy - draw_h * 0.5

    els: List[str] = []
    if logo_card_shape != "None":
        card_w = draw_w + logo_card_padding * 2.0
        card_h = draw_h + logo_card_padding * 2.0
        card_x = cx - card_w * 0.5
        card_y = cy - card_h * 0.5
        card_hex = escape(
            sanitize_svg_color(
                logo_bg_color if str(logo_bg_color).startswith("#") else back_color,
                back_color,
            )
        )
        if logo_card_shape == "Circle":
            els.append(
                f'<ellipse cx="{_fmt(cx)}" cy="{_fmt(cy)}" rx="{_fmt(card_w * 0.5)}" ry="{_fmt(card_h * 0.5)}" fill="{card_hex}"/>'
            )
        elif logo_card_shape == "Rounded Square":
            card_r = max(8.0, min(card_w, card_h) * 0.2)
            els.append(
                f'<rect x="{_fmt(card_x)}" y="{_fmt(card_y)}" width="{_fmt(card_w)}" height="{_fmt(card_h)}" '
                f'rx="{_fmt(card_r)}" ry="{_fmt(card_r)}" fill="{card_hex}"/>'
            )
        else:
            els.append(
                f'<rect x="{_fmt(card_x)}" y="{_fmt(card_y)}" width="{_fmt(card_w)}" height="{_fmt(card_h)}" fill="{card_hex}"/>'
            )

    els.append(
        f'<g transform="translate({_fmt(lx)},{_fmt(ly)}) scale({_fmt(scale)}) translate({_fmt(-frag.vb_x)},{_fmt(-frag.vb_y)})">'
        f'{frag.inner_markup}</g>'
    )
    return els


def _extract_svg_body_and_viewbox(svg_bytes: bytes) -> Tuple[float, float, str, str]:
    """Extract (vb_w, vb_h, defs_markup, inner_markup) from an internally generated SVG."""
    txt = svg_bytes.decode("utf-8")
    m_vb = re.search(r'viewBox="([^"]+)"', txt)
    vb_w, vb_h = 290.0, 290.0
    if m_vb:
        parts = m_vb.group(1).strip().split()
        if len(parts) == 4:
            vb_w = float(parts[2])
            vb_h = float(parts[3])
    # Strip outer <svg ...> and </svg>
    inner = re.sub(r'^[\s\S]*?<svg[^>]*>', '', txt, count=1)
    inner = re.sub(r'</svg>\s*$', '', inner)
    defs_blocks = re.findall(r'<defs>([\s\S]*?)</defs>', inner)
    inner_no_defs = re.sub(r'<defs>[\s\S]*?</defs>', '', inner)
    return vb_w, vb_h, "".join(defs_blocks), inner_no_defs.strip()


def build_vector_qr_svg(
    data: str,
    params: Dict[str, Any],
    *,
    omit_text: bool = False,
) -> VectorSvgResult:
    """
    Build a complete pure vector SVG QR document matching raster `_build_image` layout,
    styles, eyes, gradients, logos, layout/commercial frames, and canvas effects.
    When `omit_text=True`, <text> nodes are omitted (recorded in `text_overlays` for PyMuPDF TTF insertion).
    """
    p = dict(params or {})
    p["error_correction"] = resolve_effective_error_correction(p)
    ht_mode = _effective_halftone_mode(p)
    ht_preset = str(p.get("halftone_preset", "none") or "none").lower()
    ht_mask_type = str(p.get("halftone_mask_type", "preset") or "preset").lower()
    ht_logo_name = str(p.get("halftone_logo_name", "") or "").strip()
    ht_monogram_text = str(p.get("halftone_monogram_text", "") or "").strip()
    has_mask_art = (
        ht_preset != "none"
        or (ht_mask_type == "logo" and bool(ht_logo_name) and ht_logo_name.lower() != "none")
        or (ht_mask_type == "monogram" and bool(ht_monogram_text))
    )

    fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_color = _resolve_colors(p)
    raw_box_size = p.get("box_size") or 10
    if not isinstance(raw_box_size, (int, float)) or raw_box_size <= 0:
        raw_box_size = 10
    box_size = max(1, int(round(float(raw_box_size))))
    quiet_zone = int(p.get("quiet_zone", 4) if p.get("quiet_zone") is not None else 4)
    mod_scale = (float(box_size) / 10.0) * float(p.get("scale_factor", 1.0) or 1.0)
    _scale_design_params_for_vector(p, mod_scale)

    # Pure Vector Mosaic Halftone fast path
    if ht_mode in ("mosaic", "glass_mosaic") and has_mask_art and ht_mask_type != "upload":
        qr_vec = build_qr_with_min_version(
            data=data,
            error_correction=p.get("error_correction", "H"),
            box_size=box_size,
            quiet_zone=quiet_zone,
            min_version=int(p.get("halftone_min_version", 0) or 0),
        )
        svg_bytes = generate_halftone_mosaic_svg(
            modules=qr_vec.modules,
            box_size=box_size,
            quiet_zone=quiet_zone,
            fill_color=fill_color,
            back_color=back_color,
            bg_transparent=bool(p.get("bg_transparent", False)),
            halftone_preset=ht_preset,
            core_ratio=float(p.get("halftone_core_ratio", 0.38) or 0.38),
            pip_shape=str(p.get("halftone_pip_shape", "circle") or "circle"),
            adaptive=bool(p.get("halftone_adaptive", True)),
            protect_alignment=bool(p.get("halftone_protect_alignment", True)),
            mosaic_gap=float(p.get("halftone_mosaic_gap", 0.06) if p.get("halftone_mosaic_gap") is not None else 0.06),
            eye_color=eye_col,
            eyeball_color=eyeball_col,
            eye_frame_style=str(p.get("eye_frame_style", "square") or "square"),
            eyeball_style=str(p.get("eyeball_style", "square") or "square"),
            canvas_radius=int(p.get("canvas_radius", 0) or 0),
            halftone_mask_type=ht_mask_type,
            halftone_logo_name=ht_logo_name,
            halftone_monogram_text=ht_monogram_text,
            halftone_monogram_font=str(p.get("halftone_monogram_font", "Outfit (Modern)") or "Outfit (Modern)"),
            halftone_mask_style=str(p.get("halftone_mask_style", "soft_card") or "soft_card"),
            halftone_mask_color_mode=str(p.get("halftone_mask_color_mode", "brand") or "brand"),
            halftone_mask_color=str(p.get("halftone_mask_color", "#6366f1") or "#6366f1"),
            halftone_mode=ht_mode,
            emblem_clarity=str(p.get("halftone_emblem_clarity", "textured") or "textured"),
            bleed_quiet_zone=bool(p.get("halftone_bleed_quiet_zone") if p.get("halftone_bleed_quiet_zone") is not None else True),
            art_blur=float(p.get("halftone_art_blur", 0.0) or 0.0),
            art_contrast=float(p.get("halftone_art_contrast", 100.0) if p.get("halftone_art_contrast") is not None else 100.0),
            vignette=float(p.get("halftone_vignette", 0.0) or 0.0),
            halftone_mask_scale=float(p.get("halftone_mask_scale") if p.get("halftone_mask_scale") is not None else 1.0),
        )
        n = len(qr_vec.modules)
        total_px = float((n + 2 * quiet_zone) * box_size)
        return VectorSvgResult(svg_bytes=svg_bytes, width_vb=total_px, height_vb=total_px, text_overlays=[], is_pure_vector=True)

    qr_vec = build_qr_with_min_version(
        data=data,
        error_correction=p.get("error_correction", "H"),
        box_size=box_size,
        quiet_zone=quiet_zone,
        min_version=0,
    )
    modules = [list(row) for row in qr_vec.modules]
    n = len(modules)
    sil_style = str(p.get("silhouette_style", "none") or "none").lower()

    defs_list: List[str] = []
    bg_transparent = bool(p.get("bg_transparent", False))
    safe_bg = escape(sanitize_svg_color(back_color, "#ffffff"))
    safe_fg = escape(sanitize_svg_color(fill_color, "#000000"))

    if sil_style != "none" and sil_style in SILHOUETTE_SPECS:
        from engines.frames.silhouette_svg import generate_silhouette_svg

        sil_svg_bytes = generate_silhouette_svg(
            modules=modules,
            silhouette_style=sil_style,
            box_size=box_size,
            quiet_zone=quiet_zone,
            dot_style=str(p.get("dots_style", "square") or "square"),
            dots_color=fill_color,
            dots_color_end=fill_color_end,
            gradient_type=str(p.get("gradient_type", "Solid Color") or "Solid Color"),
            bg_color=back_color,
            bg_transparent=bg_transparent,
            eye_color=eye_col,
            eyeball_color=eyeball_col,
            eye_frame_style=str(p.get("eye_frame_style", "square") or "square"),
            eyeball_style=str(p.get("eyeball_style", "square") or "square"),
            link_eyes=bool(p.get("link_eyes", True)),
            eye_overrides=p,
            frame_color=str(p.get("frame_color", "#18181b") or "#18181b"),
            silhouette_color_mode=str(p.get("silhouette_color_mode", "match_dots") or "match_dots"),
            silhouette_color=sil_color,
            silhouette_outline=bool(p.get("silhouette_outline", True)),
            silhouette_density=float(p.get("silhouette_density", 0.48) or 0.48),
            silhouette_surface=str(p.get("silhouette_surface", "clean") or "clean"),
            silhouette_faux_scale=str(p.get("silhouette_faux_scale", "auto") or "auto"),
            silhouette_outline_weight=str(p.get("silhouette_outline_weight", "medium") or "medium"),
        )
        base_w, base_h, sil_defs, base_inner_markup = _extract_svg_body_and_viewbox(sil_svg_bytes)
        if sil_defs:
            defs_list.append(sil_defs)
        sil_active = True
        qr_off_x_in_base = 0.0
        qr_off_y_in_base = 0.0
        core_w = base_w
        core_h = base_h
    else:
        sil_active = False
        qr_total_px = float((n + 2 * quiet_zone) * box_size)
        core_w = qr_total_px
        core_h = qr_total_px
        s = float(box_size)
        ox = float(quiet_zone) * s
        oy = float(quiet_zone) * s

        has_logo = bool(p.get("logo_image") or p.get("custom_logo") or str(p.get("preset_logo", "None") or "None") != "None")
        logo_size_ratio = float(p.get("logo_size_ratio", 0.18) or 0.18)
        logo_clear_size = 0.5 if p.get("logo_clear_size") is None else float(p.get("logo_clear_size"))

        # Clear modules under logo identically to qr_engine.py
        if has_logo and logo_clear_size >= 0:
            cx_m = (n - 1) / 2.0
            cy_m = (n - 1) / 2.0
            logo_mod_w = (n + 2 * quiet_zone) * logo_size_ratio
            clear_r = (logo_mod_w / 2.0) + logo_clear_size
            clear_r_sq = clear_r * clear_r
            for r_idx in range(n):
                dy = r_idx - cy_m
                dy_sq = dy * dy
                for c_idx in range(n):
                    dx = c_idx - cx_m
                    if dx * dx + dy_sq < clear_r_sq:
                        if not (c_idx < 8 and r_idx < 8) and not (c_idx > n - 9 and r_idx < 8) and not (c_idx < 8 and r_idx > n - 9):
                            modules[r_idx][c_idx] = False

        # Skip 7x7 finder corners from data dots so styled eyes sit over clean space
        clear_mask = [[False] * n for _ in range(n)]
        for r_idx in range(n):
            for c_idx in range(n):
                if (r_idx < 7 and c_idx < 7) or (r_idx < 7 and c_idx >= n - 7) or (r_idx >= n - 7 and c_idx < 7):
                    clear_mask[r_idx][c_idx] = True

        # Resolve gradient paint
        gradient_type = str(p.get("gradient_type", "Solid Color") or "Solid Color")
        if gradient_type == "Solid Color" or not fill_color_end or fill_color_end == fill_color:
            safe_fg_end = safe_fg
        elif fill_color_end == "#000000" and fill_color.lower() in ("#ffffff", "#fff"):
            safe_fg_end = safe_fg
        else:
            safe_fg_end = escape(sanitize_svg_color(fill_color_end, safe_fg))

        grad_def, fg_paint = _build_gradient_def(
            "qr_fg_grad", gradient_type, ox, oy, float(n * s), float(n * s), safe_fg, safe_fg_end
        )
        if grad_def:
            defs_list.append(grad_def)

        core_parts: List[str] = []
        if not bg_transparent:
            core_parts.append(f'<rect x="0" y="0" width="{_fmt(qr_total_px)}" height="{_fmt(qr_total_px)}" fill="{safe_bg}"/>')

        # Dots
        dot_style = str(p.get("dots_style", "square") or "square")
        dots_d, extra_layers = build_dots_svg_path(modules, dot_style, s, ox, oy, clear_mask=clear_mask)
        if dots_d:
            core_parts.append(f'<path d="{dots_d}" fill="{fg_paint}" fill-rule="nonzero"/>')
        for layer in extra_layers:
            core_parts.append(layer.replace("__QR_FG_PAINT__", safe_fg))

        # Finder eyes (TL, TR, BL)
        def_eye_hex = escape(sanitize_svg_color(eye_col, safe_fg))
        def_ball_hex = escape(sanitize_svg_color(eyeball_col or eye_col, def_eye_hex))
        bg_rgb = hex_to_rgb(back_color) if back_color.startswith("#") else (255, 255, 255)
        fg_rgb = hex_to_rgb(fill_color) if fill_color.startswith("#") else (0, 0, 0)
        bg_lum = bg_rgb[0] * 0.299 + bg_rgb[1] * 0.587 + bg_rgb[2] * 0.114
        if (def_eye_hex.lower() == safe_bg.lower()) or (eye_col == "#000000" and fg_rgb != (0, 0, 0) and bg_lum < 128):
            def_eye_hex = safe_fg
        if (def_ball_hex.lower() == safe_bg.lower()) or (eyeball_col == "#000000" and fg_rgb != (0, 0, 0) and bg_lum < 128):
            def_ball_hex = def_eye_hex

        link_eyes = bool(p.get("link_eyes", True))
        auto_align = bool(p.get("auto_align_eyes", True))
        ef_global = str(p.get("eye_frame_style", "square") or "square")
        eb_global = str(p.get("eyeball_style", "square") or "square")

        corners = [
            ("tl", ox, oy),
            ("tr", ox + (n - 7) * s, oy),
            ("bl", ox, oy + (n - 7) * s),
        ]
        for corner, ex, ey in corners:
            ef = ef_global
            eb = eb_global
            ec = def_eye_hex
            bc = def_ball_hex
            if not link_eyes:
                ef = str(p.get(f"eye_frame_style_{corner}") or ef)
                eb = str(p.get(f"eyeball_style_{corner}") or eb)
                ec_raw = p.get(f"eye_color_{corner}")
                if ec_raw:
                    ec = escape(sanitize_svg_color(ec_raw, def_eye_hex))
                bc_raw = p.get(f"eyeball_color_{corner}")
                if bc_raw:
                    bc = escape(sanitize_svg_color(bc_raw, ec))

            ef_resolved = resolve_auto_aligned_eye_style(ef, corner, auto_align)
            eb_resolved = resolve_auto_aligned_eye_style(eb, corner, auto_align)
            render_corner = corner if auto_align else "tl"
            core_parts.append(emit_eye_frame_svg(ex, ey, s, ef_resolved, ec, corner=render_corner))
            core_parts.append(emit_eyeball_svg(ex + 2.0 * s, ey + 2.0 * s, s, eb_resolved, bc))

        # Vector Center Logo (preset SVG or sanitized uploaded SVG)
        if has_logo:
            core_parts.extend(_build_vector_logo_elements(qr_total_px, qr_total_px, p, fill_color, back_color, defs_list))

        base_inner_markup = "".join(core_parts)
        base_w = qr_total_px
        base_h = qr_total_px
        qr_off_x_in_base = 0.0
        qr_off_y_in_base = 0.0

    # Compose Layout + Commercial / Text Frames when silhouette is inactive (or text_style active)
    text_overlays: List[TextOverlaySpec] = []
    if not sil_active or str(p.get("text_style", "none") or "none").lower() != "none":
        bg_rgba = hex_to_rgb(back_color) + (255,) if back_color.startswith("#") else (255, 255, 255, 255)
        frame_layer = compose_frames_vector(
            int(round(base_w)),
            int(round(base_h)),
            p,
            bg_rgba=bg_rgba,
            omit_text=omit_text,
        )
        if frame_layer is not None:
            if frame_layer.defs_markup:
                defs_list.append(frame_layer.defs_markup)
            core_group = f'<g transform="translate({_fmt(frame_layer.qr_off_x)},{_fmt(frame_layer.qr_off_y)})">{base_inner_markup}</g>'
            base_inner_markup = frame_layer.before_qr_markup + core_group + frame_layer.after_qr_markup
            base_w = float(frame_layer.width)
            base_h = float(frame_layer.height)
            text_overlays = list(frame_layer.text_overlays)

    # Apply Vector Canvas Effects (border, rounded corners clip, stacked vector drop shadow — zero <filter>)
    canvas_radius = float(p.get("canvas_radius", 0) or 0)
    canvas_border_width = int(p.get("canvas_border_width", 0) or 0)
    canvas_border_color = str(p.get("canvas_border_color", "#000000") or "#000000")
    canvas_border_radius = float(p.get("canvas_border_radius", 16) or 16)
    effect_shadow = str(p.get("effect_shadow", "none") or "none").lower()
    effect_shadow_color = str(p.get("effect_shadow_color", "rgba(0,0,0,0.15)") or "rgba(0,0,0,0.15)")

    if bg_transparent:
        effect_shadow = "none"
    if sil_active and canvas_border_width <= 0:
        effect_shadow = "none"
        if bg_transparent:
            canvas_radius = 0.0

    has_effects = not (canvas_radius <= 0 and canvas_border_width <= 0 and effect_shadow == "none")
    if has_effects:
        b_width = float(max(0, canvas_border_width))
        inner_w = base_w + b_width * 2.0
        inner_h = base_h + b_width * 2.0

        active_radius = canvas_radius if ("canvas_radius" in params and params.get("canvas_radius") is not None) else canvas_border_radius
        if p.get("_pre_scaled", False):
            border_r = float(int(round(active_radius)) if b_width > 0 else int(round(canvas_radius)))
        elif b_width > 0:
            border_r = float(int(active_radius * (base_w / 300.0)))
        else:
            border_r = float(int(canvas_radius * (base_w / 300.0)))

        has_any_frame = (
            sil_active
            or (str(p.get("frame_style", "none") or "none").lower() != "none")
            or (str(p.get("text_style", "none") or "none").lower() != "none")
        )
        if not has_any_frame:
            max_safe_unframed_r = b_width + int(quiet_zone * box_size * 3.4142)
            border_r = min(border_r, float(max_safe_unframed_r))

        border_r = max(0.0, min(border_r, min(inner_w, inner_h) * 0.5))
        inner_r = max(0.0, border_r - b_width)

        # Clip inner base content when rounded
        clipped_base = base_inner_markup
        if b_width > 0 and inner_r > 0:
            cid_in = "qr_canvas_inner_clip"
            d_in = _rounded_rect_d(0.0, 0.0, base_w, base_h, inner_r, inner_r, inner_r, inner_r)
            defs_list.append(f'<clipPath id="{cid_in}"><path d="{d_in}"/></clipPath>')
            clipped_base = f'<g clip-path="url(#{cid_in})">{base_inner_markup}</g>'

        inner_parts: List[str] = []
        if b_width > 0:
            b_hex = escape(sanitize_svg_color(canvas_border_color, "#000000"))
            rx_b = f' rx="{_fmt(border_r)}" ry="{_fmt(border_r)}"' if border_r > 0 else ""
            inner_parts.append(
                f'<rect x="0" y="0" width="{_fmt(inner_w)}" height="{_fmt(inner_h)}"{rx_b} fill="{b_hex}"/>'
            )
            inner_parts.append(f'<g transform="translate({_fmt(b_width)},{_fmt(b_width)})">{clipped_base}</g>')
            # Shift overlay text coords by border width
            for tx in text_overlays:
                tx.center_x_vb += b_width
                tx.mid_y_vb += b_width
                tx.baseline_y_vb += b_width
        else:
            inner_parts.append(clipped_base)

        inner_markup = "".join(inner_parts)
        if border_r > 0:
            cid_out = "qr_canvas_outer_clip"
            d_out = _rounded_rect_d(0.0, 0.0, inner_w, inner_h, border_r, border_r, border_r, border_r)
            defs_list.append(f'<clipPath id="{cid_out}"><path d="{d_out}"/></clipPath>')
            inner_markup = f'<g clip-path="url(#{cid_out})">{inner_markup}</g>'

        if effect_shadow != "none":
            shadow_els, full_w, full_h, sh_ox, sh_oy = _emit_vector_shadow_rings(
                inner_w, inner_h, border_r, effect_shadow, effect_shadow_color, base_w
            )
            base_inner_markup = "".join(shadow_els) + f'<g transform="translate({_fmt(sh_ox)},{_fmt(sh_oy)})">{inner_markup}</g>'
            base_w = full_w
            base_h = full_h
            for tx in text_overlays:
                tx.center_x_vb += sh_ox
                tx.mid_y_vb += sh_oy
                tx.baseline_y_vb += sh_oy
        else:
            base_inner_markup = inner_markup
            base_w = inner_w
            base_h = inner_h

    vb_w_str = _fmt(base_w) if abs(base_w - round(base_w)) > 1e-4 else str(int(round(base_w)))
    vb_h_str = _fmt(base_h) if abs(base_h - round(base_h)) > 1e-4 else str(int(round(base_h)))

    svg_parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vb_w_str} {vb_h_str}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">'
    ]
    if defs_list:
        svg_parts.append("  <defs>")
        svg_parts.extend(f"    {d}" for d in defs_list)
        svg_parts.append("  </defs>")
    svg_parts.append(f"  {base_inner_markup}")
    svg_parts.append("</svg>")

    return VectorSvgResult(
        svg_bytes="\n".join(svg_parts).encode("utf-8"),
        width_vb=float(base_w),
        height_vb=float(base_h),
        text_overlays=text_overlays,
        is_pure_vector=True,
    )
