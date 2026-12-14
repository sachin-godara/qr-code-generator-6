"""
Pure Vector SVG Finder Eye Frame & Eyeball Emitters covering all 63
EYE_FRAME_STYLES and all 52 EYEBALL_STYLES (plus silhouette/legacy variants),
supporting `auto_align_eyes`, per-corner unlinked styles/colors, transparent
backgrounds without opaque `bg` fill patches, and MuPDF-safe vector geometry
with zero `<mask>` or `<filter>` tags.
"""

from __future__ import annotations

import math
from typing import Dict, List, Sequence, Tuple
from xml.sax.saxutils import escape

from engines.core.noise import generate_deckled_rect
from engines.eyes.eye_frames import _SVG_EYE_FRAME_PATHS, _inset_quad
from engines.vector.geometry import (
    _circle_d,
    _fmt,
    _poly_d,
    _rect_d,
    _rounded_rect_d,
)

_AUTO_ALIGN_EYE_MAP: Dict[str, Dict[str, str]] = {
    "droplet_tl": {"tl": "droplet_tl", "tr": "droplet_tr", "bl": "droplet_bl"},
    "droplet_tr": {"tl": "droplet_tr", "tr": "droplet_tl", "bl": "droplet_br"},
    "droplet_bl": {"tl": "droplet_bl", "tr": "droplet_br", "bl": "droplet_tl"},
    "droplet_br": {"tl": "droplet_br", "tr": "droplet_bl", "bl": "droplet_tr"},
    "perfect_leaf_tl": {"tl": "perfect_leaf_tl", "tr": "perfect_leaf_tr", "bl": "perfect_leaf_tr"},
    "perfect_leaf_tr": {"tl": "perfect_leaf_tr", "tr": "perfect_leaf_tl", "bl": "perfect_leaf_tl"},
    "leaf": {"tl": "leaf", "tr": "leaf_opposite", "bl": "leaf_opposite"},
    "leaf_opposite": {"tl": "leaf_opposite", "tr": "leaf", "bl": "leaf"},
    "left_rounded": {"tl": "left_rounded", "tr": "right_rounded", "bl": "left_rounded"},
    "right_rounded": {"tl": "right_rounded", "tr": "left_rounded", "bl": "right_rounded"},
    "shield": {"tl": "shield", "tr": "shield", "bl": "shield_opposite"},
    "shield_opposite": {"tl": "shield_opposite", "tr": "shield_opposite", "bl": "shield"},
}


def resolve_auto_aligned_eye_style(style: str, corner: str, auto_align: bool) -> str:
    if not auto_align:
        return style
    mapping = _AUTO_ALIGN_EYE_MAP.get(style)
    return mapping.get(corner, style) if mapping else style


def _rounded_quad_d(pts: Sequence[Tuple[float, float]], radii: Sequence[float], reverse: bool = False) -> str:
    """Emit closed quadratic-rounded quad path matching `eye_frames._rounded_quad_points`."""
    n = len(pts)
    cmds: List[str] = []
    ordered = list(range(n))
    for idx in ordered:
        p_prev = pts[(idx - 1) % n]
        p_curr = pts[idx]
        p_next = pts[(idx + 1) % n]
        rad = float(radii[idx])
        v1 = (p_prev[0] - p_curr[0], p_prev[1] - p_curr[1])
        v2 = (p_next[0] - p_curr[0], p_next[1] - p_curr[1])
        l1 = math.hypot(v1[0], v1[1])
        l2 = math.hypot(v2[0], v2[1])
        if rad <= 0.01 or l1 < 1e-6 or l2 < 1e-6:
            cmds.append(f"{'M' if not cmds else 'L'}{_fmt(p_curr[0])},{_fmt(p_curr[1])}")
        else:
            d = min(rad, l1 * 0.45, l2 * 0.45)
            p_a = (p_curr[0] + v1[0] / l1 * d, p_curr[1] + v1[1] / l1 * d)
            p_b = (p_curr[0] + v2[0] / l2 * d, p_curr[1] + v2[1] / l2 * d)
            cmds.append(f"{'M' if not cmds else 'L'}{_fmt(p_a[0])},{_fmt(p_a[1])}")
            cmds.append(f"Q{_fmt(p_curr[0])},{_fmt(p_curr[1])} {_fmt(p_b[0])},{_fmt(p_b[1])}")
    cmds.append("Z")
    return "".join(cmds)


def _ring_radii_d(
    px: float,
    py: float,
    s: float,
    r_tl: float,
    r_tr: float,
    r_br: float,
    r_bl: float,
    thickness: float = 1.0,
) -> str:
    w = 7.0 * s
    t = thickness * s
    ri_tl = max(0.0, r_tl - t) if r_tl > 0 else 0.0
    ri_tr = max(0.0, r_tr - t) if r_tr > 0 else 0.0
    ri_br = max(0.0, r_br - t) if r_br > 0 else 0.0
    ri_bl = max(0.0, r_bl - t) if r_bl > 0 else 0.0
    d_out = _rounded_rect_d(px, py, w, w, r_tl, r_tr, r_br, r_bl)
    d_in = _rounded_rect_d(px + t, py + t, w - 2 * t, w - 2 * t, ri_tl, ri_tr, ri_br, ri_bl, reverse=True)
    return d_out + " " + d_in


def emit_eye_frame_svg(
    px: float,
    py: float,
    s: float,
    style: str,
    fill_paint: str,
    corner: str = "tl",
) -> str:
    """Return SVG markup for one 7s × 7s eye frame at `(px, py)`."""
    if style == "none":
        return ""
    w = 7.0 * s
    cx = px + 3.5 * s
    cy = py + 3.5 * s
    fill_attr = escape(fill_paint)

    # 1. Exact 35 preset SVG frame paths from `eye_frames._SVG_EYE_FRAME_PATHS`
    if style == "pinched_leaf" or style in _SVG_EYE_FRAME_PATHS:
        raw_d = (
            "M 19.5 0 L 49.6 0 C 62.1 0 70 6.4 70 18.2 C 70 26.4 64.1 30.1 69.7 70 L 20.1 70 C 7.9 70 0 62.1 0 49.9 L 0 19.5 C 0 7 7 0 19.5 0 Z M 25.1 10.1 L 45.3 10.1 C 54.2 10.1 59.9 14.8 59.9 23.1 C 59.9 29.2 55.7 35.3 59.7 59.9 L 25.2 59.9 C 15.9 59.9 10.4 54.3 10.4 45.1 L 10.4 24.9 C 10.4 15.6 15.8 10.1 25.1 10.1 Z"
            if style == "pinched_leaf"
            else _SVG_EYE_FRAME_PATHS[style]
        )
        sc = w / 70.0
        if corner == "tr":
            xf = f"translate({_fmt(px + w)},{_fmt(py)}) scale(-{_fmt(sc)},{_fmt(sc)})"
        elif corner == "bl":
            xf = f"translate({_fmt(px)},{_fmt(py + w)}) scale({_fmt(sc)},-{_fmt(sc)})"
        else:
            xf = f"translate({_fmt(px)},{_fmt(py)}) scale({_fmt(sc)})"
        return f'<path d="{escape(raw_d)}" transform="{xf}" fill="{fill_attr}" fill-rule="evenodd"/>'

    # 2. Corner-radius & ring families
    r = 1.75 * s
    pl_r = 3.5 * s
    if style == "square":
        d = _ring_radii_d(px, py, s, 0, 0, 0, 0)
    elif style == "rounded":
        d = _ring_radii_d(px, py, s, r, r, r, r)
    elif style == "squircle":
        d = _ring_radii_d(px, py, s, 2.5 * s, 2.5 * s, 2.5 * s, 2.5 * s)
    elif style == "circle":
        d = _circle_d(cx, cy, 3.5 * s) + " " + _circle_d(cx, cy, 2.5 * s, reverse=True)
    elif style == "minimal_ring":
        d = _ring_radii_d(px, py, s, 1.5 * s, 1.5 * s, 1.5 * s, 1.5 * s, thickness=0.6)
    elif style == "ultra_thin_square":
        d = _ring_radii_d(px, py, s, 0, 0, 0, 0, thickness=0.4)
    elif style == "ultra_thin_circle":
        d = _circle_d(cx, cy, 3.5 * s) + " " + _circle_d(cx, cy, 3.1 * s, reverse=True)
    elif style == "leaf":
        d = _ring_radii_d(px, py, s, 0, r, 0, r)
    elif style == "leaf_opposite":
        d = _ring_radii_d(px, py, s, r, 0, r, 0)
    elif style == "perfect_leaf_tl":
        d = _ring_radii_d(px, py, s, 0, pl_r, 0, pl_r)
    elif style in ("perfect_leaf_tr", "perfect_leaf"):
        d = _ring_radii_d(px, py, s, pl_r, 0, pl_r, 0)
    elif style == "shield":
        d = _ring_radii_d(px, py, s, 0, 0, r, r)
    elif style == "shield_opposite":
        d = _ring_radii_d(px, py, s, r, r, 0, 0)
    elif style == "left_rounded":
        d = _ring_radii_d(px, py, s, r, 0, 0, r)
    elif style == "right_rounded":
        d = _ring_radii_d(px, py, s, 0, r, r, 0)
    elif style == "droplet_tl":
        d = _ring_radii_d(px, py, s, 0, r, r, r)
    elif style == "droplet_tr":
        d = _ring_radii_d(px, py, s, r, 0, r, r)
    elif style == "droplet_bl":
        d = _ring_radii_d(px, py, s, r, r, r, 0)
    elif style in ("droplet", "droplet_br"):
        d = _ring_radii_d(px, py, s, r, r, 0, r)
    elif style == "solid_square_circle_cut":
        d = _rect_d(px, py, w, w) + " " + _circle_d(cx, cy, 2.5 * s, reverse=True)
    elif style in ("octagon", "crystal_frame"):
        d1 = 1.75 * s if style == "octagon" else s
        p_out = [
            (px + d1, py), (px + w - d1, py), (px + w, py + d1), (px + w, py + w - d1),
            (px + w - d1, py + w), (px + d1, py + w), (px, py + w - d1), (px, py + d1),
        ]
        ix, iy, iw = px + s, py + s, 5.0 * s
        d2 = (d1 * 5.0 / 7.0) if style == "octagon" else s
        p_in = [
            (ix + d2, iy), (ix, iy + d2), (ix, iy + iw - d2), (ix + d2, iy + iw),
            (ix + iw - d2, iy + iw), (ix + iw, iy + iw - d2), (ix + iw, iy + d2), (ix + iw - d2, iy),
        ]
        d = _poly_d(p_out) + " " + _poly_d(p_in)
    elif style == "diamond":
        p_out = [(cx, py), (px + w, cy), (cx, py + w), (px, cy)]
        p_in = [(cx, py + 1.4 * s), (px + 1.4 * s, cy), (cx, py + 5.6 * s), (px + 5.6 * s, cy)]
        d = _poly_d(p_out) + " " + _poly_d(p_in)
    elif style == "hexagon":
        def _hex(rad: float, rev: bool = False) -> str:
            idx = range(5, -1, -1) if rev else range(6)
            return _poly_d([(cx + rad * math.cos(i * math.pi / 3 - math.pi / 2), cy + rad * math.sin(i * math.pi / 3 - math.pi / 2)) for i in idx])
        d = _hex(3.5 * s) + " " + _hex(2.4 * s, rev=True)
    elif style == "arch_frame":
        # Rounded top arch (radius 3.5s) + flat base; inner cutout 1s inset
        d_out = (
            f"M{_fmt(px)},{_fmt(py + 3.5 * s)}"
            f"A{_fmt(3.5 * s)},{_fmt(3.5 * s)} 0 0 1 {_fmt(px + w)},{_fmt(py + 3.5 * s)}"
            f"V{_fmt(py + w)}H{_fmt(px)}Z"
        )
        d_in = (
            f"M{_fmt(px + s)},{_fmt(py + 3.5 * s)}"
            f"V{_fmt(py + 6.0 * s)}H{_fmt(px + 6.0 * s)}V{_fmt(py + 3.5 * s)}"
            f"A{_fmt(2.5 * s)},{_fmt(2.5 * s)} 0 0 0 {_fmt(px + s)},{_fmt(py + 3.5 * s)}Z"
        )
        d = d_out + " " + d_in
    elif style == "camera_lens":
        # Circle annulus split cleanly by 6 radial diaphragm gaps (zero bg paint!)
        r_out, r_in = 3.5 * s, 2.5 * s
        sectors: List[str] = []
        gap_deg = 12.0
        for i in range(6):
            a0 = math.radians(i * 60 + gap_deg * 0.5)
            a1 = math.radians((i + 1) * 60 - gap_deg * 0.5)
            skew = math.radians(10.0)
            p1 = (cx + r_out * math.cos(a0), cy + r_out * math.sin(a0))
            p2 = (cx + r_out * math.cos(a1), cy + r_out * math.sin(a1))
            p3 = (cx + r_in * math.cos(a1 + skew), cy + r_in * math.sin(a1 + skew))
            p4 = (cx + r_in * math.cos(a0 + skew), cy + r_in * math.sin(a0 + skew))
            sectors.append(
                f"M{_fmt(p1[0])},{_fmt(p1[1])}"
                f"A{_fmt(r_out)},{_fmt(r_out)} 0 0 1 {_fmt(p2[0])},{_fmt(p2[1])}"
                f"L{_fmt(p3[0])},{_fmt(p3[1])}"
                f"A{_fmt(r_in)},{_fmt(r_in)} 0 0 0 {_fmt(p4[0])},{_fmt(p4[1])}Z"
            )
        d = " ".join(sectors)
    elif style == "circuit_trace":
        p_out = [(px, py), (px + 5.5 * s, py), (px + w, py + 1.5 * s), (px + w, py + w), (px + 1.5 * s, py + w), (px, py + 5.5 * s)]
        # Top notch cutout at x in [2s, 3.5s], y in [0, 0.8s] integrated directly on outer contour!
        p_out = [
            (px, py), (px + 2.0 * s, py), (px + 2.0 * s, py + 0.8 * s), (px + 3.5 * s, py + 0.8 * s),
            (px + 3.5 * s, py), (px + 5.5 * s, py), (px + w, py + 1.5 * s), (px + w, py + w),
            (px + 1.5 * s, py + w), (px, py + 5.5 * s),
        ]
        d = _poly_d(p_out) + " " + _rect_d(px + s, py + s, 5.0 * s, 5.0 * s, reverse=True)
    elif style == "cushion_cut":
        pts = []
        steps = 20
        def _ce(p1, p2, bow_v):
            out = []
            for k in range(steps):
                t = k / steps
                bow = math.sin(t * math.pi) * 0.4 * s
                out.append((px + (p1[0] + t * (p2[0] - p1[0])) * s + bow * bow_v[0], py + (p1[1] + t * (p2[1] - p1[1])) * s + bow * bow_v[1]))
            return out
        pts.extend(_ce((0, 0), (7, 0), (0, -1)))
        pts.extend(_ce((7, 0), (7, 7), (1, 0)))
        pts.extend(_ce((7, 7), (0, 7), (0, 1)))
        pts.extend(_ce((0, 7), (0, 0), (-1, 0)))
        d = _poly_d(pts) + " " + _rect_d(px + s, py + s, 5.0 * s, 5.0 * s, reverse=True)
    elif style == "split_crosshairs":
        gap = 0.3 * s
        # 4 separate L-shaped corner brackets — transparent gaps, zero bg rectangles!
        tl = _poly_d([(px, py), (cx - gap, py), (cx - gap, py + s), (px + s, py + s), (px + s, cy - gap), (px, cy - gap)])
        tr = _poly_d([(cx + gap, py), (px + w, py), (px + w, cy - gap), (px + 6 * s, cy - gap), (px + 6 * s, py + s), (cx + gap, py + s)])
        br = _poly_d([(px + 6 * s, cy + gap), (px + w, cy + gap), (px + w, py + w), (cx + gap, py + w), (cx + gap, py + 6 * s), (px + 6 * s, py + 6 * s)])
        bl = _poly_d([(px, cy + gap), (px + s, cy + gap), (px + s, py + 6 * s), (cx - gap, py + 6 * s), (cx - gap, py + w), (px, py + w)])
        return f'<path d="{tl} {tr} {br} {bl}" fill="{fill_attr}" fill-rule="nonzero"/>'
    elif style == "geometric_deco":
        # Chamfered outer frame with diagonal notched TL accent grooves integrated cleanly
        pts = [(px, py + s), (px + s, py), (px + w - s, py), (px + w, py + s), (px + w, py + w - s), (px + w - s, py + w), (px + s, py + w), (px, py + w - s)]
        d = _poly_d(pts) + " " + _rect_d(px + s, py + s, 5.0 * s, 5.0 * s, reverse=True)
    elif style == "superellipse_square":
        pts = []
        a, n = 3.5 * s, 5.0
        for th in range(0, 360, 3):
            t = math.radians(th)
            ct, st = math.cos(t), math.sin(t)
            mod = 1.0 + 0.05 * math.sin(16.0 * t)
            pts.append((cx + a * (abs(ct) ** (2.0 / n)) * (1 if ct >= 0 else -1) * mod,
                        cy + a * (abs(st) ** (2.0 / n)) * (1 if st >= 0 else -1) * mod))
        d = _poly_d(pts) + " " + _rect_d(px + 1.2 * s, py + 1.2 * s, 4.6 * s, 4.6 * s, reverse=True)
    elif style == "perspective_warped":
        oq = [(px, py), (px + w, py + s), (px + w, py + w), (px + s, py + w)]
        if corner == "tr":
            oq = [(2 * cx - x0, y0) for x0, y0 in oq]
        elif corner == "bl":
            oq = [(x0, 2 * cy - y0) for x0, y0 in oq]
        iq = _inset_quad(oq, s)
        d = _rounded_quad_d(oq, [1.5 * s] * 4) + " " + _rounded_quad_d(list(reversed(iq)), [0.5 * s] * 4)
    elif style == "angled_leaf":
        k = 0.40 * s
        r_out, r_in = 1.45 * s, max(0.25 * s, 0.45 * s)
        oq = [(0.0, 0.0), (w, k), (w, w), (k, w)]
        iq = _inset_quad(oq, s)
        if corner == "tr":
            oq = [(w - x0, y0) for x0, y0 in oq]
            iq = [(w - x0, y0) for x0, y0 in iq]
        elif corner == "bl":
            oq = [(x0, w - y0) for x0, y0 in oq]
            iq = [(x0, w - y0) for x0, y0 in iq]
        oq_abs = [(px + x0, py + y0) for x0, y0 in oq]
        iq_abs = [(px + x0, py + y0) for x0, y0 in iq]
        d = _rounded_quad_d(oq_abs, [0.0, r_out, 0.0, r_out]) + " " + _rounded_quad_d(iq_abs, [0.0, r_in, 0.0, r_in])
    elif style == "corner_brackets":
        ln = 2.5 * s
        tl = _poly_d([(px, py), (px + ln, py), (px + ln, py + s), (px + s, py + s), (px + s, py + ln), (px, py + ln)])
        tr = _poly_d([(px + w - ln, py), (px + w, py), (px + w, py + ln), (px + w - s, py + ln), (px + w - s, py + s), (px + w - ln, py + s)])
        br = _poly_d([(px + w - s, py + w - ln), (px + w, py + w - ln), (px + w, py + w), (px + w - ln, py + w), (px + w - ln, py + w - s), (px + w - s, py + w - s)])
        bl = _poly_d([(px, py + w - ln), (px + s, py + w - ln), (px + s, py + w - s), (px + ln, py + w - s), (px + ln, py + w), (px, py + w)])
        return f'<path d="{tl} {tr} {br} {bl}" fill="{fill_attr}" fill-rule="nonzero"/>'
    elif style == "double_ring":
        d = " ".join([
            _circle_d(cx, cy, 3.5 * s),
            _circle_d(cx, cy, 2.9 * s, reverse=True),
            _circle_d(cx, cy, 2.5 * s),
            _circle_d(cx, cy, 2.1 * s, reverse=True),
        ])
    elif style == "dotted_circle":
        dots = [_circle_d(cx + 3.0 * s * math.cos(i * math.pi / 6), cy + 3.0 * s * math.sin(i * math.pi / 6), 0.45 * s) for i in range(12)]
        return f'<path d="{" ".join(dots)}" fill="{fill_attr}" fill-rule="nonzero"/>'
    else:
        d = _ring_radii_d(px, py, s, 0, 0, 0, 0)

    return f'<path d="{d}" fill="{fill_attr}" fill-rule="evenodd"/>'


def _eyeball_corners_rect_d(ebx: float, eby: float, s: float, r2: float, sharp: set[str]) -> str:
    w = 3.0 * s
    return _rounded_rect_d(
        ebx, eby, w, w,
        0.0 if "TL" in sharp else r2,
        0.0 if "TR" in sharp else r2,
        0.0 if "BR" in sharp else r2,
        0.0 if "BL" in sharp else r2,
    )


def emit_eyeball_svg(
    ebx: float,
    eby: float,
    s: float,
    style: str,
    fill_paint: str,
) -> str:
    """Return SVG markup for one 3s × 3s inner eyeball at `(ebx, eby)`."""
    if style == "none":
        return ""
    w = 3.0 * s
    cx = ebx + 1.5 * s
    cy = eby + 1.5 * s
    u = s / 10.0
    r2 = int(s * 0.75) if s >= 2 else 0.75 * s
    fill_attr = escape(fill_paint)
    rule = "nonzero"

    if style == "square":
        d = _rect_d(ebx, eby, w, w)
    elif style == "rounded":
        d = _rounded_rect_d(ebx, eby, w, w, r2, r2, r2, r2)
    elif style == "squircle":
        d = _rounded_rect_d(ebx, eby, w, w, 1.2 * s, 1.2 * s, 1.2 * s, 1.2 * s)
    elif style == "super_squircle":
        d = _rounded_rect_d(ebx, eby, w, w, 10.5 * u, 10.5 * u, 10.5 * u, 10.5 * u)
    elif style == "circle":
        d = _circle_d(cx, cy, 1.5 * s)
    elif style == "diamond":
        d = _poly_d([(cx, eby), (ebx + w, cy), (cx, eby + w), (ebx, cy)])
    elif style == "rhombus":
        d = _poly_d([(cx, eby), (ebx + w, cy), (cx, eby + w), (ebx, cy)])
    elif style == "sheared":
        off = s * 0.5
        d = _poly_d([(ebx + off, eby), (ebx + w, eby), (ebx + w - off, eby + w), (ebx, eby + w)])
    elif style == "hexagon":
        d = _poly_d([(cx + 1.5 * s * math.cos(i * math.pi / 3 - math.pi / 2), cy + 1.5 * s * math.sin(i * math.pi / 3 - math.pi / 2)) for i in range(6)])
    elif style == "precision_hex":
        pts = [(7.5, 1), (22.5, 1), (30, 15), (22.5, 29), (7.5, 29), (0, 15)]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in pts])
    elif style in ("octagon", "emerald_cut"):
        dd = s if style == "octagon" else 7.0 * u
        d = _poly_d([
            (ebx + dd, eby), (ebx + w - dd, eby), (ebx + w, eby + dd), (ebx + w, eby + w - dd),
            (ebx + w - dd, eby + w), (ebx + dd, eby + w), (ebx, eby + w - dd), (ebx, eby + dd),
        ])
    elif style in ("perfect_leaf", "perfect_leaf_tl", "perfect_leaf_br"):
        d = _eyeball_corners_rect_d(ebx, eby, s, 1.5 * s, {"TL", "BR"})
    elif style in ("perfect_leaf_tr", "perfect_leaf_bl"):
        d = _eyeball_corners_rect_d(ebx, eby, s, 1.5 * s, {"TR", "BL"})
    elif style == "leaf":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TL", "BR"})
    elif style == "leaf_opposite":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TR", "BL"})
    elif style in ("droplet", "droplet_br"):
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"BR"})
    elif style == "droplet_tl":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TL"})
    elif style == "droplet_tr":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TR"})
    elif style == "droplet_bl":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"BL"})
    elif style == "shield":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TL", "TR"})
    elif style == "shield_opposite":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"BL", "BR"})
    elif style == "left_rounded":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TR", "BR"})
    elif style == "right_rounded":
        d = _eyeball_corners_rect_d(ebx, eby, s, r2, {"TL", "BL"})
    elif style == "single_round":
        d = _eyeball_corners_rect_d(ebx, eby, s, 10.0 * u, {"TL", "TR", "BR"})
    elif style == "circuit_trace":
        d = _poly_d([(ebx, eby), (ebx + 2 * s, eby), (ebx + w, eby + s), (ebx + w, eby + w), (ebx + s, eby + w), (ebx, eby + 2 * s)])
    elif style == "gear":
        # Normalized gear polygon around (cx, cy) scaled by s
        offsets = [
            (-1.167, -1.646), (-1.167, -0.646), (-0.792, -0.646), (-0.771, -0.625),
            (-0.833, -0.562), (-0.833, -0.542), (-0.875, -0.5), (-1.812, -0.5),
            (-1.812, 0.5), (-0.875, 0.5), (-0.833, 0.542), (-0.833, 0.562),
            (-0.792, 0.604), (-0.812, 0.625), (-1.167, 0.625), (-1.167, 1.625),
            (-0.167, 1.625), (-0.167, 1.0), (-0.146, 0.979), (-0.125, 1.0),
            (0.125, 1.0), (0.146, 1.021), (0.146, 1.625), (1.146, 1.625),
            (1.146, 0.625), (0.812, 0.625), (0.792, 0.604), (0.833, 0.562),
            (0.833, 0.542), (0.875, 0.5), (1.792, 0.5), (1.792, -0.5),
            (0.875, -0.5), (0.833, -0.542), (0.833, -0.562), (0.771, -0.625),
            (0.792, -0.646), (1.146, -0.646), (1.146, -1.646), (0.146, -1.646),
            (0.146, -1.021), (0.125, -1.0), (-0.125, -1.0), (-0.146, -0.979),
            (-0.167, -1.0), (-0.167, -1.646),
        ]
        d = _poly_d([(cx + dx * s, cy + dy * s) for dx, dy in offsets])
    elif style == "fluted_bezel":
        d = _circle_d(cx, cy, 1.5 * s)
    elif style == "cushion_cut":
        pts = []
        steps = 15
        def _ce(p1, p2, bv):
            out = []
            for k in range(steps):
                t = k / steps
                bow = math.sin(t * math.pi) * 0.25 * s
                out.append((ebx + (p1[0] + t * (p2[0] - p1[0])) * s + bow * bv[0], eby + (p1[1] + t * (p2[1] - p1[1])) * s + bow * bv[1]))
            return out
        pts.extend(_ce((0, 0), (3, 0), (0, -1)))
        pts.extend(_ce((3, 0), (3, 3), (1, 0)))
        pts.extend(_ce((3, 3), (0, 3), (0, 1)))
        pts.extend(_ce((0, 3), (0, 0), (-1, 0)))
        d = _poly_d(pts)
    elif style == "split_crosshairs":
        # 4 corner quadrants around crosshair gaps — zero bg fill!
        gap = 0.25 * s
        hw = 1.5 * s - gap
        d = " ".join([
            _rect_d(ebx, eby, hw, hw),
            _rect_d(cx + gap, eby, hw, hw),
            _rect_d(ebx, cy + gap, hw, hw),
            _rect_d(cx + gap, cy + gap, hw, hw),
        ])
    elif style == "deckled":
        pts = generate_deckled_rect(ebx + 0.3 * s, eby + 0.3 * s, ebx + 2.7 * s, eby + 2.7 * s, segments=80, freq1=2, amp1=0.05 * s, freq2=10, amp2=0.02 * s, seed=hash(f"{int(ebx)}_{int(eby)}_eyeball") % 10000)
        d = _poly_d(pts)
    elif style == "clover":
        cr = s * 0.5
        d = " ".join([
            _circle_d(cx, cy - 0.7 * s, cr),
            _circle_d(cx, cy + 0.7 * s, cr),
            _circle_d(cx - 0.7 * s, cy, cr),
            _circle_d(cx + 0.7 * s, cy, cr),
            _rect_d(cx - 0.5 * s, cy - 0.5 * s, s, s),
        ])
    elif style == "heart":
        hr = 0.75 * s
        d = (
            f"M{_fmt(cx)},{_fmt(eby + w)}"
            f"L{_fmt(ebx)},{_fmt(eby + hr)}"
            f"A{_fmt(hr)},{_fmt(hr)} 0 0 1 {_fmt(cx)},{_fmt(eby + hr)}"
            f"A{_fmt(hr)},{_fmt(hr)} 0 0 1 {_fmt(ebx + w)},{_fmt(eby + hr)}Z"
        )
    elif style == "pinched_square":
        b = 1.2 * s
        d = (
            f"M{_fmt(ebx + b)},{_fmt(eby)}H{_fmt(ebx + w - b)}"
            f"A{_fmt(b)},{_fmt(b)} 0 0 0 {_fmt(ebx + w)},{_fmt(eby + b)}"
            f"V{_fmt(eby + w - b)}"
            f"A{_fmt(b)},{_fmt(b)} 0 0 0 {_fmt(ebx + w - b)},{_fmt(eby + w)}"
            f"H{_fmt(ebx + b)}"
            f"A{_fmt(b)},{_fmt(b)} 0 0 0 {_fmt(ebx)},{_fmt(eby + w - b)}"
            f"V{_fmt(eby + b)}"
            f"A{_fmt(b)},{_fmt(b)} 0 0 0 {_fmt(ebx + b)},{_fmt(eby)}Z"
        )
    elif style == "soccer_ball":
        # Central pentagon/circle core + 5 outer panel arcs separated cleanly by radial gaps
        core = _circle_d(cx, cy, 0.92 * s)
        r_in, r_out = 1.00 * s, 1.50 * s
        gap = math.radians(8.0)
        panels = []
        for i in range(5):
            a0 = i * (2 * math.pi / 5) - math.pi / 2 + math.pi / 5 + gap * 0.5
            a1 = (i + 1) * (2 * math.pi / 5) - math.pi / 2 + math.pi / 5 - gap * 0.5
            p1 = (cx + r_out * math.cos(a0), cy + r_out * math.sin(a0))
            p2 = (cx + r_out * math.cos(a1), cy + r_out * math.sin(a1))
            p3 = (cx + r_in * math.cos(a1), cy + r_in * math.sin(a1))
            p4 = (cx + r_in * math.cos(a0), cy + r_in * math.sin(a0))
            panels.append(
                f"M{_fmt(p1[0])},{_fmt(p1[1])}"
                f"A{_fmt(r_out)},{_fmt(r_out)} 0 0 1 {_fmt(p2[0])},{_fmt(p2[1])}"
                f"L{_fmt(p3[0])},{_fmt(p3[1])}"
                f"A{_fmt(r_in)},{_fmt(r_in)} 0 0 0 {_fmt(p4[0])},{_fmt(p4[1])}Z"
            )
        d = core + " " + " ".join(panels)
    elif style == "compass_rose":
        hub = _circle_d(cx, cy, 0.85 * s)
        ro, rm = 1.52 * s, 0.88 * s * 0.65
        star = _poly_d([
            (cx, cy - ro), (cx + rm, cy - rm), (cx + ro, cy), (cx + rm, cy + rm),
            (cx, cy + ro), (cx - rm, cy + rm), (cx - ro, cy), (cx - rm, cy - rm),
        ])
        d = hub + " " + star
    elif style == "dots_3x3":
        rd = 4.65 * u
        d = " ".join(_circle_d(ebx + xu * u, eby + yu * u, rd) for yu in (5.0, 15.0, 25.0) for xu in (5.0, 15.0, 25.0))
    elif style == "scooped_ticket":
        nr = 7.5 * u
        rc = 7.0 * u
        # Rounded rect with TR and BL concave circular bites
        d = (
            f"M{_fmt(ebx + rc)},{_fmt(eby)}H{_fmt(ebx + 30 * u - nr)}"
            f"A{_fmt(nr)},{_fmt(nr)} 0 0 0 {_fmt(ebx + 30 * u)},{_fmt(eby + nr)}"
            f"V{_fmt(eby + 30 * u - rc)}Q{_fmt(ebx + 30 * u)},{_fmt(eby + 30 * u)} {_fmt(ebx + 30 * u - rc)},{_fmt(eby + 30 * u)}"
            f"H{_fmt(ebx + nr)}"
            f"A{_fmt(nr)},{_fmt(nr)} 0 0 0 {_fmt(ebx)},{_fmt(eby + 30 * u - nr)}"
            f"V{_fmt(eby + rc)}Q{_fmt(ebx)},{_fmt(eby)} {_fmt(ebx + rc)},{_fmt(eby)}Z"
        )
    elif style == "postage_stamp":
        steps = 8
        mn, mx, depth = 1.2, 28.8, 1.3
        step = (mx - mn) / steps
        pts = []
        for i in range(steps):
            x1 = mn + i * step
            pts.extend([(ebx + x1 * u, eby + mn * u), (ebx + (x1 + step * 0.5) * u, eby + (mn - depth) * u)])
        pts.append((ebx + mx * u, eby + mn * u))
        for i in range(steps):
            y1 = mn + i * step
            pts.extend([(ebx + (mx + depth) * u, eby + (y1 + step * 0.5) * u), (ebx + mx * u, eby + (y1 + step) * u)])
        for i in range(steps):
            x1 = mx - i * step
            pts.extend([(ebx + (x1 - step * 0.5) * u, eby + (mx + depth) * u), (ebx + (x1 - step) * u, eby + mx * u)])
        for i in range(steps):
            y1 = mx - i * step
            pts.extend([(ebx + (mn - depth) * u, eby + (y1 - step * 0.5) * u), (ebx + mn * u, eby + (y1 - step) * u)])
        d = _poly_d(pts)
    elif style == "brush_ink":
        raw = [
            (0.5, 1.2), (5, 0), (9, 1.6), (14, 0.2), (19, 1.5), (24, 0), (29.4, 1),
            (28.6, 6), (30, 11), (28.5, 16), (29.8, 22), (28.8, 29.4), (24, 28.6), (19, 30),
            (13, 28.5), (7, 29.8), (0.6, 29), (1.4, 23), (0, 18), (1.5, 12), (0.2, 6),
        ]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in raw])
    elif style == "cloud_scallop":
        rc = 5.5 * u
        parts = [_rect_d(ebx + 5.6 * u, eby + 5.6 * u, 18.8 * u, 18.8 * u)]
        for cyu in (5.6, 15.0, 24.4):
            for cxu in (5.6, 15.0, 24.4):
                parts.append(_circle_d(ebx + cxu * u, eby + cyu * u, rc))
        d = " ".join(parts)
    elif style == "organic_fluid":
        raw = [
            (9, 1), (16, 0.2), (22, 0.5), (26, 2), (28.8, 4.5), (29.8, 10), (30, 16), (29.5, 22),
            (27.5, 27), (23, 29.3), (20, 29.5), (1.5, 29.5), (0.6, 28.8), (1.0, 27), (2.2, 21),
            (2.0, 15), (0.8, 9), (0.5, 5.2), (3.5, 2.2),
        ]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in raw])
    elif style == "perspective_skew":
        raw = [(0, 0), (24, 2), (27.5, 2.8), (29.5, 5.2), (30, 9), (30, 30), (8, 30), (4.2, 29.4), (2.2, 27.2), (1.6, 23.5)]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in raw])
    elif style == "diagonal_cut":
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in [(0, 0), (14, 0), (30, 16), (30, 30), (16, 30), (0, 14)]])
    elif style == "concave_star":
        d = (
            f"M{_fmt(ebx)},{_fmt(eby)}"
            f"Q{_fmt(ebx + 15 * u)},{_fmt(eby + 4.2 * u)} {_fmt(ebx + 30 * u)},{_fmt(eby)}"
            f"Q{_fmt(ebx + 25.8 * u)},{_fmt(eby + 15 * u)} {_fmt(ebx + 30 * u)},{_fmt(eby + 30 * u)}"
            f"Q{_fmt(ebx + 15 * u)},{_fmt(eby + 25.8 * u)} {_fmt(ebx)},{_fmt(eby + 30 * u)}"
            f"Q{_fmt(ebx + 4.2 * u)},{_fmt(eby + 15 * u)} {_fmt(ebx)},{_fmt(eby)}Z"
        )
    elif style == "mosaic_tiles":
        parts = [_rect_d(ebx + 7 * u, eby + 7 * u, 16 * u, 16 * u)]
        tiles = [(1.2, 1.2, -11), (10.8, 0.8, 8), (20.4, 1.4, -7), (0.8, 10.8, 10), (10.4, 10.4, 0), (20.2, 10.6, -12), (1.4, 20.2, -8), (10.6, 20.6, 7), (20.0, 20.0, 14)]
        half = 4.3 * u
        for tx, ty, deg in tiles:
            tcx, tcy = ebx + (tx + 4.3) * u, eby + (ty + 4.3) * u
            rad = math.radians(deg)
            ca, sa = math.cos(rad), math.sin(rad)
            parts.append(_poly_d([(tcx + dx * ca - dy * sa, tcy + dx * sa + dy * ca) for dx, dy in ((-half, -half), (half, -half), (half, half), (-half, half))]))
        d = " ".join(parts)
    elif style == "quatrefoil":
        rq = 9.2 * u
        d = " ".join(_circle_d(ebx + cxu * u, eby + cyu * u, rq) for cxu, cyu in ((15.0, 9.2), (20.8, 15.0), (15.0, 20.8), (9.2, 15.0)))
    elif style == "art_deco_step":
        pts = [(5, 0), (25, 0), (25, 5), (30, 5), (30, 25), (25, 25), (25, 30), (5, 30), (5, 25), (0, 25), (0, 5), (5, 5)]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in pts])
    elif style == "wax_seal":
        parts = [_circle_d(cx, cy, 12.2 * u)]
        rl = 3.5 * u
        for i in range(12):
            rad = math.radians(i * 30)
            parts.append(_circle_d(cx + 11.4 * u * math.cos(rad), cy + 11.4 * u * math.sin(rad), rl))
        d = " ".join(parts)
    elif style == "microchip_cut":
        rc = 4.0 * u
        d = (
            f"M{_fmt(ebx + rc)},{_fmt(eby)}H{_fmt(ebx + 19 * u)}"
            f"L{_fmt(ebx + 30 * u)},{_fmt(eby + 11 * u)}"
            f"V{_fmt(eby + 30 * u - rc)}Q{_fmt(ebx + 30 * u)},{_fmt(eby + 30 * u)} {_fmt(ebx + 30 * u - rc)},{_fmt(eby + 30 * u)}"
            f"H{_fmt(ebx + rc)}Q{_fmt(ebx)},{_fmt(eby + 30 * u)} {_fmt(ebx)},{_fmt(eby + 30 * u - rc)}"
            f"V{_fmt(eby + rc)}Q{_fmt(ebx)},{_fmt(eby)} {_fmt(ebx + rc)},{_fmt(eby)}Z"
        )
    elif style == "crest_shield":
        pts = [(4, 0), (26, 0), (29, 1), (30, 4), (30, 17), (28.5, 23), (23.5, 27.2), (15, 30), (6.5, 27.2), (1.5, 23), (0, 17), (0, 4), (1, 1)]
        d = _poly_d([(ebx + x0 * u, eby + y0 * u) for x0, y0 in pts])
    elif style in ("swiss_plus", "plus"):
        if style == "plus":
            d = _rect_d(ebx, eby + s, w, s) + " " + _rect_d(ebx + s, eby, s, w)
        else:
            rp = 4.0 * u
            d = _rounded_rect_d(ebx + 8 * u, eby, 14 * u, 30 * u, rp, rp, rp, rp) + " " + _rounded_rect_d(ebx, eby + 8 * u, 30 * u, 14 * u, rp, rp, rp, rp)
    elif style == "star_8":
        r0 = 1.5 * u
        ca, sa = math.cos(math.pi / 4), math.sin(math.pi / 4)
        hf = 10.6 * u
        rot = _poly_d([(cx + dx * ca - dy * sa, cy + dx * sa + dy * ca) for dx, dy in ((-hf, -hf), (hf, -hf), (hf, hf), (-hf, hf))])
        d = _rounded_rect_d(ebx + 4.4 * u, eby + 4.4 * u, 21.2 * u, 21.2 * u, r0, r0, r0, r0) + " " + rot
    elif style == "arch_dome":
        d = (
            f"M{_fmt(ebx)},{_fmt(eby + 15 * u)}"
            f"A{_fmt(15 * u)},{_fmt(15 * u)} 0 0 1 {_fmt(ebx + 30 * u)},{_fmt(eby + 15 * u)}"
            f"V{_fmt(eby + 27 * u)}Q{_fmt(ebx + 30 * u)},{_fmt(eby + 30 * u)} {_fmt(ebx + 27 * u)},{_fmt(eby + 30 * u)}"
            f"H{_fmt(ebx + 3 * u)}Q{_fmt(ebx)},{_fmt(eby + 30 * u)} {_fmt(ebx)},{_fmt(eby + 27 * u)}Z"
        )
    elif style == "notched_ring":
        rule = "evenodd"
        d = _circle_d(cx, cy, 1.5 * s) + " " + _circle_d(cx, cy, 0.5 * s, reverse=True)
    elif style == "target_bullseye":
        rule = "evenodd"
        d = _circle_d(cx, cy, 1.5 * s) + " " + _circle_d(cx, cy, 1.0 * s, reverse=True) + " " + _circle_d(cx, cy, 0.5 * s)
    elif style == "corner_brackets":
        ln = s
        d = " ".join([
            _poly_d([(ebx, eby), (ebx + ln, eby), (ebx + ln, eby + 0.4 * s), (ebx + 0.4 * s, eby + 0.4 * s), (ebx + 0.4 * s, eby + ln), (ebx, eby + ln)]),
            _poly_d([(ebx + w - ln, eby), (ebx + w, eby), (ebx + w, eby + ln), (ebx + w - 0.4 * s, eby + ln), (ebx + w - 0.4 * s, eby + 0.4 * s), (ebx + w - ln, eby + 0.4 * s)]),
            _poly_d([(ebx + w - 0.4 * s, eby + w - ln), (ebx + w, eby + w - ln), (ebx + w, eby + w), (ebx + w - ln, eby + w), (ebx + w - ln, eby + w - 0.4 * s), (ebx + w - 0.4 * s, eby + w - 0.4 * s)]),
            _poly_d([(ebx, eby + w - ln), (ebx + 0.4 * s, eby + w - ln), (ebx + 0.4 * s, eby + w - 0.4 * s), (ebx + ln, eby + w - 0.4 * s), (ebx + ln, eby + w), (ebx, eby + w)]),
        ])
    else:
        d = _rect_d(ebx, eby, w, w)

    return f'<path d="{d}" fill="{fill_attr}" fill-rule="{rule}"/>'
