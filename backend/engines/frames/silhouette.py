"""
Silhouette Camouflage ("Shape-Morph") Frame Engine.

Renders the valid QR matrix + protected quiet-zone moat securely inside
an iconic Bezier contour (Thumbs-Up, Coffee Cup, Wildflower Scatter,
Paw Print, House Roof, Heart Bloom, T-Shirt, Crown Crest) while filling the
surrounding silhouette area with grid-aligned decorative faux QR modules
matching the active dot drawer and gradient palette.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw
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


SILHOUETTE_SPECS: Dict[str, Dict[str, Any]] = {
    "thumbs_up": {
        "aspect_ratio": 1.0,
        "qr_slot": {"cx": 0.605, "cy": 0.62, "size_ratio": 0.43},
        "default_color": "#2563eb",
        "stroke_factor": 0.018,
        "outline_by_default": True,
        "contour_paths": [
            # Wrist / sleeve cuff on the left
            _rounded_rect_cmds(0.055, 0.39, 0.185, 0.495, 0.048),
            # Hand belly + raised thumb + curled right knuckles
            [
                ("M", 0.285, 0.41),
                ("C", 0.285, 0.365, 0.34, 0.34, 0.385, 0.285),
                ("C", 0.425, 0.23, 0.45, 0.12, 0.485, 0.07),
                ("C", 0.515, 0.035, 0.59, 0.048, 0.60, 0.125),
                ("C", 0.608, 0.195, 0.585, 0.275, 0.595, 0.325),
                ("C", 0.602, 0.342, 0.635, 0.34, 0.695, 0.34),
                ("L", 0.855, 0.34),
                ("C", 0.918, 0.34, 0.955, 0.385, 0.95, 0.45),
                ("C", 0.946, 0.52, 0.948, 0.72, 0.935, 0.80),
                ("C", 0.922, 0.865, 0.872, 0.905, 0.80, 0.905),
                ("L", 0.36, 0.905),
                ("C", 0.31, 0.905, 0.285, 0.87, 0.285, 0.825),
                ("Z",),
            ],
        ],
    },
    "coffee_cup": {
        "aspect_ratio": 1.04,
        "qr_slot": {"cx": 0.50, "cy": 0.625, "size_ratio": 0.45},
        "default_color": "#78350f",
        "stroke_factor": 0.017,
        "outline_by_default": True,
        "contour_paths": [
            # Tapered takeaway cup body
            [
                ("M", 0.135, 0.275),
                ("L", 0.865, 0.275),
                ("L", 0.79, 0.95),
                ("C", 0.784, 0.985, 0.745, 1.00, 0.70, 1.00),
                ("L", 0.30, 1.00),
                ("C", 0.255, 1.00, 0.216, 0.985, 0.21, 0.95),
                ("Z",),
            ],
        ],
    },
    "wildflower_scatter": {
        "aspect_ratio": 1.0,
        "qr_slot": {"cx": 0.50, "cy": 0.50, "size_ratio": 0.54},
        "default_color": "#7c3aed",
        "stroke_factor": 0.008,
        "outline_by_default": False,
        "radial_fade": True,
        "contour_paths": [_floral_cloud_cmds(0.5, 0.5)],
    },
    "paw_print": {
        "aspect_ratio": 1.02,
        "qr_slot": {"cx": 0.50, "cy": 0.68, "size_ratio": 0.42},
        "default_color": "#0f766e",
        "stroke_factor": 0.016,
        "outline_by_default": True,
        "contour_paths": [
            # Central cushioned metacarpal pad
            [
                ("M", 0.50, 0.395),
                ("C", 0.68, 0.395, 0.865, 0.55, 0.865, 0.73),
                ("C", 0.865, 0.898, 0.745, 0.975, 0.615, 0.96),
                ("C", 0.555, 0.952, 0.525, 0.935, 0.50, 0.935),
                ("C", 0.475, 0.935, 0.445, 0.952, 0.385, 0.96),
                ("C", 0.255, 0.975, 0.135, 0.898, 0.135, 0.73),
                ("C", 0.135, 0.55, 0.32, 0.395, 0.50, 0.395),
                ("Z",),
            ],
            _ellipse_bezier_cmds(0.145, 0.34, 0.098, 0.132, -22.0),
            _ellipse_bezier_cmds(0.365, 0.18, 0.102, 0.140, -8.0),
            _ellipse_bezier_cmds(0.635, 0.18, 0.102, 0.140, 8.0),
            _ellipse_bezier_cmds(0.855, 0.34, 0.098, 0.132, 22.0),
        ],
    },
    "home_roof": {
        "aspect_ratio": 1.04,
        "qr_slot": {"cx": 0.50, "cy": 0.655, "size_ratio": 0.45},
        "default_color": "#0369a1",
        "stroke_factor": 0.017,
        "outline_by_default": True,
        "contour_paths": [
            [
                ("M", 0.50, 0.06),
                ("L", 0.70, 0.22),
                ("L", 0.70, 0.115),
                ("L", 0.825, 0.115),
                ("L", 0.825, 0.315),
                ("L", 0.95, 0.415),
                ("L", 0.915, 0.465),
                ("L", 0.855, 0.465),
                ("L", 0.855, 0.945),
                ("C", 0.855, 0.975, 0.83, 0.995, 0.80, 0.995),
                ("L", 0.20, 0.995),
                ("C", 0.17, 0.995, 0.145, 0.975, 0.145, 0.945),
                ("L", 0.145, 0.465),
                ("L", 0.085, 0.465),
                ("L", 0.05, 0.415),
                ("Z",),
            ],
        ],
    },
    "heart_bloom": {
        "aspect_ratio": 0.98,
        "qr_slot": {"cx": 0.50, "cy": 0.455, "size_ratio": 0.43},
        "default_color": "#e11d48",
        "stroke_factor": 0.017,
        "outline_by_default": True,
        "contour_paths": [
            [
                ("M", 0.50, 0.93),
                ("C", 0.20, 0.78, 0.04, 0.56, 0.04, 0.33),
                ("C", 0.04, 0.14, 0.20, 0.04, 0.36, 0.07),
                ("C", 0.44, 0.088, 0.485, 0.145, 0.50, 0.185),
                ("C", 0.515, 0.145, 0.56, 0.088, 0.64, 0.07),
                ("C", 0.80, 0.04, 0.96, 0.14, 0.96, 0.33),
                ("C", 0.96, 0.56, 0.80, 0.78, 0.50, 0.93),
                ("Z",),
            ],
        ],
    },
    "tshirt_tag": {
        "aspect_ratio": 0.98,
        "qr_slot": {"cx": 0.50, "cy": 0.585, "size_ratio": 0.43},
        "default_color": "#4338ca",
        "stroke_factor": 0.017,
        "outline_by_default": True,
        "contour_paths": [
            [
                ("M", 0.36, 0.09),
                ("C", 0.41, 0.175, 0.59, 0.175, 0.64, 0.09),
                ("L", 0.80, 0.145),
                ("C", 0.84, 0.16, 0.915, 0.245, 0.965, 0.355),
                ("L", 0.875, 0.50),
                ("L", 0.785, 0.445),
                ("L", 0.785, 0.90),
                ("C", 0.785, 0.925, 0.765, 0.94, 0.74, 0.94),
                ("L", 0.26, 0.94),
                ("C", 0.235, 0.94, 0.215, 0.925, 0.215, 0.90),
                ("L", 0.215, 0.445),
                ("L", 0.125, 0.50),
                ("L", 0.035, 0.355),
                ("C", 0.085, 0.245, 0.16, 0.16, 0.20, 0.145),
                ("Z",),
            ],
        ],
    },
    "crown_crest": {
        "aspect_ratio": 1.0,
        "qr_slot": {"cx": 0.50, "cy": 0.60, "size_ratio": 0.435},
        "default_color": "#b45309",
        "stroke_factor": 0.017,
        "outline_by_default": True,
        "contour_paths": [
            [
                ("M", 0.16, 0.885),
                ("L", 0.07, 0.23),
                ("C", 0.068, 0.185, 0.115, 0.165, 0.145, 0.195),
                ("L", 0.305, 0.35),
                ("L", 0.47, 0.12),
                ("C", 0.488, 0.095, 0.512, 0.095, 0.53, 0.12),
                ("L", 0.695, 0.35),
                ("L", 0.855, 0.195),
                ("C", 0.885, 0.165, 0.932, 0.185, 0.93, 0.23),
                ("L", 0.84, 0.885),
                ("C", 0.70, 0.945, 0.30, 0.945, 0.16, 0.885),
                ("Z",),
            ],
        ],
    },
}


def _flatten_contour_cmds(
    cmds: List[ContourCmd], width: int, height: int, curve_steps: int = 28
) -> List[Tuple[float, float]]:
    """Evaluate normalized Bezier commands into pixel-space polygon vertices."""
    pts: List[Tuple[float, float]] = []
    cur_x, cur_y = 0.0, 0.0
    start_x, start_y = 0.0, 0.0
    # X scales with width; normalized Y lives in [0..aspect_ratio], so Y also scales by width
    # when canvas_h == round(canvas_w * aspect_ratio). Using min ensures exact aspect fit.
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
    silhouette_style: str,
    cx_grid: int,
    cy_grid: int,
) -> Image.Image:
    """Render faux QR modules over transparent canvas reusing MODULE_DRAWER_REGISTRY."""
    rows, cols = faux_grid.shape
    w = cols * box_size
    h = rows * box_size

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
            if silhouette_style == "wildflower_scatter":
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
        fdraw = ImageDraw.Draw(layer)
        s = float(box_size)
        for r, c, roll in floral_cells:
            cx = (c + 0.5) * s
            cy = (r + 0.5) * s
            if roll < 0.16:
                # 5-petal mini wildflower blossom
                petal_r = max(2.0, s * 0.26)
                ring_r = max(2.0, s * 0.30)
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
                    fill=(244, 63, 94, 245),
                )
            elif roll < 0.24:
                # Mini heart accent
                hr = max(1.6, s * 0.22)
                top_y = cy - s * 0.10
                fdraw.ellipse([cx - 2 * hr, top_y - hr, cx, top_y + hr], fill=(236, 72, 153, 235))
                fdraw.ellipse([cx, top_y - hr, cx + 2 * hr, top_y + hr], fill=(236, 72, 153, 235))
                fdraw.polygon(
                    [(cx - 2 * hr, top_y + 0.2 * hr), (cx + 2 * hr, top_y + 0.2 * hr), (cx, cy + s * 0.40)],
                    fill=(236, 72, 153, 235),
                )
            else:
                # Delicate tilted botanical leaf pair
                lpts = _flatten_contour_cmds(
                    _ellipse_bezier_cmds(0.5, 0.5, 0.22, 0.42, 35.0),
                    max(4, int(s)),
                    max(4, int(s)),
                    curve_steps=10,
                )
                shifted = [(px - s * 0.5 + cx, py - s * 0.5 + cy) for px, py in lpts]
                fdraw.polygon(shifted, fill=(16, 185, 129, 225))

    return layer


def _draw_silhouette_accents(
    canvas: Image.Image,
    style: str,
    width: int,
    accent_rgb: Tuple[int, int, int],
    card_bg_rgb: Tuple[int, int, int],
) -> None:
    """Draw signature structural silhouette props outside the QR quiet zone."""
    draw = ImageDraw.Draw(canvas)
    w = float(width)

    if style == "coffee_cup":
        # Two-tier kraft / espresso takeaway cup lid sitting directly above cup rim (y <= 0.275)
        lid_rgb = accent_rgb
        lid_dark = tuple(max(0, c - 28) for c in lid_rgb)
        # Sip tab
        draw.rounded_rectangle(
            [w * 0.24, w * 0.082, w * 0.37, w * 0.135],
            radius=max(2, int(w * 0.015)),
            fill=lid_dark + (255,),
        )
        # Upper dome tier
        draw.rounded_rectangle(
            [w * 0.145, w * 0.12, w * 0.855, w * 0.21],
            radius=max(2, int(w * 0.025)),
            fill=lid_rgb + (255,),
        )
        # Lower collar rim
        draw.rounded_rectangle(
            [w * 0.095, w * 0.195, w * 0.905, w * 0.278],
            radius=max(2, int(w * 0.028)),
            fill=lid_dark + (255,),
            outline=card_bg_rgb + (255,),
            width=max(1, int(round(w * 0.008))),
        )
        # Highlight stripe on collar
        draw.rounded_rectangle(
            [w * 0.135, w * 0.215, w * 0.865, w * 0.232],
            radius=max(1, int(w * 0.008)),
            fill=(255, 255, 255, 70),
        )

        # Floating roasted coffee beans outside cup wings
        beans = [
            (0.085, 0.72, 0.044, 0.030, -28.0),
            (0.925, 0.62, 0.042, 0.029, 25.0),
            (0.89, 0.86, 0.036, 0.025, -18.0),
        ]
        for bx, by, rx, ry, ang in beans:
            pts = _flatten_contour_cmds(_ellipse_bezier_cmds(bx, by, rx, ry, ang), width, width, curve_steps=16)
            draw.polygon(pts, fill=lid_rgb + (255,))
            rad = math.radians(ang)
            sx = math.cos(rad) * rx * 0.65 * w
            sy = math.sin(rad) * rx * 0.65 * w
            draw.line(
                [(bx * w - sx, by * w - sy), (bx * w + sx, by * w + sy)],
                fill=card_bg_rgb + (255,),
                width=max(1, int(round(w * 0.009))),
            )

    elif style == "tshirt_tag":
        # Crisp crewneck rib arc snugly parallel to neck curve
        stroke_w = max(2, int(round(w * 0.012)))
        rib_pts = _flatten_contour_cmds(
            [("M", 0.36, 0.118), ("C", 0.41, 0.203, 0.59, 0.203, 0.64, 0.118)],
            width,
            width,
            curve_steps=20,
        )
        draw.line(rib_pts, fill=accent_rgb + (230,), width=stroke_w, joint="curve")

    elif style == "home_roof":
        # Chimney cap bar highlight
        draw.rounded_rectangle(
            [w * 0.692, w * 0.105, w * 0.835, w * 0.145],
            radius=max(1, int(w * 0.01)),
            fill=accent_rgb + (255,),
        )

    elif style == "crown_crest":
        # Glowing jewel orbs crowning each peak
        gem_r = max(3.0, w * 0.025)
        peaks = [(0.11, 0.162), (0.50, 0.088), (0.89, 0.162)]
        for px, py in peaks:
            cx, cy = px * w, py * w
            draw.ellipse(
                [cx - gem_r, cy - gem_r, cx + gem_r, cy + gem_r],
                fill=accent_rgb + (255,),
                outline=card_bg_rgb + (255,),
                width=max(1, int(round(w * 0.007))),
            )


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
) -> Image.Image:
    """Wrap qr_img inside a Silhouette Camouflage contour filled with matching faux modules."""
    style = (silhouette_style or "none").strip().lower()
    if style == "none" or style not in SILHOUETTE_SPECS:
        return qr_img

    spec = SILHOUETTE_SPECS[style]
    s = max(2, int(box_size))
    qr_rgba = qr_img.convert("RGBA") if qr_img.mode != "RGBA" else qr_img
    qr_w, qr_h = qr_rgba.size

    slot = spec["qr_slot"]
    aspect = float(spec.get("aspect_ratio", 1.0))

    # Snap outer canvas & QR position strictly to multiples of box_size (s)
    # so every outer faux module aligns seamlessly onto the real QR module grid.
    raw_canvas_w = max(qr_w / slot["size_ratio"], qr_w + s * 8)
    cols = max(modules_count + 2 * quiet_zone + 8, int(round(raw_canvas_w / s)))
    if (cols - (modules_count + 2 * quiet_zone)) % 2 != 0 and abs(slot["cx"] - 0.5) < 0.01:
        cols += 1
    rows = max(cols, int(round((cols * aspect))))

    canvas_w = cols * s
    canvas_h = rows * s

    qr_cells = int(round(qr_w / float(s)))
    if qr_cells <= 0:
        qr_cells = modules_count + 2 * quiet_zone

    qr_col = max(2, min(cols - qr_cells - 2, int(round(cols * slot["cx"] - qr_cells / 2.0))))
    qr_row = max(2, min(rows - qr_cells - 2, int(round(rows * slot["cy"] - qr_cells / 2.0))))
    qr_x = qr_col * s
    qr_y = qr_row * s

    # Resolve palette colors cleanly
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
        faux_start = custom_rgb
        faux_end = custom_rgb
        faux_grad = "Solid Color"
        outline_rgb = custom_rgb
    elif c_mode == "match_frame":
        faux_start = frame_rgb
        faux_end = frame_rgb
        faux_grad = "Solid Color"
        outline_rgb = frame_rgb
    else:  # match_dots
        faux_start = dots_rgb
        faux_end = dots_end_rgb
        faux_grad = gradient_type
        outline_rgb = dots_rgb

    # Build antialiased contour fill mask + slightly inset module clip mask
    fill_mask = Image.new("L", (canvas_w, canvas_h), 0)
    fill_draw = ImageDraw.Draw(fill_mask)
    polygons: List[List[Tuple[float, float]]] = []
    for cmds in spec["contour_paths"]:
        poly = _flatten_contour_cmds(cmds, canvas_w, canvas_h)
        polygons.append(poly)
        fill_draw.polygon(poly, fill=255)

    stroke_w = max(2, int(round(canvas_w * float(spec.get("stroke_factor", 0.017)))))
    inset_margin = stroke_w + max(2, s // 2)

    # Erode contour lightly by drawing black stroke over mask edge so faux dots stay crisp inside outline
    inner_clip_mask = fill_mask.copy()
    inner_draw = ImageDraw.Draw(inner_clip_mask)
    for poly in polygons:
        inner_draw.line(poly, fill=0, width=inset_margin * 2)

    # Sample cell centers against inner_clip_mask and exclude protected quiet-zone moat
    inner_arr = np.array(inner_clip_mask)
    data_col0 = qr_col + quiet_zone
    data_row0 = qr_row + quiet_zone
    effective_moat = max(3, int(quiet_zone))
    moat_c0 = data_col0 - effective_moat
    moat_c1 = data_col0 + modules_count + effective_moat
    moat_r0 = data_row0 - effective_moat
    moat_r1 = data_row0 + modules_count + effective_moat

    density = max(0.25, min(0.70, float(silhouette_density)))
    radial_fade = bool(spec.get("radial_fade", False))
    cx_grid = int(round(cols * slot["cx"]))
    cy_grid = int(round(rows * slot["cy"]))
    max_rad = max(6.0, float(max(cols, rows)) * 0.48)

    faux_grid = np.zeros((rows, cols), dtype=bool)
    for r in range(rows):
        py_c = min(canvas_h - 1, int((r + 0.5) * s))
        for c in range(cols):
            if moat_r0 <= r < moat_r1 and moat_c0 <= c < moat_c1:
                continue
            px_c = min(canvas_w - 1, int((c + 0.5) * s))
            if inner_arr[py_c, px_c] < 128:
                continue

            dr = r - cy_grid
            dc = c - cx_grid
            thresh = density
            if radial_fade:
                dist_norm = math.hypot(dr, dc) / max_rad
                thresh = density * max(0.32, 1.05 - 0.55 * dist_norm)

            if _cell_hash(dr, dc) < thresh:
                faux_grid[r, c] = True

    # Composite final silhouette card (solid/transparent outer canvas + contour card fill)
    outer_bg = (0, 0, 0, 0) if bg_transparent else (back_rgb + (255,))
    out = Image.new("RGBA", (canvas_w, canvas_h), outer_bg)

    if not spec.get("radial_fade", False) or not bg_transparent:
        card_fill = Image.new("RGBA", (canvas_w, canvas_h), back_rgb + (255,))
        out.paste(card_fill, (0, 0), fill_mask)

    faux_layer = _render_faux_modules_layer(
        faux_grid=faux_grid,
        box_size=s,
        dot_style=dot_style,
        gradient_type=faux_grad,
        fg_start=faux_start,
        fg_end=faux_end,
        silhouette_style=style,
        cx_grid=cx_grid,
        cy_grid=cy_grid,
    )
    # Mask faux_layer strictly inside fill_mask
    fl_arr = np.array(faux_layer)
    fm_arr = np.array(fill_mask)
    fl_arr[..., 3] = np.minimum(fl_arr[..., 3], fm_arr)
    faux_clipped = Image.fromarray(fl_arr, mode="RGBA")
    out.paste(faux_clipped, (0, 0), faux_clipped)

    # Paste real QR cleanly inside quiet-zone pocket
    if qr_rgba.size != (qr_cells * s, qr_cells * s):
        qr_rgba = qr_rgba.resize((qr_cells * s, qr_cells * s), Image.Resampling.NEAREST)
    out.paste(qr_rgba, (qr_x, qr_y), qr_rgba)

    # Draw crisp anti-aliased contour outline (2x supersampled when canvas <= 2048px)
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
        out.paste(stroke_color_patch, (0, 0), stroke_layer)

    # Draw silhouette structural accents (lid, coffee beans, roof gable, crown gems)
    _draw_silhouette_accents(out, style, canvas_w, outline_rgb, back_rgb)
    return out
