"""
Shared pure SVG path primitive helpers used across silhouette SVGs,
QR dot/eye emitters, and vector frame rendering.
"""

from __future__ import annotations

import math
from typing import Any, List, Sequence, Tuple


def _fmt(v: float) -> str:
    return f"{v:.3f}".rstrip("0").rstrip(".") or "0"


def _rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return f"#{int(rgb[0]):02x}{int(rgb[1]):02x}{int(rgb[2]):02x}"


def _cmds_to_svg_d(
    cmds: Sequence[Tuple[Any, ...]],
    scale: float = 1.0,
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
        elif op == "Q":
            tokens.append(
                f"Q{_fmt(off_x + cmd[1] * scale)},{_fmt(off_y + cmd[2] * scale)} "
                f"{_fmt(off_x + cmd[3] * scale)},{_fmt(off_y + cmd[4] * scale)}"
            )
        elif op == "Z":
            tokens.append("Z")
    return " ".join(tokens)


def _rect_d(x: float, y: float, w: float, h: float, reverse: bool = False) -> str:
    if reverse:
        return f"M{_fmt(x)},{_fmt(y)}v{_fmt(h)}h{_fmt(w)}v{_fmt(-h)}Z"
    return f"M{_fmt(x)},{_fmt(y)}h{_fmt(w)}v{_fmt(h)}h{_fmt(-w)}Z"


def _rounded_rect_d(
    x: float,
    y: float,
    w: float,
    h: float,
    r_tl: float,
    r_tr: float,
    r_br: float,
    r_bl: float,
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

    # Counter-clockwise path for clean hole cutouts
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
    if r <= 0:
        return ""
    sweep = "0" if reverse else "1"
    return (
        f"M{_fmt(cx + r)},{_fmt(cy)}"
        f"A{_fmt(r)},{_fmt(r)} 0 1 {sweep} {_fmt(cx - r)},{_fmt(cy)}"
        f"A{_fmt(r)},{_fmt(r)} 0 1 {sweep} {_fmt(cx + r)},{_fmt(cy)}Z"
    )


def _ellipse_d(cx: float, cy: float, rx: float, ry: float, reverse: bool = False) -> str:
    if rx <= 0 or ry <= 0:
        return ""
    sweep = "0" if reverse else "1"
    return (
        f"M{_fmt(cx + rx)},{_fmt(cy)}"
        f"A{_fmt(rx)},{_fmt(ry)} 0 1 {sweep} {_fmt(cx - rx)},{_fmt(cy)}"
        f"A{_fmt(rx)},{_fmt(ry)} 0 1 {sweep} {_fmt(cx + rx)},{_fmt(cy)}Z"
    )


def _poly_d(pts: Sequence[Tuple[float, float]]) -> str:
    if len(pts) < 2:
        return ""
    head = f"M{_fmt(pts[0][0])},{_fmt(pts[0][1])}"
    rest = "".join(f"L{_fmt(px)},{_fmt(py)}" for px, py in pts[1:])
    return head + rest + "Z"


def _arc_points(cx: float, cy: float, rx: float, ry: float, start_deg: float, end_deg: float, steps: int = 36) -> List[Tuple[float, float]]:
    if end_deg < start_deg:
        end_deg += 360.0
    span = end_deg - start_deg
    n = max(6, int(math.ceil(steps * abs(span) / 360.0)))
    pts: List[Tuple[float, float]] = []
    for i in range(n + 1):
        ang = math.radians(start_deg + (span * i / n))
        pts.append((cx + rx * math.cos(ang), cy + ry * math.sin(ang)))
    return pts


def arc_d(x0: float, y0: float, x1: float, y1: float, start_deg: float, end_deg: float) -> str:
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    rx = max(0.01, (x1 - x0) * 0.5)
    ry = max(0.01, (y1 - y0) * 0.5)
    pts = _arc_points(cx, cy, rx, ry, start_deg, end_deg)
    return f"M{_fmt(pts[0][0])},{_fmt(pts[0][1])}" + "".join(f"L{_fmt(px)},{_fmt(py)}" for px, py in pts[1:])


def chord_d(x0: float, y0: float, x1: float, y1: float, start_deg: float, end_deg: float) -> str:
    return arc_d(x0, y0, x1, y1, start_deg, end_deg) + "Z"


def pieslice_d(x0: float, y0: float, x1: float, y1: float, start_deg: float, end_deg: float) -> str:
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    rx = max(0.01, (x1 - x0) * 0.5)
    ry = max(0.01, (y1 - y0) * 0.5)
    pts = _arc_points(cx, cy, rx, ry, start_deg, end_deg)
    return _poly_d([(cx, cy), *pts])


def squircle_d(x: float, y: float, w: float, h: float, inset_frac: float = 0.04, ctrl: float = 0.05) -> str:
    pad_x = w * inset_frac
    pad_y = h * inset_frac
    x0, y0 = x + pad_x, y + pad_y
    x1, y1 = x + w - pad_x, y + h - pad_y
    xm, ym = (x0 + x1) * 0.5, (y0 + y1) * 0.5
    cw, ch = w * ctrl, h * ctrl
    return (
        f"M{_fmt(xm)},{_fmt(y0)} "
        f"C{_fmt(x1 - cw)},{_fmt(y0)} {_fmt(x1)},{_fmt(y0 + ch)} {_fmt(x1)},{_fmt(ym)} "
        f"C{_fmt(x1)},{_fmt(y1 - ch)} {_fmt(x1 - cw)},{_fmt(y1)} {_fmt(xm)},{_fmt(y1)} "
        f"C{_fmt(x0 + cw)},{_fmt(y1)} {_fmt(x0)},{_fmt(y1 - ch)} {_fmt(x0)},{_fmt(ym)} "
        f"C{_fmt(x0)},{_fmt(y0 + ch)} {_fmt(x0 + cw)},{_fmt(y0)} {_fmt(xm)},{_fmt(y0)}Z"
    )
