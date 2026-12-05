"""
Commercial Conversion Pack Frame Engine.

Renders tactile small-business & packaging mockup frames scaled proportionally
to max(qr_w, qr_h) / 300.0 so proportions stay identical across short/long URLs
and all target resolutions from 200px thumbnails to 8K (8192px) prints:
  - google_review_card
  - unbox_shipping_box
  - kraft_hang_tag
  - satin_ribbon_box
  - sticky_note_taped
  - latte_art_cup
"""

from __future__ import annotations

import math
from typing import Callable, Optional, Tuple

from PIL import Image, ImageDraw

from engines.core.utils import hex_to_rgb

COMMERCIAL_TEXT_STYLES = {
    "google_review_card",
    "unbox_shipping_box",
    "kraft_hang_tag",
    "satin_ribbon_box",
    "sticky_note_taped",
    "latte_art_cup",
}


def _luminance(rgb: Tuple[int, int, int]) -> float:
    r, g, b = rgb
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _ensure_dark_ink(rgb: Tuple[int, int, int], fallback=(30, 41, 59)) -> Tuple[int, int, int]:
    """Use dark readable ink when default white text is placed onto bright paper/white surfaces."""
    return fallback if _luminance(rgb) > 205 else rgb


def _shade_rgb(rgb: Tuple[int, int, int], delta: int) -> Tuple[int, int, int]:
    return (
        max(0, min(255, rgb[0] + delta)),
        max(0, min(255, rgb[1] + delta)),
        max(0, min(255, rgb[2] + delta)),
    )


def _draw_star_polygon(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    outer_r: float,
    inner_r: float,
    fill: Tuple[int, int, int, int],
) -> None:
    pts = []
    for i in range(10):
        ang = -math.pi / 2.0 + i * (math.pi / 5.0)
        rad = outer_r if i % 2 == 0 else inner_r
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    draw.polygon(pts, fill=fill)


def _draw_satin_bow(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    span: float,
    ribbon_rgb: Tuple[int, int, int],
    outline_rgb: Tuple[int, int, int],
    stroke_w: int,
) -> None:
    """Draw a sculpted 3D dual-loop satin bow with trailing ribbon tails."""
    light_rgb = _shade_rgb(ribbon_rgb, 36)
    dark_rgb = _shade_rgb(ribbon_rgb, -42)
    tail_len = span * 0.72
    tail_w = span * 0.16

    left_tail = [
        (cx - span * 0.08, cy + span * 0.04),
        (cx - span * 0.42, cy + tail_len),
        (cx - span * 0.28, cy + tail_len * 0.85),
        (cx - span * 0.16, cy + tail_len),
        (cx - span * 0.02, cy + span * 0.14),
    ]
    right_tail = [
        (cx + span * 0.08, cy + span * 0.04),
        (cx + span * 0.42, cy + tail_len),
        (cx + span * 0.28, cy + tail_len * 0.85),
        (cx + span * 0.16, cy + tail_len),
        (cx + span * 0.02, cy + span * 0.14),
    ]
    draw.polygon(left_tail, fill=dark_rgb + (255,), outline=outline_rgb + (255,), width=max(1, stroke_w // 2))
    draw.polygon(right_tail, fill=dark_rgb + (255,), outline=outline_rgb + (255,), width=max(1, stroke_w // 2))

    loop_w = span * 0.52
    loop_h = span * 0.34
    left_loop = [
        (cx, cy),
        (cx - loop_w * 0.92, cy - loop_h),
        (cx - loop_w, cy - loop_h * 0.05),
        (cx - loop_w * 0.88, cy + loop_h * 0.72),
    ]
    right_loop = [
        (cx, cy),
        (cx + loop_w * 0.92, cy - loop_h),
        (cx + loop_w, cy - loop_h * 0.05),
        (cx + loop_w * 0.88, cy + loop_h * 0.72),
    ]
    draw.polygon(left_loop, fill=ribbon_rgb + (255,), outline=outline_rgb + (255,), width=max(1, stroke_w))
    draw.polygon(right_loop, fill=ribbon_rgb + (255,), outline=outline_rgb + (255,), width=max(1, stroke_w))

    draw.line([(cx - span * 0.10, cy), (cx - loop_w * 0.65, cy + span * 0.03)], fill=light_rgb + (220,), width=max(1, int(tail_w * 0.35)))
    draw.line([(cx + span * 0.10, cy), (cx + loop_w * 0.65, cy + span * 0.03)], fill=light_rgb + (220,), width=max(1, int(tail_w * 0.35)))

    kr = max(3.0, span * 0.13)
    draw.ellipse(
        [cx - kr, cy - kr * 0.9, cx + kr, cy + kr * 0.9],
        fill=light_rgb + (255,),
        outline=outline_rgb + (255,),
        width=max(1, stroke_w),
    )


def _draw_dashed_polygon(
    draw: ImageDraw.ImageDraw,
    pts: list,
    dash_len: float,
    gap_len: float,
    color: Tuple[int, int, int, int],
    width: int,
) -> None:
    """Draw clean saddle stitching along a closed polygon perimeter."""
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        dist = math.hypot(x2 - x1, y2 - y1)
        if dist < 1e-3:
            continue
        ux, uy = (x2 - x1) / dist, (y2 - y1) / dist
        pos = 0.0
        step = max(2.0, dash_len + gap_len)
        while pos < dist:
            seg_end = min(dist, pos + dash_len)
            draw.line(
                [(x1 + ux * pos, y1 + uy * pos), (x1 + ux * seg_end, y1 + uy * seg_end)],
                fill=color,
                width=width,
            )
            pos += step


def apply_commercial_frame(
    qr_img: Image.Image,
    text_template: str,
    frame_color: str = "#18181b",
    text: str = "SCAN ME",
    text_color: str = "#ffffff",
    text_size: int = 40,
    padding: int = 20,
    corner_radius: int = 15,
    border_thickness: int = 10,
    font_name: str = "Outfit (Modern)",
    scale_factor: float = 1.0,
    get_fitted_font: Optional[Callable[[str, int, int], Tuple[object, int, int]]] = None,
) -> Image.Image:
    """Render one of the 6 Commercial Conversion Pack mockup frames around qr_img."""
    style = (text_template or "").strip().lower()
    if style not in COMMERCIAL_TEXT_STYLES:
        return qr_img

    if qr_img.mode != "RGBA":
        qr_img = qr_img.convert("RGBA")

    qr_w, qr_h = qr_img.size
    # Proportional unit anchored to rendered QR size (stays consistent regardless of QR version or export DPI)
    unit = max(0.35, float(max(qr_w, qr_h)) / 300.0)
    u = lambda val: max(1, int(round(val * unit)))
    # text_size is already scaled by scale_factor in qr_service; never multiply by unit again
    eff_text_size = max(u(28), int(round(text_size)))

    fg_rgb = hex_to_rgb(frame_color) if str(frame_color).startswith("#") else (24, 24, 27)
    txt_rgb = hex_to_rgb(text_color) if str(text_color).startswith("#") else (255, 255, 255)
    cta = text if text is not None else "SCAN ME"

    def fit_font(label: str, max_w: int, target_sz: int):
        if get_fitted_font is not None:
            return get_fitted_font(label, max_w, target_sz)
        from PIL import ImageFont
        return ImageFont.load_default(), len(label) * 8, 12

    # 1. google_review_card — 4-quadrant Review Us ★★★★★ storefront card
    if style == "google_review_card":
        outer_pad = max(u(24), int(round(padding * 0.75)))
        inner_pad = max(u(16), int(round(padding * 0.55)))
        badge_r = u(28)
        top_badge_overflow = badge_r + u(8)

        label_text = cta if cta.strip() else "Review Us on Google"
        card_w = qr_w + inner_pad * 2
        f_lbl, tw_lbl, th_lbl = fit_font(label_text, max(40, card_w - u(24)), max(12, int(round(eff_text_size * 0.56))))
        star_row_h = u(28)
        header_h = badge_r + u(14) + th_lbl + u(10) + star_row_h + u(12)

        card_h = header_h + qr_h + inner_pad
        new_w = card_w + outer_pad * 2
        new_h = top_badge_overflow + card_h + outer_pad

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = 0, top_badge_overflow // 2, new_w, new_h
        quad_bg = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        qdraw = ImageDraw.Draw(quad_bg)
        mid_x = new_w // 2
        mid_y = (by1 + by2) // 2
        qdraw.rectangle([bx1, by1, mid_x, mid_y], fill=(66, 133, 244, 255))
        qdraw.rectangle([mid_x, by1, bx2, mid_y], fill=(234, 67, 53, 255))
        qdraw.rectangle([bx1, mid_y, mid_x, by2], fill=(52, 168, 83, 255))
        qdraw.rectangle([mid_x, mid_y, bx2, by2], fill=(251, 188, 5, 255))

        mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [bx1, by1, bx2 - 1, by2 - 1],
            radius=max(u(20), corner_radius),
            fill=255,
        )
        out.paste(quad_bg, (0, 0), mask)

        cx1 = outer_pad
        cy1 = top_badge_overflow // 2 + outer_pad
        cx2 = new_w - outer_pad
        cy2 = new_h - outer_pad
        card_r = max(u(14), corner_radius // 2)
        draw.rounded_rectangle([cx1, cy1, cx2, cy2], radius=card_r, fill=(255, 255, 255, 255))

        gx, gy = new_w // 2, cy1
        draw.ellipse(
            [gx - badge_r - u(3), gy - badge_r - u(1), gx + badge_r + u(3), gy + badge_r + u(5)],
            fill=(0, 0, 0, 32),
        )
        draw.ellipse(
            [gx - badge_r, gy - badge_r, gx + badge_r, gy + badge_r],
            fill=(255, 255, 255, 255),
            outline=(226, 232, 240, 255),
            width=max(1, u(2)),
        )
        gr = int(badge_r * 0.62)
        gw = max(3, int(round(gr * 0.36)))
        gbox = [gx - gr, gy - gr, gx + gr, gy + gr]
        draw.arc(gbox, start=210, end=325, fill=(234, 67, 53, 255), width=gw)
        draw.arc(gbox, start=145, end=215, fill=(251, 188, 5, 255), width=gw)
        draw.arc(gbox, start=38, end=150, fill=(52, 168, 83, 255), width=gw)
        draw.arc(gbox, start=355, end=42, fill=(66, 133, 244, 255), width=gw)
        bar_y1 = gy - max(1, gw // 2)
        bar_y2 = gy + max(1, gw // 2)
        draw.rectangle([gx, bar_y1, gx + gr, bar_y2], fill=(66, 133, 244, 255))

        hdr_color = _ensure_dark_ink(txt_rgb, fallback=(30, 41, 59))
        tx = (new_w - tw_lbl) // 2
        ty = cy1 + badge_r + u(10)
        draw.text((tx, ty), label_text, fill=hdr_color + (255,), font=f_lbl)

        star_y = ty + th_lbl + u(12) + star_row_h // 2
        star_r = u(12)
        star_gap = u(30)
        start_sx = new_w / 2.0 - 2.0 * star_gap
        for i in range(5):
            _draw_star_polygon(
                draw,
                start_sx + i * star_gap,
                star_y,
                outer_r=star_r,
                inner_r=star_r * 0.44,
                fill=(245, 158, 11, 255),
            )

        qr_x = (new_w - qr_w) // 2
        qr_y = cy2 - inner_pad - qr_h
        out.paste(qr_img, (qr_x, qr_y), qr_img)
        return out

    # 2. unbox_shipping_box — 2.5D Open Kraft Cardboard Mailer Box
    if style == "unbox_shipping_box":
        card_pad = u(12)
        insert_w = qr_w + card_pad * 2
        insert_h = qr_h + card_pad * 2

        flare_w = u(58)
        new_w = insert_w + flare_w * 2
        box_x1 = flare_w - u(8)
        box_x2 = new_w - flare_w + u(8)

        front_label = cta if cta.strip() else "UNBOX & SCAN"
        f_lbl, tw_lbl, th_lbl = fit_font(front_label, max(40, (box_x2 - box_x1) - u(26)), max(12, int(round(eff_text_size * 0.62))))
        front_box_h = max(u(96), th_lbl + u(56))

        top_lid_h = u(42)
        qr_card_y = top_lid_h
        # Front box rim begins seamlessly right below the white QR insert bottom margin
        front_rim_y = qr_card_y + insert_h - u(6)
        box_bottom_y = front_rim_y + front_box_h
        new_h = box_bottom_y + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        kraft_main = (208, 156, 108, 255)
        kraft_light = (232, 206, 178, 255)
        kraft_mid = (188, 134, 86, 255)
        kraft_dark = (128, 84, 50, 255)

        # Ground contact shadow
        draw.ellipse(
            [box_x1 + u(10), box_bottom_y - u(10), box_x2 - u(10), box_bottom_y + u(12)],
            fill=(0, 0, 0, 36),
        )

        # Open rear cardboard flap & deep interior cavity rising smoothly behind QR card
        draw.polygon(
            [(box_x1 + u(20), u(8)), (box_x2 - u(20), u(8)), (box_x2, u(54)), (box_x1, u(54))],
            fill=kraft_light,
            outline=kraft_mid,
            width=max(1, u(3)),
        )
        # Interior box wall behind card down to front rim
        draw.polygon(
            [(box_x1 + u(4), u(52)), (box_x2 - u(4), u(52)), (box_x2, front_rim_y + u(10)), (box_x1, front_rim_y + u(10))],
            fill=kraft_dark,
        )

        # White QR insert popping cleanly out of the box top
        qr_card_x = (new_w - insert_w) // 2
        draw.rounded_rectangle(
            [qr_card_x - u(3), qr_card_y + u(3), qr_card_x + insert_w + u(3), qr_card_y + insert_h + u(3)],
            radius=u(10),
            fill=(0, 0, 0, 42),
        )
        draw.rounded_rectangle(
            [qr_card_x, qr_card_y, qr_card_x + insert_w, qr_card_y + insert_h],
            radius=u(10),
            fill=(255, 255, 255, 255),
            outline=kraft_mid,
            width=max(1, u(3)),
        )
        out.paste(qr_img, (qr_card_x + card_pad, qr_card_y + card_pad), qr_img)

        # Front box body drawn cleanly below front_rim_y
        draw.rounded_rectangle(
            [box_x1, front_rim_y, box_x2, box_bottom_y],
            radius=u(10),
            fill=kraft_main,
            outline=kraft_dark,
            width=max(1, u(3)),
        )
        # Left & right open front carton wing flaps anchored at front_rim_y
        draw.polygon(
            [(box_x1, front_rim_y), (u(6), front_rim_y + u(38)), (u(16), front_rim_y + u(68)), (box_x1, front_rim_y + u(44))],
            fill=kraft_light,
            outline=kraft_mid,
            width=max(1, u(3)),
        )
        draw.polygon(
            [(box_x2, front_rim_y), (new_w - u(6), front_rim_y + u(38)), (new_w - u(16), front_rim_y + u(68)), (box_x2, front_rim_y + u(44))],
            fill=kraft_light,
            outline=kraft_mid,
            width=max(1, u(3)),
        )
        # Front overhanging folded top rim lip
        draw.polygon(
            [(box_x1 + u(14), front_rim_y), (box_x2 - u(14), front_rim_y), (box_x2 - u(26), front_rim_y + u(22)), (box_x1 + u(26), front_rim_y + u(22))],
            fill=kraft_light,
            outline=kraft_mid,
            width=max(1, u(2)),
        )

        if front_label.strip():
            pill_w = min(box_x2 - box_x1 - u(28), tw_lbl + u(36))
            pill_h = th_lbl + u(22)
            px1 = (new_w - pill_w) // 2
            py1 = front_rim_y + u(26) + (front_box_h - u(26) - pill_h) // 2
            draw.rounded_rectangle(
                [px1, py1, px1 + pill_w, py1 + pill_h],
                radius=u(8),
                fill=fg_rgb + (255,),
            )
            tx = (new_w - tw_lbl) // 2
            ty = py1 + (pill_h - th_lbl) // 2 - th_lbl // 6
            draw.text((tx, ty), front_label, fill=txt_rgb + (255,), font=f_lbl)

        return out

    # 3. kraft_hang_tag — Kraft paper hang tag + perimeter stitching + eyelet + 3D satin bow
    if style == "kraft_hang_tag":
        pad_side = max(u(30), int(round(padding * 0.9)))
        bow_top_pad = u(74)
        bevel_h = u(54)
        label_text = cta.strip()
        new_w = qr_w + pad_side * 2
        f_lbl, tw_lbl, th_lbl = fit_font(label_text, max(40, new_w - u(48)), max(12, int(round(eff_text_size * 0.62)))) if label_text else (None, 0, 0)
        label_h = (th_lbl + u(30)) if label_text else u(20)

        tag_top = bow_top_pad
        new_h = tag_top + bevel_h + qr_h + u(22) + label_h + u(22)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        kraft_base = (218, 182, 138, 255)
        kraft_edge = (158, 114, 72, 255)
        shoulder_x = max(u(48), new_w // 5)
        y_shoulder = tag_top + bevel_h
        y_bot = new_h - u(10)

        tag_poly = [
            (shoulder_x, tag_top),
            (new_w - shoulder_x, tag_top),
            (new_w - u(10), y_shoulder),
            (new_w - u(10), y_bot),
            (u(10), y_bot),
            (u(10), y_shoulder),
        ]
        draw.polygon(tag_poly, fill=kraft_base, outline=kraft_edge, width=max(1, u(3)))

        kraft_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(kraft_mask).polygon(tag_poly, fill=255)
        step_g = max(4, u(10))
        for gx in range(u(18), new_w - u(18), step_g):
            for gy in range(tag_top + u(10), y_bot - u(10), step_g):
                if kraft_mask.getpixel((gx, gy)) < 200:
                    continue
                h = ((gx * 73856093) ^ (gy * 19349663)) & 0xFFFF
                if h < 10000:
                    col = (176, 136, 92, 145) if (h & 1) else (240, 212, 178, 145)
                    r_dot = max(1, u(2))
                    draw.ellipse([gx - r_dot, gy - r_dot, gx + r_dot, gy + r_dot], fill=col)

        ins = u(14)
        stitch_poly = [
            (shoulder_x + ins // 2, tag_top + ins),
            (new_w - shoulder_x - ins // 2, tag_top + ins),
            (new_w - u(10) - ins, y_shoulder + ins // 2),
            (new_w - u(10) - ins, y_bot - ins),
            (u(10) + ins, y_bot - ins),
            (u(10) + ins, y_shoulder + ins // 2),
        ]
        _draw_dashed_polygon(draw, stitch_poly, dash_len=u(10), gap_len=u(7), color=(140, 96, 56, 225), width=max(1, u(2)))

        card_pad = u(10)
        qx1 = (new_w - qr_w) // 2
        qy1 = y_shoulder + u(12)
        draw.rounded_rectangle(
            [qx1 - card_pad, qy1 - card_pad, qx1 + qr_w + card_pad, qy1 + qr_h + card_pad],
            radius=u(8),
            fill=(255, 255, 255, 248),
        )
        out.paste(qr_img, (qx1, qy1), qr_img)

        if label_text:
            ink = _ensure_dark_ink(txt_rgb, fallback=(62, 39, 35))
            tx = (new_w - tw_lbl) // 2
            ty = qy1 + qr_h + card_pad + u(14)
            draw.text((tx, ty), label_text, fill=ink + (255,), font=f_lbl)

        hx, hy = new_w // 2, tag_top + u(28)
        hr = u(13)
        draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=(255, 255, 255, 255), outline=(180, 132, 72, 255), width=max(2, u(5)))

        ribbon_col = fg_rgb if fg_rgb != (0, 0, 0) else (109, 59, 43)
        rw = u(18)
        draw.rectangle([hx - rw // 2, u(12), hx + rw // 2, hy], fill=ribbon_col + (255,))
        _draw_satin_bow(
            draw,
            cx=float(hx),
            cy=float(tag_top - u(10)),
            span=float(u(108)),
            ribbon_rgb=ribbon_col,
            outline_rgb=_shade_rgb(ribbon_col, -48),
            stroke_w=max(1, u(2)),
        )
        return out

    # 4. satin_ribbon_box — Luxury Gift / Black Friday Ribbon Card with 3D Corner Bow
    if style == "satin_ribbon_box":
        outer_pad = max(u(26), int(round(padding * 0.8)))
        top_band_h = u(48)
        label_text = cta if cta.strip() else "SPECIAL OFFER"
        rib_w = u(28)

        new_w = qr_w + outer_pad * 2 + u(40)
        f_lbl, tw_lbl, th_lbl = fit_font(label_text, max(40, new_w - u(44)), max(12, int(round(eff_text_size * 0.62))))
        footer_h = th_lbl + u(34)
        new_h = top_band_h + rib_w + u(18) + qr_h + footer_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        card_bg = (24, 24, 27, 255)
        ribbon_col = fg_rgb if _luminance(fg_rgb) > 35 else (225, 29, 72)
        ribbon_hi = _shade_rgb(ribbon_col, 38)

        draw.rounded_rectangle(
            [0, 0, new_w - 1, new_h - 1],
            radius=max(u(18), corner_radius),
            fill=card_bg,
            outline=ribbon_col + (255,),
            width=max(2, u(4)),
        )

        vx = new_w - u(52)
        hy = top_band_h
        draw.rectangle([vx, u(4), vx + rib_w, new_h - u(4)], fill=ribbon_col + (255,))
        draw.rectangle([vx + u(6), u(4), vx + u(10), new_h - u(4)], fill=ribbon_hi + (180,))
        draw.rectangle([u(4), hy, new_w - u(4), hy + rib_w], fill=ribbon_col + (255,))
        draw.rectangle([u(4), hy + u(6), new_w - u(4), hy + u(10)], fill=ribbon_hi + (180,))

        # White QR island nestled left of the vertical ribbon
        left_avail = vx - u(12)
        qx1 = (left_avail - qr_w) // 2 + u(4)
        qy1 = hy + rib_w + u(18)
        island_pad = u(10)
        draw.rounded_rectangle(
            [qx1 - island_pad, qy1 - island_pad, qx1 + qr_w + island_pad, qy1 + qr_h + island_pad],
            radius=u(12),
            fill=(255, 255, 255, 255),
        )
        out.paste(qr_img, (qx1, qy1), qr_img)

        ty = qy1 + qr_h + island_pad + u(16)
        tx = qx1 + (qr_w - tw_lbl) // 2
        draw.text((tx, ty), label_text, fill=txt_rgb + (255,), font=f_lbl)

        _draw_satin_bow(
            draw,
            cx=float(vx + rib_w / 2.0),
            cy=float(hy + rib_w / 2.0),
            span=float(u(88)),
            ribbon_rgb=ribbon_col,
            outline_rgb=_shade_rgb(ribbon_col, -45),
            stroke_w=max(1, u(2)),
        )
        return out

    # 5. sticky_note_taped — Tilted (-5 deg) Yellow Post-It Note + Serrated Masking Tape
    if style == "sticky_note_taped":
        note_pad = max(u(22), int(round(padding * 0.75)))
        label_text = cta.strip()
        card_w = qr_w + note_pad * 2
        f_lbl, tw_lbl, th_lbl = fit_font(label_text, max(40, card_w - u(24)), max(12, int(round(eff_text_size * 0.58)))) if label_text else (None, 0, 0)
        label_h = (th_lbl + u(22)) if label_text else 0
        card_h = qr_h + note_pad * 2 + label_h

        note_rgb = fg_rgb if _luminance(fg_rgb) > 195 else (254, 240, 138)
        note_shadow_rgb = _shade_rgb(note_rgb, -24)

        card_img = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
        cdraw = ImageDraw.Draw(card_img)
        cdraw.rounded_rectangle([0, 0, card_w - 1, card_h - 1], radius=u(8), fill=note_rgb + (255,))
        cdraw.polygon(
            [(card_w - u(38), card_h), (card_w, card_h - u(38)), (card_w - u(32), card_h - u(32))],
            fill=note_shadow_rgb + (255,),
        )
        pad_in = u(8)
        qx = note_pad
        qy = note_pad
        cdraw.rounded_rectangle(
            [qx - pad_in, qy - pad_in, qx + qr_w + pad_in, qy + qr_h + pad_in],
            radius=u(8),
            fill=(255, 255, 255, 248),
        )
        card_img.paste(qr_img, (qx, qy), qr_img)

        if label_text:
            ink = _ensure_dark_ink(txt_rgb, fallback=(24, 24, 27))
            cdraw.text(((card_w - tw_lbl) // 2, qy + qr_h + pad_in + u(10)), label_text, fill=ink + (255,), font=f_lbl)

        angle_deg = 5.0
        rad = math.radians(angle_deg)
        rot_w = int(round(card_w * math.cos(rad) + card_h * math.sin(rad)))
        rot_h = int(round(card_h * math.cos(rad) + card_w * math.sin(rad)))
        tape_top_extra = u(28)
        margin = u(16)
        new_w = rot_w + margin * 2
        new_h = rot_h + tape_top_extra + margin * 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))

        shadow_pad = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 52))
        rot_shadow = shadow_pad.rotate(-angle_deg, expand=True, resample=Image.Resampling.BICUBIC)
        rot_card = card_img.rotate(-angle_deg, expand=True, resample=Image.Resampling.BICUBIC)

        cx_pos = (new_w - rot_card.width) // 2
        cy_pos = tape_top_extra + margin + (rot_h - rot_card.height) // 2
        out.paste(rot_shadow, (cx_pos + u(5), cy_pos + u(8)), rot_shadow)
        out.paste(rot_card, (cx_pos, cy_pos), rot_card)

        # Translucent diagonal serrated masking tape strip pinned cleanly across top note edge
        tape_w = max(u(118), int(card_w * 0.44))
        tape_h = u(36)
        tape_img = Image.new("RGBA", (tape_w, tape_h), (0, 0, 0, 0))
        tdraw = ImageDraw.Draw(tape_img)
        tape_pts = [(u(5), 0), (tape_w - u(5), 0)]
        step_y = max(3, u(6))
        for yy in range(step_y, tape_h, step_y):
            tape_pts.append((tape_w - (0 if (yy // step_y) % 2 else u(5)), yy))
        tape_pts.extend([(tape_w - u(5), tape_h - 1), (u(5), tape_h - 1)])
        for yy in range(tape_h - step_y, 0, -step_y):
            tape_pts.append((u(5) if (yy // step_y) % 2 else 0, yy))
        tdraw.polygon(tape_pts, fill=(253, 224, 130, 195), outline=(202, 162, 68, 150))
        rot_tape = tape_img.rotate(4.0, expand=True, resample=Image.Resampling.BICUBIC)
        out.paste(rot_tape, ((new_w - rot_tape.width) // 2 - u(4), u(6)), rot_tape)
        return out

    # 6. latte_art_cup — Overhead Cafe Coaster & Ceramic Mug + Crema QR Island
    if style == "latte_art_cup":
        diag = int(math.ceil(math.hypot(qr_w, qr_h)))
        foam_r = diag // 2 + u(12)
        espresso_ring = u(18)
        ceramic_lip = u(16)
        mug_r = foam_r + espresso_ring + ceramic_lip
        handle_w = u(54)
        coaster_pad = max(u(28), int(round(padding * 0.8)))

        label_text = cta.strip()
        new_w = (mug_r + coaster_pad) * 2 + handle_w + u(10)
        f_lbl, tw_lbl, th_lbl = fit_font(label_text, max(40, new_w - u(48)), max(12, int(round(eff_text_size * 0.62)))) if label_text else (None, 0, 0)
        header_h = (th_lbl + u(28)) if label_text else u(14)
        new_h = header_h + (mug_r + coaster_pad) * 2 + u(8)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.rounded_rectangle(
            [0, 0, new_w - 1, new_h - 1],
            radius=max(u(20), corner_radius),
            fill=(243, 232, 218, 255),
            outline=(210, 188, 162, 255),
            width=max(2, u(4)),
        )

        if label_text:
            ink = _ensure_dark_ink(txt_rgb, fallback=(62, 39, 35))
            draw.text(((new_w - tw_lbl) // 2 - handle_w // 4, u(16)), label_text, fill=ink + (255,), font=f_lbl)

        mug_cx = coaster_pad + mug_r
        mug_cy = header_h + mug_r + coaster_pad // 2

        draw.ellipse(
            [mug_cx - mug_r + u(8), mug_cy - mug_r + u(12), mug_cx + mug_r + u(14), mug_cy + mug_r + u(16)],
            fill=(0, 0, 0, 42),
        )

        # Ceramic mug handle on the right
        hx1 = mug_cx + mug_r - u(14)
        hx2 = hx1 + handle_w
        hy1 = mug_cy - u(32)
        hy2 = mug_cy + u(32)
        ceramic_rgb = (255, 253, 249) if _luminance(fg_rgb) < 40 else _shade_rgb(fg_rgb, 60)
        draw.rounded_rectangle([hx1, hy1, hx2, hy2], radius=u(26), fill=ceramic_rgb + (255,), outline=(180, 162, 142, 255), width=max(1, u(4)))
        draw.rounded_rectangle([hx1 + u(10), hy1 + u(14), hx2 - u(16), hy2 - u(14)], radius=u(14), fill=(243, 232, 218, 255))

        # Outer ceramic cup wall -> espresso crema ring -> caramel ring -> pure white steamed foam disc
        draw.ellipse(
            [mug_cx - mug_r, mug_cy - mug_r, mug_cx + mug_r, mug_cy + mug_r],
            fill=(255, 253, 249, 255),
            outline=(192, 170, 148, 255),
            width=max(1, u(4)),
        )
        espr_r = mug_r - ceramic_lip
        draw.ellipse([mug_cx - espr_r, mug_cy - espr_r, mug_cx + espr_r, mug_cy + espr_r], fill=(66, 36, 20, 255))
        caramel_r = espr_r - max(4, espresso_ring // 2)
        draw.ellipse([mug_cx - caramel_r, mug_cy - caramel_r, mug_cx + caramel_r, mug_cy + caramel_r], fill=(154, 92, 42, 255))
        # Pure white foam island matches standard QR #ffffff background seamlessly
        draw.ellipse([mug_cx - foam_r, mug_cy - foam_r, mug_cx + foam_r, mug_cy + foam_r], fill=(255, 255, 255, 255))

        for bx, by in [(coaster_pad + u(8), new_h - coaster_pad), (new_w - u(34), new_h - coaster_pad)]:
            br = u(13)
            draw.ellipse([bx - br, by - br * 0.68, bx + br, by + br * 0.68], fill=(74, 42, 24, 235))
            draw.line([(bx - br * 0.6, by), (bx + br * 0.6, by)], fill=(243, 232, 218, 255), width=max(1, u(2)))

        out.paste(qr_img, (mug_cx - qr_w // 2, mug_cy - qr_h // 2), qr_img)
        return out

    return qr_img
