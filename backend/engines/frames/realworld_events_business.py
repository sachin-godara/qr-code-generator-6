"""
Batch 2 Real-World QR Frames (Hospitality Wrap-Up, Events & Business — 15 styles).
"""

from __future__ import annotations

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


def render_batch2_frame(style: str, ctx: RealworldCtx) -> Optional[object]:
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

    # 13. hotel_key_card — Direction chevron, magnetic stripe & guest CTA
    if style == "hotel_key_card":
        card_w = qr_w + side_pad * 2
        stripe_h = u(32)
        top_area = u(40) + stripe_h + u(16)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "WELCOME · SUITE ACCESS").upper()
        f_sub, _, _ = ctx.fit_font(sub_txt, card_w - u(32), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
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
        # Insert direction arrow
        draw.polygon(
            [(cx, by1 + u(12)), (cx + u(14), by1 + u(28)), (cx - u(14), by1 + u(28))],
            fill=accent_rgb + (255,),
        )
        # Magnetic stripe bar
        sy1 = by1 + u(36)
        draw.rectangle([bx1 + stroke_w // 2, sy1, bx2 - stroke_w // 2, sy1 + stripe_h], fill=ink_rgb + (255,))
        sub_ink = ensure_readable_ink((255, 255, 255), ink_rgb)
        draw_centered_text(draw, (bx1 + u(14), sy1, bx2 - u(14), sy1 + stripe_h), sub_txt, f_sub, sub_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 14. tip_jar_card — Coin-drop slot + embossed coin badge + pill CTA
    if style == "tip_jar_card":
        card_w = qr_w + side_pad * 2
        top_area = u(78)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_coin, _, _ = ctx.fit_font("$", u(24), u(18))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(38)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(14), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(22), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Coin drop slot + coin
        draw.rounded_rectangle([cx - u(52), by1 + u(40), cx + u(52), by1 + u(50)], radius=u(5), fill=ink_rgb + (255,))
        cr = u(18)
        cy_coin = by1 + u(24)
        draw.ellipse(
            [cx - cr, cy_coin - cr, cx + cr, cy_coin + cr],
            fill=accent_rgb + (255,),
            outline=card_rgb + (255,),
            width=max(2, u(3)),
        )
        coin_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (cx - cr, cy_coin - cr, cx + cr, cy_coin + cr), "$", f_coin, coin_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 15. allergen_info_card — Nutrition-facts rules + info badge + ingredients CTA
    if style == "allergen_info_card":
        card_w = qr_w + side_pad * 2
        top_area = u(74)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "NUTRITION INFO").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(96), u(18))
        f_i, _, _ = ctx.fit_font("i", u(20), u(16))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(30) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=u(14),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        draw_left_text(draw, bx1 + u(22), by1 + u(16), by1 + u(46), sub_txt, f_hdr, ink_rgb + (255,))
        ir = u(14)
        icx, icy = bx2 - u(34), by1 + u(31)
        draw.ellipse([icx - ir, icy - ir, icx + ir, icy + ir], fill=accent_rgb + (255,))
        i_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (icx - ir, icy - ir, icx + ir, icy + ir), "i", f_i, i_ink + (255,))
        # Heavy nutrition-label rule
        draw.rectangle([bx1 + u(20), by1 + u(54), bx2 - u(20), by1 + u(62)], fill=ink_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        rule_y = qr_y + qr_h + u(12)
        draw.rectangle([bx1 + u(20), rule_y, bx2 - u(20), rule_y + u(4)], fill=ink_rgb + (255,))
        px1, py1 = bx1 + u(20), rule_y + u(14)
        px2, py2 = bx2 - u(20), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 16. event_wristband — Woven pass band with snap rivets + medallion card
    if style == "event_wristband":
        card_w = qr_w + side_pad * 2
        strap_ext = u(40)
        hdr_h = u(36)
        cta_h = max(u(50), int(round(eff_text_size * 1.1)))
        sub_txt = ctx.sublabel(0, "ALL-ACCESS PASS").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(40), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        card_h = hdr_h + u(22) + qr_h + u(20) + cta_h + u(20)
        new_h = strap_ext * 2 + card_h + u(16)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Woven strap
        sw = u(108)
        sx1, sy1, sx2, sy2 = cx - sw // 2, u(8), cx + sw // 2, new_h - u(8)
        draw.rounded_rectangle(
            [sx1, sy1, sx2, sy2],
            radius=u(16),
            fill=accent_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        stitch_rgb = ensure_readable_ink((255, 255, 255), accent_rgb) + (140,)
        draw_dashed_line(draw, (sx1 + u(14), sy1 + u(6)), (sx1 + u(14), sy2 - u(6)), u(6), u(5), stitch_rgb, max(1, u(2)))
        draw_dashed_line(draw, (sx2 - u(14), sy1 + u(6)), (sx2 - u(14), sy2 - u(6)), u(6), u(5), stitch_rgb, max(1, u(2)))
        rr = u(5)
        riv_rgb = ensure_readable_ink((255, 255, 255), accent_rgb) + (245,)
        for ry in (sy1 + u(22), sy2 - u(22)):
            for rx in (cx - u(16), cx + u(16)):
                draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill=riv_rgb)

        # Pass medallion
        bx1, by1, bx2, by2 = u(8), u(8) + strap_ext, new_w - u(8), u(8) + strap_ext + card_h
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, fill=card_rgb + (255,))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by1 + hdr_h],
            radius=card_r,
            corners=(True, True, False, False),
            fill=ink_rgb + (255,),
        )
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, outline=ink_rgb + (255,), width=stroke_w)
        hdr_ink = ensure_readable_ink((255, 255, 255), ink_rgb)
        draw_centered_text(draw, (bx1 + u(12), by1, bx2 - u(12), by1 + hdr_h), sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + hdr_h + u(18)
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 17. expo_booth_banner — Retractable roll-up standee with clamp rail & feet
    if style == "expo_booth_banner":
        card_w = qr_w + side_pad * 2
        rail_h = u(18)
        hdr_h = u(34)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "LIVE DEMO · BOOTH").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(32), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(36)
        banner_h = hdr_h + u(22) + qr_h + u(20) + cta_h + u(22)
        base_h = u(26)
        foot_h = u(12)
        new_h = u(8) + rail_h + banner_h + base_h + foot_h + u(8)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Top clamp rail
        rx1, ry1, rx2, ry2 = u(14), u(8), new_w - u(14), u(8) + rail_h
        draw.rounded_rectangle([rx1, ry1, rx2, ry2], radius=u(5), fill=ink_rgb + (255,))

        # Banner canvas
        bx1, by1, bx2, by2 = u(22), ry2, new_w - u(22), ry2 + banner_h
        draw.rectangle([bx1, by1, bx2, by2], fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.rectangle([bx1, by1, bx2, by1 + hdr_h], fill=accent_rgb + (255,))
        hdr_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (bx1 + u(12), by1, bx2 - u(12), by1 + hdr_h), sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + hdr_h + u(18)
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))

        # Retractable canister base & stabilizer feet
        draw.rounded_rectangle([u(8), by2, new_w - u(8), by2 + base_h], radius=u(7), fill=ink_rgb + (255,))
        foot_rgb = mix_rgb(ink_rgb, card_rgb, 0.32) + (255,)
        draw.rounded_rectangle([u(54), by2 + base_h, u(98), by2 + base_h + foot_h], radius=u(4), fill=foot_rgb)
        draw.rounded_rectangle([new_w - u(98), by2 + base_h, new_w - u(54), by2 + base_h + foot_h], radius=u(4), fill=foot_rgb)
        return out

    # 18. calendar_date_tile — Twin binding rings, month header & RSVP CTA
    if style == "calendar_date_tile":
        card_w = qr_w + side_pad * 2
        ring_over = u(18)
        hdr_h = u(58)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "EVENT CALENDAR").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(32), u(15))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = u(8) + ring_over + hdr_h + u(18) + qr_h + u(20) + cta_h + u(30)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8) + ring_over, new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, fill=card_rgb + (255,))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by1 + hdr_h],
            radius=card_r,
            corners=(True, True, False, False),
            fill=accent_rgb + (255,),
        )
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=card_r, outline=ink_rgb + (255,), width=stroke_w)

        # Twin binding rings
        rw, rh = u(16), u(34)
        for rx_c in (bx1 + (bx2 - bx1) * 0.28, bx1 + (bx2 - bx1) * 0.72):
            draw.rounded_rectangle(
                [rx_c - rw // 2, u(8), rx_c + rw // 2, u(8) + rh],
                radius=rw // 2,
                fill=ink_rgb + (255,),
                outline=card_rgb + (255,),
                width=max(2, u(3)),
            )

        hdr_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (bx1 + u(12), by1 + u(14), bx2 - u(12), by1 + hdr_h), sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + hdr_h + u(16)
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 19. valet_parking_ticket — Express P badge + generous quiet zone + pay CTA
    if style == "valet_parking_ticket":
        card_w = qr_w + side_pad * 2
        top_area = u(92)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_top = ctx.sublabel(0, "EXPRESS EXIT").upper()
        sub_bot = ctx.sublabel(1, "NO APP REQUIRED").upper()
        f_p, _, _ = ctx.fit_font("P", u(34), u(28))
        f_t, _, _ = ctx.fit_font(sub_top, card_w - u(108), u(16))
        f_b, _, _ = ctx.fit_font(sub_bot, card_w - u(108), u(12))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=u(16),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # 'P' square badge
        ps = u(46)
        px_b, py_b = bx1 + u(22), by1 + u(20)
        draw.rounded_rectangle([px_b, py_b, px_b + ps, py_b + ps], radius=u(10), fill=accent_rgb + (255,))
        p_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (px_b, py_b, px_b + ps, py_b + ps), "P", f_p, p_ink + (255,))

        tx = px_b + ps + u(14)
        draw_left_text(draw, tx, py_b + u(2), py_b + u(24), sub_top, f_t, ink_rgb + (255,))
        draw_left_text(draw, tx, py_b + u(24), py_b + ps, sub_bot, f_b, mix_rgb(ink_rgb, card_rgb, 0.4) + (255,))
        draw.line(
            [(bx1 + u(22), by1 + top_area - u(10)), (bx2 - u(22), by1 + top_area - u(10))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.82) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area + u(2)
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 20. speaker_slide_overlay — Offset slide card with live dot & resource CTA
    if style == "speaker_slide_overlay":
        card_w = qr_w + side_pad * 2
        top_area = u(68)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "KEYNOTE RESOURCES").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(72), u(14))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        off = u(10)
        new_w = card_w + off + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + off + u(30)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1 = u(8), u(8)
        bx2, by2 = bx1 + card_w, new_h - off - u(8)
        # Subtle tinted offset card behind
        draw.rounded_rectangle(
            [bx1 + off, by1 + off, bx2 + off, by2 + off],
            radius=card_r,
            fill=mix_rgb(accent_rgb, card_rgb, 0.80) + (255,),
        )
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Live talk header
        dr = u(6)
        dcx, dcy = bx1 + u(28), by1 + u(32)
        draw.ellipse([dcx - dr, dcy - dr, dcx + dr, dcy + dr], fill=accent_rgb + (255,))
        draw_left_text(draw, bx1 + u(44), by1 + u(16), by1 + u(48), sub_txt, f_hdr, ink_rgb + (255,))
        draw.line(
            [(bx1 + u(20), by1 + top_area - u(10)), (bx2 - u(20), by1 + top_area - u(10))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.84) + (255,),
            width=max(1, u(2)),
        )

        qr_x = bx1 + (card_w - qr_w) // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 21. guest_checkin_plaque — Reception plaque with check-in pill & bold footer
    if style == "guest_checkin_plaque":
        card_w = qr_w + side_pad * 2
        top_area = u(76)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "SELF CHECK-IN").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(110), u(14))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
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
        pill_w = min(card_w - u(44), u(210))
        hp_x1, hp_y1, hp_x2, hp_y2 = cx - pill_w // 2, by1 + u(20), cx + pill_w // 2, by1 + u(58)
        draw.rounded_rectangle(
            [hp_x1, hp_y1, hp_x2, hp_y2],
            radius=u(19),
            fill=mix_rgb(ink_rgb, card_rgb, 0.92) + (255,),
        )
        cr = u(11)
        ccx, ccy = hp_x1 + u(22), (hp_y1 + hp_y2) // 2
        draw.ellipse([ccx - cr, ccy - cr, ccx + cr, ccy + cr], fill=accent_rgb + (255,))
        chk_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw.line(
            [(ccx - u(4.5), ccy), (ccx - u(1), ccy + u(3.5)), (ccx + u(5), ccy - u(3.5))],
            fill=chk_ink + (255,),
            width=max(2, u(2.5)),
        )
        draw_centered_text(draw, (hp_x1 + u(38), hp_y1, hp_x2 - u(10), hp_y2), sub_txt, f_hdr, ink_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 22. vcard_contact_tile — Avatar badge + Digital Card header + pill CTA
    if style == "vcard_contact_tile":
        card_w = qr_w + side_pad * 2
        top_area = u(88)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_top = ctx.sublabel(0, "DIGITAL CARD").upper()
        sub_bot = ctx.sublabel(1, "Add directly to contacts")
        f_t, _, _ = ctx.fit_font(sub_top, card_w - u(108), u(16))
        f_b, _, _ = ctx.fit_font(sub_bot, card_w - u(108), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(20), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Person avatar icon
        ar = u(22)
        acx, acy = bx1 + u(42), by1 + u(42)
        draw.ellipse([acx - ar, acy - ar, acx + ar, acy + ar], fill=accent_rgb + (255,))
        av_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        hr = u(7)
        draw.ellipse([acx - hr, acy - u(13), acx + hr, acy + u(1)], fill=av_ink + (255,))
        draw.chord([acx - u(12), acy + u(2), acx + u(12), acy + u(22)], start=180, end=360, fill=av_ink + (255,))

        tx = acx + ar + u(14)
        draw_left_text(draw, tx, by1 + u(18), by1 + u(42), sub_top, f_t, ink_rgb + (255,))
        draw_left_text(draw, tx, by1 + u(42), by1 + u(64), sub_bot, f_b, mix_rgb(ink_rgb, card_rgb, 0.4) + (255,))
        draw.line(
            [(bx1 + u(22), by1 + top_area - u(10)), (bx2 - u(22), by1 + top_area - u(10))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.86) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 23. portfolio_folder_tab — Architectural folder tab silhouette + View Work CTA
    if style == "portfolio_folder_tab":
        card_w = qr_w + side_pad * 2
        tab_h = u(34)
        top_area = tab_h + u(28)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "PORTFOLIO").upper()
        f_tab, _, _ = ctx.fit_font(sub_txt, u(132), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        tab_x_end = bx1 + min(u(156), int(card_w * 0.44))
        slope_x = tab_x_end + u(26)
        step_y = by1 + tab_h
        tab_r = min(card_r, tab_h - u(4))
        folder_poly = (
            rounded_corner_arc_pts(bx1 + tab_r, by1 + tab_r, tab_r, 180, 270, 7)
            + [(tab_x_end, by1), (slope_x, step_y)]
            + rounded_corner_arc_pts(bx2 - tab_r, step_y + tab_r, tab_r, 270, 360, 7)
            + rounded_corner_arc_pts(bx2 - tab_r, by2 - tab_r, tab_r, 0, 90, 7)
            + rounded_corner_arc_pts(bx1 + tab_r, by2 - tab_r, tab_r, 90, 180, 7)
        )
        draw.polygon(folder_poly, fill=card_rgb + (255,), outline=ink_rgb + (255,), width=stroke_w)
        draw_left_text(draw, bx1 + u(20), by1 + u(4), step_y + u(2), sub_txt, f_tab, accent_rgb + (255,))
        draw.line(
            [(bx1 + u(10), step_y + u(12)), (bx2 - u(10), step_y + u(12))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.82) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(24), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(24), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 24. resume_corner_badge — Ultra-clean thin-stroke CV frame
    if style == "resume_corner_badge":
        card_w = qr_w + side_pad * 2
        top_area = u(54)
        cta_h = max(u(48), int(round(eff_text_size * 1.0)))
        sub_txt = ctx.sublabel(0, "CV · LINK").upper()
        f_sub, _, _ = ctx.fit_font(sub_txt, u(110), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(52), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(20) + cta_h + u(22)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=u(14),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(1, u(2)),
        )
        # Top-left accent bar + right CV label
        draw.rounded_rectangle([bx1 + u(22), by1 + u(20), bx1 + u(74), by1 + u(27)], radius=u(3.5), fill=accent_rgb + (255,))
        from engines.frames.realworld_common import draw_right_text

        draw_right_text(draw, bx2 - u(22), by1 + u(14), by1 + u(34), sub_txt, f_sub, mix_rgb(ink_rgb, card_rgb, 0.25) + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        rule_y = qr_y + qr_h + u(16)
        draw.line([(bx1 + u(22), rule_y), (bx2 - u(22), rule_y)], fill=mix_rgb(ink_rgb, card_rgb, 0.82) + (255,), width=max(1, u(2)))
        draw_centered_text(draw, (bx1 + u(20), rule_y + u(6), bx2 - u(20), by2 - u(8)), cta, f_cta, ink_rgb + (255,))
        return out

    # 25. calendar_booking_card — Clock badge + Book-a-Call CTA
    if style == "calendar_booking_card":
        card_w = qr_w + side_pad * 2
        top_area = u(86)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_top = ctx.sublabel(0, "15-MIN INTRO CALL").upper()
        sub_bot = ctx.sublabel(1, "Pick a time that works")
        f_t, _, _ = ctx.fit_font(sub_top, card_w - u(104), u(15))
        f_b, _, _ = ctx.fit_font(sub_bot, card_w - u(104), u(13))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(20), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Clock badge
        ccx, ccy = bx1 + u(42), by1 + u(42)
        bg_r, clk_r = u(20), u(12)
        draw.ellipse([ccx - bg_r, ccy - bg_r, ccx + bg_r, ccy + bg_r], fill=mix_rgb(accent_rgb, card_rgb, 0.85) + (255,))
        draw.ellipse([ccx - clk_r, ccy - clk_r, ccx + clk_r, ccy + clk_r], outline=accent_rgb + (255,), width=max(2, u(2.5)))
        draw.line([(ccx, ccy - u(7)), (ccx, ccy), (ccx + u(5), ccy + u(3.5))], fill=accent_rgb + (255,), width=max(2, u(2.5)))

        tx = ccx + bg_r + u(14)
        draw_left_text(draw, tx, by1 + u(18), by1 + u(42), sub_top, f_t, ink_rgb + (255,))
        draw_left_text(draw, tx, by1 + u(42), by1 + u(64), sub_bot, f_b, mix_rgb(ink_rgb, card_rgb, 0.4) + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(14), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 26. podcast_cover_tile — Equalizer waveform bars + play-icon CTA pill
    if style == "podcast_cover_tile":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        # Reserve space on the left for the play triangle so long CTAs never collide
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(96), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=max(u(20), card_r),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Equalizer waveform bars
        heights = [16, 28, 38, 22, 34, 18, 30, 20, 14]
        bw, bgap = u(7), u(7)
        total_bw = len(heights) * bw + (len(heights) - 1) * bgap
        start_bx = cx - total_bw // 2
        wave_cy = by1 + u(42)
        for i, h_val in enumerate(heights):
            bh = u(h_val)
            x0 = start_bx + i * (bw + bgap)
            col = accent_rgb if i % 2 == 0 else ink_rgb
            draw.rounded_rectangle([x0, wave_cy - bh // 2, x0 + bw, wave_cy + bh // 2], radius=bw // 2, fill=col + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=ink_rgb + (255,))
        # Play triangle on left
        pcy = (py1 + py2) // 2
        pt_x = px1 + u(26)
        draw.polygon([(pt_x, pcy - u(10)), (pt_x, pcy + u(10)), (pt_x + u(16), pcy)], fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (pt_x + u(22), py1, px2 - u(16), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 27. link_in_bio_stack — Stepped stacked sheets behind front QR card
    if style == "link_in_bio_stack":
        card_w = qr_w + side_pad * 2
        stack_h = u(32)
        top_area = u(28)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = u(8) + stack_h + top_area + qr_h + u(20) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, bx2 = u(8), new_w - u(8)
        # Back stepped sheets
        draw.rounded_rectangle(
            [bx1 + u(32), u(8), bx2 - u(32), u(8) + u(36)],
            radius=u(14),
            fill=mix_rgb(accent_rgb, card_rgb, 0.65) + (255,),
        )
        draw.rounded_rectangle(
            [bx1 + u(16), u(22), bx2 - u(16), u(22) + u(40)],
            radius=u(16),
            fill=accent_rgb + (255,),
        )
        by1, by2 = u(8) + stack_h, new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=card_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(24), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(24), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    return None
