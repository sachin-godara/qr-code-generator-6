"""
Batch 4 Real-World QR Frames (Minimal High-Conversion UI & Print Utilities — 6 styles).
"""

from __future__ import annotations

import math
from typing import Optional

from engines.frames.realworld_common import (
    RealworldCtx,
    draw_centered_text,
    draw_dashed_line,
    draw_left_text,
    ensure_readable_ink,
    mix_rgb,
    rounded_corner_arc_pts,
)


def render_batch4_frame(style: str, ctx: RealworldCtx) -> Optional[object]:
    u = ctx.u
    qr_w, qr_h = ctx.qr_w, ctx.qr_h
    ink_rgb, accent_rgb, card_rgb, txt_rgb = ctx.ink_rgb, ctx.accent_rgb, ctx.card_rgb, ctx.txt_rgb
    cta, eff_text_size, side_pad, card_r, stroke_w = (
        ctx.cta,
        ctx.eff_text_size,
        ctx.side_pad,
        ctx.card_r,
        ctx.stroke_w,
    )
    Image, ImageDraw = ctx.pil_image, ctx.pil_draw

    # 41. offset_brutalist_shadow — Solid 8px-scaled offset shadow + crisp card (centered QR)
    if style == "offset_brutalist_shadow":
        card_w = qr_w + side_pad * 2
        top_area = u(34)
        cta_h = max(u(56), int(round(eff_text_size * 1.18)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.58)))
        off = u(12)
        new_w = card_w + off + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + off + u(30)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1 = u(8), u(8)
        bx2, by2 = bx1 + card_w, new_h - off - u(8)
        # Hard neo-brutalist offset shadow
        draw.rounded_rectangle([bx1 + off, by1 + off, bx2 + off, by2 + off], radius=u(12), fill=ink_rgb + (255,))
        # Foreground card
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=u(12),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(4.5)),
        )

        # Exact horizontal centering inside foreground card
        qr_x = bx1 + (card_w - qr_w) // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle(
            [px1, py1, px2, py2],
            radius=u(8),
            fill=accent_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 42. perforated_tear_tab — Notched flyer silhouette + dashed cut line + bottom stub CTA
    if style == "perforated_tear_tab":
        card_w = qr_w + side_pad * 2
        top_area = u(30)
        stub_h = max(u(68), int(round(eff_text_size * 1.32)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(44), int(round(eff_text_size * 0.58)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(24) + stub_h + u(16)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        cut_y = by2 - stub_h
        notch_r = u(13)
        r_notch = [
            (bx2 - notch_r * math.sin(math.pi * i / 12.0), cut_y - notch_r * math.cos(math.pi * i / 12.0))
            for i in range(13)
        ]
        l_notch = [
            (bx1 + notch_r * math.sin(math.pi * i / 12.0), cut_y + notch_r * math.cos(math.pi * i / 12.0))
            for i in range(13)
        ]
        tear_r = min(card_r, max(u(6), stub_h - notch_r - u(4)))
        poly = (
            rounded_corner_arc_pts(bx1 + tear_r, by1 + tear_r, tear_r, 180, 270, 7)
            + rounded_corner_arc_pts(bx2 - tear_r, by1 + tear_r, tear_r, 270, 360, 7)
            + r_notch
            + rounded_corner_arc_pts(bx2 - tear_r, by2 - tear_r, tear_r, 0, 90, 7)
            + rounded_corner_arc_pts(bx1 + tear_r, by2 - tear_r, tear_r, 90, 180, 7)
            + l_notch
        )
        draw.polygon(poly, fill=card_rgb + (255,), outline=ink_rgb + (255,), width=stroke_w)
        draw_dashed_line(
            draw,
            (bx1 + notch_r + u(6), cut_y),
            (bx2 - notch_r - u(6), cut_y),
            u(8),
            u(6),
            accent_rgb + (255,),
            max(1, u(2.5)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        draw_centered_text(draw, (bx1 + u(16), cut_y + u(4), bx2 - u(16), by2 - u(4)), cta, f_cta, ink_rgb + (255,))
        return out

    # 43. step_123_guide — CTA button + localized 3-step scan strip (1 Camera / 2 Aim QR / 3 Open)
    if style == "step_123_guide":
        card_w = qr_w + side_pad * 2
        top_area = u(30)
        cta_h = max(u(48), int(round(eff_text_size * 1.05)))
        step_row_h = u(46)
        s1 = ctx.sublabel(0, "Camera")
        s2 = ctx.sublabel(1, "Aim QR")
        s3 = ctx.sublabel(2, "Open")
        col_w = (card_w - u(32)) / 3.0
        max_lbl_w = max(u(28), int(col_w - u(30)))
        f_num, _, _ = ctx.fit_font("3", u(16), u(12))
        f_s1, _, _ = ctx.fit_font(s1, max_lbl_w, u(13))
        f_s2, _, _ = ctx.fit_font(s2, max_lbl_w, u(13))
        f_s3, _, _ = ctx.fit_font(s3, max_lbl_w, u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))

        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(18) + cta_h + u(12) + step_row_h + u(22)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, fill=card_rgb + (255,), outline=ink_rgb + (255,), width=stroke_w)

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(14)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))

        # 3-step visual guide row
        row_y = (py2 + by2) // 2
        sr = u(11)
        num_ink = ensure_readable_ink((255, 255, 255), ink_rgb)
        for i, (lbl, f_lbl) in enumerate([(s1, f_s1), (s2, f_s2), (s3, f_s3)]):
            col_x = bx1 + u(16) + i * col_w
            ncx = col_x + sr + u(2)
            draw.ellipse([ncx - sr, row_y - sr, ncx + sr, row_y + sr], fill=ink_rgb + (255,))
            draw_centered_text(draw, (ncx - sr, row_y - sr, ncx + sr, row_y + sr), str(i + 1), f_num, num_ink + (255,))
            draw_left_text(draw, ncx + sr + u(6), row_y - sr - u(2), row_y + sr + u(2), lbl, f_lbl, ink_rgb + (255,))
        return out

    # 44. dual_tone_cradle — Solid brand cradle wrapping lower half of floating white QR card
    if style == "dual_tone_cradle":
        inner_pad = max(u(26), int(round(side_pad * 0.72)))
        inner_w = qr_w + inner_pad * 2
        inner_h = qr_h + inner_pad * 2
        wing = u(20)
        cta_h = max(u(68), int(round(eff_text_size * 1.35)))
        f_cta, _, _ = ctx.fit_font(cta, inner_w + wing - u(28), int(round(eff_text_size * 0.62)))

        new_w = inner_w + wing * 2 + u(16)
        cradle_y1 = u(8) + inner_h // 2
        cradle_y2 = u(8) + inner_h + cta_h
        new_h = cradle_y2 + u(8)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Bottom solid brand cradle
        draw.rounded_rectangle(
            [u(8), cradle_y1, new_w - u(8), cradle_y2],
            radius=max(u(24), card_r),
            fill=accent_rgb + (255,),
        )
        # Floating crisp QR card
        fx1, fy1 = cx - inner_w // 2, u(8)
        fx2, fy2 = fx1 + inner_w, fy1 + inner_h
        draw.rounded_rectangle(
            [fx1, fy1, fx2, fy2],
            radius=max(u(20), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )

        qr_x = cx - qr_w // 2
        qr_y = fy1 + inner_pad
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (u(20), fy2 + u(4), new_w - u(20), cradle_y2 - u(4)), cta, f_cta, cta_ink + (255,))
        return out

    # 45. floating_bottom_sheet — Mobile bottom-sheet card with grab handle & action button
    if style == "floating_bottom_sheet":
        card_w = qr_w + side_pad * 2
        top_area = u(54)
        cta_h = max(u(56), int(round(eff_text_size * 1.18)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(28), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Mobile sheet grab handle
        hw = u(64)
        draw.rounded_rectangle(
            [cx - hw // 2, by1 + u(18), cx + hw // 2, by1 + u(26)],
            radius=u(4),
            fill=mix_rgb(ink_rgb, card_rgb, 0.74) + (255,),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(16), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 46. minimal_outline_pill — Light editorial outline card with hollow outlined pill CTA
    if style == "minimal_outline_pill":
        card_w = qr_w + side_pad * 2
        top_area = u(28)
        cta_h = max(u(50), int(round(eff_text_size * 1.1)))
        pill_w = min(card_w - u(44), max(qr_w + u(12), u(220)))
        f_cta, _, _ = ctx.fit_font(cta, pill_w - u(32), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(24), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, px2 = cx - pill_w // 2, cx + pill_w // 2
        py1, py2 = qr_y + qr_h + u(16), qr_y + qr_h + u(16) + cta_h
        draw.rounded_rectangle(
            [px1, py1, px2, py2],
            radius=cta_h // 2,
            fill=card_rgb + (255,),
            outline=accent_rgb + (255,),
            width=max(2, u(3.5)),
        )
        pill_ink = ensure_readable_ink(accent_rgb, card_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, pill_ink + (255,))
        return out

    return None
