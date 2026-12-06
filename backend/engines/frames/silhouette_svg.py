"""
Pure Vector SVG Emitter for Silhouette Camouflage ("Shape-Morph") QR Codes.

Outputs compact, resolution-independent SVG markup using <path>, <clipPath>,
<linearGradient>/<radialGradient>, and sanitized hex colors matching the
raster PIL & Canvas 2D engines 1:1.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional, Sequence, Tuple
from xml.sax.saxutils import escape

import numpy as np

from engines.core.utils import hex_to_rgb
from engines.frames.silhouette import (
    SILHOUETTE_SPECS,
    _OVERFLOW_DOT_STYLES,
    _OUTLINE_WEIGHT_MULT,
    _blend_rgb,
    _cell_hash,
    _derive_floral_palette,
    _ellipse_bezier_cmds,
    _flatten_contour_cmds,
    _inset_inside_contours_mask,
    _resolve_faux_step,
    _resolve_palette,
    _resolve_role_rgba,
)
from qr_engine import sanitize_svg_color

VECTOR_SILHOUETTE_DOT_STYLES = frozenset({
    "square",
    "gapped",
    "circle",
    "rounded",
    "diamond",
    "hexagon",
    "octagon",
    "squircle",
    "plus",
    "rounded_plus",
    "vertical_bars",
    "horizontal_bars",
    "star",
    "heart",
    "sheared",
    "minimal_dots",
})

VECTOR_SILHOUETTE_EYE_FRAMES = frozenset({
    "square",
    "rounded",
    "octagon",
    "circle",
    "squircle",
    "diamond",
    "hexagon",
    "corner_brackets",
    "double_ring",
    "dotted_circle",
    "leaf",
    "leaf_opposite",
    "shield",
    "shield_opposite",
    "droplet",
    "droplet_tl",
    "droplet_tr",
    "droplet_bl",
    "droplet_br",
    "left_rounded",
    "right_rounded",
    "solid_square_circle_cut",
})

VECTOR_SILHOUETTE_EYEBALLS = frozenset({
    "square",
    "rounded",
    "circle",
    "diamond",
    "hexagon",
    "octagon",
    "squircle",
    "notched_ring",
    "target_bullseye",
    "corner_brackets",
    "plus",
    "rhombus",
    "heart",
    "leaf",
    "leaf_opposite",
    "shield",
    "shield_opposite",
    "droplet",
    "droplet_tl",
    "droplet_tr",
    "droplet_bl",
    "droplet_br",
    "left_rounded",
    "right_rounded",
})


def can_emit_vector_silhouette(params: Dict[str, Any]) -> bool:
    """Return True if params can be exported as pure vector SVG without raster fallback."""
    sil_style = str(params.get("silhouette_style", "none") or "none").strip().lower()
    if sil_style == "none" or sil_style not in SILHOUETTE_SPECS:
        return False
    if str(params.get("halftone_mode", "none") or "none").lower() != "none":
        return False
    if str(params.get("halftone_preset", "none") or "none").lower() != "none":
        return False
    mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    if mask_type == "logo" and str(params.get("halftone_logo_name", "") or "").strip() not in ("", "None"):
        return False
    if mask_type == "monogram" and str(params.get("halftone_monogram_text", "") or "").strip():
        return False
    if str(params.get("frame_style", "none") or "none") != "none":
        return False
    if str(params.get("text_style", "none") or "none") != "none":
        return False
    if str(params.get("preset_logo", "None") or "None") != "None":
        return False
    if params.get("logo_image") or params.get("custom_logo") or params.get("bg_image"):
        return False
    if bool(params.get("effect_risograph", False)):
        return False
    if str(params.get("effect_shadow", "none") or "none") != "none":
        return False
    if int(params.get("canvas_border_width", 0) or 0) > 0:
        return False

    dot_style = str(params.get("dots_style", "square") or "square")
    if dot_style not in VECTOR_SILHOUETTE_DOT_STYLES:
        return False

    ef_default = str(params.get("eye_frame_style", "square") or "square")
    eb_default = str(params.get("eyeball_style", "square") or "square")
    if ef_default not in VECTOR_SILHOUETTE_EYE_FRAMES or eb_default not in VECTOR_SILHOUETTE_EYEBALLS:
        return False

    if not params.get("link_eyes", True):
        for corner in ("tl", "tr", "bl"):
            ef_c = params.get(f"eye_frame_style_{corner}") or ef_default
            eb_c = params.get(f"eyeball_style_{corner}") or eb_default
            if ef_c not in VECTOR_SILHOUETTE_EYE_FRAMES or eb_c not in VECTOR_SILHOUETTE_EYEBALLS:
                return False

    return True


def _fmt(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".") or "0"


def _rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"


def _cmds_to_svg_d(
    cmds: Sequence[Tuple[Any, ...]],
    scale: float,
    off_x: float = 0.0,
    off_y: float = 0.0,
) -> str:
    tokens: List[str] = []
    for cmd in cmds:
        op = cmd[0]
        if op == "M":
            tokens.append(f"M{_fmt(off_x + cmd[1] * scale)},{_fmt(off_y + cmd[2] * scale)}")
        elif op == "L":
            tokens.append(f"L{_fmt(off_x + cmd[1] * scale)},{_fmt(off_y + cmd[2] * scale)}")
        elif op == "C":
            tokens.append(
                f"C{_fmt(off_x + cmd[1] * scale)},{_fmt(off_y + cmd[2] * scale)} "
                f"{_fmt(off_x + cmd[3] * scale)},{_fmt(off_y + cmd[4] * scale)} "
                f"{_fmt(off_x + cmd[5] * scale)},{_fmt(off_y + cmd[6] * scale)}"
            )
        elif op == "Z":
            tokens.append("Z")
    return " ".join(tokens)


def _rect_d(x: float, y: float, w: float, h: float) -> str:
    return f"M{_fmt(x)},{_fmt(y)}h{_fmt(w)}v{_fmt(h)}h{_fmt(-w)}Z"


def _rounded_rect_d(
    x: float, y: float, w: float, h: float,
    r_tl: float, r_tr: float, r_br: float, r_bl: float,
    reverse: bool = False,
) -> str:
    max_r = min(w, h) * 0.5
    rtl = max(0.0, min(max_r, r_tl))
    rtr = max(0.0, min(max_r, r_tr))
    rbr = max(0.0, min(max_r, r_br))
    rbl = max(0.0, min(max_r, r_bl))
    k = 0.5522847498
    x2, y2 = x + w, y + h

    if not reverse:
        pts: List[str] = [f"M{_fmt(x + rtl)},{_fmt(y)}"]
        pts.append(f"L{_fmt(x2 - rtr)},{_fmt(y)}")
        if rtr > 0:
            c = rtr * k
            pts.append(f"C{_fmt(x2 - rtr + c)},{_fmt(y)} {_fmt(x2)},{_fmt(y + rtr - c)} {_fmt(x2)},{_fmt(y + rtr)}")
        pts.append(f"L{_fmt(x2)},{_fmt(y2 - rbr)}")
        if rbr > 0:
            c = rbr * k
            pts.append(f"C{_fmt(x2)},{_fmt(y2 - rbr + c)} {_fmt(x2 - rbr + c)},{_fmt(y2)} {_fmt(x2 - rbr)},{_fmt(y2)}")
        pts.append(f"L{_fmt(x + rbl)},{_fmt(y2)}")
        if rbl > 0:
            c = rbl * k
            pts.append(f"C{_fmt(x + rbl - c)},{_fmt(y2)} {_fmt(x)},{_fmt(y2 - rbl + c)} {_fmt(x)},{_fmt(y2 - rbl)}")
        pts.append(f"L{_fmt(x)},{_fmt(y + rtl)}")
        if rtl > 0:
            c = rtl * k
            pts.append(f"C{_fmt(x)},{_fmt(y + rtl - c)} {_fmt(x + rtl - c)},{_fmt(y)} {_fmt(x + rtl)},{_fmt(y)}")
        pts.append("Z")
        return " ".join(pts)

    # Counter-clockwise path for evenodd hole cutouts
    pts = [f"M{_fmt(x + rtl)},{_fmt(y)}"]
    if rtl > 0:
        c = rtl * k
        pts.append(f"C{_fmt(x + rtl - c)},{_fmt(y)} {_fmt(x)},{_fmt(y + rtl - c)} {_fmt(x)},{_fmt(y + rtl)}")
    pts.append(f"L{_fmt(x)},{_fmt(y2 - rbl)}")
    if rbl > 0:
        c = rbl * k
        pts.append(f"C{_fmt(x)},{_fmt(y2 - rbl + c)} {_fmt(x + rbl - c)},{_fmt(y2)} {_fmt(x + rbl)},{_fmt(y2)}")
    pts.append(f"L{_fmt(x2 - rbr)},{_fmt(y2)}")
    if rbr > 0:
        c = rbr * k
        pts.append(f"C{_fmt(x2 - rbr + c)},{_fmt(y2)} {_fmt(x2)},{_fmt(y2 - rbr + c)} {_fmt(x2)},{_fmt(y2 - rbr)}")
    pts.append(f"L{_fmt(x2)},{_fmt(y + rtr)}")
    if rtr > 0:
        c = rtr * k
        pts.append(f"C{_fmt(x2)},{_fmt(y + rtr - c)} {_fmt(x2 - rtr + c)},{_fmt(y)} {_fmt(x2 - rtr)},{_fmt(y)}")
    pts.append("Z")
    return " ".join(pts)


def _circle_d(cx: float, cy: float, r: float, reverse: bool = False) -> str:
    sweep = "0" if reverse else "1"
    return (
        f"M{_fmt(cx + r)},{_fmt(cy)}"
        f"A{_fmt(r)},{_fmt(r)} 0 1 {sweep} {_fmt(cx - r)},{_fmt(cy)}"
        f"A{_fmt(r)},{_fmt(r)} 0 1 {sweep} {_fmt(cx + r)},{_fmt(cy)}Z"
    )


def _poly_d(pts: Sequence[Tuple[float, float]]) -> str:
    if not pts:
        return ""
    head = f"M{_fmt(pts[0][0])},{_fmt(pts[0][1])}"
    rest = "".join(f"L{_fmt(px)},{_fmt(py)}" for px, py in pts[1:])
    return head + rest + "Z"


def _dot_cell_d(
    dot_style: str,
    x: float,
    y: float,
    s: float,
    n_up: bool,
    n_dn: bool,
    n_lf: bool,
    n_rt: bool,
) -> str:
    if dot_style == "square":
        return _rect_d(x, y, s, s)
    if dot_style == "gapped":
        pad = s * 0.10
        return _rect_d(x + pad, y + pad, s - 2 * pad, s - 2 * pad)
    if dot_style == "circle":
        r = s * 0.5
        return _circle_d(x + r, y + r, r)
    if dot_style == "minimal_dots":
        r = s * 0.25
        return _circle_d(x + s * 0.5, y + s * 0.5, r)
    if dot_style == "rounded":
        r = s * 0.5
        return _rounded_rect_d(
            x, y, s, s,
            r if (not n_lf and not n_up) else 0.0,
            r if (not n_up and not n_rt) else 0.0,
            r if (not n_rt and not n_dn) else 0.0,
            r if (not n_dn and not n_lf) else 0.0,
        )
    if dot_style == "diamond":
        h = s * 0.5
        return _poly_d([(x + h, y), (x + s, y + h), (x + h, y + s), (x, y + h)])
    if dot_style == "hexagon":
        cx, cy = x + s * 0.5, y + s * 0.5
        r = s * 0.5
        hh = r * math.sqrt(3.0) * 0.5
        return _poly_d([
            (cx - r * 0.5, cy - hh), (cx + r * 0.5, cy - hh),
            (x + s, cy), (cx + r * 0.5, cy + hh),
            (cx - r * 0.5, cy + hh), (x, cy),
        ])
    if dot_style == "octagon":
        d = s * 0.25
        return _poly_d([
            (x + d, y), (x + s - d, y), (x + s, y + d), (x + s, y + s - d),
            (x + s - d, y + s), (x + d, y + s), (x, y + s - d), (x, y + d),
        ])
    if dot_style == "squircle":
        r = s * 0.34
        return _rounded_rect_d(x + s * 0.04, y + s * 0.04, s * 0.92, s * 0.92, r, r, r, r)
    if dot_style == "plus":
        w = s / 3.0
        return (
            _rect_d(x, y + w, s, s - 2 * w)
            + " "
            + _rect_d(x + w, y, s - 2 * w, s)
        )
    if dot_style == "rounded_plus":
        w = s / 3.0
        r = w * 0.5
        return (
            _rounded_rect_d(x, y + w, s, s - 2 * w, r, r, r, r)
            + " "
            + _rounded_rect_d(x + w, y, s - 2 * w, s, r, r, r, r)
        )
    if dot_style == "vertical_bars":
        pad = s * 0.1
        return _rect_d(x + pad, y, s - 2 * pad, s)
    if dot_style == "horizontal_bars":
        pad = s * 0.1
        return _rect_d(x, y + pad, s, s - 2 * pad)
    if dot_style == "star":
        cx, cy = x + s * 0.5, y + s * 0.5
        r, ri = s * 0.5, s * 0.2
        return _poly_d([
            (cx, cy - r), (cx + ri, cy - ri), (cx + r, cy), (cx + ri, cy + ri),
            (cx, cy + r), (cx - ri, cy + ri), (cx - r, cy), (cx - ri, cy - ri),
        ])
    if dot_style == "heart":
        hr = s * 0.25
        top_y = y + s * 0.125
        return (
            _circle_d(x + s * 0.5 - hr, top_y + hr, hr)
            + " "
            + _circle_d(x + s * 0.5 + hr, top_y + hr, hr)
            + " "
            + _poly_d([(x, top_y + hr), (x + s, top_y + hr), (x + s * 0.5, y + s * 0.875)])
        )
    if dot_style == "sheared":
        off = s * 0.2
        return _poly_d([(x + off, y), (x + s, y), (x + s - off, y + s), (x, y + s)])
    return _rect_d(x, y, s, s)


def _svg_gradient_def(
    grad_id: str,
    grad_type: str,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    c_start: str,
    c_end: str,
) -> Optional[str]:
    if grad_type == "Solid Color" or c_start.lower() == c_end.lower():
        return None
    sc = escape(sanitize_svg_color(c_start, "#000000"))
    ec = escape(sanitize_svg_color(c_end, "#000000"))

    if grad_type in ("Radial Gradient", "Radial Center"):
        cx = (x0 + x1) * 0.5
        cy = (y0 + y1) * 0.5
        rad = math.hypot(x1 - x0, y1 - y0) * 0.5
        return (
            f'<radialGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
            f'cx="{_fmt(cx)}" cy="{_fmt(cy)}" r="{_fmt(rad)}">'
            f'<stop offset="0%" stop-color="{sc}"/><stop offset="100%" stop-color="{ec}"/></radialGradient>'
        )

    if grad_type in ("Vertical Gradient", "Linear Vertical"):
        gx1, gy1, gx2, gy2 = x0, y0, x0, y1
    elif grad_type in ("Horizontal Gradient", "Linear Horizontal"):
        gx1, gy1, gx2, gy2 = x0, y0, x1, y0
    elif grad_type == "Diagonal (TR to BL)":
        gx1, gy1, gx2, gy2 = x1, y0, x0, y1
    else:
        gx1, gy1, gx2, gy2 = x0, y0, x1, y1

    return (
        f'<linearGradient id="{grad_id}" gradientUnits="userSpaceOnUse" '
        f'x1="{_fmt(gx1)}" y1="{_fmt(gy1)}" x2="{_fmt(gx2)}" y2="{_fmt(gy2)}">'
        f'<stop offset="0%" stop-color="{sc}"/><stop offset="100%" stop-color="{ec}"/></linearGradient>'
    )


def _eye_frame_svg(px: float, py: float, s: float, style: str, col_hex: str) -> str:
    w7 = 7.0 * s
    w5 = 5.0 * s
    r_out = 1.5 * s
    r_in = max(0.0, r_out - s)

    if style == "square":
        d = _rect_d(px, py, w7, w7) + " " + _rounded_rect_d(px + s, py + s, w5, w5, 0, 0, 0, 0, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "rounded":
        d = _rounded_rect_d(px, py, w7, w7, r_out, r_out, r_out, r_out) + " " + _rounded_rect_d(px + s, py + s, w5, w5, r_in, r_in, r_in, r_in, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "squircle":
        ro, ri = 2.4 * s, 1.5 * s
        d = _rounded_rect_d(px, py, w7, w7, ro, ro, ro, ro) + " " + _rounded_rect_d(px + s, py + s, w5, w5, ri, ri, ri, ri, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "circle":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        d = _circle_d(cx, cy, 3.5 * s) + " " + _circle_d(cx, cy, 2.5 * s, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "double_ring":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        sw = max(1.0, s * 0.5)
        return (
            f'  <circle cx="{_fmt(cx)}" cy="{_fmt(cy)}" r="{_fmt(3.25 * s)}" fill="none" stroke="{col_hex}" stroke-width="{_fmt(sw)}"/>'
            f'\n  <circle cx="{_fmt(cx)}" cy="{_fmt(cy)}" r="{_fmt(2.0 * s)}" fill="none" stroke="{col_hex}" stroke-width="{_fmt(sw)}"/>'
        )
    if style == "dotted_circle":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        r_dot = 3.0 * s
        dot_r = max(1.0, s * 0.5)
        d = " ".join(
            _circle_d(cx + r_dot * math.cos(i * math.pi / 6.0), cy + r_dot * math.sin(i * math.pi / 6.0), dot_r)
            for i in range(12)
        )
        return f'  <path d="{d}" fill="{col_hex}"/>'
    if style == "octagon":
        d_o, d_i = 2.0 * s, s
        p_out = [
            (px + d_o, py), (px + w7 - d_o, py), (px + w7, py + d_o), (px + w7, py + w7 - d_o),
            (px + w7 - d_o, py + w7), (px + d_o, py + w7), (px, py + w7 - d_o), (px, py + d_o),
        ]
        p_in = list(reversed([
            (px + s + d_i, py + s), (px + 6 * s - d_i, py + s), (px + 6 * s, py + s + d_i), (px + 6 * s, py + 6 * s - d_i),
            (px + 6 * s - d_i, py + 6 * s), (px + s + d_i, py + 6 * s), (px + s, py + 6 * s - d_i), (px + s, py + s + d_i),
        ]))
        return f'  <path d="{_poly_d(p_out)} {_poly_d(p_in)}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "hexagon":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        p_out = [(cx + 3.5 * s * math.cos(i * math.pi / 3 - math.pi / 2), cy + 3.5 * s * math.sin(i * math.pi / 3 - math.pi / 2)) for i in range(6)]
        p_in = list(reversed([(cx + 2.5 * s * math.cos(i * math.pi / 3 - math.pi / 2), cy + 2.5 * s * math.sin(i * math.pi / 3 - math.pi / 2)) for i in range(6)]))
        return f'  <path d="{_poly_d(p_out)} {_poly_d(p_in)}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "diamond":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        p_out = [(cx, py), (px + w7, cy), (cx, py + w7), (px, cy)]
        p_in = list(reversed([(cx, py + s), (px + 6 * s, cy), (cx, py + 6 * s), (px + s, cy)]))
        return f'  <path d="{_poly_d(p_out)} {_poly_d(p_in)}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "corner_brackets":
        bars = [
            _rect_d(px, py, 2 * s, s), _rect_d(px, py, s, 2 * s),
            _rect_d(px + 5 * s, py, 2 * s, s), _rect_d(px + 6 * s, py, s, 2 * s),
            _rect_d(px, py + 6 * s, 2 * s, s), _rect_d(px, py + 5 * s, s, 2 * s),
            _rect_d(px + 5 * s, py + 6 * s, 2 * s, s), _rect_d(px + 6 * s, py + 5 * s, s, 2 * s),
        ]
        return f'  <path d="{" ".join(bars)}" fill="{col_hex}"/>'
    if style == "solid_square_circle_cut":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        d = _rect_d(px, py, w7, w7) + " " + _circle_d(cx, cy, 2.5 * s, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'

    # Corner-selective rounded/sharp shapes (leaf, shield, droplet_*, left/right_rounded)
    sharp_map = {
        "leaf": (0.0, r_out, 0.0, r_out),
        "leaf_opposite": (r_out, 0.0, r_out, 0.0),
        "droplet": (r_out, r_out, 0.0, r_out),
        "droplet_br": (r_out, r_out, 0.0, r_out),
        "droplet_tl": (0.0, r_out, r_out, r_out),
        "droplet_tr": (r_out, 0.0, r_out, r_out),
        "droplet_bl": (r_out, r_out, r_out, 0.0),
        "shield": (0.0, 0.0, r_out, r_out),
        "shield_opposite": (r_out, r_out, 0.0, 0.0),
        "left_rounded": (r_out, 0.0, 0.0, r_out),
        "right_rounded": (0.0, r_out, r_out, 0.0),
    }
    rtl, rtr, rbr, rbl = sharp_map.get(style, (r_out, r_out, r_out, r_out))
    itl = max(0.0, rtl - s)
    itr = max(0.0, rtr - s)
    ibr = max(0.0, rbr - s)
    ibl = max(0.0, rbl - s)
    d = _rounded_rect_d(px, py, w7, w7, rtl, rtr, rbr, rbl) + " " + _rounded_rect_d(px + s, py + s, w5, w5, itl, itr, ibr, ibl, reverse=True)
    return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'


def _eyeball_svg(ebx: float, eby: float, s: float, style: str, col_hex: str) -> str:
    w3 = 3.0 * s
    cx, cy = ebx + 1.5 * s, eby + 1.5 * s
    r2 = 0.75 * s

    if style == "square":
        return f'  <path d="{_rect_d(ebx, eby, w3, w3)}" fill="{col_hex}"/>'
    if style == "rounded":
        return f'  <path d="{_rounded_rect_d(ebx, eby, w3, w3, r2, r2, r2, r2)}" fill="{col_hex}"/>'
    if style == "squircle":
        rs = 1.2 * s
        return f'  <path d="{_rounded_rect_d(ebx, eby, w3, w3, rs, rs, rs, rs)}" fill="{col_hex}"/>'
    if style == "circle":
        return f'  <circle cx="{_fmt(cx)}" cy="{_fmt(cy)}" r="{_fmt(1.5 * s)}" fill="{col_hex}"/>'
    if style in ("diamond", "rhombus"):
        return f'  <path d="{_poly_d([(cx, eby), (ebx + w3, cy), (cx, eby + w3), (ebx, cy)])}" fill="{col_hex}"/>'
    if style == "hexagon":
        pts = [(cx + 1.5 * s * math.cos(i * math.pi / 3 - math.pi / 2), cy + 1.5 * s * math.sin(i * math.pi / 3 - math.pi / 2)) for i in range(6)]
        return f'  <path d="{_poly_d(pts)}" fill="{col_hex}"/>'
    if style == "octagon":
        d = s
        pts = [
            (ebx + d, eby), (ebx + w3 - d, eby), (ebx + w3, eby + d), (ebx + w3, eby + w3 - d),
            (ebx + w3 - d, eby + w3), (ebx + d, eby + w3), (ebx, eby + w3 - d), (ebx, eby + d),
        ]
        return f'  <path d="{_poly_d(pts)}" fill="{col_hex}"/>'
    if style == "notched_ring":
        d = _circle_d(cx, cy, 1.5 * s) + " " + _circle_d(cx, cy, 0.5 * s, reverse=True)
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "target_bullseye":
        d = (
            _circle_d(cx, cy, 1.5 * s)
            + " "
            + _circle_d(cx, cy, 1.0 * s, reverse=True)
            + " "
            + _circle_d(cx, cy, 0.5 * s)
        )
        return f'  <path d="{d}" fill="{col_hex}" fill-rule="evenodd"/>'
    if style == "corner_brackets":
        s2 = 0.5 * s
        d = " ".join([
            _rect_d(ebx, eby, s2, s2),
            _rect_d(ebx + w3 - s2, eby, s2, s2),
            _rect_d(ebx, eby + w3 - s2, s2, s2),
            _rect_d(ebx + w3 - s2, eby + w3 - s2, s2, s2),
            _rect_d(ebx + s, eby + s, s, s),
        ])
        return f'  <path d="{d}" fill="{col_hex}"/>'
    if style == "plus":
        d = _rect_d(ebx, eby + s, w3, s) + " " + _rect_d(ebx + s, eby, s, w3)
        return f'  <path d="{d}" fill="{col_hex}"/>'
    if style == "heart":
        hr = 0.75 * s
        d = (
            _circle_d(cx - hr, eby + hr, hr)
            + " "
            + _circle_d(cx + hr, eby + hr, hr)
            + " "
            + _poly_d([(ebx, eby + hr), (ebx + w3, eby + hr), (cx, eby + w3)])
        )
        return f'  <path d="{d}" fill="{col_hex}"/>'

    sharp_map = {
        "leaf": (0.0, r2, 0.0, r2),
        "leaf_opposite": (r2, 0.0, r2, 0.0),
        "droplet": (r2, r2, 0.0, r2),
        "droplet_br": (r2, r2, 0.0, r2),
        "droplet_tl": (0.0, r2, r2, r2),
        "droplet_tr": (r2, 0.0, r2, r2),
        "droplet_bl": (r2, r2, r2, 0.0),
        "shield": (0.0, 0.0, r2, r2),
        "shield_opposite": (r2, r2, 0.0, 0.0),
        "left_rounded": (r2, 0.0, 0.0, r2),
        "right_rounded": (0.0, r2, r2, 0.0),
    }
    rtl, rtr, rbr, rbl = sharp_map.get(style, (r2, r2, r2, r2))
    return f'  <path d="{_rounded_rect_d(ebx, eby, w3, w3, rtl, rtr, rbr, rbl)}" fill="{col_hex}"/>'


def generate_silhouette_svg(
    modules: Sequence[Sequence[bool]],
    silhouette_style: str,
    box_size: int = 10,
    quiet_zone: int = 4,
    dot_style: str = "square",
    dots_color: str = "#000000",
    dots_color_end: str = "#000000",
    gradient_type: str = "Solid Color",
    bg_color: str = "#ffffff",
    bg_transparent: bool = False,
    eye_color: Optional[str] = None,
    eyeball_color: Optional[str] = None,
    eye_frame_style: str = "square",
    eyeball_style: str = "square",
    link_eyes: bool = True,
    eye_overrides: Optional[Dict[str, Optional[str]]] = None,
    frame_color: str = "#18181b",
    silhouette_color_mode: str = "match_dots",
    silhouette_color: str = "#2563eb",
    silhouette_outline: bool = True,
    silhouette_density: float = 0.48,
    silhouette_surface: str = "clean",
    silhouette_faux_scale: str = "auto",
    silhouette_outline_weight: str = "medium",
) -> bytes:
    """Emit a self-contained pure vector SVG for a Silhouette Camouflage QR code."""
    style = (silhouette_style or "none").strip().lower()
    spec = SILHOUETTE_SPECS[style]
    s = max(2, int(box_size))
    qz = max(0, int(quiet_zone))
    n = len(modules)
    qr_cells = n + 2 * qz
    qr_w = qr_cells * s

    slot = spec["qr_slot"]
    aspect = float(spec.get("aspect_ratio", 1.0))

    raw_canvas_w = max(qr_w / slot["size_ratio"], qr_w + s * 8)
    cols = max(qr_cells + 8, int(round(raw_canvas_w / s)))
    if (cols - qr_cells) % 2 != 0 and abs(slot["cx"] - 0.5) < 0.01:
        cols += 1
    rows = max(cols, int(round(cols * aspect)))

    canvas_w = cols * s
    canvas_h = rows * s

    qr_col = max(2, min(cols - qr_cells - 2, int(round(cols * slot["cx"] - qr_cells / 2.0))))
    qr_row = max(2, min(rows - qr_cells - 2, int(round(rows * slot["cy"] - qr_cells / 2.0))))
    qr_x = qr_col * s
    qr_y = qr_row * s

    faux_start_rgb, faux_end_rgb, faux_grad, outline_rgb, back_rgb = _resolve_palette(
        spec, dots_color, dots_color_end, gradient_type, bg_color, frame_color,
        silhouette_color_mode, silhouette_color,
    )
    surface = (silhouette_surface or "clean").strip().lower()
    weight_mult = _OUTLINE_WEIGHT_MULT.get((silhouette_outline_weight or "medium").lower(), 1.0)
    stroke_w = max(2, int(round(canvas_w * float(spec.get("stroke_factor", 0.017)) * weight_mult)))
    sticker_pad = max(4, int(round(stroke_w * 2.2))) if surface == "sticker" else 0
    pad_x = sticker_pad
    pad_top = sticker_pad
    total_w = canvas_w + pad_x * 2
    total_h = canvas_h + pad_top * 2

    polygons = [_flatten_contour_cmds(cmds, canvas_w, canvas_h) for cmds in spec["contour_paths"]]
    cell_motif = spec.get("cell_motif")
    is_overflow_drawer = dot_style in _OVERFLOW_DOT_STYLES or cell_motif == "floral"
    data_col0 = qr_col + qz
    data_row0 = qr_row + qz
    effective_moat = max(4 if (is_overflow_drawer or bg_transparent) else 3, qz)
    moat_x0 = (data_col0 - effective_moat) * s
    moat_x1 = (data_col0 + n + effective_moat) * s
    moat_y0 = (data_row0 - effective_moat) * s
    moat_y1 = (data_row0 + n + effective_moat) * s

    faux_step = _resolve_faux_step(n, silhouette_faux_scale)
    s_faux = s * faux_step
    inset_margin = stroke_w + max(2, s_faux // 2)
    c_off = qr_col % faux_step
    r_off = qr_row % faux_step
    scols = max(1, (cols - c_off) // faux_step)
    srows = max(1, (rows - r_off) // faux_step)

    sc_idx = np.arange(scols, dtype=np.float32)
    sr_idx = np.arange(srows, dtype=np.float32)
    grid_cx = np.broadcast_to(c_off * s + (sc_idx[None, :] + 0.5) * s_faux, (srows, scols))
    grid_cy = np.broadcast_to(r_off * s + (sr_idx[:, None] + 0.5) * s_faux, (srows, scols))
    inside_mask = _inset_inside_contours_mask(grid_cx, grid_cy, inset_margin, polygons)

    density = max(0.25, min(0.70, float(silhouette_density)))
    radial_fade = bool(spec.get("radial_fade", False))
    cx_super = int(round((cols * slot["cx"] - c_off) / faux_step))
    cy_super = int(round((rows * slot["cy"] - r_off) / faux_step))
    max_rad = max(6.0, float(max(scols, srows)) * 0.48)

    faux_grid = np.zeros((srows, scols), dtype=bool)
    floral_cells: List[Tuple[int, int, float]] = []
    for sr in range(srows):
        py0 = r_off * s + sr * s_faux
        py1 = py0 + s_faux
        for sc in range(scols):
            if not inside_mask[sr, sc]:
                continue
            px0 = c_off * s + sc * s_faux
            px1 = px0 + s_faux
            if px1 > moat_x0 and px0 < moat_x1 and py1 > moat_y0 and py0 < moat_y1:
                continue
            dr = sr - cy_super
            dc = sc - cx_super
            thresh = density * max(0.32, 1.05 - 0.55 * (math.hypot(dr, dc) / max_rad)) if radial_fade else density
            if _cell_hash(dr, dc) < thresh:
                if cell_motif == "floral":
                    f_roll = _cell_hash(dr, dc, seed=9091)
                    if f_roll < 0.30:
                        floral_cells.append((sr, sc, f_roll))
                        continue
                faux_grid[sr, sc] = True

    safe_bg = escape(sanitize_svg_color(bg_color, "#ffffff"))
    safe_fg = escape(sanitize_svg_color(dots_color, "#000000"))
    safe_fg_end = escape(sanitize_svg_color(dots_color_end or dots_color, safe_fg))
    safe_outline = escape(sanitize_svg_color(_rgb_to_hex(outline_rgb), "#000000"))
    safe_faux_start = escape(sanitize_svg_color(_rgb_to_hex(faux_start_rgb), safe_fg))
    safe_faux_end = escape(sanitize_svg_color(_rgb_to_hex(faux_end_rgb), safe_faux_start))

    bg_lum = (0.299 * back_rgb[0] + 0.587 * back_rgb[1] + 0.114 * back_rgb[2]) / 255.0
    card_fill_rgb = _blend_rgb(back_rgb, outline_rgb, 0.18 if bg_lum < 0.45 else 0.11) if surface == "tinted" else back_rgb
    safe_card_fill = escape(sanitize_svg_color(_rgb_to_hex(card_fill_rgb), safe_bg))

    contour_d = " ".join(_cmds_to_svg_d(cmds, canvas_w, pad_x, pad_top) for cmds in spec["contour_paths"])

    qr_grad_def = _svg_gradient_def(
        "qr-fg-grad", gradient_type,
        pad_x + qr_x, pad_top + qr_y, pad_x + qr_x + qr_w, pad_top + qr_y + qr_w,
        safe_fg, safe_fg_end,
    )
    faux_grad_def = _svg_gradient_def(
        "faux-fg-grad", faux_grad,
        pad_x, pad_top, pad_x + canvas_w, pad_top + canvas_h,
        safe_faux_start, safe_faux_end,
    )
    qr_fill_ref = "url(#qr-fg-grad)" if qr_grad_def else safe_fg
    faux_fill_ref = "url(#faux-fg-grad)" if faux_grad_def else safe_faux_start

    parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total_w} {total_h}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">',
        "  <defs>",
        f'    <clipPath id="sil-clip"><path d="{contour_d}"/></clipPath>',
    ]
    if qr_grad_def:
        parts.append(f"    {qr_grad_def}")
    if faux_grad_def:
        parts.append(f"    {faux_grad_def}")
    parts.append("  </defs>")

    if not bg_transparent:
        parts.append(f'  <rect width="{total_w}" height="{total_h}" fill="{safe_bg}"/>')

    if surface == "sticker":
        if not bg_transparent and bg_lum >= 0.85:
            rim_hex = escape(_rgb_to_hex(_blend_rgb(back_rgb, outline_rgb, 0.3)))
            parts.append(
                f'  <path d="{contour_d}" fill="none" stroke="{rim_hex}" stroke-opacity="0.32" '
                f'stroke-width="{sticker_pad * 2 + 2}" stroke-linejoin="round" stroke-linecap="round"/>'
            )
        parts.append(
            f'  <path d="{contour_d}" fill="#ffffff" stroke="#ffffff" '
            f'stroke-width="{sticker_pad * 2}" stroke-linejoin="round" stroke-linecap="round"/>'
        )

    if surface == "tinted":
        parts.append(f'  <path d="{contour_d}" fill="{safe_card_fill}"/>')
    elif not spec.get("radial_fade", False) or not bg_transparent:
        parts.append(f'  <path d="{contour_d}" fill="{safe_bg}"/>')

    # Faux modules clipped inside contour
    faux_paths: List[str] = []
    faux_ox = pad_x + c_off * s
    faux_oy = pad_top + r_off * s
    for sr in range(srows):
        for sc in range(scols):
            if not faux_grid[sr, sc]:
                continue
            faux_paths.append(
                _dot_cell_d(
                    dot_style,
                    faux_ox + sc * s_faux,
                    faux_oy + sr * s_faux,
                    float(s_faux),
                    sr > 0 and bool(faux_grid[sr - 1, sc]),
                    sr < srows - 1 and bool(faux_grid[sr + 1, sc]),
                    sc > 0 and bool(faux_grid[sr, sc - 1]),
                    sc < scols - 1 and bool(faux_grid[sr, sc + 1]),
                )
            )

    parts.append('  <g clip-path="url(#sil-clip)">')
    if faux_paths:
        parts.append(f'    <path d="{" ".join(faux_paths)}" fill="{faux_fill_ref}"/>')
    if floral_cells:
        core_rgb, heart_rgb, leaf_rgb = _derive_floral_palette(
            faux_start_rgb, faux_end_rgb, back_rgb, (silhouette_color_mode or "match_dots").lower()
        )
        c_hex = escape(_rgb_to_hex(core_rgb))
        h_hex = escape(_rgb_to_hex(heart_rgb))
        l_hex = escape(_rgb_to_hex(leaf_rgb))
        sf = float(s_faux)
        for sr, sc, roll in floral_cells:
            fcx = faux_ox + (sc + 0.5) * sf
            fcy = faux_oy + (sr + 0.5) * sf
            if roll < 0.16:
                pr = max(1.8, sf * 0.25)
                rr = max(1.8, sf * 0.28)
                petals = " ".join(
                    _circle_d(
                        fcx + rr * math.cos(p * 2.0 * math.pi / 5.0 - math.pi / 2.0),
                        fcy + rr * math.sin(p * 2.0 * math.pi / 5.0 - math.pi / 2.0),
                        pr,
                    )
                    for p in range(5)
                )
                parts.append(f'    <path d="{petals}" fill="{safe_faux_start}" fill-opacity="0.94"/>')
                parts.append(f'    <circle cx="{_fmt(fcx)}" cy="{_fmt(fcy)}" r="{_fmt(max(1.2, sf * 0.16))}" fill="{c_hex}" fill-opacity="0.96"/>')
            elif roll < 0.24:
                hr = max(1.6, sf * 0.22)
                ty = fcy - sf * 0.10
                hd = (
                    _circle_d(fcx - hr, ty, hr)
                    + " "
                    + _circle_d(fcx + hr, ty, hr)
                    + " "
                    + _poly_d([(fcx - 2 * hr, ty + 0.2 * hr), (fcx + 2 * hr, ty + 0.2 * hr), (fcx, fcy + sf * 0.40)])
                )
                parts.append(f'    <path d="{hd}" fill="{h_hex}" fill-opacity="0.92"/>')
            else:
                parts.append(
                    f'    <ellipse cx="{_fmt(fcx)}" cy="{_fmt(fcy)}" rx="{_fmt(max(1.5, sf * 0.22))}" '
                    f'ry="{_fmt(max(2.5, sf * 0.42))}" transform="rotate(35 {_fmt(fcx)} {_fmt(fcy)})" '
                    f'fill="{l_hex}" fill-opacity="0.88"/>'
                )
    parts.append("  </g>")

    if surface == "tinted" and not bg_transparent:
        pr = max(2.0, s * 0.85)
        parts.append(
            f'  <rect x="{pad_x + qr_x}" y="{pad_top + qr_y}" width="{qr_w}" height="{qr_w}" '
            f'rx="{_fmt(pr)}" ry="{_fmt(pr)}" fill="{safe_bg}"/>'
        )

    # Real QR data modules (skipping three 7x7 finder corners)
    ox = pad_x + data_col0 * s
    oy = pad_top + data_row0 * s
    data_paths: List[str] = []
    for r in range(n):
        for c in range(n):
            if not modules[r][c]:
                continue
            if (r < 7 and c < 7) or (r < 7 and c >= n - 7) or (r >= n - 7 and c < 7):
                continue
            data_paths.append(
                _dot_cell_d(
                    dot_style,
                    float(ox + c * s),
                    float(oy + r * s),
                    float(s),
                    r > 0 and bool(modules[r - 1][c]),
                    r < n - 1 and bool(modules[r + 1][c]),
                    c > 0 and bool(modules[r][c - 1]),
                    c < n - 1 and bool(modules[r][c + 1]),
                )
            )
    if data_paths:
        parts.append(f'  <path d="{" ".join(data_paths)}" fill="{qr_fill_ref}"/>')

    # Vector finder eyes (TL, TR, BL)
    ov = eye_overrides or {}
    def_eye_hex = escape(sanitize_svg_color(eye_color or dots_color, safe_fg))
    def_ball_hex = escape(sanitize_svg_color(eyeball_color or eye_color or dots_color, def_eye_hex))
    corners = [
        ("tl", ox, oy),
        ("tr", ox + (n - 7) * s, oy),
        ("bl", ox, oy + (n - 7) * s),
    ]
    for cid, ex, ey in corners:
        ef = eye_frame_style if link_eyes else (ov.get(f"eye_frame_style_{cid}") or eye_frame_style)
        eb = eyeball_style if link_eyes else (ov.get(f"eyeball_style_{cid}") or eyeball_style)
        ec = def_eye_hex if link_eyes else escape(sanitize_svg_color(ov.get(f"eye_color_{cid}") or def_eye_hex, def_eye_hex))
        bc = def_ball_hex if link_eyes else escape(sanitize_svg_color(ov.get(f"eyeball_color_{cid}") or ec, ec))
        parts.append(_eye_frame_svg(float(ex), float(ey), float(s), ef, ec))
        parts.append(_eyeball_svg(float(ex + 2 * s), float(ey + 2 * s), float(s), eb, bc))

    # Crisp contour outline stroke
    if silhouette_outline and spec.get("outline_by_default", True):
        parts.append(
            f'  <path d="{contour_d}" fill="none" stroke="{safe_outline}" '
            f'stroke-width="{stroke_w}" stroke-linejoin="round" stroke-linecap="round"/>'
        )

    # Structural vector accents
    for acc in spec.get("accents", ()):
        atype = acc.get("type")
        alpha = float(acc.get("alpha", 1.0))
        fill_rgba = _resolve_role_rgba(acc.get("fill_role"), outline_rgb, card_fill_rgb, alpha)
        out_rgba = _resolve_role_rgba(acc.get("outline_role"), outline_rgb, card_fill_rgb, 1.0)
        stroke_rgba = _resolve_role_rgba(acc.get("stroke_role"), outline_rgb, card_fill_rgb, alpha)
        sw = max(1.0, round(canvas_w * float(acc.get("stroke_factor", 0.008))))
        fill_hex = escape(_rgb_to_hex(fill_rgba[:3])) if fill_rgba else "none"
        fill_op = f' fill-opacity="{alpha:.2f}"' if fill_rgba and alpha < 0.99 else ""
        stroke_attr = f' stroke="{escape(_rgb_to_hex(out_rgba[:3]))}" stroke-width="{_fmt(sw)}"' if out_rgba else ""

        if atype == "rounded_rect":
            ax = pad_x + acc["x"] * canvas_w
            ay = pad_top + acc["y"] * canvas_w
            aw = acc["w"] * canvas_w
            ah = acc["h"] * canvas_w
            ar = max(2.0, acc.get("r", 0.015) * canvas_w)
            parts.append(
                f'  <rect x="{_fmt(ax)}" y="{_fmt(ay)}" width="{_fmt(aw)}" height="{_fmt(ah)}" '
                f'rx="{_fmt(ar)}" ry="{_fmt(ar)}" fill="{fill_hex}"{fill_op}{stroke_attr}/>'
            )
        elif atype == "ellipse":
            ecmds = _ellipse_bezier_cmds(acc["cx"], acc["cy"], acc["rx"], acc["ry"], acc.get("angle", 0.0))
            ed = _cmds_to_svg_d(ecmds, canvas_w, pad_x, pad_top)
            parts.append(f'  <path d="{ed}" fill="{fill_hex}"{fill_op}{stroke_attr}/>')
        elif atype == "circle":
            acx = pad_x + acc["cx"] * canvas_w
            acy = pad_top + acc["cy"] * canvas_w
            ar = max(2.0, acc["r"] * canvas_w)
            parts.append(
                f'  <circle cx="{_fmt(acx)}" cy="{_fmt(acy)}" r="{_fmt(ar)}" fill="{fill_hex}"{fill_op}{stroke_attr}/>'
            )
        elif atype == "line" and stroke_rgba:
            s_hex = escape(_rgb_to_hex(stroke_rgba[:3]))
            s_op = f' stroke-opacity="{alpha:.2f}"' if alpha < 0.99 else ""
            parts.append(
                f'  <line x1="{_fmt(pad_x + acc["x1"] * canvas_w)}" y1="{_fmt(pad_top + acc["y1"] * canvas_w)}" '
                f'x2="{_fmt(pad_x + acc["x2"] * canvas_w)}" y2="{_fmt(pad_top + acc["y2"] * canvas_w)}" '
                f'stroke="{s_hex}"{s_op} stroke-width="{_fmt(sw)}" stroke-linecap="round"/>'
            )
        elif atype == "stroke_path" and stroke_rgba:
            s_hex = escape(_rgb_to_hex(stroke_rgba[:3]))
            s_op = f' stroke-opacity="{alpha:.2f}"' if alpha < 0.99 else ""
            pd = _cmds_to_svg_d(acc["cmds"], canvas_w, pad_x, pad_top)
            parts.append(
                f'  <path d="{pd}" fill="none" stroke="{s_hex}"{s_op} '
                f'stroke-width="{_fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"/>'
            )
        elif atype == "fill_path":
            pd = _cmds_to_svg_d(acc["cmds"], canvas_w, pad_x, pad_top)
            parts.append(f'  <path d="{pd}" fill="{fill_hex}"{fill_op}{stroke_attr} stroke-linejoin="round"/>')

    parts.append("</svg>")
    return "\n".join(parts).encode("utf-8")
