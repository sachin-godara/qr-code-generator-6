"""
Shared context, color math, dashed vector primitives, and typography helpers
for the Real-World QR Frames modules (`realworld_frames.py` and batch submodules).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Tuple


def luminance(rgb: Tuple[int, int, int]) -> float:
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def ensure_readable_ink(
    text_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    dark_fallback: Tuple[int, int, int] = (17, 24, 39),
    light_fallback: Tuple[int, int, int] = (255, 255, 255),
) -> Tuple[int, int, int]:
    bg_lum = luminance(bg_rgb)
    txt_lum = luminance(text_rgb)
    if abs(bg_lum - txt_lum) < 75:
        return dark_fallback if bg_lum > 145 else light_fallback
    return text_rgb


def mix_rgb(
    rgb_a: Tuple[int, int, int], rgb_b: Tuple[int, int, int], t: float
) -> Tuple[int, int, int]:
    k = max(0.0, min(1.0, float(t)))
    return (
        int(round(rgb_a[0] + (rgb_b[0] - rgb_a[0]) * k)),
        int(round(rgb_a[1] + (rgb_b[1] - rgb_a[1]) * k)),
        int(round(rgb_a[2] + (rgb_b[2] - rgb_a[2]) * k)),
    )


def resolve_palette(
    fg_rgb: Tuple[int, int, int],
) -> Tuple[Tuple[int, int, int], Tuple[int, int, int]]:
    """Return (ink_rgb, accent_rgb) from frame_color without breaking monochrome."""
    chroma = max(fg_rgb) - min(fg_rgb)
    lum = luminance(fg_rgb)
    if chroma < 18 and lum < 120:
        return fg_rgb, fg_rgb
    if lum > 180:
        return (17, 24, 39), fg_rgb
    return (17, 24, 39), fg_rgb


def measure_text_width(draw: Any, label: str, font_obj: object) -> float:
    if not label:
        return 0.0
    bbox = draw.textbbox((0, 0), label, font=font_obj)
    return float(max(0.0, bbox[2] - bbox[0]))


def draw_centered_text(
    draw: Any,
    box: Tuple[float, float, float, float],
    label: str,
    font_obj: object,
    fill_rgba: Tuple[int, int, int, int],
) -> None:
    if not label:
        return
    x0, y0, x1, y1 = box
    bbox = draw.textbbox((0, 0), label, font=font_obj)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = x0 + (x1 - x0 - tw) / 2.0 - bbox[0]
    ty = y0 + (y1 - y0 - th) / 2.0 - bbox[1]
    draw.text((int(round(tx)), int(round(ty))), label, font=font_obj, fill=fill_rgba)


def draw_left_text(
    draw: Any,
    x: float,
    y0: float,
    y1: float,
    label: str,
    font_obj: object,
    fill_rgba: Tuple[int, int, int, int],
) -> None:
    if not label:
        return
    bbox = draw.textbbox((0, 0), label, font=font_obj)
    th = bbox[3] - bbox[1]
    tx = x - bbox[0]
    ty = y0 + (y1 - y0 - th) / 2.0 - bbox[1]
    if hasattr(draw, "text_aligned"):
        draw.text_aligned((int(round(tx)), int(round(ty))), label, font=font_obj, fill=fill_rgba, align="start")
    else:
        draw.text((int(round(tx)), int(round(ty))), label, font=font_obj, fill=fill_rgba)


def draw_right_text(
    draw: Any,
    x_right: float,
    y0: float,
    y1: float,
    label: str,
    font_obj: object,
    fill_rgba: Tuple[int, int, int, int],
) -> None:
    if not label:
        return
    bbox = draw.textbbox((0, 0), label, font=font_obj)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = x_right - tw - bbox[0]
    ty = y0 + (y1 - y0 - th) / 2.0 - bbox[1]
    if hasattr(draw, "text_aligned"):
        draw.text_aligned((int(round(tx)), int(round(ty))), label, font=font_obj, fill=fill_rgba, align="end")
    else:
        draw.text((int(round(tx)), int(round(ty))), label, font=font_obj, fill=fill_rgba)


def draw_dashed_line(
    draw: Any,
    p0: Tuple[float, float],
    p1: Tuple[float, float],
    dash: float,
    gap: float,
    fill_rgba: Tuple[int, int, int, int],
    width: int,
) -> None:
    dx = p1[0] - p0[0]
    dy = p1[1] - p0[1]
    dist = math.hypot(dx, dy)
    if dist <= 0:
        return
    ux, uy = dx / dist, dy / dist
    pos = 0.0
    step = max(2.0, dash + gap)
    while pos < dist:
        end = min(dist, pos + dash)
        draw.line(
            [(p0[0] + ux * pos, p0[1] + uy * pos), (p0[0] + ux * end, p0[1] + uy * end)],
            fill=fill_rgba,
            width=max(1, width),
        )
        pos += step


def draw_dashed_circle(
    draw: Any,
    cx: float,
    cy: float,
    r: float,
    segments: int,
    fill_rgba: Tuple[int, int, int, int],
    width: int,
) -> None:
    box = [cx - r, cy - r, cx + r, cy + r]
    step = 360.0 / max(8, segments)
    arc_span = step * 0.54
    for i in range(segments):
        start = i * step
        draw.arc(box, start=start, end=start + arc_span, fill=fill_rgba, width=max(1, width))


def draw_dashed_rounded_rect(
    draw: Any,
    box: Tuple[float, float, float, float],
    r: float,
    dash: float,
    gap: float,
    fill_rgba: Tuple[int, int, int, int],
    width: int,
) -> None:
    x0, y0, x1, y1 = box
    rad = max(0.0, min(r, (x1 - x0) * 0.5, (y1 - y0) * 0.5))
    if hasattr(draw, "dashed_rounded_rect"):
        draw.dashed_rounded_rect((x0, y0, x1, y1), radius=rad, dash=dash, gap=gap, outline=fill_rgba, width=width)
        return
    draw_dashed_line(draw, (x0 + rad, y0), (x1 - rad, y0), dash, gap, fill_rgba, width)
    draw_dashed_line(draw, (x1, y0 + rad), (x1, y1 - rad), dash, gap, fill_rgba, width)
    draw_dashed_line(draw, (x1 - rad, y1), (x0 + rad, y1), dash, gap, fill_rgba, width)
    draw_dashed_line(draw, (x0, y1 - rad), (x0, y0 + rad), dash, gap, fill_rgba, width)
    if rad > 1:
        arc_len = (math.pi * 0.5) * rad
        step = max(2.0, dash + gap)
        deg_per_px = 90.0 / max(1.0, arc_len)
        for cx, cy, st in [
            (x0 + rad, y0 + rad, 180.0),
            (x1 - rad, y0 + rad, 270.0),
            (x1 - rad, y1 - rad, 0.0),
            (x0 + rad, y1 - rad, 90.0),
        ]:
            pos = 0.0
            while pos < arc_len:
                end = min(arc_len, pos + dash)
                draw.arc(
                    [cx - rad, cy - rad, cx + rad, cy + rad],
                    start=st + pos * deg_per_px,
                    end=st + end * deg_per_px,
                    fill=fill_rgba,
                    width=max(1, width),
                )
                pos += step


def rounded_corner_arc_pts(
    cx: float, cy: float, r: float, deg_start: float, deg_end: float, steps: int = 8
) -> List[Tuple[float, float]]:
    pts: List[Tuple[float, float]] = []
    for i in range(steps + 1):
        ang = math.radians(deg_start + (deg_end - deg_start) * (i / steps))
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    return pts


def punch_transparent_circle(
    out_img: Any, pil_draw: Any, cx: float, cy: float, r: float
) -> None:
    """Punch a true transparent hole compatible with Pillow & pil_svg_recorder."""
    alpha = out_img.split()[3]
    pil_draw.Draw(alpha).ellipse([cx - r, cy - r, cx + r, cy + r], fill=0)
    out_img.putalpha(alpha)


@dataclass
class RealworldCtx:
    qr_img: Any
    qr_w: int
    qr_h: int
    u: Callable[[float], int]
    ink_rgb: Tuple[int, int, int]
    accent_rgb: Tuple[int, int, int]
    card_rgb: Tuple[int, int, int]
    txt_rgb: Tuple[int, int, int]
    cta: str
    sublabels: List[str]
    eff_text_size: int
    side_pad: int
    card_r: int
    stroke_w: int
    fit_font: Callable[[str, int, int], Tuple[object, int, int]]
    pil_image: Any
    pil_draw: Any

    def sublabel(self, idx: int, default: str) -> str:
        if idx < len(self.sublabels) and self.sublabels[idx].strip():
            return self.sublabels[idx].strip()
        return default
