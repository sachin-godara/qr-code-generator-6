"""
Real-World Usable QR Frames Engine (Batch 1: Retail, Payments & Hospitality).

Renders crisp, print-ready frames scaled proportionally to max(qr_w, qr_h) / 300.0
with protected quiet zones, contrast-guarded CTA typography, and 100% compatibility
with `pil_svg_recorder.py` for vector SVG/PDF export.
"""

from __future__ import annotations

import math
from typing import Callable, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw

from engines.core.utils import hex_to_rgb
from engines.frames.realworld_common import (
    RealworldCtx,
    ensure_readable_ink,
    luminance,
    mix_rgb,
    resolve_palette,
)
from engines.frames.realworld_events_business import render_batch2_frame
from engines.frames.realworld_minimal import render_batch4_frame
from engines.frames.realworld_signage_packaging import render_batch3_frame

REALWORLD_BATCH1_STYLES = {
    "pay_here_stand",
    "shelf_talker",
    "loyalty_punch_card",
    "gift_card_sleeve",
    "product_care_label",
    "warranty_card",
    "flash_sale_tag",
    "checkout_counter_tent",
    "bar_coaster_ring",
    "takeaway_bag_seal",
    "hotel_door_hanger",
    "waitlist_clipboard",
}

REALWORLD_BATCH2_STYLES = {
    "hotel_key_card",
    "tip_jar_card",
    "allergen_info_card",
    "event_wristband",
    "expo_booth_banner",
    "calendar_date_tile",
    "valet_parking_ticket",
    "speaker_slide_overlay",
    "guest_checkin_plaque",
    "vcard_contact_tile",
    "portfolio_folder_tab",
    "resume_corner_badge",
    "calendar_booking_card",
    "podcast_cover_tile",
    "link_in_bio_stack",
}

REALWORLD_BATCH3_STYLES = {
    "real_estate_yard_sign",
    "business_hours_plaque",
    "service_fleet_magnet",
    "property_spec_card",
    "pet_collar_tag",
    "emergency_ice_tag",
    "quickstart_manual",
    "assembly_video_box",
    "eco_packaging_badge",
    "tamper_authenticity_seal",
    "software_license_card",
    "hardware_support_sticker",
    "smart_home_setup",
}

REALWORLD_BATCH4_STYLES = {
    "offset_brutalist_shadow",
    "perforated_tear_tab",
    "step_123_guide",
    "dual_tone_cradle",
    "floating_bottom_sheet",
    "minimal_outline_pill",
}

REALWORLD_TEXT_STYLES = (
    REALWORLD_BATCH1_STYLES
    | REALWORLD_BATCH2_STYLES
    | REALWORLD_BATCH3_STYLES
    | REALWORLD_BATCH4_STYLES
)

DEFAULT_CTAS: Dict[str, str] = {
    # Batch 1
    "pay_here_stand": "SCAN TO PAY",
    "shelf_talker": "SCAN FOR PRICE",
    "loyalty_punch_card": "COLLECT REWARDS",
    "gift_card_sleeve": "REDEEM GIFT",
    "product_care_label": "CARE GUIDE",
    "warranty_card": "ACTIVATE WARRANTY",
    "flash_sale_tag": "CLAIM OFFER",
    "checkout_counter_tent": "TAP OR SCAN",
    "bar_coaster_ring": "DRINK MENU",
    "takeaway_bag_seal": "ORDER DIRECT",
    "hotel_door_hanger": "ROOM SERVICE",
    "waitlist_clipboard": "JOIN WAITLIST",
    # Batch 2
    "hotel_key_card": "GUEST GUIDE",
    "tip_jar_card": "LEAVE A TIP",
    "allergen_info_card": "INGREDIENTS",
    "event_wristband": "CHECK IN",
    "expo_booth_banner": "BOOK DEMO",
    "calendar_date_tile": "SAVE THE DATE",
    "valet_parking_ticket": "PAY PARKING",
    "speaker_slide_overlay": "GET SLIDES",
    "guest_checkin_plaque": "CHECK IN HERE",
    "vcard_contact_tile": "SAVE CONTACT",
    "portfolio_folder_tab": "VIEW WORK",
    "resume_corner_badge": "LIVE RESUME",
    "calendar_booking_card": "BOOK A CALL",
    "podcast_cover_tile": "LISTEN NOW",
    "link_in_bio_stack": "ALL MY LINKS",
    # Batch 3
    "real_estate_yard_sign": "TOUR HOME",
    "business_hours_plaque": "SEE HOURS",
    "service_fleet_magnet": "FREE QUOTE",
    "property_spec_card": "FLOOR PLAN",
    "pet_collar_tag": "IF FOUND · SCAN",
    "emergency_ice_tag": "EMERGENCY INFO",
    "quickstart_manual": "SETUP GUIDE",
    "assembly_video_box": "WATCH SETUP",
    "eco_packaging_badge": "HOW TO RECYCLE",
    "tamper_authenticity_seal": "VERIFY ORIGINAL",
    "software_license_card": "ACTIVATE KEY",
    "hardware_support_sticker": "NEED HELP?",
    "smart_home_setup": "PAIR DEVICE",
    # Batch 4
    "offset_brutalist_shadow": "SCAN ME",
    "perforated_tear_tab": "TEAR & KEEP",
    "step_123_guide": "AIM & TAP",
    "dual_tone_cradle": "SCAN NOW",
    "floating_bottom_sheet": "OPEN LINK",
    "minimal_outline_pill": "SCAN ME",
}


def _luminance(rgb: Tuple[int, int, int]) -> float:
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def _ensure_readable_ink(
    text_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    dark_fallback: Tuple[int, int, int] = (17, 24, 39),
    light_fallback: Tuple[int, int, int] = (255, 255, 255),
) -> Tuple[int, int, int]:
    bg_lum = _luminance(bg_rgb)
    txt_lum = _luminance(text_rgb)
    if abs(bg_lum - txt_lum) < 75:
        return dark_fallback if bg_lum > 145 else light_fallback
    return text_rgb


def _mix_rgb(
    rgb_a: Tuple[int, int, int], rgb_b: Tuple[int, int, int], t: float
) -> Tuple[int, int, int]:
    k = max(0.0, min(1.0, float(t)))
    return (
        int(round(rgb_a[0] + (rgb_b[0] - rgb_a[0]) * k)),
        int(round(rgb_a[1] + (rgb_b[1] - rgb_a[1]) * k)),
        int(round(rgb_a[2] + (rgb_b[2] - rgb_a[2]) * k)),
    )


def _resolve_palette(
    fg_rgb: Tuple[int, int, int],
) -> Tuple[Tuple[int, int, int], Tuple[int, int, int]]:
    """Return (ink_rgb, accent_rgb) from user frame_color without breaking monochrome."""
    chroma = max(fg_rgb) - min(fg_rgb)
    lum = _luminance(fg_rgb)
    if chroma < 18 and lum < 120:
        return fg_rgb, fg_rgb
    if lum > 180:
        return (17, 24, 39), fg_rgb
    return (17, 24, 39), fg_rgb


def _draw_centered_text(
    draw: ImageDraw.ImageDraw,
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


def _draw_dashed_line(
    draw: ImageDraw.ImageDraw,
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


def _draw_dashed_circle(
    draw: ImageDraw.ImageDraw,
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


def _rounded_corner_arc_pts(
    cx: float, cy: float, r: float, deg_start: float, deg_end: float, steps: int = 8
):
    pts = []
    for i in range(steps + 1):
        ang = math.radians(deg_start + (deg_end - deg_start) * (i / steps))
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    return pts


def apply_realworld_frame(
    qr_img: Image.Image,
    text_template: str,
    frame_color: str = "#0050cb",
    text: str = "SCAN ME",
    text_color: str = "#ffffff",
    text_size: int = 40,
    padding: int = 20,
    corner_radius: int = 15,
    border_thickness: int = 10,
    font_name: str = "Outfit (Modern)",
    scale_factor: float = 1.0,
    get_fitted_font: Optional[Callable[[str, int, int], Tuple[object, int, int]]] = None,
    bg_color_canvas: str = "#ffffff",
    frame_sublabel: str = "",
) -> Image.Image:
    """Render one of the Real-World QR frames around qr_img."""
    style = (text_template or "").strip().lower()
    if style not in REALWORLD_TEXT_STYLES:
        return qr_img

    if qr_img.mode != "RGBA":
        qr_img = qr_img.convert("RGBA")

    qr_w, qr_h = qr_img.size
    unit = max(0.35, float(max(qr_w, qr_h)) / 300.0)
    u = lambda val: max(1, int(round(val * unit)))
    eff_text_size = max(u(24), int(round(text_size)))

    fg_rgb = hex_to_rgb(frame_color) if str(frame_color).startswith("#") else (0, 80, 203)
    txt_rgb = hex_to_rgb(text_color) if str(text_color).startswith("#") else (255, 255, 255)
    ink_rgb, accent_rgb = resolve_palette(fg_rgb)

    canvas_rgb = (
        hex_to_rgb(bg_color_canvas)
        if str(bg_color_canvas).startswith("#")
        else (255, 255, 255)
    )
    card_rgb = canvas_rgb if luminance(canvas_rgb) > 220 else (255, 255, 255)

    raw_cta = (text if text is not None else "").strip()
    cta = raw_cta.upper() if raw_cta else DEFAULT_CTAS.get(style, "SCAN ME")
    sublabels: List[str] = [s.strip() for s in str(frame_sublabel or "").split("|")] if frame_sublabel else []

    def fit_font(label: str, max_w: int, target_sz: int):
        if get_fitted_font is not None:
            return get_fitted_font(label, max(24, max_w), max(10, target_sz))
        from PIL import ImageFont

        return ImageFont.load_default(), len(label) * 8, 12

    stroke_w = max(2, u(4))
    side_pad = max(u(34), int(round(padding * 0.9)))
    card_r = max(u(16), int(round(corner_radius * 0.9)))

    if style not in REALWORLD_BATCH1_STYLES:
        ctx = RealworldCtx(
            qr_img=qr_img,
            qr_w=qr_w,
            qr_h=qr_h,
            u=u,
            ink_rgb=ink_rgb,
            accent_rgb=accent_rgb,
            card_rgb=card_rgb,
            txt_rgb=txt_rgb,
            cta=cta,
            sublabels=sublabels,
            eff_text_size=eff_text_size,
            side_pad=side_pad,
            card_r=card_r,
            stroke_w=stroke_w,
            fit_font=fit_font,
            pil_image=Image,
            pil_draw=ImageDraw,
        )
        res = (
            render_batch2_frame(style, ctx)
            or render_batch3_frame(style, ctx)
            or render_batch4_frame(style, ctx)
        )
        return res if res is not None else qr_img

    # 1. pay_here_stand — Tabletop payment standee with card-wallet icon & weighted base
    if style == "pay_here_stand":
        card_w = qr_w + side_pad * 2
        icon_h = u(48)
        top_pad = u(22) + icon_h + u(16)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = fit_font(cta, card_w - u(64), int(round(eff_text_size * 0.56)))
        stand_h = top_pad + qr_h + u(20) + cta_h + u(22)
        base_h = u(42)
        wing = u(22)
        new_w = card_w + wing * 2
        new_h = stand_h + base_h + u(8)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = wing, u(8), new_w - wing, stand_h + u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        # Top payment card-wallet glyph
        ww, wh = u(82), icon_h
        wx1, wy1 = cx - ww // 2, by1 + u(18)
        draw.rounded_rectangle(
            [wx1, wy1, wx1 + ww, wy1 + wh], radius=u(10), fill=accent_rgb + (255,)
        )
        draw.rectangle(
            [wx1, wy1 + u(13), wx1 + ww, wy1 + u(22)],
            fill=_mix_rgb(accent_rgb, ink_rgb, 0.35) + (255,),
        )
        draw.rounded_rectangle(
            [wx1 + u(12), wy1 + u(30), wx1 + u(34), wy1 + u(38)],
            radius=u(3),
            fill=(255, 255, 255, 240),
        )
        cr = u(5)
        draw.ellipse(
            [wx1 + ww - u(18) - cr, wy1 + u(34) - cr, wx1 + ww - u(18) + cr, wy1 + u(34) + cr],
            fill=(255, 255, 255, 235),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_pad
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        # Bottom CTA bar inside stand
        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))

        # Weighted acrylic stand base
        base_top = by2 - u(2)
        base_bot = base_top + base_h
        draw.polygon(
            [
                (bx1 + u(26), base_top),
                (bx2 - u(26), base_top),
                (new_w - u(6), base_bot),
                (u(6), base_bot),
            ],
            fill=ink_rgb + (255,),
        )
        draw.rounded_rectangle(
            [cx - u(96), base_top + u(16), cx + u(96), base_top + u(24)],
            radius=u(4),
            fill=accent_rgb + (255,),
        )
        return out

    # 2. shelf_talker — Aisle clip-on shelf tag with fold crease & promo bar
    if style == "shelf_talker":
        card_w = qr_w + side_pad * 2
        clip_h = u(46)
        fold_gap = u(22)
        cta_h = max(u(56), int(round(eff_text_size * 1.18)))
        f_cta, _, _ = fit_font(cta, card_w - u(64), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = clip_h + fold_gap + qr_h + u(22) + cta_h + u(32)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Top shelf clip-in lip
        cx1, cy1, cx2, cy2 = u(24), u(6), new_w - u(24), u(6) + clip_h
        draw.rounded_rectangle(
            [cx1, cy1, cx2, cy2 + u(10)],
            radius=u(14),
            corners=(True, True, False, False),
            fill=ink_rgb + (255,),
        )
        draw.rounded_rectangle(
            [cx - u(52), cy1 + u(18), cx + u(52), cy1 + u(28)],
            radius=u(5),
            fill=(255, 255, 255, 95),
        )

        # Main hanging talker card
        bx1, by1, bx2, by2 = u(8), cy2, new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            corners=(False, False, True, True),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Fold crease dashed line
        _draw_dashed_line(
            draw,
            (bx1 + u(18), by1 + u(18)),
            (bx2 - u(18), by1 + u(18)),
            u(8),
            u(6),
            _mix_rgb(ink_rgb, card_rgb, 0.55) + (255,),
            max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + fold_gap + u(14)
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(18)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=accent_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, accent_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 3. loyalty_punch_card — 5 stamp circles at top & rewards CTA footer
    if style == "loyalty_punch_card":
        card_w = qr_w + side_pad * 2
        stamp_area_h = u(74)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = stamp_area_h + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        # 5 punch circles
        sr = u(16)
        span = (bx2 - bx1) - u(80)
        sy = by1 + u(36)
        for i in range(5):
            sx = bx1 + u(40) + (span * i) / 4.0
            if i < 3:
                draw.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=accent_rgb + (255,))
                check_ink = _ensure_readable_ink((255, 255, 255), accent_rgb)
                draw.line(
                    [(sx - u(6), sy), (sx - u(1.5), sy + u(5)), (sx + u(7), sy - u(5))],
                    fill=check_ink + (255,),
                    width=max(2, u(3)),
                )
            else:
                _draw_dashed_circle(
                    draw,
                    sx,
                    sy,
                    sr,
                    12,
                    _mix_rgb(ink_rgb, card_rgb, 0.5) + (255,),
                    max(1, u(2)),
                )

        draw.line(
            [(bx1 + u(24), by1 + stamp_area_h - u(6)), (bx2 - u(24), by1 + stamp_area_h - u(6))],
            fill=_mix_rgb(ink_rgb, card_rgb, 0.82) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + stamp_area_h + u(8)
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 4. gift_card_sleeve — Peeking accent card + top semicircular thumb notch + bottom gift band
    if style == "gift_card_sleeve":
        card_w = qr_w + side_pad * 2
        peek_h = u(20)
        notch_r = u(34)
        cta_h = max(u(68), int(round(eff_text_size * 1.32)))
        f_cta, _, _ = fit_font(cta, card_w - u(44), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        sleeve_top = u(8) + peek_h
        qr_top_pad = notch_r + u(18)
        new_h = sleeve_top + qr_top_pad + qr_h + u(20) + cta_h + u(8)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Inner peeking gift card
        draw.rounded_rectangle(
            [u(26), u(8), new_w - u(26), sleeve_top + u(24)],
            radius=u(12),
            fill=accent_rgb + (255,),
        )

        # Outer sleeve with semicircular top thumb notch
        bx1, by1, bx2, by2 = u(8), sleeve_top, new_w - u(8), new_h - u(8)
        notch_pts = []
        for i in range(21):
            ang = math.pi * (1.0 - i / 20.0)
            notch_pts.append((cx + notch_r * math.cos(ang), by1 + notch_r * math.sin(ang)))
        sleeve_r = min(card_r, u(30))
        sleeve_poly = (
            _rounded_corner_arc_pts(bx1 + sleeve_r, by1 + sleeve_r, sleeve_r, 180, 270, 7)
            + [(cx - notch_r, by1)]
            + notch_pts
            + [(cx + notch_r, by1)]
            + _rounded_corner_arc_pts(bx2 - sleeve_r, by1 + sleeve_r, sleeve_r, 270, 360, 7)
            + _rounded_corner_arc_pts(bx2 - sleeve_r, by2 - sleeve_r, sleeve_r, 0, 90, 7)
            + _rounded_corner_arc_pts(bx1 + sleeve_r, by2 - sleeve_r, sleeve_r, 90, 180, 7)
        )
        draw.polygon(sleeve_poly, fill=card_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + qr_top_pad
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        # Bottom gift ribbon band (drawn inside sleeve bottom, then outline drawn over)
        band_y1 = by2 - cta_h
        draw.rounded_rectangle(
            [bx1, band_y1, bx2, by2],
            radius=sleeve_r,
            corners=(False, False, True, True),
            fill=ink_rgb + (255,),
        )
        draw.rectangle([bx1, band_y1 - u(5), bx2, band_y1 + u(2)], fill=accent_rgb + (255,))
        # Re-stroke sleeve perimeter crisply
        draw.polygon(sleeve_poly, outline=ink_rgb + (255,), width=stroke_w)

        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (bx1 + u(16), band_y1 + u(2), bx2 - u(16), by2), cta, f_cta, cta_ink + (255,))
        return out

    # 5. product_care_label — Garment fabric tag with top stitch seam & care symbols
    if style == "product_care_label":
        card_w = qr_w + side_pad * 2
        top_area = u(86)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = fit_font(cta, card_w - u(64), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=u(8),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        # Top sewing stitch seam
        _draw_dashed_line(
            draw,
            (bx1 + u(4), by1 + u(22)),
            (bx2 - u(4), by1 + u(22)),
            u(10),
            u(6),
            ink_rgb + (220,),
            max(1, u(2)),
        )

        # Minimalist garment care symbols (wash tub, bleach triangle, dry circle)
        sym_rgb = _mix_rgb(ink_rgb, card_rgb, 0.25) + (255,)
        sw = max(2, u(2.5))
        sy = by1 + u(52)
        # Wash tub (left)
        tx_c = cx - u(54)
        draw.line(
            [(tx_c - u(16), sy - u(8)), (tx_c - u(11), sy + u(8)), (tx_c + u(11), sy + u(8)), (tx_c + u(16), sy - u(8))],
            fill=sym_rgb,
            width=sw,
        )
        draw.line([(tx_c - u(13), sy - u(2)), (tx_c + u(13), sy - u(2))], fill=sym_rgb, width=sw)
        # Triangle (center)
        draw.polygon(
            [(cx, sy - u(10)), (cx - u(13), sy + u(8)), (cx + u(13), sy + u(8))],
            outline=sym_rgb,
            width=sw,
        )
        # Circle (right)
        dx_c = cx + u(54)
        dr = u(10)
        draw.ellipse([dx_c - dr, sy - dr, dx_c + dr, sy + dr], outline=sym_rgb, width=sw)

        draw.line(
            [(bx1 + u(28), by1 + top_area - u(8)), (bx2 - u(28), by1 + top_area - u(8))],
            fill=_mix_rgb(ink_rgb, card_rgb, 0.8) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area + u(6)
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(6), fill=ink_rgb + (255,))
        draw.rounded_rectangle([px1, py1, px1 + u(10), py2], radius=u(3), fill=accent_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(14), py1, px2 - u(8), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 6. warranty_card — Official protection header with shield-check icon & registration CTA
    if style == "warranty_card":
        card_w = qr_w + side_pad * 2
        hdr_h = u(50)
        top_area = u(20) + hdr_h + u(14)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_hdr = (sublabels[0] if sublabels and sublabels[0] else "OFFICIAL PROTECTION").upper()
        f_hdr, _, _ = fit_font(sub_hdr, card_w - u(96), u(15))
        f_cta, _, _ = fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.50)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        # Header band
        hx1, hy1, hx2, hy2 = bx1 + u(20), by1 + u(18), bx2 - u(20), by1 + u(18) + hdr_h
        tint_rgb = _mix_rgb(ink_rgb, card_rgb, 0.93)
        draw.rounded_rectangle([hx1, hy1, hx2, hy2], radius=u(10), fill=tint_rgb + (255,))

        # Shield badge
        scx, scy = hx1 + u(26), (hy1 + hy2) // 2
        shield_pts = [
            (scx, scy - u(14)),
            (scx + u(14), scy - u(10)),
            (scx + u(14), scy + u(2)),
            (scx, scy + u(15)),
            (scx - u(14), scy + u(2)),
            (scx - u(14), scy - u(10)),
        ]
        draw.polygon(shield_pts, fill=accent_rgb + (255,))
        chk_ink = _ensure_readable_ink((255, 255, 255), accent_rgb)
        draw.line(
            [(scx - u(6), scy), (scx - u(1.5), scy + u(4.5)), (scx + u(6.5), scy - u(4.5))],
            fill=chk_ink + (255,),
            width=max(2, u(2.5)),
        )
        _draw_centered_text(
            draw,
            (hx1 + u(46), hy1, hx2 - u(8), hy2),
            sub_hdr,
            f_hdr,
            ink_rgb + (255,),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(20), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(20), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=accent_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, accent_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 7. flash_sale_tag — Top-right corner ribbon FIXED to clear QR quiet zone
    if style == "flash_sale_tag":
        card_w = qr_w + side_pad * 2
        tri = u(84)
        # Ensure diagonal edge y = x - (card_w - tri) clears QR top-right (card_w - side_pad, top_pad)
        top_pad = max(u(48), tri - side_pad + u(18))
        cta_h = max(u(56), int(round(eff_text_size * 1.15)))
        deal_txt = (sublabels[0] if sublabels and sublabels[0] else "DEAL").upper()
        f_cta, _, _ = fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        f_deal, _, _ = fit_font(deal_txt, u(56), u(16))
        new_w = card_w + u(16)
        new_h = top_pad + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        tag_r = min(card_r, u(28))
        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=tag_r,
            fill=card_rgb + (255,),
        )

        # Top-right rounded corner ribbon polygon (clipped cleanly inside card radius)
        ribbon_poly = (
            [(bx2 - tri, by1)]
            + _rounded_corner_arc_pts(bx2 - tag_r, by1 + tag_r, tag_r, 270, 360, 8)
            + [(bx2, by1 + tri)]
        )
        draw.polygon(ribbon_poly, fill=accent_rgb + (255,))
        deal_ink = _ensure_readable_ink((255, 255, 255), accent_rgb)
        _draw_centered_text(
            draw,
            (bx2 - tri * 0.62, by1 + u(10), bx2 - u(6), by1 + tri * 0.45),
            deal_txt,
            f_deal,
            deal_ink + (255,),
        )

        # Crisp outer border over ribbon
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=tag_r,
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_pad
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(18)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 8. checkout_counter_tent — Contactless wave icon + pill CTA
    if style == "checkout_counter_tent":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = fit_font(cta, card_w - u(64), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(22), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        # Contactless wave badge
        wcx, wcy = cx, by1 + u(42)
        wr = u(26)
        draw.ellipse(
            [wcx - wr, wcy - wr, wcx + wr, wcy + wr],
            fill=_mix_rgb(ink_rgb, card_rgb, 0.92) + (255,),
        )
        wave_w = max(2, u(3.2))
        for r_off, dx_off in [(u(10), -u(10)), (u(16), -u(8)), (u(22), -u(6))]:
            ax = wcx + dx_off
            draw.arc(
                [ax - r_off, wcy - r_off, ax + r_off, wcy + r_off],
                start=315,
                end=45,
                fill=accent_rgb + (255,),
                width=wave_w,
            )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(24), qr_y + qr_h + u(18)
        px2, py2 = bx2 - u(24), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=accent_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, accent_rgb)
        _draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 9. bar_coaster_ring — Circular pulp coaster with stitched inner rim & pill CTA
    if style == "bar_coaster_ring":
        # Circle radius must clear sqrt((qr_w/2)^2 + (qr_h/2)^2) + inner margin
        diag_half = math.hypot(qr_w * 0.5, qr_h * 0.5)
        inner_r = int(math.ceil(diag_half + u(34)))
        outer_r = inner_r + u(16)
        cta_h = max(u(52), int(round(eff_text_size * 1.12)))
        pill_w = min(outer_r * 2 - u(44), max(qr_w + u(24), u(220)))
        f_cta, _, _ = fit_font(cta, pill_w - u(32), int(round(eff_text_size * 0.52)))

        new_w = (outer_r + u(10)) * 2
        cx = new_w // 2
        cy = u(10) + outer_r
        pill_top = cy + outer_r - cta_h // 2 - u(6)
        new_h = max(cy + outer_r + u(10), pill_top + cta_h + u(10))

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.ellipse(
            [cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r],
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(4)),
        )
        _draw_dashed_circle(
            draw,
            cx,
            cy,
            inner_r,
            32,
            _mix_rgb(ink_rgb, card_rgb, 0.55) + (255,),
            max(1, u(2)),
        )

        # Subtle top emblem pip above QR
        qr_x = cx - qr_w // 2
        qr_y = cy - qr_h // 2
        pip_y = max(cy - inner_r + u(18), (cy - inner_r + qr_y) // 2)
        if qr_y - (cy - inner_r) >= u(26):
            pr = u(5)
            draw.ellipse([cx - pr, pip_y - pr, cx + pr, pip_y + pr], fill=accent_rgb + (255,))
            div_rgb = _mix_rgb(ink_rgb, card_rgb, 0.65) + (255,)
            draw.line([(cx - u(54), pip_y), (cx - u(14), pip_y)], fill=div_rgb, width=max(1, u(2)))
            draw.line([(cx + u(14), pip_y), (cx + u(54), pip_y)], fill=div_rgb, width=max(1, u(2)))

        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, px2 = cx - pill_w // 2, cx + pill_w // 2
        py1, py2 = pill_top, pill_top + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 10. takeaway_bag_seal — Notched delivery tamper seal with SEALED FRESH top bar
    if style == "takeaway_bag_seal":
        card_w = qr_w + side_pad * 2
        hdr_h = u(48)
        top_area = hdr_h + u(20)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        seal_txt = (sublabels[0] if sublabels and sublabels[0] else "SEALED FRESH").upper()
        f_hdr, _, _ = fit_font(seal_txt, card_w - u(48), u(14))
        f_cta, _, _ = fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        notch_r = u(16)
        notch_cy = (by1 + by2) / 2.0
        # Right notch (inward semicircle) & left notch (inward semicircle)
        r_notch = [
            (bx2 - notch_r * math.sin(math.pi * i / 12.0), notch_cy - notch_r * math.cos(math.pi * i / 12.0))
            for i in range(13)
        ]
        l_notch = [
            (bx1 + notch_r * math.sin(math.pi * i / 12.0), notch_cy + notch_r * math.cos(math.pi * i / 12.0))
            for i in range(13)
        ]
        seal_r = min(card_r, hdr_h - u(4))
        seal_poly = (
            _rounded_corner_arc_pts(bx1 + seal_r, by1 + seal_r, seal_r, 180, 270, 7)
            + _rounded_corner_arc_pts(bx2 - seal_r, by1 + seal_r, seal_r, 270, 360, 7)
            + r_notch
            + _rounded_corner_arc_pts(bx2 - seal_r, by2 - seal_r, seal_r, 0, 90, 7)
            + _rounded_corner_arc_pts(bx1 + seal_r, by2 - seal_r, seal_r, 90, 180, 7)
            + l_notch
        )
        draw.polygon(seal_poly, fill=card_rgb + (255,))
        # Top sealed accent strip
        draw.rounded_rectangle(
            [bx1, by1, bx2, by1 + hdr_h],
            radius=seal_r,
            corners=(True, True, False, False),
            fill=accent_rgb + (255,),
        )
        draw.polygon(seal_poly, outline=ink_rgb + (255,), width=stroke_w)

        hdr_ink = _ensure_readable_ink((255, 255, 255), accent_rgb)
        _draw_centered_text(draw, (bx1 + u(14), by1, bx2 - u(14), by1 + hdr_h), seal_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(18)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 11. hotel_door_hanger — Arch crown + TRUE transparent doorknob cutout + slit
    if style == "hotel_door_hanger":
        card_w = qr_w + side_pad * 2
        crown_h = u(126)
        cta_h = max(u(66), int(round(eff_text_size * 1.3)))
        f_cta, _, _ = fit_font(cta, card_w - u(44), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = crown_h + u(18) + qr_h + u(20) + cta_h + u(16)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        arch_rx = (bx2 - bx1) * 0.5
        arch_ry = crown_h
        arch_pts = []
        for i in range(25):
            ang = math.pi + math.pi * (i / 24.0)
            arch_pts.append((cx + arch_rx * math.cos(ang), by1 + arch_ry + arch_ry * math.sin(ang)))
        hanger_r = min(card_r, cta_h - u(4))
        hanger_poly = (
            arch_pts
            + _rounded_corner_arc_pts(bx2 - hanger_r, by2 - hanger_r, hanger_r, 0, 90, 7)
            + _rounded_corner_arc_pts(bx1 + hanger_r, by2 - hanger_r, hanger_r, 90, 180, 7)
        )
        draw.polygon(hanger_poly, fill=card_rgb + (255,))

        # Bottom room-service band
        band_y1 = by2 - cta_h
        draw.rounded_rectangle(
            [bx1, band_y1, bx2, by2],
            radius=hanger_r,
            corners=(False, False, True, True),
            fill=ink_rgb + (255,),
        )
        draw.polygon(hanger_poly, outline=ink_rgb + (255,), width=stroke_w)

        # Doorknob hole ring, side entry slit, and accent bar
        hole_cx, hole_cy = cx, by1 + u(68)
        hole_r = u(32)
        draw.ellipse(
            [hole_cx - hole_r, hole_cy - hole_r, hole_cx + hole_r, hole_cy + hole_r],
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Side slit from hole right edge to hanger arch edge
        slit_x2 = cx + arch_rx * math.sqrt(max(0.0, 1.0 - ((hole_cy - (by1 + arch_ry)) / arch_ry) ** 2)) - u(2)
        draw.line(
            [(hole_cx + hole_r, hole_cy), (slit_x2, hole_cy)],
            fill=ink_rgb + (255,),
            width=stroke_w,
        )
        # Subtle accent divider below hole
        draw.rounded_rectangle(
            [cx - u(46), by1 + crown_h - u(8), cx + u(46), by1 + crown_h - u(2)],
            radius=u(3),
            fill=accent_rgb + (255,),
        )

        # Punch true transparent doorknob hole (compatible with Pillow & pil_svg_recorder)
        alpha = out.split()[3]
        inner_r = max(2, hole_r - stroke_w // 2)
        ImageDraw.Draw(alpha).ellipse(
            [hole_cx - inner_r, hole_cy - inner_r, hole_cx + inner_r, hole_cy + inner_r],
            fill=0,
        )
        out.putalpha(alpha)

        qr_x = cx - qr_w // 2
        qr_y = by1 + crown_h + u(14)
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (bx1 + u(16), band_y1, bx2 - u(16), by2), cta, f_cta, cta_ink + (255,))
        return out

    # 12. waitlist_clipboard — Clipboard backing, crisp paper sheet, and metallic top clasp
    if style == "waitlist_clipboard":
        board_pad = u(14)
        paper_w = qr_w + side_pad * 2
        clasp_overhang = u(22)
        top_area = u(54)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = fit_font(cta, paper_w - u(52), int(round(eff_text_size * 0.54)))
        new_w = paper_w + board_pad * 2 + u(16)
        board_top = u(8) + clasp_overhang
        paper_top = board_top + board_pad
        paper_h = top_area + qr_h + u(20) + cta_h + u(22)
        new_h = paper_top + paper_h + board_pad + u(8)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Clipboard backing
        bx1, by1, bx2, by2 = u(8), board_top, new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, fill=ink_rgb + (255,))

        # Paper sheet
        px1, py1, px2, py2 = bx1 + board_pad, paper_top, bx2 - board_pad, by2 - board_pad
        draw.rounded_rectangle([px1, py1, px2, py2], radius=max(u(8), card_r // 2), fill=card_rgb + (255,))

        # Geometric top clipboard clasp
        cw = u(132)
        cl_x1, cl_y1 = cx - cw // 2, by1 - u(2)
        cl_x2, cl_y2 = cx + cw // 2, py1 + u(22)
        arch_w = u(76)
        draw.rounded_rectangle(
            [cx - arch_w // 2, u(8), cx + arch_w // 2, by1 + u(14)],
            radius=u(14),
            fill=accent_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        draw.rounded_rectangle(
            [cl_x1, cl_y1, cl_x2, cl_y2],
            radius=u(10),
            fill=accent_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        riv_r = u(5)
        draw.ellipse([cx - riv_r, u(22) - riv_r, cx + riv_r, u(22) + riv_r], fill=(255, 255, 255, 245))

        qr_x = cx - qr_w // 2
        qr_y = py1 + top_area
        out.paste(qr_img, (qr_x, qr_y), qr_img)

        cx1, cy1 = px1 + u(22), qr_y + qr_h + u(16)
        cx2, cy2 = px2 - u(22), cy1 + cta_h
        draw.rounded_rectangle([cx1, cy1, cx2, cy2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = _ensure_readable_ink(txt_rgb, ink_rgb)
        _draw_centered_text(draw, (cx1 + u(10), cy1, cx2 - u(10), cy2), cta, f_cta, cta_ink + (255,))
        return out

    return qr_img
