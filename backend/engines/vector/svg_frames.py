"""
Pure Vector SVG Wrapper for Layout Frames (`FRAME_STYLES`, 32 styles) and
CTA / Scene Frames (`TEXT_STYLES`, 57 styles), composing vector frame graphics,
QR placement slots, and TTF text overlay coordinates cleanly.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Tuple
from xml.sax.saxutils import escape

from engines.core.utils import hex_to_rgb
from engines.frames.text_frames import apply_layout_frame, apply_text_frame
from engines.vector.geometry import _circle_d, _fmt, _rgb_to_hex, _rounded_rect_d
from engines.vector.pil_svg_recorder import (
    RecorderImage,
    TextOverlaySpec,
    capture_frame_vector,
)


@dataclass
class FrameVectorLayer:
    width: float
    height: float
    before_qr_markup: str
    after_qr_markup: str
    qr_off_x: float
    qr_off_y: float
    defs_markup: str
    text_overlays: List[TextOverlaySpec]


def _split_recorder_around_qr(rec: RecorderImage) -> FrameVectorLayer:
    """Splits recorded frame SVG elements into layers before vs after `__QR_SLOT__`."""
    marker = '<g id="__QR_SLOT__'
    body = rec._finalize_body()
    idx = body.find(marker)
    if idx == -1:
        before = body
        after = ""
    else:
        end_tag = body.find("/>", idx)
        if end_tag == -1:
            before = body[:idx]
            after = body[idx:]
        else:
            before = body[:idx]
            after = body[end_tag + 2 :]
    qx, qy = rec.qr_slot if rec.qr_slot is not None else (0.0, 0.0)
    return FrameVectorLayer(
        width=float(rec.width),
        height=float(rec.height),
        before_qr_markup=before,
        after_qr_markup=after,
        qr_off_x=float(qx),
        qr_off_y=float(qy),
        defs_markup="".join(rec.defs),
        text_overlays=list(rec.texts),
    )


def _emit_sdf_metaball_vector_frame(
    qr_w: int,
    qr_h: int,
    frame_color: str,
    padding: int,
    border_thickness: int,
    scale_factor: float,
) -> FrameVectorLayer:
    sc = lambda v: int(round(v * scale_factor))
    p = max(int(round(padding * 2.8)), sc(52))
    new_w = float(qr_w + p * 2)
    new_h = float(qr_h + p * 2)
    r_circle = max(float(sc(18)), float(padding) * 1.1)
    thick = max(float(sc(5)), float(border_thickness or 10) * 0.9)
    rgb = hex_to_rgb(frame_color) if str(frame_color).startswith("#") else (0, 0, 0)
    col_hex = _rgb_to_hex(rgb)

    box_x = new_w * 0.5 - (qr_w * 0.5 + max(sc(10), padding * 0.65))
    box_y = new_h * 0.5 - (qr_h * 0.5 + max(sc(10), padding * 0.65))
    box_w = new_w - 2 * box_x
    box_h = new_h - 2 * box_y

    # Rounded metaball hull + 4 merged corner bulbs + 4 outer accent droplets
    hull_d = _rounded_rect_d(box_x, box_y, box_w, box_h, r_circle, r_circle, r_circle, r_circle)
    drop_r = max(float(sc(4)), round(thick * 0.55))
    drop_off = round(r_circle * 1.42)
    corners = [(box_x, box_y), (box_x + box_w, box_y), (box_x, box_y + box_h), (box_x + box_w, box_y + box_h)]
    drops = []
    for cx0, cy0 in corners:
        sx = -1 if cx0 < new_w * 0.5 else 1
        sy = -1 if cy0 < new_h * 0.5 else 1
        drops.append(_circle_d(cx0 + sx * drop_off * 0.45, cy0 + sy * drop_off * 0.45, drop_r))

    markup = (
        f'<path d="{hull_d}" fill="#ffffff" stroke="{escape(col_hex)}" stroke-width="{_fmt(thick)}"/>'
        f'<path d="{" ".join(drops)}" fill="{escape(col_hex)}"/>'
    )
    return FrameVectorLayer(
        width=new_w,
        height=new_h,
        before_qr_markup=markup,
        after_qr_markup="",
        qr_off_x=float(p),
        qr_off_y=float(p),
        defs_markup="",
        text_overlays=[],
    )


def compose_frames_vector(
    qr_w: int,
    qr_h: int,
    params: dict,
    *,
    bg_rgba: Tuple[int, int, int, int] = (255, 255, 255, 255),
    omit_text: bool = False,
) -> Optional[FrameVectorLayer]:
    """
    Captures `layout_frame` (`frame_style`) and `text_frame` (`text_style`)
    as composed pure SVG layers wrapping the QR slot `(qr_off_x, qr_off_y)`.
    Returns `None` when neither frame is active.
    """
    frame_style = str(params.get("frame_style", "none") or "none")
    text_style = str(params.get("text_style", "none") or "none")
    sil_style = str(params.get("silhouette_style", "none") or "none").lower()

    if sil_style != "none":
        frame_style = "none"

    has_layout = frame_style != "none"
    has_text = text_style != "none"
    if not has_layout and not has_text:
        return None

    scale_factor = float(params.get("scale_factor", 1.0) or 1.0)
    frame_color = str(params.get("frame_color", "#000000") or "#000000")
    padding = int(params.get("frame_padding", 20) if params.get("frame_padding") is not None else 20)
    corner_radius = int(params.get("frame_radius", 15) if params.get("frame_radius") is not None else 15)
    border_thickness = int(params.get("frame_border", 10) if params.get("frame_border") is not None else 10)

    inner_layer: Optional[FrameVectorLayer] = None
    cur_w, cur_h = int(qr_w), int(qr_h)

    if has_layout:
        if frame_style == "sdf_metaball_frame":
            inner_layer = _emit_sdf_metaball_vector_frame(
                cur_w, cur_h, frame_color, padding, border_thickness, scale_factor
            )
        else:
            rec_layout = capture_frame_vector(
                apply_layout_frame,
                cur_w,
                cur_h,
                omit_text=omit_text,
                bg_rgba=bg_rgba,
                layout_template=frame_style,
                frame_color=frame_color,
                padding=padding,
                corner_radius=corner_radius,
                border_thickness=border_thickness,
                scale_factor=scale_factor,
            )
            if rec_layout is not None:
                inner_layer = _split_recorder_around_qr(rec_layout)

        if inner_layer is not None:
            cur_w = int(round(inner_layer.width))
            cur_h = int(round(inner_layer.height))

    if not has_text:
        return inner_layer

    rec_text = capture_frame_vector(
        apply_text_frame,
        cur_w,
        cur_h,
        omit_text=omit_text,
        bg_rgba=bg_rgba,
        text_template=text_style,
        frame_color=frame_color,
        text=str(params.get("frame_text", "SCAN ME") if params.get("frame_text") is not None else "SCAN ME"),
        text_color=str(params.get("frame_text_color", "#ffffff") or "#ffffff"),
        text_size=int(params.get("frame_text_size", 40) if params.get("frame_text_size") is not None else 40),
        padding=padding,
        corner_radius=corner_radius,
        border_thickness=border_thickness,
        top_text=str(params.get("top_text", "SCAN ME") if params.get("top_text") is not None else "SCAN ME"),
        font_name=str(params.get("font_name", "Outfit-Bold.ttf") or "Outfit-Bold.ttf"),
        scale_factor=scale_factor,
        silhouette_style=sil_style,
        bg_color_canvas=str(params.get("bg_color", "#ffffff") or "#ffffff"),
        bg_transparent=bool(params.get("bg_transparent", False)),
        effect_shadow="none",
        frame_sublabel=str(params.get("frame_sublabel", "") or ""),
    )
    if rec_text is None:
        return inner_layer

    outer_layer = _split_recorder_around_qr(rec_text)
    if inner_layer is None:
        return outer_layer

    # Compose outer text frame around inner layout frame at (outer.qr_off_x, outer.qr_off_y)
    ox, oy = outer_layer.qr_off_x, outer_layer.qr_off_y
    inner_before = (
        f'<g transform="translate({_fmt(ox)},{_fmt(oy)})">{inner_layer.before_qr_markup}</g>'
        if inner_layer.before_qr_markup
        else ""
    )
    inner_after = (
        f'<g transform="translate({_fmt(ox)},{_fmt(oy)})">{inner_layer.after_qr_markup}</g>'
        if inner_layer.after_qr_markup
        else ""
    )
    return FrameVectorLayer(
        width=outer_layer.width,
        height=outer_layer.height,
        before_qr_markup=outer_layer.before_qr_markup + inner_before,
        after_qr_markup=inner_after + outer_layer.after_qr_markup,
        qr_off_x=ox + inner_layer.qr_off_x,
        qr_off_y=oy + inner_layer.qr_off_y,
        defs_markup=outer_layer.defs_markup + inner_layer.defs_markup,
        text_overlays=outer_layer.text_overlays + inner_layer.text_overlays,
    )
