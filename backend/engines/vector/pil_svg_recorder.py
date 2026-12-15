"""
Thread-safe Pillow Image / ImageDraw vector recorder that intercepts `ImageDraw`
primitives (`rectangle`, `rounded_rectangle`, `ellipse`, `polygon`, `line`,
`arc`, `chord`, `pieslice`, `text`, `rotate`, `alpha_composite`, `putalpha`) inside
`text_frames.py` and `commercial_frames.py` to emit pure SVG paths with exact
Pillow layout & font-metric parity.
"""

from __future__ import annotations

import math
import threading
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence, Tuple
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageFont

from engines.vector.geometry import (
    _circle_d,
    _fmt,
    _poly_d,
    _rounded_rect_d,
    arc_d,
    chord_d,
    pieslice_d,
)

_DUMMY_IMG = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
_DUMMY_DRAW = ImageDraw.Draw(_DUMMY_IMG)
_RECORDER_LOCK = threading.RLock()
_CLIP_COUNTER = 0


def _next_clip_id() -> str:
    global _CLIP_COUNTER
    _CLIP_COUNTER += 1
    return f"vf_cp_{_CLIP_COUNTER}"


def _norm_box(xy: Sequence[Any]) -> Tuple[float, float, float, float]:
    if len(xy) == 2 and isinstance(xy[0], (tuple, list)):
        x0, y0 = float(xy[0][0]), float(xy[0][1])
        x1, y1 = float(xy[1][0]), float(xy[1][1])
    elif len(xy) >= 4:
        x0, y0, x1, y1 = float(xy[0]), float(xy[1]), float(xy[2]), float(xy[3])
    else:
        return 0.0, 0.0, 0.0, 0.0
    if x1 < x0:
        x0, x1 = x1, x0
    if y1 < y0:
        y0, y1 = y1, y0
    return x0, y0, x1, y1


def _color_to_svg(col: Any) -> Tuple[str, float]:
    if col is None:
        return "none", 0.0
    if isinstance(col, str):
        s = col.strip()
        if s.lower() == "transparent":
            return "none", 0.0
        if s.startswith("#") and len(s) == 9:
            alpha = int(s[7:9], 16) / 255.0
            return s[:7], alpha
        return s, 1.0
    if isinstance(col, (int, float)):
        v = max(0, min(255, int(round(col))))
        return f"#{v:02x}{v:02x}{v:02x}", 1.0
    if isinstance(col, (tuple, list)):
        if len(col) >= 3:
            r, g, b = int(col[0]), int(col[1]), int(col[2])
            a = float(col[3]) / 255.0 if len(col) >= 4 else 1.0
            return f"#{max(0, min(255, r)):02x}{max(0, min(255, g)):02x}{max(0, min(255, b)):02x}", max(0.0, min(1.0, a))
    return "#000000", 1.0


def _fill_stroke_attrs(fill: Any, outline: Any, width: float) -> str:
    attrs: List[str] = []
    if fill is not None:
        fc, fa = _color_to_svg(fill)
        if fc != "none" and fa > 0:
            attrs.append(f'fill="{escape(fc)}"')
            if fa < 0.999:
                attrs.append(f'fill-opacity="{_fmt(fa)}"')
        else:
            attrs.append('fill="none"')
    else:
        attrs.append('fill="none"')

    if outline is not None and width > 0:
        oc, oa = _color_to_svg(outline)
        if oc != "none" and oa > 0:
            attrs.append(f'stroke="{escape(oc)}"')
            attrs.append(f'stroke-width="{_fmt(width)}"')
            if oa < 0.999:
                attrs.append(f'stroke-opacity="{_fmt(oa)}"')
    return " " + " ".join(attrs) if attrs else ""


@dataclass
class TextOverlaySpec:
    text: str
    center_x_vb: float
    mid_y_vb: float
    baseline_y_vb: float
    font_name: str
    font_size_vb: float
    color_hex: str
    color_rgb_01: Tuple[float, float, float]
    alpha: float
    angle_deg: float = 0.0


class QRSlotPlaceholder:
    """Sentinel passed as `qr_img` into `apply_layout_frame` / `apply_text_frame`."""

    def __init__(self, width: int, height: int, bg_rgba: Tuple[int, int, int, int] = (255, 255, 255, 255)):
        self.width = int(width)
        self.height = int(height)
        self.size = (self.width, self.height)
        self.mode = "RGBA"
        self.bg_rgba = bg_rgba

    def convert(self, mode: str) -> "QRSlotPlaceholder":
        return self

    def copy(self) -> "QRSlotPlaceholder":
        return QRSlotPlaceholder(self.width, self.height, self.bg_rgba)

    def getpixel(self, xy: Tuple[int, int]) -> Tuple[int, int, int, int]:
        return self.bg_rgba

    def resize(self, new_size: Tuple[int, int], *args, **kwargs) -> "QRSlotPlaceholder":
        return QRSlotPlaceholder(int(new_size[0]), int(new_size[1]), self.bg_rgba)


class _AlphaTracker:
    def __init__(self, width: int, height: int, base_alpha: int = 255):
        self.width = width
        self.height = height
        self.size = (width, height)
        self.mode = "L"
        self.hole_paths: List[str] = []
        self.add_paths: List[str] = []
        self.base_alpha = base_alpha


class _AlphaDraw:
    def __init__(self, tracker: _AlphaTracker):
        self.t = tracker

    def rectangle(self, xy, fill=None, **kwargs):
        x0, y0, x1, y1 = _norm_box(xy)
        if fill == 0:
            self.t.hole_paths.append(f"M{_fmt(x0)},{_fmt(y0)}v{_fmt(y1 - y0)}h{_fmt(x1 - x0)}v{_fmt(-(y1 - y0))}Z")
        elif fill:
            self.t.add_paths.append(f"M{_fmt(x0)},{_fmt(y0)}h{_fmt(x1 - x0)}v{_fmt(y1 - y0)}h{_fmt(-(x1 - x0))}Z")

    def rounded_rectangle(self, xy, radius=0, fill=None, corners=None, **kwargs):
        x0, y0, x1, y1 = _norm_box(xy)
        w, h = x1 - x0, y1 - y0
        r = float(radius or 0)
        rtl = r if (not corners or corners[0]) else 0.0
        rtr = r if (not corners or corners[1]) else 0.0
        rbr = r if (not corners or corners[2]) else 0.0
        rbl = r if (not corners or corners[3]) else 0.0
        if fill == 0:
            self.t.hole_paths.append(_rounded_rect_d(x0, y0, w, h, rtl, rtr, rbr, rbl, reverse=True))
        elif fill:
            self.t.add_paths.append(_rounded_rect_d(x0, y0, w, h, rtl, rtr, rbr, rbl, reverse=False))

    def ellipse(self, xy, fill=None, **kwargs):
        x0, y0, x1, y1 = _norm_box(xy)
        rx, ry = (x1 - x0) * 0.5, (y1 - y0) * 0.5
        cx, cy = x0 + rx, y0 + ry
        if abs(rx - ry) < 0.01:
            d = _circle_d(cx, cy, rx, reverse=(fill == 0))
        else:
            sweep = "0" if fill == 0 else "1"
            d = (
                f"M{_fmt(cx + rx)},{_fmt(cy)}"
                f"A{_fmt(rx)},{_fmt(ry)} 0 1 {sweep} {_fmt(cx - rx)},{_fmt(cy)}"
                f"A{_fmt(rx)},{_fmt(ry)} 0 1 {sweep} {_fmt(cx + rx)},{_fmt(cy)}Z"
            )
        if fill == 0:
            self.t.hole_paths.append(d)
        elif fill:
            self.t.add_paths.append(d)

    def polygon(self, xy, fill=None, **kwargs):
        pts = [(float(p[0]), float(p[1])) for p in xy]
        if fill == 0:
            self.t.hole_paths.append(_poly_d(list(reversed(pts))))
        elif fill:
            self.t.add_paths.append(_poly_d(pts))

    def pieslice(self, xy, start, end, fill=None, **kwargs):
        x0, y0, x1, y1 = _norm_box(xy)
        d = pieslice_d(x0, y0, x1, y1, start, end)
        if fill == 0:
            self.t.hole_paths.append(d)
        elif fill:
            self.t.add_paths.append(d)


@dataclass
class RecorderImage:
    mode: str
    width: int
    height: int
    bg_color: Any = (0, 0, 0, 0)
    omit_text: bool = False
    elements: List[str] = field(default_factory=list)
    defs: List[str] = field(default_factory=list)
    mask_paths: List[str] = field(default_factory=list)
    texts: List[TextOverlaySpec] = field(default_factory=list)
    qr_slot: Optional[Tuple[float, float]] = None
    alpha_holes: List[str] = field(default_factory=list)
    _mask_pil: Optional[Image.Image] = field(default=None, repr=False)
    _mask_draw: Optional[Any] = field(default=None, repr=False)

    def __post_init__(self):
        self.width = max(1, int(self.width))
        self.height = max(1, int(self.height))
        if self.mode == "L":
            fill_l = int(self.bg_color) if isinstance(self.bg_color, (int, float)) else 0
            self._mask_pil = Image.new("L", (self.width, self.height), fill_l)
            self._mask_draw = ImageDraw.Draw(self._mask_pil)
        else:
            hex_c, alpha = _color_to_svg(self.bg_color)
            if hex_c != "none" and alpha > 0.001:
                op = f' fill-opacity="{_fmt(alpha)}"' if alpha < 0.999 else ""
                self.elements.append(f'<rect x="0" y="0" width="{self.width}" height="{self.height}" fill="{escape(hex_c)}"{op}/>')

    def getpixel(self, xy: Tuple[int, int]):
        if self._mask_pil is not None:
            return self._mask_pil.getpixel(xy)
        return self.bg_color

    @property
    def size(self) -> Tuple[int, int]:
        return (self.width, self.height)

    def convert(self, mode: str) -> "RecorderImage":
        return self

    def copy(self) -> "RecorderImage":
        cloned = RecorderImage.__new__(RecorderImage)
        cloned.mode = self.mode
        cloned.width = self.width
        cloned.height = self.height
        cloned.bg_color = self.bg_color
        cloned.omit_text = self.omit_text
        cloned.elements = list(self.elements)
        cloned.defs = list(self.defs)
        cloned.mask_paths = list(self.mask_paths)
        cloned.texts = [TextOverlaySpec(**t.__dict__) for t in self.texts]
        cloned.qr_slot = self.qr_slot
        cloned.alpha_holes = list(self.alpha_holes)
        cloned._mask_pil = self._mask_pil.copy() if self._mask_pil is not None else None
        cloned._mask_draw = ImageDraw.Draw(cloned._mask_pil) if cloned._mask_pil is not None else None
        return cloned

    def split(self):
        t = _AlphaTracker(self.width, self.height, 255)
        return (t, t, t, t)

    def putalpha(self, alpha_obj: Any):
        if isinstance(alpha_obj, _AlphaTracker) and alpha_obj.hole_paths:
            self.alpha_holes.extend(alpha_obj.hole_paths)
        elif isinstance(alpha_obj, RecorderImage) and alpha_obj.mask_paths:
            cid = _next_clip_id()
            d_all = " ".join(alpha_obj.mask_paths)
            self.defs.append(f'<clipPath id="{cid}"><path d="{d_all}" clip-rule="evenodd"/></clipPath>')
            inner = "".join(self.elements)
            self.elements = [f'<g clip-path="url(#{cid})">{inner}</g>']

    def _finalize_body(self) -> str:
        inner = "".join(self.elements)
        if self.alpha_holes:
            cid = _next_clip_id()
            outer_d = f"M0,0H{self.width}V{self.height}H0Z"
            d_all = outer_d + " " + " ".join(self.alpha_holes)
            self.defs.append(f'<clipPath id="{cid}"><path d="{d_all}" clip-rule="evenodd"/></clipPath>')
            return f'<g clip-path="url(#{cid})">{inner}</g>'
        return inner

    def paste(self, im: Any, box: Tuple[int, int] = (0, 0), mask: Any = None):
        ox, oy = int(box[0]), int(box[1])
        if isinstance(im, QRSlotPlaceholder):
            self.qr_slot = (float(ox), float(oy))
            self.elements.append(f'<g id="__QR_SLOT__" transform="translate({ox},{oy})"/>')
            return

        if isinstance(im, RecorderImage):
            self.defs.extend(im.defs)
            body = im._finalize_body()
            if mask is not None and isinstance(mask, RecorderImage) and mask.mask_paths:
                cid = _next_clip_id()
                d_all = " ".join(mask.mask_paths)
                self.defs.append(f'<clipPath id="{cid}"><path d="{d_all}" clip-rule="evenodd"/></clipPath>')
                body = f'<g clip-path="url(#{cid})">{body}</g>'
            if ox != 0 or oy != 0:
                self.elements.append(f'<g transform="translate({ox},{oy})">{body}</g>')
            else:
                self.elements.append(body)
            for tx in im.texts:
                self.texts.append(
                    TextOverlaySpec(
                        text=tx.text,
                        center_x_vb=tx.center_x_vb + ox,
                        mid_y_vb=tx.mid_y_vb + oy,
                        baseline_y_vb=tx.baseline_y_vb + oy,
                        font_name=tx.font_name,
                        font_size_vb=tx.font_size_vb,
                        color_hex=tx.color_hex,
                        color_rgb_01=tx.color_rgb_01,
                        alpha=tx.alpha,
                        angle_deg=tx.angle_deg,
                    )
                )
            if im.qr_slot is not None:
                self.qr_slot = (im.qr_slot[0] + ox, im.qr_slot[1] + oy)

    def alpha_composite(self, other: Any, dest: Tuple[int, int] = (0, 0)):
        self.paste(other, dest)

    def rotate(self, angle: float, expand: bool = False, **kwargs) -> "RecorderImage":
        ang = float(angle)
        w, h = float(self.width), float(self.height)
        rad = math.radians(ang)
        ca, sa = abs(math.cos(rad)), abs(math.sin(rad))
        nw = max(1, int(math.ceil(w * ca + h * sa))) if expand else self.width
        nh = max(1, int(math.ceil(w * sa + h * ca))) if expand else self.height

        out = RecorderImage(self.mode, nw, nh, (0, 0, 0, 0), omit_text=self.omit_text)
        out.defs.extend(self.defs)
        body = self._finalize_body()
        cx_old, cy_old = w * 0.5, h * 0.5
        cx_new, cy_new = nw * 0.5, nh * 0.5
        out.elements.append(
            f'<g transform="translate({_fmt(cx_new)},{_fmt(cy_new)}) rotate({_fmt(-ang)}) translate({_fmt(-cx_old)},{_fmt(-cy_old)})">{body}</g>'
        )
        # Rotate text coordinates CCW around image center
        rad_ccw = -math.radians(ang)
        rc, rs = math.cos(rad_ccw), math.sin(rad_ccw)
        for tx in self.texts:
            dx = tx.center_x_vb - cx_old
            dy = tx.mid_y_vb - cy_old
            nx = cx_new + dx * rc - dy * rs
            ny = cy_new + dx * rs + dy * rc
            out.texts.append(
                TextOverlaySpec(
                    text=tx.text,
                    center_x_vb=nx,
                    mid_y_vb=ny,
                    baseline_y_vb=ny + (tx.baseline_y_vb - tx.mid_y_vb),
                    font_name=tx.font_name,
                    font_size_vb=tx.font_size_vb,
                    color_hex=tx.color_hex,
                    color_rgb_01=tx.color_rgb_01,
                    alpha=tx.alpha,
                    angle_deg=tx.angle_deg + ang,
                )
            )
        if self.qr_slot is not None:
            out.qr_slot = self.qr_slot
        return out


class RecorderDraw:
    def __init__(self, img: Any):
        if isinstance(img, _AlphaTracker):
            self._delegate = _AlphaDraw(img)
            self.img = None
        else:
            self._delegate = None
            self.img = img

    def _is_mask(self) -> bool:
        return self.img is not None and self.img.mode == "L"

    def rectangle(self, xy, fill=None, outline=None, width=1, **kwargs):
        if self._delegate:
            return self._delegate.rectangle(xy, fill=fill, **kwargs)
        x0, y0, x1, y1 = _norm_box(xy)
        w, h = x1 - x0, y1 - y0
        if w <= 0 or h <= 0:
            return
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.rectangle(xy, fill=fill, outline=outline, width=width, **kwargs)
            if fill:
                self.img.mask_paths.append(f"M{_fmt(x0)},{_fmt(y0)}h{_fmt(w)}v{_fmt(h)}h{_fmt(-w)}Z")
            return
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(f'<rect x="{_fmt(x0)}" y="{_fmt(y0)}" width="{_fmt(w)}" height="{_fmt(h)}"{attrs}/>')

    def rounded_rectangle(self, xy, radius=0, fill=None, outline=None, width=1, corners=None, **kwargs):
        if self._delegate:
            return self._delegate.rounded_rectangle(xy, radius=radius, fill=fill, corners=corners, **kwargs)
        x0, y0, x1, y1 = _norm_box(xy)
        w, h = x1 - x0, y1 - y0
        if w <= 0 or h <= 0:
            return
        r = float(radius or 0)
        rtl = r if (not corners or corners[0]) else 0.0
        rtr = r if (not corners or corners[1]) else 0.0
        rbr = r if (not corners or corners[2]) else 0.0
        rbl = r if (not corners or corners[3]) else 0.0
        d = _rounded_rect_d(x0, y0, w, h, rtl, rtr, rbr, rbl)
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width, corners=corners, **kwargs)
            if fill:
                self.img.mask_paths.append(d)
            return
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(f'<path d="{d}"{attrs}/>')

    def dashed_rounded_rect(self, xy, radius=0, dash=5.0, gap=4.0, outline=None, width=1):
        if self._is_mask() or self._delegate:
            return
        x0, y0, x1, y1 = _norm_box(xy)
        w, h = x1 - x0, y1 - y0
        if w <= 0 or h <= 0:
            return
        r = float(radius or 0)
        d = _rounded_rect_d(x0, y0, w, h, r, r, r, r)
        oc, oa = _color_to_svg(outline if outline is not None else (0, 0, 0))
        if oc == "none" or oa <= 0:
            return
        op = f' stroke-opacity="{_fmt(oa)}"' if oa < 0.999 else ""
        sw = max(0.5, float(width or 1))
        da = f'{_fmt(max(1.0, float(dash)))},{_fmt(max(1.0, float(gap)))}'
        self.img.elements.append(
            f'<path d="{d}" fill="none" stroke="{escape(oc)}" stroke-width="{_fmt(sw)}" '
            f'stroke-dasharray="{da}" stroke-linecap="round"{op}/>'
        )

    def ellipse(self, xy, fill=None, outline=None, width=1, **kwargs):
        if self._delegate:
            return self._delegate.ellipse(xy, fill=fill, **kwargs)
        x0, y0, x1, y1 = _norm_box(xy)
        rx, ry = (x1 - x0) * 0.5, (y1 - y0) * 0.5
        if rx <= 0 or ry <= 0:
            return
        cx, cy = x0 + rx, y0 + ry
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.ellipse(xy, fill=fill, outline=outline, width=width, **kwargs)
            if fill:
                if abs(rx - ry) < 0.01:
                    self.img.mask_paths.append(_circle_d(cx, cy, rx))
                else:
                    self.img.mask_paths.append(
                        f"M{_fmt(cx + rx)},{_fmt(cy)}A{_fmt(rx)},{_fmt(ry)} 0 1 1 {_fmt(cx - rx)},{_fmt(cy)}"
                        f"A{_fmt(rx)},{_fmt(ry)} 0 1 1 {_fmt(cx + rx)},{_fmt(cy)}Z"
                    )
            return
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(
            f'<ellipse cx="{_fmt(cx)}" cy="{_fmt(cy)}" rx="{_fmt(rx)}" ry="{_fmt(ry)}"{attrs}/>'
        )

    def polygon(self, xy, fill=None, outline=None, width=1, **kwargs):
        if self._delegate:
            return self._delegate.polygon(xy, fill=fill, **kwargs)
        pts = [(float(p[0]), float(p[1])) for p in xy]
        if len(pts) < 2:
            return
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.polygon(xy, fill=fill, outline=outline, width=width, **kwargs)
            if fill:
                self.img.mask_paths.append(_poly_d(pts))
            return
        pts_str = " ".join(f"{_fmt(px)},{_fmt(py)}" for px, py in pts)
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(f'<polygon points="{pts_str}"{attrs}/>')

    def line(self, xy, fill=None, width=1, joint=None, **kwargs):
        if self._is_mask() or self._delegate:
            return
        if len(xy) < 2:
            return
        pts = [(float(p[0]), float(p[1])) for p in xy] if isinstance(xy[0], (tuple, list)) else [
            (float(xy[i]), float(xy[i + 1])) for i in range(0, len(xy) - 1, 2)
        ]
        if len(pts) < 2:
            return
        lc, la = _color_to_svg(fill if fill is not None else (0, 0, 0))
        if lc == "none" or la <= 0:
            return
        op = f' stroke-opacity="{_fmt(la)}"' if la < 0.999 else ""
        w = max(0.5, float(width or 1))
        if len(pts) == 2:
            self.img.elements.append(
                f'<line x1="{_fmt(pts[0][0])}" y1="{_fmt(pts[0][1])}" '
                f'x2="{_fmt(pts[1][0])}" y2="{_fmt(pts[1][1])}" '
                f'stroke="{escape(lc)}" stroke-width="{_fmt(w)}" stroke-linecap="round"{op}/>'
            )
        else:
            pstr = " ".join(f"{_fmt(px)},{_fmt(py)}" for px, py in pts)
            self.img.elements.append(
                f'<polyline points="{pstr}" fill="none" stroke="{escape(lc)}" '
                f'stroke-width="{_fmt(w)}" stroke-linecap="round" stroke-linejoin="round"{op}/>'
            )

    def arc(self, xy, start, end, fill=None, width=1, **kwargs):
        if self._is_mask() or self._delegate:
            return
        x0, y0, x1, y1 = _norm_box(xy)
        d = arc_d(x0, y0, x1, y1, float(start), float(end))
        lc, la = _color_to_svg(fill if fill is not None else (0, 0, 0))
        if lc == "none" or la <= 0:
            return
        op = f' stroke-opacity="{_fmt(la)}"' if la < 0.999 else ""
        self.img.elements.append(
            f'<path d="{d}" fill="none" stroke="{escape(lc)}" stroke-width="{_fmt(max(0.5, float(width or 1)))}" stroke-linecap="round"{op}/>'
        )

    def chord(self, xy, start, end, fill=None, outline=None, width=1, **kwargs):
        if self._delegate:
            return
        x0, y0, x1, y1 = _norm_box(xy)
        d = chord_d(x0, y0, x1, y1, float(start), float(end))
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.chord(xy, start, end, fill=fill, outline=outline, width=width, **kwargs)
            if fill:
                self.img.mask_paths.append(d)
            return
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(f'<path d="{d}"{attrs}/>')

    def pieslice(self, xy, start, end, fill=None, outline=None, width=1, **kwargs):
        if self._delegate:
            return self._delegate.pieslice(xy, start, end, fill=fill, **kwargs)
        x0, y0, x1, y1 = _norm_box(xy)
        d = pieslice_d(x0, y0, x1, y1, float(start), float(end))
        if self._is_mask():
            if self.img._mask_draw is not None:
                self.img._mask_draw.pieslice(xy, start, end, fill=fill, outline=outline, width=width, **kwargs)
            if fill:
                self.img.mask_paths.append(d)
            return
        attrs = _fill_stroke_attrs(fill, outline, float(width or 1))
        self.img.elements.append(f'<path d="{d}"{attrs}/>')

    def point(self, xy, fill=None, **kwargs):
        if self._is_mask() or self._delegate:
            return
        if not xy:
            return
        pts = xy if isinstance(xy[0], (tuple, list)) else [(xy[0], xy[1])]
        fc, fa = _color_to_svg(fill if fill is not None else (0, 0, 0))
        if fc == "none" or fa <= 0:
            return
        op = f' fill-opacity="{_fmt(fa)}"' if fa < 0.999 else ""
        for px, py in pts:
            self.img.elements.append(f'<rect x="{_fmt(float(px))}" y="{_fmt(float(py))}" width="1" height="1" fill="{escape(fc)}"{op}/>')

    def textbbox(self, xy, text, font=None, **kwargs):
        return _DUMMY_DRAW.textbbox(xy, text, font=font)

    def textlength(self, text, font=None, **kwargs):
        return _DUMMY_DRAW.textlength(text, font=font)

    def text_aligned(self, xy, text, fill=None, font=None, align: str = "middle", stroke_width=0, stroke_fill=None, **kwargs):
        return self.text(xy, text, fill=fill, font=font, stroke_width=stroke_width, stroke_fill=stroke_fill, _svg_align=align, **kwargs)

    def text(self, xy, text, fill=None, font=None, stroke_width=0, stroke_fill=None, **kwargs):
        if self._is_mask() or self._delegate or not text:
            return
        svg_align = str(kwargs.pop("_svg_align", "middle") or "middle")
        if svg_align not in ("start", "middle", "end"):
            svg_align = "middle"
        tx, ty = float(xy[0]), float(xy[1])
        bbox = _DUMMY_DRAW.textbbox((0, 0), text, font=font)
        tw = max(1.0, float(bbox[2] - bbox[0]))
        th = max(1.0, float(bbox[3] - bbox[1]))
        cx_vb = tx + bbox[0] + tw * 0.5
        mid_y_vb = ty + bbox[1] + th * 0.5
        if hasattr(font, "getmetrics"):
            ascent, _descent = font.getmetrics()
        else:
            ascent = bbox[3]
        baseline_y_vb = ty + float(ascent)

        font_path = getattr(font, "path", "") or ""
        font_size = float(getattr(font, "size", 24) or 24)
        col_hex, col_alpha = _color_to_svg(fill if fill is not None else (255, 255, 255))
        r = int(col_hex[1:3], 16) / 255.0 if col_hex.startswith("#") and len(col_hex) >= 7 else 0.0
        g = int(col_hex[3:5], 16) / 255.0 if col_hex.startswith("#") and len(col_hex) >= 7 else 0.0
        b = int(col_hex[5:7], 16) / 255.0 if col_hex.startswith("#") and len(col_hex) >= 7 else 0.0

        self.img.texts.append(
            TextOverlaySpec(
                text=str(text),
                center_x_vb=cx_vb,
                mid_y_vb=mid_y_vb,
                baseline_y_vb=baseline_y_vb,
                font_name=font_path,
                font_size_vb=font_size,
                color_hex=col_hex,
                color_rgb_01=(r, g, b),
                alpha=col_alpha,
                angle_deg=0.0,
            )
        )

        if not self.img.omit_text and col_hex != "none" and col_alpha > 0:
            op = f' fill-opacity="{_fmt(col_alpha)}"' if col_alpha < 0.999 else ""
            ff_tuple = font.getname() if callable(getattr(font, "getname", None)) else ("sans-serif",)
            ff = escape((ff_tuple[0] if ff_tuple else None) or "sans-serif")
            stroke_attr = ""
            if stroke_width and stroke_fill is not None:
                sc, _ = _color_to_svg(stroke_fill)
                stroke_attr = f' stroke="{escape(sc)}" stroke-width="{_fmt(float(stroke_width))}"'
            if svg_align == "start":
                x_anchor = tx + bbox[0]
            elif svg_align == "end":
                x_anchor = tx + bbox[2]
            else:
                x_anchor = cx_vb
            self.img.elements.append(
                f'<text x="{_fmt(x_anchor)}" y="{_fmt(baseline_y_vb)}" '
                f'font-family="{ff}, sans-serif" font-weight="700" font-size="{_fmt(font_size)}" '
                f'text-anchor="{svg_align}" fill="{escape(col_hex)}"{op}{stroke_attr}>{escape(str(text))}</text>'
            )


class _ShimImageModule:
    Resampling = getattr(Image, "Resampling", Image)
    BICUBIC = getattr(Image, "BICUBIC", 3)
    LANCZOS = getattr(Image, "LANCZOS", 1)
    NEAREST = getattr(Image, "NEAREST", 0)
    Image = RecorderImage

    def __init__(self, omit_text: bool = False):
        self.omit_text = omit_text

    def new(self, mode: str, size: Tuple[int, int], color: Any = (0, 0, 0, 0)) -> RecorderImage:
        return RecorderImage(mode, int(size[0]), int(size[1]), color, omit_text=self.omit_text)

    @staticmethod
    def alpha_composite(im1: RecorderImage, im2: RecorderImage) -> RecorderImage:
        out = im1.copy()
        out.paste(im2, (0, 0))
        return out


class _ShimImageDrawModule:
    ImageDraw = RecorderDraw

    @staticmethod
    def Draw(im: Any) -> RecorderDraw:
        return RecorderDraw(im)


def capture_frame_vector(
    fn,
    qr_w: int,
    qr_h: int,
    *args,
    omit_text: bool = False,
    bg_rgba: Tuple[int, int, int, int] = (255, 255, 255, 255),
    **kwargs,
) -> Optional[RecorderImage]:
    """
    Runs a frame function (`apply_layout_frame` or `apply_text_frame`) under
    scoped PIL Image/ImageDraw shims and returns the recorded `RecorderImage`.
    """
    from engines.frames import commercial_frames, iconic_silhouette_frames, realworld_frames, text_frames

    placeholder = QRSlotPlaceholder(qr_w, qr_h, bg_rgba=bg_rgba)
    orig_tf_img, orig_tf_draw = text_frames.Image, text_frames.ImageDraw
    orig_cf_img, orig_cf_draw = commercial_frames.Image, commercial_frames.ImageDraw
    orig_rw_img, orig_rw_draw = realworld_frames.Image, realworld_frames.ImageDraw
    orig_ic_img, orig_ic_draw = iconic_silhouette_frames.Image, iconic_silhouette_frames.ImageDraw
    shim_img = _ShimImageModule(omit_text=omit_text)
    shim_draw = _ShimImageDrawModule()

    with _RECORDER_LOCK:
        text_frames.Image = shim_img  # type: ignore[assignment]
        text_frames.ImageDraw = shim_draw  # type: ignore[assignment]
        commercial_frames.Image = shim_img  # type: ignore[assignment]
        commercial_frames.ImageDraw = shim_draw  # type: ignore[assignment]
        realworld_frames.Image = shim_img  # type: ignore[assignment]
        realworld_frames.ImageDraw = shim_draw  # type: ignore[assignment]
        iconic_silhouette_frames.Image = shim_img  # type: ignore[assignment]
        iconic_silhouette_frames.ImageDraw = shim_draw  # type: ignore[assignment]
        try:
            res = fn(placeholder, *args, **kwargs)
        finally:
            text_frames.Image = orig_tf_img
            text_frames.ImageDraw = orig_tf_draw
            commercial_frames.Image = orig_cf_img
            commercial_frames.ImageDraw = orig_cf_draw
            realworld_frames.Image = orig_rw_img
            realworld_frames.ImageDraw = orig_rw_draw
            iconic_silhouette_frames.Image = orig_ic_img
            iconic_silhouette_frames.ImageDraw = orig_ic_draw

    if isinstance(res, RecorderImage):
        return res
    return None
