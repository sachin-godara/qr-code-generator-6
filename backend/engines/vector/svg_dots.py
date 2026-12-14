"""
Pure Vector SVG Dot Matrix Emitters covering all 49 frontend `DOT_STYLES` and
every backend `MODULE_DRAWER_REGISTRY` style, with neighbor-aware seam-free
paths and `fill-rule="evenodd"` cutouts.
"""

from __future__ import annotations

import math
from typing import Dict, List, Optional, Sequence, Tuple

from engines.vector.geometry import (
    _circle_d,
    _cmds_to_svg_d,
    _fmt,
    _poly_d,
    _rect_d,
    _rounded_rect_d,
    squircle_d,
)


def _quad_cmds(
    p0: Tuple[float, float],
    p1: Tuple[float, float],
    p2: Tuple[float, float],
    include_move: bool = True,
) -> List[Tuple]:
    cmds: List[Tuple] = []
    if include_move:
        cmds.append(("M", p0[0], p0[1]))
    cmds.append(("Q", p1[0], p1[1], p2[0], p2[1]))
    return cmds


def _q_corner_d(
    x: float,
    y: float,
    s: float,
    corner: str,
) -> str:
    """Emit a 1-quadrant rounded rectangle cell corner facing outward (Q_SE/Q_SW/Q_NE/Q_NW)."""
    # Radius = s along active corner
    if corner == "se":  # active E and S: TL is rounded arc from (x, y+s) to (x+s, y)
        return f"M{_fmt(x)},{_fmt(y + s)}A{_fmt(s)},{_fmt(s)} 0 0 1 {_fmt(x + s)},{_fmt(y)}L{_fmt(x + s)},{_fmt(y + s)}Z"
    if corner == "sw":  # active W and S: TR is rounded arc from (x, y) to (x+s, y+s)
        return f"M{_fmt(x)},{_fmt(y)}A{_fmt(s)},{_fmt(s)} 0 0 1 {_fmt(x + s)},{_fmt(y + s)}L{_fmt(x)},{_fmt(y + s)}Z"
    if corner == "ne":  # active E and N: BL is rounded arc from (x+s, y+s) to (x, y)
        return f"M{_fmt(x + s)},{_fmt(y + s)}A{_fmt(s)},{_fmt(s)} 0 0 1 {_fmt(x)},{_fmt(y)}L{_fmt(x + s)},{_fmt(y)}Z"
    # "nw": active W and N: BR is rounded arc from (x+s, y) to (x, y+s)
    return f"M{_fmt(x + s)},{_fmt(y)}A{_fmt(s)},{_fmt(s)} 0 0 1 {_fmt(x)},{_fmt(y + s)}L{_fmt(x)},{_fmt(y)}Z"


def _rotate_unit_pts(pts: Sequence[Tuple[float, float]], rot_deg: int) -> List[Tuple[float, float]]:
    if rot_deg == 0:
        return list(pts)
    if rot_deg == 90:
        return [(py, 1.0 - px) for px, py in pts]
    if rot_deg == 180:
        return [(1.0 - px, 1.0 - py) for px, py in pts]
    if rot_deg == 270:
        return [(1.0 - py, px) for px, py in pts]
    rad = math.radians(rot_deg)
    ca, sa = math.cos(rad), math.sin(rad)
    return [(0.5 + (px - 0.5) * ca - (py - 0.5) * sa, 0.5 + (px - 0.5) * sa + (py - 0.5) * ca) for px, py in pts]


def _single_cell_dot_d(
    dot_style: str,
    x: float,
    y: float,
    s: float,
    row: int,
    col: int,
    n_up: bool,
    n_dn: bool,
    n_lf: bool,
    n_rt: bool,
) -> Tuple[str, List[str]]:
    """
    Return `(primary_d, extra_accent_paths)` for one active QR module cell at
    `(x, y)` of size `s`. Uses `evenodd` reverse winding for interior cutouts.
    """
    extras: List[str] = []
    style = (dot_style or "square").lower()
    cx = x + s * 0.5
    cy = y + s * 0.5

    if style == "square":
        return _rect_d(x, y, s, s), extras

    if style == "gapped":
        m = s * 0.10
        return _rect_d(x + m, y + m, s - 2 * m, s - 2 * m), extras

    if style == "circle":
        return _circle_d(cx, cy, s * 0.49), extras

    if style == "minimal_dots":
        return _circle_d(cx, cy, s * 0.25), extras

    if style == "hollow_dots":
        d_out = _circle_d(cx, cy, s * 0.375)
        d_in = _circle_d(cx, cy, s * 0.255, reverse=True)
        return d_out + " " + d_in, extras

    if style == "ring":
        d_out = _circle_d(cx, cy, s * 0.49)
        d_in = _circle_d(cx, cy, s * 0.25, reverse=True)
        return d_out + " " + d_in, extras

    if style == "rounded":
        r = s * 0.44
        r_tl = r if (not n_up and not n_lf) else 0.0
        r_tr = r if (not n_up and not n_rt) else 0.0
        r_br = r if (not n_dn and not n_rt) else 0.0
        r_bl = r if (not n_dn and not n_lf) else 0.0
        return _rounded_rect_d(x, y, s, s, r_tl, r_tr, r_br, r_bl), extras

    if style == "vertical_bars":
        w = s * 0.80
        ox = x + (s - w) * 0.5
        r = w * 0.5
        return _rounded_rect_d(
            ox, y, w, s,
            0.0 if n_up else r, 0.0 if n_up else r,
            0.0 if n_dn else r, 0.0 if n_dn else r,
        ), extras

    if style == "horizontal_bars":
        h = s * 0.80
        oy = y + (s - h) * 0.5
        r = h * 0.5
        return _rounded_rect_d(
            x, oy, s, h,
            0.0 if n_lf else r, 0.0 if n_rt else r,
            0.0 if n_rt else r, 0.0 if n_lf else r,
        ), extras

    if style == "vertical_slash":
        w = s / 3.0
        return _rect_d(cx - w * 0.5, y, w, s), extras

    if style == "horizontal_slash":
        h = s / 3.0
        return _rect_d(x, cy - h * 0.5, s, h), extras

    if style == "sleek_dash":
        h = s * 0.25
        return _rounded_rect_d(x, cy - h * 0.5, s, h, h * 0.5, h * 0.5, h * 0.5, h * 0.5), extras

    if style == "diamond":
        return _poly_d([(cx, y), (x + s, cy), (cx, y + s), (x, cy)]), extras

    if style == "sheared":
        off = s * 0.25
        return _poly_d([(x + off, y), (x + s, y), (x + s - off, y + s), (x, y + s)]), extras

    if style == "hexagon":
        r = s * 0.49
        h = r * math.sqrt(3.0) * 0.5
        return _poly_d([
            (cx - r * 0.5, cy - h), (cx + r * 0.5, cy - h),
            (cx + r, cy), (cx + r * 0.5, cy + h),
            (cx - r * 0.5, cy + h), (cx - r, cy),
        ]), extras

    if style == "octagon":
        d = s * 0.25
        return _poly_d([
            (x + d, y), (x + s - d, y), (x + s, y + d), (x + s, y + s - d),
            (x + s - d, y + s), (x + d, y + s), (x, y + s - d), (x, y + d),
        ]), extras

    if style == "squircle":
        return squircle_d(x, y, s, s, inset_frac=0.02, ctrl=0.06), extras

    if style == "star":
        r, ri = s * 0.48, s * 0.20
        return _poly_d([
            (cx, cy - r), (cx + ri, cy - ri), (cx + r, cy), (cx + ri, cy + ri),
            (cx, cy + r), (cx - ri, cy + ri), (cx - r, cy), (cx - ri, cy - ri),
        ]), extras

    if style == "flower_cut":
        # Square minus 4 circular edge bites
        r_cut = s / 6.0
        parts = [
            _rect_d(x, y, s, s),
            _circle_d(cx, y, r_cut, reverse=True),
            _circle_d(cx, y + s, r_cut, reverse=True),
            _circle_d(x, cy, r_cut, reverse=True),
            _circle_d(x + s, cy, r_cut, reverse=True),
        ]
        # Note: outer edge bites intersect outer rect, so build explicit polygon w/ notched arcs?
        # Even simpler and exact without edge-overlap artifacts in evenodd: 4 curved arcs on edges!
        d_top = f"M{_fmt(x)},{_fmt(y)}H{_fmt(cx - r_cut)}A{_fmt(r_cut)},{_fmt(r_cut)} 0 0 0 {_fmt(cx + r_cut)},{_fmt(y)}H{_fmt(x + s)}"
        d_rt = f"V{_fmt(cy - r_cut)}A{_fmt(r_cut)},{_fmt(r_cut)} 0 0 0 {_fmt(x + s)},{_fmt(cy + r_cut)}V{_fmt(y + s)}"
        d_bt = f"H{_fmt(cx + r_cut)}A{_fmt(r_cut)},{_fmt(r_cut)} 0 0 0 {_fmt(cx - r_cut)},{_fmt(y + s)}H{_fmt(x)}"
        d_lf = f"V{_fmt(cy + r_cut)}A{_fmt(r_cut)},{_fmt(r_cut)} 0 0 0 {_fmt(x)},{_fmt(cy - r_cut)}Z"
        return d_top + d_rt + d_bt + d_lf, extras

    if style == "plus":
        w = s / 3.0
        t0, t1 = w, 2.0 * w
        return _poly_d([
            (x + t0, y), (x + t1, y), (x + t1, y + t0), (x + s, y + t0),
            (x + s, y + t1), (x + t1, y + t1), (x + t1, y + s), (x + t0, y + s),
            (x + t0, y + t1), (x, y + t1), (x, y + t0), (x + t0, y + t0),
        ]), extras

    if style == "rounded_plus":
        w = s / 3.0
        r = w * 0.5
        return (
            _rounded_rect_d(x, y + w, s, w, r, r, r, r)
            + " "
            + _rounded_rect_d(x + w, y, w, s, r, r, r, r)
        ), extras

    if style == "medical_cross":
        t = s * 0.40
        m = s * 0.15
        ht = t * 0.5
        return _poly_d([
            (cx - ht, y + m), (cx + ht, y + m), (cx + ht, cy - ht), (x + s - m, cy - ht),
            (x + s - m, cy + ht), (cx + ht, cy + ht), (cx + ht, y + s - m), (cx - ht, y + s - m),
            (cx - ht, cy + ht), (x + m, cy + ht), (x + m, cy - ht), (cx - ht, cy - ht),
        ]), extras

    if style == "clover":
        cr = s / 6.0
        return " ".join([
            _circle_d(cx, cy - 0.225 * s, cr),
            _circle_d(cx, cy + 0.225 * s, cr),
            _circle_d(cx - 0.225 * s, cy, cr),
            _circle_d(cx + 0.225 * s, cy, cr),
            _rect_d(cx - 0.15 * s, cy - 0.15 * s, 0.30 * s, 0.30 * s),
        ]), extras

    if style == "heart":
        r = s * 0.24
        y_lobe = y + s * 0.14 + r
        return (
            f"M{_fmt(cx)},{_fmt(y + s * 0.88)}"
            f"L{_fmt(cx - 2 * r)},{_fmt(y_lobe)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 1 {_fmt(cx)},{_fmt(y_lobe)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 1 {_fmt(cx + 2 * r)},{_fmt(y_lobe)}Z"
        ), extras

    if style == "gear_dot":
        rb, ro = s * 0.41, s * 0.49
        pts = []
        for i in range(8):
            ang = i * (math.pi / 4.0)
            for dr, da in ((rb, -0.21), (ro, -0.14), (ro, 0.14), (rb, 0.21)):
                pts.append((cx + dr * math.cos(ang + da), cy + dr * math.sin(ang + da)))
        return _poly_d(pts), extras

    if style == "hourglass":
        return _poly_d([
            (x + 0.06 * s, y + 0.04 * s), (x + 0.94 * s, y + 0.04 * s),
            (x + 0.64 * s, y + 0.50 * s), (x + 0.94 * s, y + 0.96 * s),
            (x + 0.06 * s, y + 0.96 * s), (x + 0.36 * s, y + 0.50 * s),
        ]), extras

    if style == "pinwheel":
        return " ".join([
            _poly_d([(cx, cy), (cx, y), (cx - 0.25 * s, y)]),
            _poly_d([(cx, cy), (x + s, cy), (x + s, cy - 0.25 * s)]),
            _poly_d([(cx, cy), (cx, y + s), (cx + 0.25 * s, y + s)]),
            _poly_d([(cx, cy), (x, cy), (x, cy + 0.25 * s)]),
        ]), extras

    if style == "leaf_droplet":
        lx, ly, r = x + 0.54 * s, y + 0.54 * s, 0.44 * s
        tx, ty = x + 0.04 * s, y + 0.04 * s
        dx, dy = tx - lx, ty - ly
        dist = math.hypot(dx, dy)
        base_ang = math.atan2(dy, dx)
        alpha = math.acos(min(1.0, r / max(dist, 1e-6)))
        p1 = (lx + r * math.cos(base_ang + alpha), ly + r * math.sin(base_ang + alpha))
        p2 = (lx + r * math.cos(base_ang - alpha), ly + r * math.sin(base_ang - alpha))
        return f"M{_fmt(tx)},{_fmt(ty)}L{_fmt(p2[0])},{_fmt(p2[1])}A{_fmt(r)},{_fmt(r)} 0 1 1 {_fmt(p1[0])},{_fmt(p1[1])}Z", extras

    if style == "pillow":
        cmds = [
            ("M", 0.11, 0.11), ("Q", 0.50, -0.09, 0.89, 0.11),
            ("Q", 1.09, 0.50, 0.89, 0.89),
            ("Q", 0.50, 1.09, 0.11, 0.89),
            ("Q", -0.09, 0.50, 0.11, 0.11), ("Z",),
        ]
        return _cmds_to_svg_d(cmds, s, x, y), extras

    if style == "quad_dots":
        r = 0.23 * s
        cr = 0.14 * s
        return " ".join([
            _circle_d(x + 0.28 * s, y + 0.28 * s, r),
            _circle_d(x + 0.72 * s, y + 0.28 * s, r),
            _circle_d(x + 0.28 * s, y + 0.72 * s, r),
            _circle_d(x + 0.72 * s, y + 0.72 * s, r),
            _circle_d(cx, cy, cr),
        ]), extras

    if style == "tech_chevron":
        w = s / 3.0
        return _poly_d([(x, y), (x + s, y), (x + s, y + w), (x + w, y + w), (x + w, y + s), (x, y + s)]), extras

    if style == "sparkle":
        # 4-point concave astroid centered in cell (curves inward on all 4 quadrants)
        r = 0.47 * s
        return (
            f"M{_fmt(cx)},{_fmt(y + s * 0.03)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 0 {_fmt(x + s * 0.97)},{_fmt(cy)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 0 {_fmt(cx)},{_fmt(y + s * 0.97)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 0 {_fmt(x + s * 0.03)},{_fmt(cy)}"
            f"A{_fmt(r)},{_fmt(r)} 0 0 0 {_fmt(cx)},{_fmt(y + s * 0.03)}Z"
        ), extras

    if style == "crossstitch":
        p = s * 0.08
        hw = s * 0.14 * 1.4142
        # Clean diagonal X polygon without stroke mismatch
        d1 = _poly_d([(x + p, y + p + hw), (x + p + hw, y + p), (x + s - p, y + s - p - hw), (x + s - p - hw, y + s - p)])
        d2 = _poly_d([(x + s - p - hw, y + p), (x + s - p, y + p + hw), (x + p + hw, y + s - p), (x + p, y + s - p - hw)])
        return d1 + " " + d2, extras

    if style == "pixel_art":
        m = s * 0.06
        g1, g2 = s * 0.20, s * 0.38
        return _rect_d(x + m, y + m, s - 2 * m, s - 2 * m) + " " + _rect_d(x + g1, y + g1, g2 - g1, g2 - g1, reverse=True), extras

    if style == "diagonal_stripe":
        t = s * 0.30
        return _poly_d([(x, y + s - t), (x + s - t, y), (x + s, y), (x + s, y + t), (x + t, y + s), (x, y + s)]), extras

    if style == "triangle_mosaic":
        p = s * 0.04
        if (row + col) % 2 == 0:
            return _poly_d([(cx, y + p), (x + s - p, y + s - p), (x + p, y + s - p)]), extras
        return _poly_d([(x + p, y + p), (x + s - p, y + p), (cx, y + s - p)]), extras

    if style == "moon_crescent":
        r = s / 3.0
        # Crescent via outer circle + offset reverse circle? Use clean two-arc crescent so evenodd not confused when offset escapes bbox
        return (
            f"M{_fmt(cx + r * 0.3)},{_fmt(cy - r)}"
            f"A{_fmt(r)},{_fmt(r)} 0 1 0 {_fmt(cx + r * 0.3)},{_fmt(cy + r)}"
            f"A{_fmt(r * 0.85)},{_fmt(r * 0.85)} 0 1 1 {_fmt(cx + r * 0.3)},{_fmt(cy - r)}Z"
        ), extras

    if style == "liquid_drop":
        cy_c = y + s * (2.0 / 3.0)
        r = s / 3.0
        return (
            f"M{_fmt(cx)},{_fmt(y + s / 6.0)}"
            f"L{_fmt(cx + r * 0.92)},{_fmt(cy_c - r * 0.35)}"
            f"A{_fmt(r)},{_fmt(r)} 0 1 1 {_fmt(cx - r * 0.92)},{_fmt(cy_c - r * 0.35)}Z"
        ), extras

    if style == "tilted_squares":
        h = math.sin(col * 12.9898 + row * 78.233) * 43758.5453
        frac = h - math.floor(h)
        deg = round((frac * 2.0 - 1.0) * 15)
        rad = math.radians(deg)
        ca, sa = math.cos(rad), math.sin(rad)
        half = s * 0.40
        return _poly_d([(cx + px * ca - py * sa, cy + px * sa + py * ca) for px, py in ((-half, -half), (half, -half), (half, half), (-half, half))]), extras

    if style == "bevel":
        cw = s * 0.5
        nw = not n_lf and not n_up
        ne = not n_up and not n_rt
        se = not n_rt and not n_dn
        sw = not n_dn and not n_lf
        pts: List[Tuple[float, float]] = []
        pts.extend([(x, y + cw), (x + cw, y)] if nw else [(x, y)])
        pts.extend([(x + s - cw, y), (x + s, y + cw)] if ne else [(x + s, y)])
        pts.extend([(x + s, y + s - cw), (x + s - cw, y + s)] if se else [(x + s, y + s)])
        pts.extend([(x + cw, y + s), (x, y + s - cw)] if sw else [(x, y + s)])
        return _poly_d(pts), extras

    if style == "stepped":
        cw = s * 0.5
        st = cw * 0.5
        nw = not n_lf and not n_up
        ne = not n_up and not n_rt
        se = not n_rt and not n_dn
        sw = not n_dn and not n_lf
        pts = []
        pts.extend([(x, y + st), (x + st, y + st), (x + st, y)] if nw else [(x, y)])
        pts.extend([(x + s - st, y), (x + s - st, y + st), (x + s, y + st)] if ne else [(x + s, y)])
        pts.extend([(x + s, y + s - st), (x + s - st, y + s - st), (x + s - st, y + s)] if se else [(x + s, y + s)])
        pts.extend([(x + st, y + s), (x + st, y + s - st), (x, y + s - st)] if sw else [(x, y + s)])
        return _poly_d(pts), extras

    if style == "fishtail":
        # Full cell minus exposed edge V-notches
        pts = []
        pts.extend([(x, y), (cx, y + s * 0.25), (x + s, y)] if not n_up else [(x, y), (x + s, y)])
        pts.extend([(x + s * 0.75, cy), (x + s, y + s)] if not n_rt else [(x + s, y + s)])
        pts.extend([(cx, y + s * 0.75), (x, y + s)] if not n_dn else [(x, y + s)])
        if not n_lf:
            pts.append((x + s * 0.25, cy))
        return _poly_d(pts), extras

    if style == "swallowtail":
        c = s * 0.5
        e1, e2 = c * 0.7, c * 0.5
        pts = []
        if not n_lf and not n_up:
            pts.extend([(x, y + e1), (x + e2, y + e2), (x + e1, y)])
        else:
            pts.append((x, y))
        if not n_up and not n_rt:
            pts.extend([(x + s - e1, y), (x + s - e2, y + e2), (x + s, y + e1)])
        else:
            pts.append((x + s, y))
        if not n_rt and not n_dn:
            pts.extend([(x + s, y + s - e1), (x + s - e2, y + s - e2), (x + s - e1, y + s)])
        else:
            pts.append((x + s, y + s))
        if not n_dn and not n_lf:
            pts.extend([(x + e1, y + s), (x + e2, y + s - e2), (x, y + s - e1)])
        else:
            pts.append((x, y + s))
        return _poly_d(pts), extras

    if style == "shield_connect":
        r = s * 0.5
        nw = not n_lf and not n_up
        ne = not n_up and not n_rt
        se = not n_rt and not n_dn
        sw = not n_dn and not n_lf
        # TL/TR rounded, BL/BR beveled
        cmds: List[Tuple] = []
        if nw:
            cmds.append(("M", x, y + r))
            cmds.append(("Q", x, y, x + r, y))
        else:
            cmds.append(("M", x, y))
        if ne:
            cmds.append(("L", x + s - r, y))
            cmds.append(("Q", x + s, y, x + s, y + r))
        else:
            cmds.append(("L", x + s, y))
        if se:
            cmds.append(("L", x + s, y + s - r))
            cmds.append(("L", x + s - r, y + s))
        else:
            cmds.append(("L", x + s, y + s))
        if sw:
            cmds.append(("L", x + r, y + s))
            cmds.append(("L", x, y + s - r))
        else:
            cmds.append(("L", x, y + s))
        cmds.append(("Z",))
        return _cmds_to_svg_d(cmds, 1.0, 0.0, 0.0), extras

    if style == "leaf_connect":
        r = s * 0.5
        r_sc = r * 0.9
        nw = not n_lf and not n_up
        ne = not n_up and not n_rt
        se = not n_rt and not n_dn
        sw = not n_dn and not n_lf
        parts = [f"M{_fmt(x)},{_fmt(y + r)}" if nw else f"M{_fmt(x)},{_fmt(y)}"]
        if nw:
            parts.append(f"A{_fmt(r)},{_fmt(r)} 0 0 1 {_fmt(x + r)},{_fmt(y)}")
        if ne:
            # Scalloped NE: inward circular arc around (x+s, y)
            parts.append(f"L{_fmt(x + s - r_sc)},{_fmt(y)}")
            parts.append(f"A{_fmt(r_sc)},{_fmt(r_sc)} 0 0 0 {_fmt(x + s)},{_fmt(y + r_sc)}")
        else:
            parts.append(f"L{_fmt(x + s)},{_fmt(y)}")
        if se:
            parts.append(f"L{_fmt(x + s)},{_fmt(y + s - r)}")
            parts.append(f"A{_fmt(r)},{_fmt(r)} 0 0 1 {_fmt(x + s - r)},{_fmt(y + s)}")
        else:
            parts.append(f"L{_fmt(x + s)},{_fmt(y + s)}")
        if sw:
            parts.append(f"L{_fmt(x + r_sc)},{_fmt(y + s)}")
            parts.append(f"A{_fmt(r_sc)},{_fmt(r_sc)} 0 0 0 {_fmt(x)},{_fmt(y + s - r_sc)}")
        else:
            parts.append(f"L{_fmt(x)},{_fmt(y + s)}")
        parts.append("Z")
        return "".join(parts), extras

    if style in ("circuit_bridge", "block_bridge"):
        c0, c1, b0, b1 = (0.2, 0.8, 0.3, 0.7) if style == "circuit_bridge" else (0.1, 0.9, 0.2, 0.8)
        x_c0, x_c1 = x + s * c0, x + s * c1
        y_c0, y_c1 = y + s * c0, y + s * c1
        x_b0, x_b1 = x + s * b0, x + s * b1
        y_b0, y_b1 = y + s * b0, y + s * b1
        # Single non-overlapping connected polygon when arms exist, else centered square
        d_parts = [_rect_d(x_c0, y_c0, x_c1 - x_c0, y_c1 - y_c0)]
        if n_up:
            d_parts.append(_rect_d(x_b0, y, x_b1 - x_b0, y_c0 - y))
        if n_dn:
            d_parts.append(_rect_d(x_b0, y_c1, x_b1 - x_b0, (y + s) - y_c1))
        if n_rt:
            d_parts.append(_rect_d(x_c1, y_b0, (x + s) - x_c1, y_b1 - y_b0))
        if n_lf:
            d_parts.append(_rect_d(x, y_b0, x_c0 - x, y_b1 - y_b0))
        return " ".join(d_parts), extras

    if style == "network_nodes":
        hw = s * 0.14
        nr = s * 0.39
        parts = [_circle_d(cx, cy, nr)]
        if n_up:
            parts.append(_rect_d(cx - hw, y, 2 * hw, s * 0.5))
        if n_dn:
            parts.append(_rect_d(cx - hw, cy, 2 * hw, s * 0.5))
        if n_rt:
            parts.append(_rect_d(cx, cy - hw, s * 0.5, 2 * hw))
        if n_lf:
            parts.append(_rect_d(x, cy - hw, s * 0.5, 2 * hw))
        return " ".join(parts), extras

    if style == "ribbon_connect":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt != 1:
            return _rect_d(x, y, s, s), extras
        d = s * 0.42
        if n_dn:
            return _poly_d([(x, y), (cx, y + d), (x + s, y), (x + s, y + s), (x, y + s)]), extras
        if n_up:
            return _poly_d([(x, y), (x + s, y), (x + s, y + s), (cx, y + s - d), (x, y + s)]), extras
        if n_rt:
            return _poly_d([(x, y), (x + s, y), (x + s, y + s), (x, y + s), (x + d, cy)]), extras
        return _poly_d([(x, y), (x + s, y), (x + s - d, cy), (x + s, y + s), (x, y + s)]), extras

    if style == "calligraphic_wave":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            return _circle_d(cx, cy, s * 0.38), extras
        if cnt == 1:
            # Curved claw pointing toward active neighbor
            # Canonical base for E neighbor: corner arc TL->TR + bottom undercut wave
            d_claw = (
                f"M0,0A1,1 0 0 1 1,0L1,1L0.72,1Q0.35,0.85 0,0.94Z"
            )
            # Build parametric polygon scaled with optional 90-deg rotation cleanly
            pts_base = [(0.0, 0.94)]
            # arc around (1,1) from (0,1) to (1,0)
            for k in range(13):
                ang = math.pi + (math.pi * 0.5) * (k / 12.0)
                pts_base.append((1.0 + math.cos(ang), 1.0 + math.sin(ang)))
            pts_base.append((1.0, 1.0))
            pts_base.append((0.72, 1.0))
            for k in range(1, 13):
                t = k / 12.0
                mt = 1.0 - t
                pts_base.append((mt * mt * 0.72 + 2 * mt * t * 0.35, mt * mt * 1.0 + 2 * mt * t * 0.85 + t * t * 0.94))
            rot = 0 if n_rt else (90 if n_dn else (180 if n_lf else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_base, rot)]), extras
        if cnt == 2:
            if n_rt and n_dn: return _q_corner_d(x, y, s, "se"), extras
            if n_lf and n_dn: return _q_corner_d(x, y, s, "sw"), extras
            if n_lf and n_up: return _q_corner_d(x, y, s, "nw"), extras
            if n_rt and n_up: return _q_corner_d(x, y, s, "ne"), extras
        return _rect_d(x, y, s, s), extras

    if style == "petal_swirl":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            return _circle_d(cx, cy, s * 0.38), extras
        if cnt == 1:
            cmds_e = [
                ("M", 1.0, 0.0), ("Q", 0.40, 0.0, 0.0, 0.50),
                ("Q", 0.40, 1.0, 1.0, 1.0), ("Z",),
            ]
            # Evaluate or rotate quadratic petals cleanly
            def _eval_petal() -> List[Tuple[float, float]]:
                pts = [(1.0, 0.0)]
                for k in range(1, 13):
                    t = k / 12.0
                    mt = 1.0 - t
                    pts.append((mt * mt * 1.0 + 2 * mt * t * 0.40, t * t * 0.50))
                for k in range(1, 13):
                    t = k / 12.0
                    mt = 1.0 - t
                    pts.append((2 * mt * t * 0.40 + t * t * 1.0, mt * mt * 0.50 + 2 * mt * t * 1.0 + t * t * 1.0))
                return pts
            rot = 0 if n_rt else (90 if n_dn else (180 if n_lf else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(_eval_petal(), rot)]), extras
        if cnt == 2:
            if n_rt and n_dn: return _q_corner_d(x, y, s, "se"), extras
            if n_lf and n_dn: return _q_corner_d(x, y, s, "sw"), extras
            if n_lf and n_up: return _q_corner_d(x, y, s, "nw"), extras
            if n_rt and n_up: return _q_corner_d(x, y, s, "ne"), extras
        return _rect_d(x, y, s, s), extras

    if style == "wave_crest":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            return _circle_d(cx, cy, s * 0.38), extras
        if cnt == 1:
            pts_e = []
            for k in range(13):
                ang = math.pi + (math.pi * 0.5) * (k / 12.0)
                pts_e.append((1.0 + math.cos(ang), 1.0 + math.sin(ang)))
            pts_e.extend([(1.0, 1.0), (0.85, 1.0)])
            for k in range(1, 13):
                t = k / 12.0
                mt = 1.0 - t
                pts_e.append((mt * mt * 0.85 + 2 * mt * t * 0.40, mt * mt * 1.0 + 2 * mt * t * 0.62 + t * t * 0.85))
            rot = 0 if n_rt else (90 if n_dn else (180 if n_lf else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_e, rot)]), extras
        if cnt == 2:
            if n_rt and n_dn: return _q_corner_d(x, y, s, "se"), extras
            if n_lf and n_up: return _q_corner_d(x, y, s, "nw"), extras
            if n_lf and n_dn:
                # C_SW: full square minus TR bite radius 0.72*s
                rc = s * 0.72
                return (
                    f"M{_fmt(x)},{_fmt(y)}H{_fmt(x + s - rc)}"
                    f"A{_fmt(rc)},{_fmt(rc)} 0 0 0 {_fmt(x + s)},{_fmt(y + rc)}"
                    f"V{_fmt(y + s)}H{_fmt(x)}Z"
                ), extras
            if n_rt and n_up:
                rc = s * 0.72
                return (
                    f"M{_fmt(x)},{_fmt(y)}H{_fmt(x + s)}V{_fmt(y + s)}H{_fmt(x + rc)}"
                    f"A{_fmt(rc)},{_fmt(rc)} 0 0 0 {_fmt(x)},{_fmt(y + s - rc)}Z"
                ), extras
        return _rect_d(x, y, s, s), extras

    if style == "gothic_arch":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            p = 0.04 * s
            return _poly_d([(cx, y + p), (x + s - p, cy), (cx, y + s - p), (x + p, cy)]), extras
        if cnt == 1:
            pts = [(1.0, 0.0)]
            for k in range(1, 13):
                t = k / 12.0
                mt = 1.0 - t
                pts.append((mt * mt * 1.0 + 2 * mt * t * 0.18, t * t * 0.5))
            for k in range(1, 13):
                t = k / 12.0
                mt = 1.0 - t
                pts.append((2 * mt * t * 0.18 + t * t * 1.0, mt * mt * 0.5 + 2 * mt * t * 1.0 + t * t * 1.0))
            rot = 0 if n_rt else (90 if n_dn else (180 if n_lf else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts, rot)]), extras
        if cnt == 2:
            if n_rt and n_dn: return _q_corner_d(x, y, s, "se"), extras
            if n_lf and n_dn: return _q_corner_d(x, y, s, "sw"), extras
            if n_lf and n_up: return _q_corner_d(x, y, s, "nw"), extras
            if n_rt and n_up: return _q_corner_d(x, y, s, "ne"), extras
        return _rect_d(x, y, s, s), extras

    if style == "ink_nib":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        vw, hh = 0.84, 0.50
        if cnt == 0:
            cmds = [
                ("M", 0.24, 0.12), ("Q", 0.84, 0.08, 0.88, 0.46),
                ("Q", 0.88, 0.88, 0.44, 0.88), ("Q", 0.12, 0.86, 0.14, 0.42), ("Z",),
            ]
            return _cmds_to_svg_d(cmds, s, x, y), extras
        if cnt == 1:
            if n_up: pts_u = [(0.5 - vw / 2, 0), (0.5 + vw / 2, 0), (0.5 + vw / 2, 0.64), (0.5 - vw / 2, 0.94)]
            elif n_dn: pts_u = [(0.5 - vw / 2, 0.36), (0.5 + vw / 2, 0.06), (0.5 + vw / 2, 1.0), (0.5 - vw / 2, 1.0)]
            elif n_lf: pts_u = [(0, 0.5 - hh / 2), (0.94, 0.5 - hh / 2), (0.66, 0.5 + hh / 2), (0, 0.5 + hh / 2)]
            else: pts_u = [(0.34, 0.5 - hh / 2), (1.0, 0.5 - hh / 2), (1.0, 0.5 + hh / 2), (0.06, 0.5 + hh / 2)]
            return _poly_d([(x + px * s, y + py * s) for px, py in pts_u]), extras
        parts = [_rounded_rect_d(x + (0.5 - vw / 2) * s, y + (0.5 - hh / 2) * s, vw * s, hh * s, 0.08 * s, 0.08 * s, 0.08 * s, 0.08 * s)]
        if n_up: parts.append(_rect_d(x + (0.5 - vw / 2) * s, y, vw * s, 0.55 * s))
        if n_dn: parts.append(_rect_d(x + (0.5 - vw / 2) * s, y + 0.45 * s, vw * s, 0.55 * s))
        if n_lf: parts.append(_rect_d(x, y + (0.5 - hh / 2) * s, 0.55 * s, hh * s))
        if n_rt: parts.append(_rect_d(x + 0.45 * s, y + (0.5 - hh / 2) * s, 0.55 * s, hh * s))
        return " ".join(parts), extras

    if style == "spear_connect":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            m = s * 0.08
            return _rounded_rect_d(x + m, y + m, s - 2 * m, s - 2 * m, 0.24 * s, 0.24 * s, 0.24 * s, 0.24 * s), extras
        if cnt == 1:
            pts_e = [(0.0, 0.5), (0.5, 0.0), (1.0, 0.0), (1.0, 1.0), (0.5, 1.0)]
            rot = 0 if n_rt else (90 if n_dn else (180 if n_lf else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_e, rot)]), extras
        if cnt == 2:
            rc = s * 0.42
            if n_rt and n_dn: return _rounded_rect_d(x, y, s, s, rc, 0, 0, 0), extras
            if n_lf and n_dn: return _rounded_rect_d(x, y, s, s, 0, rc, 0, 0), extras
            if n_lf and n_up: return _rounded_rect_d(x, y, s, s, 0, 0, rc, 0), extras
            if n_rt and n_up: return _rounded_rect_d(x, y, s, s, 0, 0, 0, rc), extras
        return _rect_d(x, y, s, s), extras

    if style == "pcb_trace":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        hw = 0.24 * s
        pr = 0.43 * s
        ch = 0.14 * s
        if cnt <= 1:
            parts = [_circle_d(cx, cy, pr)]
            if n_up: parts.append(_rect_d(cx - hw, y, 2 * hw, 0.5 * s))
            if n_dn: parts.append(_rect_d(cx - hw, cy, 2 * hw, 0.5 * s))
            if n_lf: parts.append(_rect_d(x, cy - hw, 0.5 * s, 2 * hw))
            if n_rt: parts.append(_rect_d(cx, cy - hw, 0.5 * s, 2 * hw))
            return " ".join(parts), extras
        if cnt == 2 and not (n_up and n_dn) and not (n_lf and n_rt):
            if n_up and n_rt:
                pts = [(cx - hw, y), (cx + hw, y), (cx + hw, cy - hw), (x + s, cy - hw), (x + s, cy + hw), (cx - hw + ch, cy + hw), (cx - hw, cy + hw - ch)]
            elif n_rt and n_dn:
                pts = [(x + s, cy - hw), (x + s, cy + hw), (cx + hw, cy + hw), (cx + hw, y + s), (cx - hw, y + s), (cx - hw, cy - hw + ch), (cx - hw + ch, cy - hw)]
            elif n_dn and n_lf:
                pts = [(cx + hw, y + s), (cx - hw, y + s), (cx - hw, cy + hw), (x, cy + hw), (x, cy - hw), (cx + hw - ch, cy - hw), (cx + hw, cy - hw + ch)]
            else:
                pts = [(x, cy + hw), (x, cy - hw), (cx - hw, cy - hw), (cx - hw, y), (cx + hw, y), (cx + hw, cy + hw - ch), (cx + hw - ch, cy + hw)]
            return _poly_d(pts), extras
        parts = []
        if n_up: parts.append(_rect_d(cx - hw, y, 2 * hw, s * 0.5 + hw * 0.1))
        if n_dn: parts.append(_rect_d(cx - hw, cy - hw * 0.1, 2 * hw, s * 0.5 + hw * 0.1))
        if n_lf: parts.append(_rect_d(x, cy - hw, s * 0.5 + hw * 0.1, 2 * hw))
        if n_rt: parts.append(_rect_d(cx - hw * 0.1, cy - hw, s * 0.5 + hw * 0.1, 2 * hw))
        if cnt >= 3 or (n_up and n_dn) or (n_lf and n_rt):
            oct_pts = [
                (cx - hw, cy - hw - ch * 0.5), (cx + hw, cy - hw - ch * 0.5),
                (cx + hw + ch * 0.5, cy - hw), (cx + hw + ch * 0.5, cy + hw),
                (cx + hw, cy + hw + ch * 0.5), (cx - hw, cy + hw + ch * 0.5),
                (cx - hw - ch * 0.5, cy + hw), (cx - hw - ch * 0.5, cy - hw),
            ]
            parts.append(_poly_d(oct_pts))
        return " ".join(parts), extras

    if style == "aztec_step":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            return " ".join([
                _rect_d(x + 0.04 * s, y + 0.32 * s, 0.92 * s, 0.36 * s),
                _rect_d(x + 0.32 * s, y + 0.04 * s, 0.36 * s, 0.92 * s),
                _rect_d(x + 0.18 * s, y + 0.18 * s, 0.64 * s, 0.64 * s),
            ]), extras
        if cnt == 1:
            pts_n = [
                (0.03, 0.0), (0.97, 0.0), (0.97, 0.42), (0.82, 0.42),
                (0.82, 0.72), (0.68, 0.72), (0.68, 0.95), (0.32, 0.95),
                (0.32, 0.72), (0.18, 0.72), (0.18, 0.42), (0.03, 0.42),
            ]
            rot = 0 if n_up else (90 if n_rt else (180 if n_dn else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_n, rot)]), extras
        if cnt == 2 and not (n_up and n_dn) and not (n_lf and n_rt):
            pts_ne = [(0.03, 0.0), (1.0, 0.0), (1.0, 0.97), (0.42, 0.97), (0.42, 0.82), (0.20, 0.82), (0.20, 0.60), (0.03, 0.60)]
            rot = 0 if (n_up and n_rt) else (90 if (n_rt and n_dn) else (180 if (n_dn and n_lf) else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_ne, rot)]), extras
        lx = 0.0 if n_lf else 0.03
        rx = 1.0 if n_rt else 0.97
        ty = 0.0 if n_up else 0.03
        by = 1.0 if n_dn else 0.97
        return _rect_d(x + lx * s, y + ty * s, (rx - lx) * s, (by - ty) * s), extras

    if style == "bamboo_cane":
        if not (n_up or n_rt or n_dn or n_lf):
            deg = -16 if (row + col) % 2 == 0 else 16
            rad = math.radians(deg)
            ca, sa = math.cos(rad), math.sin(rad)
            def _rot(px: float, py: float) -> Tuple[float, float]:
                ux, uy = px - 0.5, py - 0.5
                return (x + (0.5 + ux * ca - uy * sa) * s, y + (0.5 + ux * sa + uy * ca) * s)
            p0, p1, p2, p3 = _rot(0.5, 0.07), _rot(0.86, 0.16), _rot(0.88, 0.84), _rot(0.5, 0.93)
            q1, q2 = _rot(0.12, 0.84), _rot(0.14, 0.16)
            return (
                f"M{_fmt(p0[0])},{_fmt(p0[1])}"
                f"C{_fmt(p1[0])},{_fmt(p1[1])} {_fmt(p2[0])},{_fmt(p2[1])} {_fmt(p3[0])},{_fmt(p3[1])}"
                f"C{_fmt(q1[0])},{_fmt(q1[1])} {_fmt(q2[0])},{_fmt(q2[1])} {_fmt(p0[0])},{_fmt(p0[1])}Z"
            ), extras
        br = s * 0.42
        nh = s * 0.29
        parts = [_circle_d(cx, cy, br)]
        if n_up:
            parts.append(_cmds_to_svg_d([
                ("M", cx - nh, y), ("L", cx + nh, y),
                ("Q", cx + nh * 1.15, y + 0.28 * s, cx + br * 0.94, cy),
                ("L", cx - br * 0.94, cy),
                ("Q", cx - nh * 1.15, y + 0.28 * s, cx - nh, y), ("Z",),
            ]))
        if n_dn:
            parts.append(_cmds_to_svg_d([
                ("M", cx - br * 0.94, cy), ("L", cx + br * 0.94, cy),
                ("Q", cx + nh * 1.15, y + 0.72 * s, cx + nh, y + s),
                ("L", cx - nh, y + s),
                ("Q", cx - nh * 1.15, y + 0.72 * s, cx - br * 0.94, cy), ("Z",),
            ]))
        if n_lf:
            parts.append(_cmds_to_svg_d([
                ("M", x, cy - nh), ("Q", x + 0.28 * s, cy - nh * 1.15, cx, cy - br * 0.94),
                ("L", cx, cy + br * 0.94), ("Q", x + 0.28 * s, cy + nh * 1.15, x, cy + nh), ("Z",),
            ]))
        if n_rt:
            parts.append(_cmds_to_svg_d([
                ("M", cx, cy - br * 0.94), ("Q", x + 0.72 * s, cy - nh * 1.15, x + s, cy - nh),
                ("L", x + s, cy + nh), ("Q", x + 0.72 * s, cy + nh * 1.15, cx, cy + br * 0.94), ("Z",),
            ]))
        return " ".join(parts), extras

    if style == "hex_lock":
        g, bev, tab = s * 0.055, s * 0.21, s * 0.14
        parts = [_poly_d([(x + bev, y + g), (x + s - bev, y + g), (x + s - g, cy), (x + s - bev, y + s - g), (x + bev, y + s - g), (x + g, cy)])]
        if n_rt: parts.append(_poly_d([(x + s - g, cy - tab), (x + s, cy - tab * 0.55), (x + s, cy + tab * 0.55), (x + s - g, cy + tab)]))
        if n_lf: parts.append(_poly_d([(x + g, cy - tab), (x, cy - tab * 0.55), (x, cy + tab * 0.55), (x + g, cy + tab)]))
        if n_up: parts.append(_poly_d([(cx - tab * 1.15, y + g), (cx - tab * 0.7, y), (cx + tab * 0.7, y), (cx + tab * 1.15, y + g)]))
        if n_dn: parts.append(_poly_d([(cx - tab * 1.15, y + s - g), (cx - tab * 0.7, y + s), (cx + tab * 0.7, y + s), (cx + tab * 1.15, y + s - g)]))
        return " ".join(parts), extras

    if style == "morse_pulse":
        bh = s * 0.70
        py0 = y + (s - bh) * 0.5
        r = bh * 0.5
        m = s * 0.08
        if not n_lf and not n_rt:
            return _rounded_rect_d(x + m, py0, s - 2 * m, bh, r, r, r, r), extras
        if n_lf and n_rt:
            return _rect_d(x, py0, s, bh), extras
        if n_rt:
            return _rounded_rect_d(x + m, py0, s - m, bh, r, 0, 0, r), extras
        return _rounded_rect_d(x, py0, s - m, bh, 0, r, r, 0), extras

    if style == "origami_fold":
        g = 0.045
        p0, p1 = g, 1.0 - g
        nx = p0 + (p1 - p0) * 0.74
        ny = p0 + (p1 - p0) * 0.26
        rot = 0 if (row + col) % 2 == 0 else 180
        body_u = _rotate_unit_pts([(p0, p0), (p1, p0), (nx, ny), (p1, p1), (p0, p1)], rot)
        flap_u = _rotate_unit_pts([(p1, p0), (p1, p1), (nx, ny)], rot)
        extras.append(
            f'<polygon points="{" ".join(f"{_fmt(x + px * s)},{_fmt(y + py * s)}" for px, py in flap_u)}" '
            f'fill="__QR_FG_PAINT__" fill-opacity="0.72"/>'
        )
        return _poly_d([(x + px * s, y + py * s) for px, py in body_u]), extras

    if style == "liquid_mercury":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            return _circle_d(cx, cy, s * 0.42), extras
        if cnt == 1:
            cmds_n = [
                ("M", 0.16, 0.0), ("L", 0.84, 0.0),
                ("C", 0.84, 0.34, 0.92, 0.52, 0.82, 0.74),
                ("C", 0.72, 0.94, 0.28, 0.94, 0.18, 0.74),
                ("C", 0.08, 0.52, 0.16, 0.34, 0.16, 0.0), ("Z",),
            ]
            # Evaluate or transform coords cleanly according to direction
            def _eval_cap() -> List[Tuple[float, float]]:
                pts = [(0.16, 0.0), (0.84, 0.0)]
                def _c(a, b, c_pt, d_pt):
                    out = []
                    for k in range(1, 13):
                        t = k / 12.0; mt = 1.0 - t
                        out.append((mt**3*a[0]+3*mt**2*t*b[0]+3*mt*t**2*c_pt[0]+t**3*d_pt[0],
                                    mt**3*a[1]+3*mt**2*t*b[1]+3*mt*t**2*c_pt[1]+t**3*d_pt[1]))
                    return out
                pts.extend(_c((0.84, 0.0), (0.84, 0.34), (0.92, 0.52), (0.82, 0.74)))
                pts.extend(_c((0.82, 0.74), (0.72, 0.94), (0.28, 0.94), (0.18, 0.74)))
                pts.extend(_c((0.18, 0.74), (0.08, 0.52), (0.16, 0.34), (0.16, 0.0)))
                return pts
            rot = 0 if n_up else (90 if n_rt else (180 if n_dn else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(_eval_cap(), rot)]), extras
        hw, neck = 0.34 * s, 0.28 * s
        parts = [_circle_d(cx, cy, 0.43 * s)]
        if n_up:
            parts.append(_cmds_to_svg_d([("M", cx - hw, y), ("L", cx + hw, y), ("Q", cx + neck, y + 0.25 * s, cx + hw, cy), ("L", cx - hw, cy), ("Q", cx - neck, y + 0.25 * s, cx - hw, y), ("Z",)]))
        if n_dn:
            parts.append(_cmds_to_svg_d([("M", cx - hw, cy), ("L", cx + hw, cy), ("Q", cx + neck, y + 0.75 * s, cx + hw, y + s), ("L", cx - hw, y + s), ("Q", cx - neck, y + 0.75 * s, cx - hw, cy), ("Z",)]))
        if n_lf:
            parts.append(_cmds_to_svg_d([("M", x, cy - hw), ("Q", x + 0.25 * s, cy - neck, cx, cy - hw), ("L", cx, cy + hw), ("Q", x + 0.25 * s, cy + neck, x, cy + hw), ("Z",)]))
        if n_rt:
            parts.append(_cmds_to_svg_d([("M", cx, cy - hw), ("Q", x + 0.75 * s, cy - neck, x + s, cy - hw), ("L", x + s, cy + hw), ("Q", x + 0.75 * s, cy + neck, cx, cy + hw), ("Z",)]))
        if n_up and n_rt:
            parts.append(_cmds_to_svg_d([("M", cx + hw, y), ("Q", cx + hw, cy - hw, x + s, cy - hw), ("L", x + s, cy), ("L", cx, cy), ("L", cx, y), ("Z",)]))
        if n_rt and n_dn:
            parts.append(_cmds_to_svg_d([("M", x + s, cy + hw), ("Q", cx + hw, cy + hw, cx + hw, y + s), ("L", cx, y + s), ("L", cx, cy), ("L", x + s, cy), ("Z",)]))
        if n_dn and n_lf:
            parts.append(_cmds_to_svg_d([("M", cx - hw, y + s), ("Q", cx - hw, cy + hw, x, cy + hw), ("L", x, cy), ("L", cx, cy), ("L", cx, y + s), ("Z",)]))
        if n_lf and n_up:
            parts.append(_cmds_to_svg_d([("M", x, cy - hw), ("Q", cx - hw, cy - hw, cx - hw, y), ("L", cx, y), ("L", cx, cy), ("L", x, cy), ("Z",)]))
        return " ".join(parts), extras

    if style == "deco_finial":
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            pts = [(0.34, 0.05), (0.66, 0.05), (0.95, 0.34), (0.95, 0.66), (0.66, 0.95), (0.34, 0.95), (0.05, 0.66), (0.05, 0.34)]
            return _poly_d([(x + px * s, y + py * s) for px, py in pts]), extras
        if cnt == 1:
            pts_n = [(0.10, 0.0), (0.90, 0.0), (0.90, 0.34), (0.76, 0.52), (0.76, 0.68), (0.50, 0.96), (0.24, 0.68), (0.24, 0.52), (0.10, 0.34)]
            rot = 0 if n_up else (90 if n_rt else (180 if n_dn else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_n, rot)]), extras
        if cnt == 2 and not (n_up and n_dn) and not (n_lf and n_rt):
            pts_ne = [(0.10, 0.0), (0.90, 0.0), (0.90, 0.10), (1.0, 0.10), (1.0, 0.90), (0.46, 0.90), (0.32, 0.78), (0.22, 0.68), (0.10, 0.54)]
            rot = 0 if (n_up and n_rt) else (90 if (n_rt and n_dn) else (180 if (n_dn and n_lf) else 270))
            return _poly_d([(x + px * s, y + py * s) for px, py in _rotate_unit_pts(pts_ne, rot)]), extras
        lx = 0.0 if n_lf else 0.10
        rx = 1.0 if n_rt else 0.90
        ty = 0.0 if n_up else 0.10
        by = 1.0 if n_dn else 0.90
        return _rect_d(x + lx * s, y + ty * s, (rx - lx) * s, (by - ty) * s), extras

    if style == "woven_loom":
        wb = s * 0.72
        off = (s - wb) * 0.5
        seam = s * 0.065
        cnt = int(n_up) + int(n_dn) + int(n_rt) + int(n_lf)
        if cnt == 0:
            g = s * 0.12
            r = s * 0.14
            return _rounded_rect_d(x + g, y + g, s - 2 * g, s - 2 * g, r, r, r, r), extras
        has_h = n_lf or n_rt
        has_v = n_up or n_dn
        hx0 = x if n_lf else x + off
        hx1 = (x + s) if n_rt else (x + s - off)
        vy0 = y if n_up else y + off
        vy1 = (y + s) if n_dn else (y + s - off)
        if has_h and not has_v:
            rc = 0.0 if (n_lf and n_rt) else s * 0.10
            return _rounded_rect_d(hx0, y + off, hx1 - hx0, wb, 0 if n_lf else rc, 0 if n_rt else rc, 0 if n_rt else rc, 0 if n_lf else rc), extras
        if has_v and not has_h:
            rc = 0.0 if (n_up and n_dn) else s * 0.10
            return _rounded_rect_d(x + off, vy0, wb, vy1 - vy0, 0 if n_up else rc, 0 if n_up else rc, 0 if n_dn else rc, 0 if n_dn else rc), extras
        horiz_over = (row + col) % 2 == 0
        parts = []
        if horiz_over:
            parts.append(_rect_d(hx0, y + off, hx1 - hx0, wb))
            if n_up and off - seam > 0:
                parts.append(_rect_d(x + off, y, wb, off - seam))
            if n_dn and off - seam > 0:
                parts.append(_rect_d(x + off, y + s - off + seam, wb, off - seam))
        else:
            parts.append(_rect_d(x + off, vy0, wb, vy1 - vy0))
            if n_lf and off - seam > 0:
                parts.append(_rect_d(x, y + off, off - seam, wb))
            if n_rt and off - seam > 0:
                parts.append(_rect_d(x + s - off + seam, y + off, off - seam, wb))
        return " ".join(parts), extras

    if style == "swiss_bridge":
        cr = s * 0.39
        hw = s * 0.20
        parts = [_circle_d(cx, cy, cr)]
        if n_up: parts.append(_poly_d([(cx - hw, y), (cx + hw, y), (cx + hw * 1.18, cy), (cx - hw * 1.18, cy)]))
        if n_dn: parts.append(_poly_d([(cx - hw * 1.18, cy), (cx + hw * 1.18, cy), (cx + hw, y + s), (cx - hw, y + s)]))
        if n_lf: parts.append(_poly_d([(x, cy - hw), (cx, cy - hw * 1.18), (cx, cy + hw * 1.18), (x, cy + hw)]))
        if n_rt: parts.append(_poly_d([(cx, cy - hw * 1.18), (x + s, cy - hw), (x + s, cy + hw), (cx, cy + hw * 1.18)]))
        return " ".join(parts), extras

    return _rect_d(x, y, s, s), extras


def build_dots_svg_path(
    modules: Sequence[Sequence[bool]],
    dot_style: str,
    box_size: float,
    off_x: float,
    off_y: float,
    *,
    clear_mask: Optional[Sequence[Sequence[bool]]] = None,
    skip_finders: bool = True,
) -> Tuple[str, List[str]]:
    """
    Build a combined SVG `<path d="...">` string (suitable for `fill-rule="nonzero"`
    and gradient `userSpaceOnUse` fills) for active QR/faux modules, plus any
    secondary accent SVG elements (e.g. `origami_fold` shaded flaps).
    """
    rows = len(modules)
    cols = len(modules[0]) if rows > 0 else 0
    d_chunks: List[str] = []
    accents: List[str] = []

    def _is_finder(r: int, c: int) -> bool:
        if not skip_finders:
            return False
        return (r < 7 and c < 7) or (r < 7 and c >= cols - 7) or (r >= rows - 7 and c < 7)

    def _active(r: int, c: int) -> bool:
        if r < 0 or c < 0 or r >= rows or c >= len(modules[r]):
            return False
        if clear_mask and clear_mask[r][c]:
            return False
        return bool(modules[r][c])

    for r in range(rows):
        row_len = len(modules[r])
        for c in range(row_len):
            if _is_finder(r, c) or not _active(r, c):
                continue
            cell_d, cell_extras = _single_cell_dot_d(
                dot_style,
                off_x + c * box_size,
                off_y + r * box_size,
                box_size,
                r,
                c,
                _active(r - 1, c),
                _active(r + 1, c),
                _active(r, c - 1),
                _active(r, c + 1),
            )
            if cell_d:
                d_chunks.append(cell_d)
            if cell_extras:
                accents.extend(cell_extras)

    return " ".join(d_chunks), accents
