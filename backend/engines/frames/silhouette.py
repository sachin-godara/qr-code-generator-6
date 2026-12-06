"""
Silhouette Camouflage ("Shape-Morph") Frame Engine.

Renders the valid QR matrix + protected quiet-zone moat securely inside
an iconic Bezier contour while filling the surrounding silhouette area with
grid-aligned decorative faux QR modules matching the active dot drawer and
gradient palette, plus pure SVG vector export and contour-hugging shadows.
"""

from __future__ import annotations

import colorsys
import json
import math
from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from qrcode.image.styles.moduledrawers import SquareModuleDrawer
from qrcode.main import ActiveWithNeighbors

from engines.core.utils import hex_to_rgb
from engines.dots import MODULE_DRAWER_REGISTRY


# Path commands use normalized coordinates [0..1] x [0..aspect_ratio]:
#   ("M", x, y)
#   ("L", x, y)
#   ("C", cx1, cy1, cx2, cy2, x, y)
#   ("Z",)
ContourCmd = Tuple[Any, ...]

_MANIFEST_PATH = Path(__file__).resolve().parents[2] / "assets" / "silhouettes_manifest.json"

_OVERFLOW_DOT_STYLES = frozenset({
    "isometric_3d",
    "love_gifts",
    "music_notes",
    "leaf_connect",
    "circuit_bridge",
    "shield_connect",
    "pipe_connect",
    "block_bridge",
})

_OUTLINE_WEIGHT_MULT = {
    "thin": 0.65,
    "medium": 1.0,
    "bold": 1.45,
}


def _ellipse_bezier_cmds(
    cx: float, cy: float, rx: float, ry: float, angle_deg: float = 0.0
) -> List[ContourCmd]:
    """Generate a smooth closed 4-segment cubic Bezier ellipse rotated by angle_deg."""
    k = 0.5522847498
    rad = math.radians(angle_deg)
    cos_a = math.cos(rad)
    sin_a = math.sin(rad)

    def xform(lx: float, ly: float) -> Tuple[float, float]:
        return (
            round(cx + lx * cos_a - ly * sin_a, 5),
            round(cy + lx * sin_a + ly * cos_a, 5),
        )

    p0 = xform(0.0, -ry)
    p1 = xform(rx, 0.0)
    p2 = xform(0.0, ry)
    p3 = xform(-rx, 0.0)

    c0a, c0b = xform(rx * k, -ry), xform(rx, -ry * k)
    c1a, c1b = xform(rx, ry * k), xform(rx * k, ry)
    c2a, c2b = xform(-rx * k, ry), xform(-rx, ry * k)
    c3a, c3b = xform(-rx, -ry * k), xform(-rx * k, -ry)

    return [
        ("M", p0[0], p0[1]),
        ("C", c0a[0], c0a[1], c0b[0], c0b[1], p1[0], p1[1]),
        ("C", c1a[0], c1a[1], c1b[0], c1b[1], p2[0], p2[1]),
        ("C", c2a[0], c2a[1], c2b[0], c2b[1], p3[0], p3[1]),
        ("C", c3a[0], c3a[1], c3b[0], c3b[1], p0[0], p0[1]),
        ("Z",),
    ]


def _rounded_rect_cmds(x: float, y: float, w: float, h: float, r: float) -> List[ContourCmd]:
    """Generate a smooth cubic Bezier rounded rectangle path."""
    r = min(r, w * 0.5, h * 0.5)
    k = 0.5522847498 * r
    x2, y2 = x + w, y + h
    return [
        ("M", x + r, y),
        ("L", x2 - r, y),
        ("C", x2 - r + k, y, x2, y + r - k, x2, y + r),
        ("L", x2, y2 - r),
        ("C", x2, y2 - r + k, x2 - r + k, y2, x2 - r, y2),
        ("L", x + r, y2),
        ("C", x + r - k, y2, x, y2 - r + k, x, y2 - r),
        ("L", x, y + r),
        ("C", x, y + r - k, x + r - k, y, x + r, y),
        ("Z",),
    ]


def _floral_cloud_cmds(cx: float = 0.5, cy: float = 0.5) -> List[ContourCmd]:
    """Generate an organic 12-lobe floral cloud contour for wildflower_scatter."""
    pts: List[Tuple[float, float]] = []
    steps = 72
    for i in range(steps):
        ang = (i / steps) * 2.0 * math.pi
        r = 0.45 + 0.032 * math.cos(10.0 * ang) + 0.015 * math.sin(6.0 * ang)
        pts.append((round(cx + r * math.cos(ang), 5), round(cy + r * math.sin(ang), 5)))
    cmds: List[ContourCmd] = [("M", pts[0][0], pts[0][1])]
    for px, py in pts[1:]:
        cmds.append(("L", px, py))
    cmds.append(("Z",))
    return cmds


def _load_silhouette_specs() -> Dict[str, Dict[str, Any]]:
    """Load canonical silhouette specs from backend/assets/silhouettes_manifest.json."""
    with _MANIFEST_PATH.open("r", encoding="utf-8") as fh:
        raw = json.load(fh)
    specs: Dict[str, Dict[str, Any]] = {}
    for sid, entry in raw.items():
        spec = dict(entry)
        spec["contour_paths"] = [
            [tuple(cmd) for cmd in path] for path in entry.get("contour_paths", [])
        ]
        specs[sid] = spec
    return specs


SILHOUETTE_SPECS: Dict[str, Dict[str, Any]] = _load_silhouette_specs()


def reload_silhouette_specs() -> Dict[str, Dict[str, Any]]:
    """Reload SILHOUETTE_SPECS from disk (useful after manifest sync in tests)."""
    SILHOUETTE_SPECS.clear()
    SILHOUETTE_SPECS.update(_load_silhouette_specs())
    return SILHOUETTE_SPECS


def _flatten_contour_cmds(
    cmds: Sequence[ContourCmd], width: float, height: float, curve_steps: int = 24
) -> List[Tuple[float, float]]:
    """Evaluate normalized Bezier commands into pixel-space polygon vertices."""
    pts: List[Tuple[float, float]] = []
    cur_x, cur_y = 0.0, 0.0
    start_x, start_y = 0.0, 0.0
    scale = float(width)

    for cmd in cmds:
        op = cmd[0]
        if op == "M":
            cur_x, cur_y = cmd[1] * scale, cmd[2] * scale
            start_x, start_y = cur_x, cur_y
            pts.append((cur_x, cur_y))
        elif op == "L":
            cur_x, cur_y = cmd[1] * scale, cmd[2] * scale
            pts.append((cur_x, cur_y))
        elif op == "C":
            cx1, cy1, cx2, cy2, ex, ey = (
                cmd[1] * scale,
                cmd[2] * scale,
                cmd[3] * scale,
                cmd[4] * scale,
                cmd[5] * scale,
                cmd[6] * scale,
            )
            p0x, p0y = cur_x, cur_y
            for step in range(1, curve_steps + 1):
                t = step / float(curve_steps)
                mt = 1.0 - t
                mt2 = mt * mt
                t2 = t * t
                x = mt2 * mt * p0x + 3.0 * mt2 * t * cx1 + 3.0 * mt * t2 * cx2 + t2 * t * ex
                y = mt2 * mt * p0y + 3.0 * mt2 * t * cy1 + 3.0 * mt * t2 * cy2 + t2 * t * ey
                pts.append((x, y))
            cur_x, cur_y = ex, ey
        elif op == "Z":
            if pts and (abs(cur_x - start_x) > 0.5 or abs(cur_y - start_y) > 0.5):
                pts.append((start_x, start_y))
    return pts


def _points_in_polygon_batch(
    px: np.ndarray, py: np.ndarray, poly: Sequence[Tuple[float, float]]
) -> np.ndarray:
    """Vectorized ray-casting check matching JS pointInPolygon over flattened 1D arrays."""
    n = len(poly)
    if n < 3:
        return np.zeros(px.shape, dtype=bool)
    arr = np.asarray(poly, dtype=np.float32)
    x1 = arr[:, 0]
    y1 = arr[:, 1]
    x2 = np.roll(x1, 1)
    y2 = np.roll(y1, 1)
    dy = y2 - y1
    dy = np.where(np.abs(dy) < 1e-9, 1e-9, dy)

    px_c = px[:, None]
    py_c = py[:, None]
    cond_y = (y1[None, :] > py_c) != (y2[None, :] > py_c)
    x_int = ((x2[None, :] - x1[None, :]) * (py_c - y1[None, :])) / dy[None, :] + x1[None, :]
    crossings = np.sum(cond_y & (px_c < x_int), axis=1)
    return (crossings % 2) == 1


def _inset_inside_contours_mask(
    cx_grid: np.ndarray,
    cy_grid: np.ndarray,
    inset: float,
    polygons: Sequence[Sequence[Tuple[float, float]]],
) -> np.ndarray:
    """Return boolean mask (rows, cols) matching TS 5-point isInsetInsideContours."""
    shape = cx_grid.shape
    fx = cx_grid.ravel().astype(np.float32)
    fy = cy_grid.ravel().astype(np.float32)

    if inset > 0.5:
        probes = [
            (fx, fy),
            (fx - inset, fy),
            (fx + inset, fy),
            (fx, fy - inset),
            (fx, fy + inset),
        ]
    else:
        probes = [(fx, fy)]

    all_ok = np.ones(fx.shape, dtype=bool)
    for px, py in probes:
        in_any = np.zeros(fx.shape, dtype=bool)
        for poly in polygons:
            in_any |= _points_in_polygon_batch(px, py, poly)
        all_ok &= in_any
    return all_ok.reshape(shape)


def _cell_hash(dr: int, dc: int, seed: int = 1337) -> float:
    """Deterministic spatial hash in [0, 1) invariant to canvas scaling."""
    x = ((dr * 374761393) ^ (dc * 668265263) ^ (seed * 1442695041)) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 1274126177) & 0xFFFFFFFF
    x = x ^ (x >> 16)
    return (x & 0xFFFFFF) / 16777216.0


def _compute_gradient_rgb_array(
    width: int,
    height: int,
    gradient_type: str,
    fg_start: Tuple[int, int, int],
    fg_end: Tuple[int, int, int],
) -> np.ndarray:
    """Compute (height, width, 3) uint8 color field matching qr_engine gradient types."""
    if gradient_type == "Solid Color" or fg_start == fg_end:
        arr = np.empty((height, width, 3), dtype=np.uint8)
        arr[..., 0] = fg_start[0]
        arr[..., 1] = fg_start[1]
        arr[..., 2] = fg_start[2]
        return arr

    y_coords = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    x_coords = np.linspace(0.0, 1.0, width, dtype=np.float32)[None, :]

    if gradient_type in ("Vertical Gradient", "Linear Vertical"):
        ratio = np.broadcast_to(y_coords, (height, width))
    elif gradient_type in ("Horizontal Gradient", "Linear Horizontal"):
        ratio = np.broadcast_to(x_coords, (height, width))
    elif gradient_type in ("Radial Gradient", "Radial Center"):
        dx = x_coords - 0.5
        dy = y_coords - 0.5
        ratio = np.clip(np.sqrt(dx * dx + dy * dy) * 1.42, 0.0, 1.0)
    elif gradient_type == "Diagonal (TR to BL)":
        ratio = np.clip(((1.0 - x_coords) + y_coords) * 0.5, 0.0, 1.0)
    else:  # Diagonal (TL to BR)
        ratio = np.clip((x_coords + y_coords) * 0.5, 0.0, 1.0)

    out = np.empty((height, width, 3), dtype=np.uint8)
    for ch in range(3):
        out[..., ch] = np.clip(
            fg_start[ch] + (fg_end[ch] - fg_start[ch]) * ratio, 0, 255
        ).astype(np.uint8)
    return out


def _blend_rgb(c1: Tuple[int, int, int], c2: Tuple[int, int, int], t: float) -> Tuple[int, int, int]:
    t = max(0.0, min(1.0, float(t)))
    return (
        int(round(c1[0] * (1.0 - t) + c2[0] * t)),
        int(round(c1[1] * (1.0 - t) + c2[1] * t)),
        int(round(c1[2] * (1.0 - t) + c2[2] * t)),
    )


def _derive_floral_palette(
    fg_start: Tuple[int, int, int],
    fg_end: Tuple[int, int, int],
    back_rgb: Tuple[int, int, int],
    color_mode: str,
) -> Tuple[Tuple[int, int, int], Tuple[int, int, int], Tuple[int, int, int]]:
    """Derive blossom-core, mini-heart, and leaf colors harmonized with active palette."""
    is_default_violet = (
        abs(fg_start[0] - 124) <= 18
        and abs(fg_start[1] - 58) <= 18
        and abs(fg_start[2] - 237) <= 18
        and color_mode == "match_dots"
        and (back_rgb[0] + back_rgb[1] + back_rgb[2]) / 3.0 > 180
    )
    if is_default_violet:
        return (244, 63, 94), (236, 72, 153), (16, 185, 129)

    r, g, b = fg_start[0] / 255.0, fg_start[1] / 255.0, fg_start[2] / 255.0
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    bg_lum = (0.299 * back_rgb[0] + 0.587 * back_rgb[1] + 0.114 * back_rgb[2]) / 255.0

    def hsv_rgb(hh: float, ss: float, vv: float) -> Tuple[int, int, int]:
        cr, cg, cb = colorsys.hsv_to_rgb(hh % 1.0, max(0.0, min(1.0, ss)), max(0.0, min(1.0, vv)))
        return (int(round(cr * 255)), int(round(cg * 255)), int(round(cb * 255)))

    if s < 0.12:
        # Monochrome or inverted grayscale palette: harmonize cleanly
        target_v = 0.85 if bg_lum < 0.45 else 0.32
        return (
            _blend_rgb(fg_start, fg_end, 0.5),
            hsv_rgb(0.94, 0.45, target_v),
            hsv_rgb(0.42, 0.40, target_v),
        )

    core = fg_end if fg_end != fg_start else hsv_rgb(h + 0.08, max(0.55, s), max(0.55, v))
    heart = hsv_rgb(h - 0.07, max(0.55, s * 0.95), min(0.92, max(0.45, v)))
    leaf = hsv_rgb(h + 0.32, max(0.48, s * 0.85), max(0.45, min(0.85, v)))
    return core, heart, leaf


def _parse_shadow_rgb(shadow_color: str, effect_shadow: str) -> Tuple[int, int, int]:
    """Parse hex or rgb/rgba shadow string safely."""
    s_color = str(shadow_color or "").strip()
    if s_color.startswith("#"):
        clean_hex = s_color.lstrip("#")[:6]
        if len(clean_hex) == 6 and all(c in "0123456789abcdefABCDEF" for c in clean_hex):
            return hex_to_rgb("#" + clean_hex)
    elif s_color.startswith("rgb"):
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


class _MockFauxColorMask:
    def __init__(self, back_color: Tuple[int, int, int, int]):
        self.back_color = back_color


class _MockFauxQRImage:
    """Lightweight surface compatible with all qrcode + custom_drawers dot drawers."""

    def __init__(self, width: int, height: int, box_size: int):
        self._img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        self.box_size = box_size
        self.mode = "RGBA"
        self.paint_color = (0, 0, 0, 255)
        self.color_mask = _MockFauxColorMask((0, 0, 0, 0))


def _render_faux_modules_layer(
    faux_grid: np.ndarray,
    box_size: int,
    dot_style: str,
    gradient_type: str,
    fg_start: Tuple[int, int, int],
    fg_end: Tuple[int, int, int],
    cell_motif: Optional[str],
    cx_grid: int,
    cy_grid: int,
    color_mode: str,
    back_rgb: Tuple[int, int, int],
) -> Image.Image:
    """Render faux QR modules over transparent canvas reusing MODULE_DRAWER_REGISTRY."""
    rows, cols = faux_grid.shape
    w = max(1, cols * box_size)
    h = max(1, rows * box_size)

    mock = _MockFauxQRImage(w, h, box_size)
    drawer_cls = MODULE_DRAWER_REGISTRY.get(dot_style, SquareModuleDrawer)
    drawer = drawer_cls()
    drawer.initialize(mock)
    needs_neighbors = bool(getattr(drawer, "needs_neighbors", False))

    def is_on(rr: int, cc: int) -> bool:
        return 0 <= rr < rows and 0 <= cc < cols and bool(faux_grid[rr, cc])

    floral_cells: List[Tuple[int, int, float]] = []

    for r in range(rows):
        for c in range(cols):
            if not faux_grid[r, c]:
                continue
            dr = r - cy_grid
            dc = c - cx_grid
            if cell_motif == "floral":
                floral_roll = _cell_hash(dr, dc, seed=9091)
                if floral_roll < 0.30:
                    floral_cells.append((r, c, floral_roll))
                    continue

            px = c * box_size
            py = r * box_size
            box = [[px, py], [px + box_size, py + box_size]]
            if needs_neighbors:
                active = ActiveWithNeighbors(
                    NW=is_on(r - 1, c - 1),
                    N=is_on(r - 1, c),
                    NE=is_on(r - 1, c + 1),
                    W=is_on(r, c - 1),
                    me=True,
                    E=is_on(r, c + 1),
                    SW=is_on(r + 1, c - 1),
                    S=is_on(r + 1, c),
                    SE=is_on(r + 1, c + 1),
                )
                drawer.drawrect(box, active)
            else:
                drawer.drawrect(box, True)

    alpha_arr = np.array(mock._img)[..., 3]
    grad_rgb = _compute_gradient_rgb_array(w, h, gradient_type, fg_start, fg_end)
    out_arr = np.zeros((h, w, 4), dtype=np.uint8)
    out_arr[..., :3] = grad_rgb
    out_arr[..., 3] = alpha_arr
    layer = Image.fromarray(out_arr, mode="RGBA")

    if floral_cells:
        core_rgb, heart_rgb, leaf_rgb = _derive_floral_palette(fg_start, fg_end, back_rgb, color_mode)
        fdraw = ImageDraw.Draw(layer)
        s = float(box_size)
        for r, c, roll in floral_cells:
            cx = (c + 0.5) * s
            cy = (r + 0.5) * s
            if roll < 0.16:
                petal_r = max(1.8, s * 0.25)
                ring_r = max(1.8, s * 0.28)
                for p in range(5):
                    ang = p * (2.0 * math.pi / 5.0) - math.pi / 2.0
                    px = cx + ring_r * math.cos(ang)
                    py = cy + ring_r * math.sin(ang)
                    fdraw.ellipse(
                        [px - petal_r, py - petal_r, px + petal_r, py + petal_r],
                        fill=fg_start + (240,),
                    )
                core_r = max(1.2, s * 0.16)
                fdraw.ellipse(
                    [cx - core_r, cy - core_r, cx + core_r, cy + core_r],
                    fill=core_rgb + (245,),
                )
            elif roll < 0.24:
                hr = max(1.6, s * 0.22)
                top_y = cy - s * 0.10
                fdraw.ellipse([cx - 2 * hr, top_y - hr, cx, top_y + hr], fill=heart_rgb + (235,))
                fdraw.ellipse([cx, top_y - hr, cx + 2 * hr, top_y + hr], fill=heart_rgb + (235,))
                fdraw.polygon(
                    [(cx - 2 * hr, top_y + 0.2 * hr), (cx + 2 * hr, top_y + 0.2 * hr), (cx, cy + s * 0.40)],
                    fill=heart_rgb + (235,),
                )
            else:
                lpts = _flatten_contour_cmds(
                    _ellipse_bezier_cmds(0.5, 0.5, 0.22, 0.42, 35.0),
                    max(4, int(s)),
                    max(4, int(s)),
                    curve_steps=10,
                )
                shifted = [(px - s * 0.5 + cx, py - s * 0.5 + cy) for px, py in lpts]
                fdraw.polygon(shifted, fill=leaf_rgb + (225,))

    return layer


def _resolve_role_rgba(
    role: Optional[str],
    accent_rgb: Tuple[int, int, int],
    card_bg_rgb: Tuple[int, int, int],
    alpha: float = 1.0,
) -> Optional[Tuple[int, int, int, int]]:
    if not role:
        return None
    a = max(0, min(255, int(round(alpha * 255))))
    if role == "accent":
        return accent_rgb + (a,)
    if role == "accent_dark":
        return tuple(max(0, c - 28) for c in accent_rgb) + (a,)
    if role == "accent_light":
        return _blend_rgb(accent_rgb, (255, 255, 255), 0.35) + (a,)
    if role == "highlight":
        return (255, 255, 255, a)
    if role == "card_bg":
        return card_bg_rgb + (a,)
    return accent_rgb + (a,)


def _draw_silhouette_accents(
    canvas: Image.Image,
    accents: Sequence[Dict[str, Any]],
    width: int,
    height: int,
    accent_rgb: Tuple[int, int, int],
    card_bg_rgb: Tuple[int, int, int],
    offset_x: int = 0,
    offset_y: int = 0,
) -> None:
    """Draw structural silhouette props at 2x supersampling outside the QR quiet zone."""
    if not accents:
        return

    ss = 2 if max(width, height) <= 2048 else 1
    w = float(width * ss)
    layer = Image.new("RGBA", (width * ss, height * ss), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    for acc in accents:
        atype = acc.get("type")
        alpha = float(acc.get("alpha", 1.0))
        fill_col = _resolve_role_rgba(acc.get("fill_role"), accent_rgb, card_bg_rgb, alpha)
        outline_col = _resolve_role_rgba(acc.get("outline_role"), accent_rgb, card_bg_rgb, 1.0)
        stroke_col = _resolve_role_rgba(acc.get("stroke_role"), accent_rgb, card_bg_rgb, alpha)
        stroke_w = max(1, int(round(w * float(acc.get("stroke_factor", 0.008)))))

        if atype == "rounded_rect":
            x0 = acc["x"] * w
            y0 = acc["y"] * w
            x1 = (acc["x"] + acc["w"]) * w
            y1 = (acc["y"] + acc["h"]) * w
            rad = max(2, int(round(acc.get("r", 0.015) * w)))
            draw.rounded_rectangle(
                [x0, y0, x1, y1],
                radius=rad,
                fill=fill_col,
                outline=outline_col,
                width=stroke_w if outline_col else 0,
            )
        elif atype == "ellipse":
            pts = _flatten_contour_cmds(
                _ellipse_bezier_cmds(acc["cx"], acc["cy"], acc["rx"], acc["ry"], acc.get("angle", 0.0)),
                width * ss,
                height * ss,
                curve_steps=18,
            )
            if fill_col:
                draw.polygon(pts, fill=fill_col)
            if outline_col:
                draw.line(pts + [pts[0]], fill=outline_col, width=stroke_w, joint="curve")
        elif atype == "circle":
            cx, cy, rad = acc["cx"] * w, acc["cy"] * w, max(2.0, acc["r"] * w)
            draw.ellipse(
                [cx - rad, cy - rad, cx + rad, cy + rad],
                fill=fill_col,
                outline=outline_col,
                width=stroke_w if outline_col else 0,
            )
        elif atype == "line":
            draw.line(
                [(acc["x1"] * w, acc["y1"] * w), (acc["x2"] * w, acc["y2"] * w)],
                fill=stroke_col,
                width=stroke_w,
            )
        elif atype == "stroke_path":
            pts = _flatten_contour_cmds(acc["cmds"], width * ss, height * ss, curve_steps=20)
            draw.line(pts, fill=stroke_col, width=stroke_w, joint="curve")
        elif atype == "fill_path":
            pts = _flatten_contour_cmds(acc["cmds"], width * ss, height * ss, curve_steps=20)
            if fill_col:
                draw.polygon(pts, fill=fill_col)
            if outline_col:
                draw.line(pts, fill=outline_col, width=stroke_w, joint="curve")

    if ss > 1:
        layer = layer.resize((width, height), Image.Resampling.LANCZOS)
    canvas.paste(layer, (offset_x, offset_y), layer)


def _compute_contour_shadow_padding(
    canvas_w: int,
    canvas_h: int,
    effect_shadow: str,
    bg_transparent: bool,
    canvas_border_width: int,
) -> Tuple[int, int, int, int]:
    """Return (blur_r, offset_y, margin_x, margin_y) when silhouette casts contour shadow."""
    if bg_transparent or canvas_border_width > 0 or effect_shadow == "none":
        return 0, 0, 0, 0
    scale = max(canvas_w, canvas_h) / 300.0
    raw_blur = (25 if effect_shadow == "soft" else (35 if effect_shadow == "elevated" else 30)) * scale
    blur_r = max(1, min(140, int(raw_blur)))
    raw_offset = (12 if effect_shadow == "elevated" else (6 if effect_shadow == "soft" else 0)) * scale
    offset_y = max(0, min(70, int(raw_offset)))
    margin_x = int(round(blur_r * 1.6))
    margin_y = int(round(blur_r * 1.6)) + offset_y
    return blur_r, offset_y, margin_x, margin_y


def _resolve_faux_step(modules_count: int, faux_scale: str) -> int:
    mode = (faux_scale or "auto").strip().lower()
    if mode == "bold":
        return 2
    if mode == "fine":
        return 1
    if modules_count >= 73:
        return 3
    if modules_count >= 41:
        return 2
    return 1


def _resolve_palette(
    spec: Dict[str, Any],
    dots_color: str,
    dots_color_end: str,
    gradient_type: str,
    bg_color: str,
    frame_color: str,
    silhouette_color_mode: str,
    silhouette_color: str,
) -> Tuple[Tuple[int, int, int], Tuple[int, int, int], str, Tuple[int, int, int], Tuple[int, int, int]]:
    dots_rgb = hex_to_rgb(dots_color) if str(dots_color).startswith("#") else (0, 0, 0)
    dots_end_rgb = (
        hex_to_rgb(dots_color_end)
        if str(dots_color_end).startswith("#") and gradient_type != "Solid Color"
        else dots_rgb
    )
    custom_rgb = hex_to_rgb(silhouette_color) if str(silhouette_color).startswith("#") else hex_to_rgb(spec["default_color"])
    frame_rgb = hex_to_rgb(frame_color) if str(frame_color).startswith("#") else dots_rgb
    back_rgb = hex_to_rgb(bg_color) if str(bg_color).startswith("#") else (255, 255, 255)

    c_mode = (silhouette_color_mode or "match_dots").lower()
    if c_mode == "custom":
        return custom_rgb, custom_rgb, "Solid Color", custom_rgb, back_rgb
    if c_mode == "match_frame":
        return frame_rgb, frame_rgb, "Solid Color", frame_rgb, back_rgb
    return dots_rgb, dots_end_rgb, gradient_type, dots_rgb, back_rgb


def apply_silhouette_frame(
    qr_img: Image.Image,
    silhouette_style: str = "none",
    modules_count: int = 29,
    box_size: int = 10,
    quiet_zone: int = 4,
    dot_style: str = "square",
    dots_color: str = "#000000",
    dots_color_end: str = "#000000",
    gradient_type: str = "Solid Color",
    bg_color: str = "#ffffff",
    bg_transparent: bool = False,
    frame_color: str = "#18181b",
    silhouette_color_mode: str = "match_dots",
    silhouette_color: str = "#2563eb",
    silhouette_outline: bool = True,
    silhouette_density: float = 0.48,
    silhouette_surface: str = "clean",
    silhouette_faux_scale: str = "auto",
    silhouette_outline_weight: str = "medium",
    effect_shadow: str = "none",
    effect_shadow_color: str = "rgba(0,0,0,0.2)",
    canvas_border_width: int = 0,
) -> Image.Image:
    """Wrap qr_img inside a Silhouette Camouflage contour filled with matching faux modules."""
    style = (silhouette_style or "none").strip().lower()
    if style == "none" or style not in SILHOUETTE_SPECS:
        return qr_img

    spec = SILHOUETTE_SPECS[style]
    s = max(1, int(box_size))
    qr_rgba = qr_img.convert("RGBA") if qr_img.mode != "RGBA" else qr_img
    qr_w, qr_h = qr_rgba.size

    slot = spec["qr_slot"]
    aspect = float(spec.get("aspect_ratio", 1.0))

    raw_canvas_w = max(qr_w / slot["size_ratio"], qr_w + s * 8)
    cols = max(modules_count + 2 * quiet_zone + 8, int(round(raw_canvas_w / s)))
    if (cols - (modules_count + 2 * quiet_zone)) % 2 != 0 and abs(slot["cx"] - 0.5) < 0.01:
        cols += 1
    rows = max(cols, int(round(cols * aspect)))

    canvas_w = cols * s
    canvas_h = rows * s

    qr_cells = int(round(qr_w / float(s)))
    if qr_cells <= 0:
        qr_cells = modules_count + 2 * quiet_zone

    qr_col = max(2, min(cols - qr_cells - 2, int(round(cols * slot["cx"] - qr_cells / 2.0))))
    qr_row = max(2, min(rows - qr_cells - 2, int(round(rows * slot["cy"] - qr_cells / 2.0))))
    qr_x = qr_col * s
    qr_y = qr_row * s

    faux_start, faux_end, faux_grad, outline_rgb, back_rgb = _resolve_palette(
        spec, dots_color, dots_color_end, gradient_type, bg_color, frame_color,
        silhouette_color_mode, silhouette_color,
    )
    surface = (silhouette_surface or "clean").strip().lower()
    weight_mult = _OUTLINE_WEIGHT_MULT.get((silhouette_outline_weight or "medium").lower(), 1.0)
    stroke_w = max(2, int(round(canvas_w * float(spec.get("stroke_factor", 0.017)) * weight_mult)))

    # Sticker die-cut mode adds outer halo margin around contour
    sticker_pad = max(4, int(round(stroke_w * 2.2))) if surface == "sticker" else 0
    blur_r, shadow_off_y, shadow_mx, shadow_my = _compute_contour_shadow_padding(
        canvas_w, canvas_h, effect_shadow, bg_transparent, canvas_border_width
    )
    pad_x = max(sticker_pad, shadow_mx)
    pad_top = max(sticker_pad, shadow_my - shadow_off_y)
    pad_bot = max(sticker_pad, shadow_my)
    total_w = canvas_w + pad_x * 2
    total_h = canvas_h + pad_top + pad_bot

    # Build antialiased contour fill mask + unified 5-point faux grid mask
    fill_mask = Image.new("L", (canvas_w, canvas_h), 0)
    fill_draw = ImageDraw.Draw(fill_mask)
    polygons: List[List[Tuple[float, float]]] = []
    for cmds in spec["contour_paths"]:
        poly = _flatten_contour_cmds(cmds, canvas_w, canvas_h)
        polygons.append(poly)
        fill_draw.polygon(poly, fill=255)

    cell_motif = spec.get("cell_motif")
    is_overflow_drawer = dot_style in _OVERFLOW_DOT_STYLES or cell_motif == "floral"
    data_col0 = qr_col + quiet_zone
    data_row0 = qr_row + quiet_zone
    effective_moat = max(4 if (is_overflow_drawer or bg_transparent) else 3, int(quiet_zone))
    moat_x0 = (data_col0 - effective_moat) * s
    moat_x1 = (data_col0 + modules_count + effective_moat) * s
    moat_y0 = (data_row0 - effective_moat) * s
    moat_y1 = (data_row0 + modules_count + effective_moat) * s

    faux_step = _resolve_faux_step(modules_count, silhouette_faux_scale)
    s_faux = s * faux_step
    inset_margin = stroke_w + max(2, s_faux // 2)

    c_off = qr_col % faux_step
    r_off = qr_row % faux_step
    scols = max(1, (cols - c_off) // faux_step)
    srows = max(1, (rows - r_off) // faux_step)

    sc_idx = np.arange(scols, dtype=np.float32)
    sr_idx = np.arange(srows, dtype=np.float32)
    grid_cx = c_off * s + (sc_idx[None, :] + 0.5) * s_faux
    grid_cy = r_off * s + (sr_idx[:, None] + 0.5) * s_faux
    grid_cx = np.broadcast_to(grid_cx, (srows, scols))
    grid_cy = np.broadcast_to(grid_cy, (srows, scols))

    inside_mask = _inset_inside_contours_mask(grid_cx, grid_cy, inset_margin, polygons)

    density = max(0.25, min(0.70, float(silhouette_density)))
    radial_fade = bool(spec.get("radial_fade", False))
    cx_super = int(round((cols * slot["cx"] - c_off) / faux_step))
    cy_super = int(round((rows * slot["cy"] - r_off) / faux_step))
    max_rad = max(6.0, float(max(scols, srows)) * 0.48)

    faux_grid = np.zeros((srows, scols), dtype=bool)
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
            thresh = density
            if radial_fade:
                dist_norm = math.hypot(dr, dc) / max_rad
                thresh = density * max(0.32, 1.05 - 0.55 * dist_norm)

            if _cell_hash(dr, dc) < thresh:
                faux_grid[sr, sc] = True

    outer_bg = (0, 0, 0, 0) if bg_transparent else (back_rgb + (255,))
    out = Image.new("RGBA", (total_w, total_h), outer_bg)

    # 1. Optional contour-hugging drop shadow / neon glow
    if blur_r > 0:
        shadow_rgb = _parse_shadow_rgb(effect_shadow_color, effect_shadow)
        s_alpha = 105 if effect_shadow == "soft" else (170 if effect_shadow == "elevated" else 220)
        shadow_shape = Image.new("L", (canvas_w, canvas_h), 0)
        if sticker_pad > 0:
            s_draw = ImageDraw.Draw(shadow_shape)
            for poly in polygons:
                s_draw.polygon(poly, fill=s_alpha)
                s_draw.line(poly, fill=s_alpha, width=sticker_pad * 2, joint="curve")
        else:
            shadow_shape.paste(s_alpha, mask=fill_mask)

        down = max(1, min(4, int(max(canvas_w, canvas_h) / 350)))
        sw = max(1, total_w // down)
        sh = max(1, total_h // down)
        sc_w = max(1, canvas_w // down)
        sc_h = max(1, canvas_h // down)
        small_mask = shadow_shape.resize((sc_w, sc_h), Image.Resampling.BILINEAR)
        small_canvas = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
        small_patch = Image.new("RGBA", (sc_w, sc_h), shadow_rgb + (255,))
        small_canvas.paste(
            small_patch,
            (pad_x // down, (pad_top + shadow_off_y) // down),
            small_mask,
        )
        small_canvas = small_canvas.filter(ImageFilter.GaussianBlur(max(1, blur_r // down)))
        blurred = small_canvas.resize((total_w, total_h), Image.Resampling.BILINEAR)
        out = Image.alpha_composite(out, blurred)

    # 2. Optional die-cut sticker outer halo
    if surface == "sticker":
        bg_lum = (0.299 * back_rgb[0] + 0.587 * back_rgb[1] + 0.114 * back_rgb[2]) / 255.0
        halo_rgb = (255, 255, 255) if (bg_transparent or bg_lum < 0.45) else (255, 255, 255)
        ss_st = 2 if max(total_w, total_h) <= 2048 else 1
        halo_mask = Image.new("L", (total_w * ss_st, total_h * ss_st), 0)
        hdraw = ImageDraw.Draw(halo_mask)
        for cmds in spec["contour_paths"]:
            hpoly = [
                (px + pad_x * ss_st, py + pad_top * ss_st)
                for px, py in _flatten_contour_cmds(cmds, canvas_w * ss_st, canvas_h * ss_st)
            ]
            hdraw.polygon(hpoly, fill=255)
            hdraw.line(hpoly, fill=255, width=sticker_pad * 2 * ss_st, joint="curve")
        if ss_st > 1:
            halo_mask = halo_mask.resize((total_w, total_h), Image.Resampling.LANCZOS)
        halo_patch = Image.new("RGBA", (total_w, total_h), halo_rgb + (255,))
        out.paste(halo_patch, (0, 0), halo_mask)
        if not bg_transparent and bg_lum >= 0.85:
            # Subtle hairline ring so white die-cut sticker reads on white backgrounds
            rim_mask = Image.new("L", (total_w, total_h), 0)
            rdraw = ImageDraw.Draw(rim_mask)
            for cmds in spec["contour_paths"]:
                rpoly = [(px + pad_x, py + pad_top) for px, py in _flatten_contour_cmds(cmds, canvas_w, canvas_h)]
                rdraw.line(rpoly, fill=80, width=sticker_pad * 2 + 2, joint="curve")
            out.paste(Image.new("RGBA", (total_w, total_h), _blend_rgb(back_rgb, outline_rgb, 0.3) + (255,)), (0, 0), rim_mask)
            out.paste(halo_patch, (0, 0), halo_mask)

    # 3. Silhouette card interior fill (clean vs tinted)
    bg_lum = (0.299 * back_rgb[0] + 0.587 * back_rgb[1] + 0.114 * back_rgb[2]) / 255.0
    if surface == "tinted":
        card_fill_rgb = _blend_rgb(back_rgb, outline_rgb, 0.18 if bg_lum < 0.45 else 0.11)
        card_fill = Image.new("RGBA", (canvas_w, canvas_h), card_fill_rgb + (255,))
        out.paste(card_fill, (pad_x, pad_top), fill_mask)
    elif not spec.get("radial_fade", False) or not bg_transparent:
        card_fill_rgb = back_rgb
        card_fill = Image.new("RGBA", (canvas_w, canvas_h), back_rgb + (255,))
        out.paste(card_fill, (pad_x, pad_top), fill_mask)
    else:
        card_fill_rgb = back_rgb

    # 4. Render faux QR modules strictly clipped inside fill_mask
    faux_layer = _render_faux_modules_layer(
        faux_grid=faux_grid,
        box_size=s_faux,
        dot_style=dot_style,
        gradient_type=faux_grad,
        fg_start=faux_start,
        fg_end=faux_end,
        cell_motif=cell_motif,
        cx_grid=cx_super,
        cy_grid=cy_super,
        color_mode=(silhouette_color_mode or "match_dots").lower(),
        back_rgb=back_rgb,
    )
    faux_full = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    faux_full.paste(faux_layer, (c_off * s, r_off * s), faux_layer)
    fl_arr = np.array(faux_full)
    fm_arr = np.array(fill_mask)
    fl_arr[..., 3] = np.minimum(fl_arr[..., 3], fm_arr)
    faux_clipped = Image.fromarray(fl_arr, mode="RGBA")
    out.paste(faux_clipped, (pad_x, pad_top), faux_clipped)

    # 5. Clean quiet-zone pocket for tinted surface (preserving 100% QR contrast)
    if surface == "tinted" and not bg_transparent:
        pocket_draw = ImageDraw.Draw(out)
        pocket_r = max(2, int(round(s * 0.85)))
        pocket_draw.rounded_rectangle(
            [pad_x + qr_x, pad_top + qr_y, pad_x + qr_x + qr_cells * s - 1, pad_top + qr_y + qr_cells * s - 1],
            radius=pocket_r,
            fill=back_rgb + (255,),
        )

    # 6. Paste real QR cleanly inside quiet-zone pocket
    if qr_rgba.size != (qr_cells * s, qr_cells * s):
        qr_rgba = qr_rgba.resize((qr_cells * s, qr_cells * s), Image.Resampling.NEAREST)
    out.paste(qr_rgba, (pad_x + qr_x, pad_top + qr_y), qr_rgba)

    # 7. Crisp 2x supersampled contour outline
    if silhouette_outline and spec.get("outline_by_default", True):
        ss = 2 if max(canvas_w, canvas_h) <= 2048 else 1
        stroke_layer = Image.new("L", (canvas_w * ss, canvas_h * ss), 0)
        sdraw = ImageDraw.Draw(stroke_layer)
        for cmds in spec["contour_paths"]:
            spoly = _flatten_contour_cmds(cmds, canvas_w * ss, canvas_h * ss)
            sdraw.line(spoly, fill=255, width=stroke_w * ss, joint="curve")
        if ss > 1:
            stroke_layer = stroke_layer.resize((canvas_w, canvas_h), Image.Resampling.LANCZOS)
        stroke_color_patch = Image.new("RGBA", (canvas_w, canvas_h), outline_rgb + (255,))
        out.paste(stroke_color_patch, (pad_x, pad_top), stroke_layer)

    # 8. Draw 2x supersampled structural accents
    _draw_silhouette_accents(
        out,
        spec.get("accents", ()),
        canvas_w,
        canvas_h,
        outline_rgb,
        card_fill_rgb if surface == "tinted" else back_rgb,
        offset_x=pad_x,
        offset_y=pad_top,
    )
    return out
