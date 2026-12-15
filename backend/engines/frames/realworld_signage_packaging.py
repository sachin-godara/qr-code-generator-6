"""
Batch 3 Real-World QR Frames (Signage, Services, Packaging & Tech — 13 styles).
"""

from __future__ import annotations

from typing import Optional

from engines.frames.realworld_common import (
    RealworldCtx,
    draw_centered_text,
    draw_dashed_rounded_rect,
    draw_left_text,
    ensure_readable_ink,
    luminance,
    measure_text_width,
    mix_rgb,
    punch_transparent_circle,
)


def render_batch3_frame(style: str, ctx: RealworldCtx) -> Optional[object]:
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

    # 28. real_estate_yard_sign — Inverted-L signpost hanging centered listing board
    if style == "real_estate_yard_sign":
        board_w = qr_w + side_pad * 2
        post_w = u(20)
        arm_h = u(20)
        hang_gap = u(22)
        cta_h = max(u(60), int(round(eff_text_size * 1.22)))
        f_cta, _, _ = ctx.fit_font(cta, board_w - u(40), int(round(eff_text_size * 0.56)))

        left_clear = u(30)
        right_clear = u(36)
        board_x1 = u(8) + post_w + left_clear
        board_x2 = board_x1 + board_w
        new_w = board_x2 + right_clear + u(8)

        arm_y = u(16)
        board_y1 = arm_y + arm_h + hang_gap
        board_y2 = board_y1 + u(28) + qr_h + u(22) + cta_h
        new_h = board_y2 + u(28)
        board_cx = (board_x1 + board_x2) // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Inverted-L wooden/metal signpost
        draw.rounded_rectangle([u(14), u(8), u(14) + post_w, new_h - u(8)], radius=u(5), fill=ink_rgb + (255,))
        draw.rounded_rectangle([u(8), arm_y, new_w - u(12), arm_y + arm_h], radius=u(5), fill=ink_rgb + (255,))

        # Two hanging rods
        rod_w = max(2, u(4))
        for rx in (board_x1 + u(44), board_x2 - u(44)):
            draw.line([(rx, arm_y + arm_h), (rx, board_y1)], fill=ink_rgb + (255,), width=rod_w)

        # Hanging sign board
        draw.rounded_rectangle(
            [board_x1, board_y1, board_x2, board_y2],
            radius=u(14),
            fill=card_rgb + (255,),
        )
        band_y1 = board_y2 - cta_h
        draw.rounded_rectangle(
            [board_x1, band_y1, board_x2, board_y2],
            radius=u(14),
            corners=(False, False, True, True),
            fill=accent_rgb + (255,),
        )
        draw.rounded_rectangle(
            [board_x1, board_y1, board_x2, board_y2],
            radius=u(14),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )

        # Exact horizontal centering inside hanging sign board
        qr_x = board_cx - qr_w // 2
        qr_y = board_y1 + u(28)
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (board_x1 + u(14), band_y1, board_x2 - u(14), board_y2), cta, f_cta, cta_ink + (255,))
        return out

    # 29. business_hours_plaque — Storefront hours sign with open dot + schedule CTA
    if style == "business_hours_plaque":
        card_w = qr_w + side_pad * 2
        hdr_h = u(58)
        top_area = hdr_h + u(20)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "STORE HOURS").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(80), u(16))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        hdr_r = min(card_r, hdr_h // 2)
        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=hdr_r, fill=card_rgb + (255,))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by1 + hdr_h],
            radius=hdr_r,
            corners=(True, True, False, False),
            fill=ink_rgb + (255,),
        )
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=hdr_r, outline=ink_rgb + (255,), width=stroke_w)

        dr = u(6)
        gap = u(10)
        sub_w = min(float(card_w - u(80)), measure_text_width(draw, sub_txt, f_hdr))
        group_w = dr * 2 + gap + sub_w
        group_x0 = max(float(bx1 + u(20)), cx - group_w * 0.5)
        dcx, dcy = group_x0 + dr, by1 + hdr_h // 2
        draw.ellipse([dcx - dr, dcy - dr, dcx + dr, dcy + dr], fill=(16, 185, 129, 255))
        hdr_ink = ensure_readable_ink((255, 255, 255), ink_rgb)
        draw_left_text(draw, group_x0 + dr * 2 + gap, by1, by1 + hdr_h, sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 30. service_fleet_magnet — Heavy industrial vehicle plate with corner bolts & accent stripe
    if style == "service_fleet_magnet":
        card_w = qr_w + side_pad * 2 + u(12)
        top_area = u(58)
        cta_h = max(u(58), int(round(eff_text_size * 1.2)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(80), int(round(eff_text_size * 0.58)))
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
            width=max(3, u(6)),
        )
        # Corner mounting rivets
        rr = u(6)
        for rx, ry in [
            (bx1 + u(22), by1 + u(22)),
            (bx2 - u(22), by1 + u(22)),
            (bx1 + u(22), by2 - u(22)),
            (bx2 - u(22), by2 - u(22)),
        ]:
            draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill=ink_rgb + (255,))

        # Top hazard/brand bar
        bar_w = max(u(140), card_w - u(116))
        draw.rounded_rectangle([cx - bar_w // 2, by1 + u(16), cx + bar_w // 2, by1 + u(28)], radius=u(6), fill=accent_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(38), qr_y + qr_h + u(18)
        px2, py2 = bx2 - u(38), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 31. property_spec_card — Architectural roofline mark + floor-plan CTA
    if style == "property_spec_card":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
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
        # Architectural roofline house mark
        draw.line(
            [(cx - u(30), by1 + u(46)), (cx, by1 + u(20)), (cx + u(30), by1 + u(46))],
            fill=accent_rgb + (255,),
            width=max(2, u(4)),
        )
        draw.line(
            [(cx - u(20), by1 + u(42)), (cx - u(20), by1 + u(60)), (cx + u(20), by1 + u(60)), (cx + u(20), by1 + u(42))],
            fill=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        draw.line(
            [(bx1 + u(26), by1 + top_area - u(10)), (bx2 - u(26), by1 + top_area - u(10))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.82) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 32. pet_collar_tag — Medallion collar/luggage tag with TRUE transparent keyring cutout
    if style == "pet_collar_tag":
        card_w = qr_w + side_pad * 2 + u(8)
        lug_h = u(58)
        top_area = u(44)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(68), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = u(8) + lug_h + top_area + qr_h + u(20) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Top keyring lug
        lug_w = u(84)
        lug_y1 = u(8)
        by1 = lug_y1 + lug_h - u(8)
        draw.rounded_rectangle(
            [cx - lug_w // 2, lug_y1, cx + lug_w // 2, by1 + u(18)],
            radius=lug_w // 2,
            fill=ink_rgb + (255,),
        )

        # Rounded medallion body
        bx1, bx2, by2 = u(8), new_w - u(8), new_h - u(8)
        med_r = min(u(64), max(u(48), card_r * 2))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=med_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(4.5)),
        )
        in_off = u(14)
        draw.rounded_rectangle(
            [bx1 + in_off, by1 + in_off, bx2 - in_off, by2 - in_off],
            radius=max(u(28), med_r - in_off),
            outline=mix_rgb(accent_rgb, card_rgb, 0.45) + (255,),
            width=max(1, u(2)),
        )

        # True transparent keyring hole
        hole_cy = lug_y1 + u(27)
        hole_r = u(13)
        punch_transparent_circle(out, ImageDraw, cx, hole_cy, hole_r)

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(32), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(32), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 33. emergency_ice_tag — High-visibility medical cross header + emergency footer
    if style == "emergency_ice_tag":
        card_w = qr_w + side_pad * 2
        hdr_h = u(58)
        top_area = hdr_h + u(20)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "ICE · MEDICAL ID").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(88), u(16))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        hdr_r = min(card_r, hdr_h // 2)
        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=hdr_r, fill=card_rgb + (255,))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by1 + hdr_h],
            radius=hdr_r,
            corners=(True, True, False, False),
            fill=accent_rgb + (255,),
        )
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=hdr_r, outline=ink_rgb + (255,), width=stroke_w)

        # Medical cross badge (contrast-protected against bright accent colors)
        ms = u(28)
        mx1, my1 = bx1 + u(26), by1 + (hdr_h - ms) // 2
        hdr_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        cross_bg = (255, 255, 255)
        cross_fg = ensure_readable_ink(accent_rgb, cross_bg)
        badge_outline = hdr_ink + (255,) if luminance(accent_rgb) > 195 else None
        draw.rounded_rectangle(
            [mx1, my1, mx1 + ms, my1 + ms],
            radius=u(5),
            fill=cross_bg + (255,),
            outline=badge_outline,
            width=max(1, u(1.5)) if badge_outline else 0,
        )
        mcx, mcy = mx1 + ms // 2, my1 + ms // 2
        arm_l, arm_w = u(9), u(3.2)
        draw.rounded_rectangle([mcx - arm_w, mcy - arm_l, mcx + arm_w, mcy + arm_l], radius=u(1.5), fill=cross_fg + (255,))
        draw.rounded_rectangle([mcx - arm_l, mcy - arm_w, mcx + arm_l, mcy + arm_w], radius=u(1.5), fill=cross_fg + (255,))

        draw_centered_text(draw, (mx1 + ms + u(8), by1, bx2 - u(16), by1 + hdr_h), sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 34. quickstart_manual — Bound booklet cover (FIXED centering vs spine)
    if style == "quickstart_manual":
        spine_w = u(28)
        cover_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "QUICK START").upper()
        f_num, _, _ = ctx.fit_font("01", u(32), u(15))
        f_hdr, _, _ = ctx.fit_font(sub_txt, cover_w - u(96), u(16))
        f_cta, _, _ = ctx.fit_font(cta, cover_w - u(52), int(round(eff_text_size * 0.54)))
        new_w = spine_w + cover_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=u(14), fill=card_rgb + (255,))
        spine_x2 = bx1 + spine_w
        draw.rounded_rectangle(
            [bx1, by1, spine_x2, by2],
            radius=u(14),
            corners=(True, False, False, True),
            fill=ink_rgb + (255,),
        )
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=u(14), outline=ink_rgb + (255,), width=stroke_w)

        # Step 01 badge
        sx1, sy1 = spine_x2 + u(22), by1 + u(20)
        sw, sh = u(38), u(28)
        draw.rounded_rectangle([sx1, sy1, sx1 + sw, sy1 + sh], radius=u(6), fill=accent_rgb + (255,))
        num_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (sx1, sy1, sx1 + sw, sy1 + sh), "01", f_num, num_ink + (255,))
        draw_left_text(draw, sx1 + sw + u(14), sy1, sy1 + sh, sub_txt, f_hdr, ink_rgb + (255,))

        # Exact centering relative to post-spine cover area
        cover_cx = (spine_x2 + bx2) // 2
        qr_x = cover_cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = spine_x2 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 35. assembly_video_box — Flat-pack insert with play-button badge
    if style == "assembly_video_box":
        card_w = qr_w + side_pad * 2
        top_area = u(86)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_top = ctx.sublabel(0, "VIDEO GUIDE").upper()
        sub_bot = ctx.sublabel(1, "Step-by-step assembly")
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
            radius=u(16),
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Video play icon box
        vx1, vy1 = bx1 + u(22), by1 + u(20)
        vw, vh = u(50), u(36)
        draw.rounded_rectangle([vx1, vy1, vx1 + vw, vy1 + vh], radius=u(9), fill=accent_rgb + (255,))
        vcx, vcy = vx1 + vw // 2, vy1 + vh // 2
        play_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw.polygon([(vcx - u(5), vcy - u(8)), (vcx - u(5), vcy + u(8)), (vcx + u(9), vcy)], fill=play_ink + (255,))

        tx = vx1 + vw + u(14)
        draw_left_text(draw, tx, vy1, vy1 + u(18), sub_top, f_t, ink_rgb + (255,))
        draw_left_text(draw, tx, vy1 + u(18), vy1 + vh, sub_bot, f_b, mix_rgb(ink_rgb, card_rgb, 0.4) + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 36. eco_packaging_badge — Botanical leaf emblem & recycling pill CTA
    if style == "eco_packaging_badge":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        eco_r = min(u(34), max(u(22), card_r))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=eco_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Botanical pointed leaf polygon
        ly_top = by1 + u(14)
        ly_bot = by1 + u(64)
        leaf_pts = [
            (cx, ly_top),
            (cx + u(19), ly_top + u(12)),
            (cx + u(22), ly_top + u(28)),
            (cx + u(13), ly_bot - u(8)),
            (cx, ly_bot),
            (cx - u(13), ly_bot - u(8)),
            (cx - u(22), ly_top + u(28)),
            (cx - u(19), ly_top + u(12)),
        ]
        draw.polygon(leaf_pts, fill=accent_rgb + (255,))
        vein_ink = ensure_readable_ink((255, 255, 255), accent_rgb) + (255,)
        vw = max(1, u(2.5))
        draw.line([(cx, ly_bot + u(3)), (cx, ly_top + u(12))], fill=vein_ink, width=vw)
        draw.line([(cx, ly_top + u(33)), (cx + u(11), ly_top + u(23))], fill=vein_ink, width=vw)
        draw.line([(cx, ly_top + u(25)), (cx - u(10), ly_top + u(17))], fill=vein_ink, width=vw)

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=cta_h // 2, fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(14), py1, px2 - u(14), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 37. tamper_authenticity_seal — Security dashed inner frame + genuine seal pill
    if style == "tamper_authenticity_seal":
        card_w = qr_w + side_pad * 2 + u(8)
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "GENUINE · SEAL").upper()
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(80), u(14))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.52)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        seal_r = min(card_r, u(24))
        in_r = max(u(6), seal_r - u(4))
        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=seal_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        in_pad = u(10)
        draw_dashed_rounded_rect(
            draw,
            (bx1 + in_pad, by1 + in_pad, bx2 - in_pad, by2 - in_pad),
            in_r,
            u(5),
            u(4),
            accent_rgb + (220,),
            max(1, u(2)),
        )

        # Genuine pill
        pw = min(card_w - u(64), u(220))
        hp_x1, hp_y1, hp_x2, hp_y2 = cx - pw // 2, by1 + u(24), cx + pw // 2, by1 + u(58)
        draw.rounded_rectangle([hp_x1, hp_y1, hp_x2, hp_y2], radius=u(17), fill=ink_rgb + (255,))
        hdr_ink = ensure_readable_ink((255, 255, 255), ink_rgb)
        draw_centered_text(draw, (hp_x1 + u(12), hp_y1, hp_x2 - u(12), hp_y2), sub_txt, f_hdr, hdr_ink + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(24), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(24), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(10), fill=accent_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, accent_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 38. software_license_card — Key glyph + Pro License header + Activate button
    if style == "software_license_card":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_top = ctx.sublabel(0, "LICENSE · PRO").upper()
        sub_bot = ctx.sublabel(1, "SERIAL VERIFIED").upper()
        f_t, _, _ = ctx.fit_font(sub_top, card_w - u(112), u(15))
        f_b, _, _ = ctx.fit_font(sub_bot, card_w - u(112), u(12))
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
        # Key glyph
        kr = u(12)
        kcx, kcy = bx1 + u(40), by1 + u(40)
        kw = max(2, u(3.5))
        draw.ellipse([kcx - kr, kcy - kr, kcx + kr, kcy + kr], outline=accent_rgb + (255,), width=kw)
        draw.line([(kcx + kr, kcy), (kcx + kr + u(26), kcy)], fill=accent_rgb + (255,), width=kw)
        draw.line([(kcx + kr + u(16), kcy), (kcx + kr + u(16), kcy + u(10))], fill=accent_rgb + (255,), width=kw)
        draw.line([(kcx + kr + u(24), kcy), (kcx + kr + u(24), kcy + u(7))], fill=accent_rgb + (255,), width=kw)

        tx = kcx + kr + u(38)
        draw_left_text(draw, tx, by1 + u(18), by1 + u(40), sub_top, f_t, ink_rgb + (255,))
        draw_left_text(draw, tx, by1 + u(40), by1 + u(60), sub_bot, f_b, mix_rgb(ink_rgb, card_rgb, 0.45) + (255,))
        draw.line(
            [(bx1 + u(22), by1 + top_area - u(10)), (bx2 - u(22), by1 + top_area - u(10))],
            fill=mix_rgb(ink_rgb, card_rgb, 0.84) + (255,),
            width=max(1, u(2)),
        )

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 39. hardware_support_sticker — Device backplate sticker with ? badge + support CTA
    if style == "hardware_support_sticker":
        card_w = qr_w + side_pad * 2
        top_area = u(76)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        sub_txt = ctx.sublabel(0, "24/7 SUPPORT").upper()
        f_q, _, _ = ctx.fit_font("?", u(22), u(16))
        f_hdr, _, _ = ctx.fit_font(sub_txt, card_w - u(108), u(14))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.56)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sup_r = min(card_r, u(28))
        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=sup_r, fill=card_rgb + (255,), outline=ink_rgb + (255,), width=stroke_w)

        sub_w = min(float(card_w - u(108)), measure_text_width(draw, sub_txt, f_hdr))
        pill_w = min(card_w - u(44), max(u(196), int(round(sub_w)) + u(64)))
        hp_x1, hp_y1, hp_x2, hp_y2 = cx - pill_w // 2, by1 + u(18), cx + pill_w // 2, by1 + u(56)
        draw.rounded_rectangle([hp_x1, hp_y1, hp_x2, hp_y2], radius=u(19), fill=mix_rgb(ink_rgb, card_rgb, 0.92) + (255,))
        qr_b = u(13)
        gap = u(10)
        group_w = qr_b * 2 + gap + sub_w
        group_x0 = max(float(hp_x1 + u(10)), cx - group_w * 0.5)
        qcx, qcy = int(round(group_x0 + qr_b)), (hp_y1 + hp_y2) // 2
        draw.ellipse([qcx - qr_b, qcy - qr_b, qcx + qr_b, qcy + qr_b], fill=accent_rgb + (255,))
        q_ink = ensure_readable_ink((255, 255, 255), accent_rgb)
        draw_centered_text(draw, (qcx - qr_b, qcy - qr_b, qcx + qr_b, qcy + qr_b), "?", f_q, q_ink + (255,))
        draw_left_text(draw, group_x0 + qr_b * 2 + gap, hp_y1, hp_y2, sub_txt, f_hdr, ink_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = by1 + top_area
        out.paste(ctx.qr_img, (qr_x, qr_y), ctx.qr_img)

        px1, py1 = bx1 + u(22), qr_y + qr_h + u(16)
        px2, py2 = bx2 - u(22), py1 + cta_h
        draw.rounded_rectangle([px1, py1, px2, py2], radius=u(12), fill=ink_rgb + (255,))
        cta_ink = ensure_readable_ink(txt_rgb, ink_rgb)
        draw_centered_text(draw, (px1 + u(10), py1, px2 - u(10), py2), cta, f_cta, cta_ink + (255,))
        return out

    # 40. smart_home_setup — Matter/HomeKit pairing label with wireless house glyph
    if style == "smart_home_setup":
        card_w = qr_w + side_pad * 2
        top_area = u(82)
        cta_h = max(u(54), int(round(eff_text_size * 1.15)))
        f_cta, _, _ = ctx.fit_font(cta, card_w - u(60), int(round(eff_text_size * 0.54)))
        new_w = card_w + u(16)
        new_h = top_area + qr_h + u(22) + cta_h + u(34)
        cx = new_w // 2

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx1, by1, bx2, by2 = u(8), u(8), new_w - u(8), new_h - u(8)
        home_r = min(u(34), max(u(22), card_r))
        draw.rounded_rectangle(
            [bx1, by1, bx2, by2],
            radius=home_r,
            fill=card_rgb + (255,),
            outline=ink_rgb + (255,),
            width=stroke_w,
        )
        # Smart home house outline + signal arc
        hw = u(24)
        draw.line(
            [
                (cx - hw, by1 + u(38)),
                (cx, by1 + u(18)),
                (cx + hw, by1 + u(38)),
                (cx + hw, by1 + u(58)),
                (cx - hw, by1 + u(58)),
                (cx - hw, by1 + u(38)),
            ],
            fill=ink_rgb + (255,),
            width=max(2, u(3.2)),
        )
        dr = u(5)
        dcy = by1 + u(46)
        draw.ellipse([cx - dr, dcy - dr, cx + dr, dcy + dr], fill=accent_rgb + (255,))
        draw.arc([cx - u(12), dcy - u(12), cx + u(12), dcy + u(12)], start=225, end=315, fill=accent_rgb + (255,), width=max(2, u(2.5)))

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
