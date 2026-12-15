import math
import os
from PIL import Image, ImageDraw, ImageFont

from engines.core.utils import hex_to_rgb
from engines.frames.commercial_frames import COMMERCIAL_TEXT_STYLES, apply_commercial_frame
from engines.frames.realworld_frames import REALWORLD_TEXT_STYLES, apply_realworld_frame
from engines.frames.iconic_silhouette_frames import (
    ICONIC_50_STYLES,
    apply_iconic_frame,
    resolve_iconic_style,
)

FONT_REGISTRY = {
    "Outfit (Modern)": "Outfit-Bold.ttf",
    "Playfair Display (Elegant)": "PlayfairDisplay-Bold.ttf",
    "Courier Prime (Retro)": "CourierPrime-Bold.ttf",
    "Montserrat (Geometric)": "Montserrat-Bold.ttf",
    "Roboto (Clean)": "Roboto-Bold.ttf",
    "Lora (Serif)": "Lora-Bold.ttf",
    "Poppins (Friendly)": "Poppins-Bold.ttf",
    "Space Grotesk (Tech)": "SpaceGrotesk-Bold.ttf",
    "Cinzel (Classic)": "Cinzel-Bold.ttf",
    "Dancing Script (Cursive)": "DancingScript-Bold.ttf",
    "Fira Code (Monospace)": "FiraCode-Bold.ttf",
    "Oswald (Bold Condensed)": "Oswald-Bold.ttf",
}

def resolve_font_path(frontend_name):
    base_dir = os.path.abspath(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "assets", "fonts"))
    if not frontend_name or not isinstance(frontend_name, str):
        return os.path.join(base_dir, "Outfit-Bold.ttf")
    if frontend_name in FONT_REGISTRY:
        return os.path.join(base_dir, FONT_REGISTRY[frontend_name])
    for font_file in FONT_REGISTRY.values():
        if frontend_name == font_file or frontend_name.endswith(font_file):
            return os.path.join(base_dir, font_file)
    safe_basename = os.path.basename(frontend_name).strip()
    candidate = os.path.abspath(os.path.join(base_dir, safe_basename))
    if candidate.startswith(base_dir) and os.path.isfile(candidate):
        return candidate
    return os.path.join(base_dir, "Outfit-Bold.ttf")


def _shade_rgb(rgb, offset):
    return (
        max(0, min(255, rgb[0] + offset)),
        max(0, min(255, rgb[1] + offset)),
        max(0, min(255, rgb[2] + offset)),
    )


def _mix_rgb(rgb_a, rgb_b, t):
    k = max(0.0, min(1.0, float(t)))
    return (
        int(round(rgb_a[0] + (rgb_b[0] - rgb_a[0]) * k)),
        int(round(rgb_a[1] + (rgb_b[1] - rgb_a[1]) * k)),
        int(round(rgb_a[2] + (rgb_b[2] - rgb_a[2]) * k)),
    )


def _luminance_rgb(rgb):
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def _ensure_readable_ink(text_rgb, bg_rgb, dark_fallback=(30, 41, 59), light_fallback=(255, 255, 255)):
    bg_lum = _luminance_rgb(bg_rgb)
    txt_lum = _luminance_rgb(text_rgb)
    if abs(bg_lum - txt_lum) < 75:
        return dark_fallback if bg_lum > 145 else light_fallback
    return text_rgb


def _draw_centered_text(draw, box, text, font_obj, fill):
    if not text:
        return
    x0, y0, x1, y1 = box
    bbox = draw.textbbox((0, 0), text, font=font_obj)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = x0 + (x1 - x0 - tw) / 2.0 - bbox[0]
    ty = y0 + (y1 - y0 - th) / 2.0 - bbox[1]
    draw.text((int(round(tx)), int(round(ty))), text, font=font_obj, fill=fill)


def _quad_pts(p0, p1, p2, steps=16):
    pts = []
    for s in range(steps + 1):
        t = s / float(steps)
        mt = 1.0 - t
        pts.append((
            mt * mt * p0[0] + 2.0 * mt * t * p1[0] + t * t * p2[0],
            mt * mt * p0[1] + 2.0 * mt * t * p1[1] + t * t * p2[1],
        ))
    return pts


def _cubic_pts(p0, p1, p2, p3, steps=20):
    pts = []
    for s in range(steps + 1):
        t = s / float(steps)
        mt = 1.0 - t
        pts.append((
            mt**3 * p0[0] + 3.0 * mt**2 * t * p1[0] + 3.0 * mt * t**2 * p2[0] + t**3 * p3[0],
            mt**3 * p0[1] + 3.0 * mt**2 * t * p1[1] + 3.0 * mt * t**2 * p2[1] + t**3 * p3[1],
        ))
    return pts


def apply_layout_frame(qr_img, layout_template="none", frame_color="#000000", padding=20, corner_radius=15, border_thickness=10, scale_factor=1.0):
    if layout_template == "none":
        return qr_img
        
    sc = lambda val: int(round(val * scale_factor))
        
    # Ensure qr_img is RGBA to handle transparency if needed
    if qr_img.mode != 'RGBA':
        qr_img = qr_img.convert('RGBA')
        
    qr_w, qr_h = qr_img.size
    bg_color = hex_to_rgb(frame_color)
    
    if layout_template == "border":
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw white background card for QR code
        draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Draw border
        if border_thickness > 0:
            draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=corner_radius, outline=bg_color + (255,), width=border_thickness)
        
        # Paste QR Code
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
        
    elif layout_template == "double_border":
        bw = max(2, border_thickness)
        inner_bw = max(1, int(round(bw * 0.28)))
        inner_offset = int(round(bw * 1.65))
        eff_pad = max(padding, inner_offset + inner_bw + sc(8))
        new_w = qr_w + eff_pad * 2
        new_h = qr_h + eff_pad * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=corner_radius, outline=bg_color + (255,), width=bw)
        draw.rounded_rectangle(
            [(inner_offset, inner_offset), (new_w - 1 - inner_offset, new_h - 1 - inner_offset)],
            radius=max(0, corner_radius - inner_offset),
            outline=bg_color + (255,),
            width=inner_bw,
        )

        new_img.paste(qr_img, (eff_pad, eff_pad), qr_img)
        return new_img
        
    elif layout_template == "circle":
        diag = math.hypot(qr_w, qr_h)
        ring_w = max(2, border_thickness)
        clearance = max(sc(8), int(round(padding * 0.5)))
        r_inner = diag / 2.0 + clearance
        r_outer = r_inner + ring_w
        outer_margin = max(sc(4), int(round(padding * 0.25)))
        size = int(math.ceil((r_outer + outer_margin) * 2.0))
        new_w = size if size % 2 == 0 else size + 1
        new_h = new_w
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        cy = new_h / 2.0

        r_disc = r_outer - ring_w * 0.2
        draw.ellipse([(cx - r_disc, cy - r_disc), (cx + r_disc, cy + r_disc)], fill=(255, 255, 255, 255))

        r_acc = r_inner - max(sc(2), clearance * 0.35)
        draw.ellipse(
            [(cx - r_acc, cy - r_acc), (cx + r_acc, cy + r_acc)],
            outline=bg_color + (64,),
            width=max(1, sc(1.5)),
        )

        draw.ellipse(
            [(cx - r_outer, cy - r_outer), (cx + r_outer, cy + r_outer)],
            outline=bg_color + (255,),
            width=ring_w,
        )

        offset_x = (new_w - qr_w) // 2
        offset_y = (new_h - qr_h) // 2
        new_img.paste(qr_img, (offset_x, offset_y), qr_img)
        return new_img
        
    elif layout_template == "circle_sunburst":
        diag = math.hypot(qr_w, qr_h)
        ring_w = max(2, border_thickness)
        clearance = max(sc(8), int(round(padding * 0.5)))
        r_inner = diag / 2.0 + clearance
        r_outer = r_inner + ring_w
        ray_reach = max(sc(20), int(round(ring_w * 2.1 + padding * 0.5)))
        outer_margin = ray_reach + sc(6)
        size = int(math.ceil((r_outer + outer_margin) * 2.0))
        new_w = size if size % 2 == 0 else size + 1
        new_h = new_w
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        cy = new_h / 2.0
        num_rays = 24
        ray_base_r = r_outer + sc(4)
        minor_col = _mix_rgb(bg_color, (255, 255, 255), 0.32)

        for i in range(num_rays):
            angle = i * (2.0 * math.pi / num_rays)
            is_major = (i % 2 == 0)
            r_end = ray_base_r + (ray_reach - sc(4) if is_major else int(round(ray_reach * 0.52)))
            col = bg_color + (255,) if is_major else minor_col + (255,)
            lw = max(sc(3), int(round(max(ring_w, sc(8)) * (0.55 if is_major else 0.36))))
            x1, y1 = cx + ray_base_r * math.cos(angle), cy + ray_base_r * math.sin(angle)
            x2, y2 = cx + r_end * math.cos(angle), cy + r_end * math.sin(angle)
            draw.line([(x1, y1), (x2, y2)], fill=col, width=lw)
            cap_r = lw / 2.0
            draw.ellipse([(x1 - cap_r, y1 - cap_r), (x1 + cap_r, y1 + cap_r)], fill=col)
            draw.ellipse([(x2 - cap_r, y2 - cap_r), (x2 + cap_r, y2 + cap_r)], fill=col)

        r_disc = r_outer - ring_w * 0.2
        draw.ellipse([(cx - r_disc, cy - r_disc), (cx + r_disc, cy + r_disc)], fill=(255, 255, 255, 255))

        r_acc = r_inner - max(sc(2), clearance * 0.35)
        draw.ellipse(
            [(cx - r_acc, cy - r_acc), (cx + r_acc, cy + r_acc)],
            outline=bg_color + (64,),
            width=max(1, sc(1.5)),
        )

        draw.ellipse(
            [(cx - r_outer, cy - r_outer), (cx + r_outer, cy + r_outer)],
            outline=bg_color + (255,),
            width=ring_w,
        )

        offset_x = (new_w - qr_w) // 2
        offset_y = (new_h - qr_h) // 2
        new_img.paste(qr_img, (offset_x, offset_y), qr_img)
        return new_img
        
    elif layout_template == "circle_sprinkles":
        diag = math.hypot(qr_w, qr_h)
        ring_w = max(2, border_thickness)
        clearance = max(sc(8), int(round(padding * 0.5)))
        r_inner = diag / 2.0 + clearance
        r_outer = r_inner + ring_w
        orbit_pad = max(sc(26), int(round(ring_w * 2.2 + padding * 0.7)))
        size = int(math.ceil((r_outer + orbit_pad) * 2.0))
        new_w = size if size % 2 == 0 else size + 1
        new_h = new_w
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        cy = new_h / 2.0

        r_disc = r_outer - ring_w * 0.2
        draw.ellipse([(cx - r_disc, cy - r_disc), (cx + r_disc, cy + r_disc)], fill=(255, 255, 255, 255))
        draw.ellipse(
            [(cx - r_outer, cy - r_outer), (cx + r_outer, cy + r_outer)],
            outline=bg_color + (255,),
            width=ring_w,
        )

        count = 16
        accent_light = _mix_rgb(bg_color, (255, 255, 255), 0.38)
        accent_dark = _shade_rgb(bg_color, -28)
        base_unit = max(sc(7), int(round(orbit_pad * 0.32)))
        for i in range(count):
            angle = i * (2.0 * math.pi / count)
            radial_bias = 0.52 if i % 3 == 0 else (0.34 if i % 3 == 1 else 0.68)
            r_orb = r_outer + sc(6) + (orbit_pad - sc(14)) * radial_bias
            sx = cx + r_orb * math.cos(angle)
            sy = cy + r_orb * math.sin(angle)
            kind = i % 3
            if kind == 0:
                pill_len = max(sc(13), int(round(base_unit * 1.55)))
                pill_thick = max(sc(5), int(round(base_unit * 0.62)))
                ang_p = angle + 0.55
                dx = (pill_len / 2.0 - pill_thick / 2.0) * math.cos(ang_p)
                dy = (pill_len / 2.0 - pill_thick / 2.0) * math.sin(ang_p)
                x1, y1, x2, y2 = sx - dx, sy - dy, sx + dx, sy + dy
                draw.line([(x1, y1), (x2, y2)], fill=bg_color + (255,), width=pill_thick)
                cr_p = pill_thick / 2.0
                draw.ellipse([(x1 - cr_p, y1 - cr_p), (x1 + cr_p, y1 + cr_p)], fill=bg_color + (255,))
                draw.ellipse([(x2 - cr_p, y2 - cr_p), (x2 + cr_p, y2 + cr_p)], fill=bg_color + (255,))
            elif kind == 1:
                dot_r = max(sc(4.5), int(round(base_unit * 0.52)))
                draw.ellipse([(sx - dot_r, sy - dot_r), (sx + dot_r, sy + dot_r)], fill=accent_light + (255,))
            else:
                sr = max(sc(7), int(round(base_unit * 0.85)))
                ir = sr * 0.35
                pts = []
                for k in range(8):
                    ka = (k * math.pi) / 4.0
                    kr = sr if k % 2 == 0 else ir
                    pts.append((sx + kr * math.cos(ka), sy + kr * math.sin(ka)))
                draw.polygon(pts, fill=accent_dark + (255,))

        offset_x = (new_w - qr_w) // 2
        offset_y = (new_h - qr_h) // 2
        new_img.paste(qr_img, (offset_x, offset_y), qr_img)
        return new_img
        
    elif layout_template == "dotted_border":
        padding = max(padding, border_thickness + 15)
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        offset = border_thickness // 2 + 2
        dot_r = max(2, border_thickness // 2)
        
        for x in range(corner_radius, new_w - corner_radius, dot_r * 3):
            draw.ellipse([x - dot_r, offset - dot_r, x + dot_r, offset + dot_r], fill=bg_color)
            draw.ellipse([x - dot_r, new_h - offset - dot_r, x + dot_r, new_h - offset + dot_r], fill=bg_color)
            
        for y in range(corner_radius, new_h - corner_radius, dot_r * 3):
            draw.ellipse([offset - dot_r, y - dot_r, offset + dot_r, y + dot_r], fill=bg_color)
            draw.ellipse([new_w - offset - dot_r, y - dot_r, new_w - offset + dot_r, y + dot_r], fill=bg_color)
            
        for a in range(180, 271, 15):
            rad = a * math.pi / 180
            px = int(corner_radius + (corner_radius - offset) * math.cos(rad))
            py = int(corner_radius + (corner_radius - offset) * math.sin(rad))
            draw.ellipse([px - dot_r, py - dot_r, px + dot_r, py + dot_r], fill=bg_color)
            
        for a in range(270, 361, 15):
            rad = a * math.pi / 180
            px = int((new_w - corner_radius) + (corner_radius - offset) * math.cos(rad))
            py = int(corner_radius + (corner_radius - offset) * math.sin(rad))
            draw.ellipse([px - dot_r, py - dot_r, px + dot_r, py + dot_r], fill=bg_color)
            
        for a in range(0, 91, 15):
            rad = a * math.pi / 180
            px = int((new_w - corner_radius) + (corner_radius - offset) * math.cos(rad))
            py = int((new_h - corner_radius) + (corner_radius - offset) * math.sin(rad))
            draw.ellipse([px - dot_r, py - dot_r, px + dot_r, py + dot_r], fill=bg_color)
            
        for a in range(90, 181, 15):
            rad = a * math.pi / 180
            px = int(corner_radius + (corner_radius - offset) * math.cos(rad))
            py = int((new_h - corner_radius) + (corner_radius - offset) * math.sin(rad))
            draw.ellipse([px - dot_r, py - dot_r, px + dot_r, py + dot_r], fill=bg_color)

        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img

    elif layout_template in ["phone_frame", "smartphone_mockup"]:
        top_bar = sc(44)
        bottom_bar = sc(38)
        side_bar = sc(16)
        btn_out = sc(4)

        chassis_w = qr_w + (padding + side_bar) * 2
        new_w = chassis_w + btn_out * 2
        new_h = qr_h + top_bar + bottom_bar + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)

        cx0 = btn_out
        chassis_radius = max(sc(28), corner_radius + sc(12))
        btn_col = _shade_rgb(bg_color, -28) + (255,)
        rim_col = _shade_rgb(bg_color, 36) + (255,)

        # Side hardware buttons
        draw.rounded_rectangle([(0, top_bar + sc(28)), (btn_out + sc(2), top_bar + sc(46))], radius=sc(2), fill=btn_col)
        draw.rounded_rectangle([(0, top_bar + sc(56)), (btn_out + sc(2), top_bar + sc(92))], radius=sc(2), fill=btn_col)
        draw.rounded_rectangle([(0, top_bar + sc(102)), (btn_out + sc(2), top_bar + sc(138))], radius=sc(2), fill=btn_col)
        draw.rounded_rectangle([(cx0 + chassis_w - sc(2), top_bar + sc(66)), (new_w - 1, top_bar + sc(118))], radius=sc(2), fill=btn_col)

        # Chassis body + specular rim
        draw.rounded_rectangle([(cx0, 0), (cx0 + chassis_w - 1, new_h - 1)], radius=chassis_radius, fill=bg_color + (255,))
        draw.rounded_rectangle(
            [(cx0 + sc(1), sc(1)), (cx0 + chassis_w - 1 - sc(1), new_h - 1 - sc(1))],
            radius=max(0, chassis_radius - sc(1)),
            outline=rim_col,
            width=max(1, sc(2)),
        )

        # Inner screen
        screen_x = cx0 + side_bar
        screen_y = sc(18)
        screen_w = chassis_w - side_bar * 2
        screen_h = new_h - sc(36)
        screen_r = max(sc(16), corner_radius)
        draw.rounded_rectangle([(screen_x, screen_y), (screen_x + screen_w, screen_y + screen_h)], radius=screen_r, fill=(255, 255, 255, 255))

        # Dynamic Island
        island_w = min(sc(96), int(screen_w * 0.34))
        island_h = sc(18)
        island_x = cx0 + (chassis_w - island_w) // 2
        island_y = screen_y + sc(8)
        draw.rounded_rectangle([(island_x, island_y), (island_x + island_w, island_y + island_h)], radius=island_h // 2, fill=(15, 23, 42, 255))

        lens_cx = island_x + island_w - sc(13)
        lens_cy = island_y + island_h // 2
        lens_r = max(2, sc(4.5))
        draw.ellipse([(lens_cx - lens_r, lens_cy - lens_r), (lens_cx + lens_r, lens_cy + lens_r)], fill=(30, 41, 59, 255))
        glint_r = max(1, sc(1.5))
        draw.ellipse([(lens_cx - sc(1) - glint_r, lens_cy - sc(1) - glint_r), (lens_cx - sc(1) + glint_r, lens_cy - sc(1) + glint_r)], fill=(56, 189, 248, 255))

        # Subtle battery indicator
        bat_w, bat_h = sc(16), sc(8)
        bat_x = screen_x + screen_w - sc(26)
        bat_y = island_y + (island_h - bat_h) // 2
        draw.rounded_rectangle([(bat_x, bat_y), (bat_x + bat_w, bat_y + bat_h)], radius=sc(2), outline=(148, 163, 184, 255), width=max(1, sc(1.3)))
        draw.rounded_rectangle([(bat_x + sc(2), bat_y + sc(2)), (bat_x + bat_w - sc(3), bat_y + bat_h - sc(2))], radius=sc(1), fill=(100, 116, 139, 255))

        # Home indicator
        bar_w = min(sc(110), int(screen_w * 0.38))
        bar_h = max(2, sc(4))
        bar_x = cx0 + (chassis_w - bar_w) // 2
        bar_y = screen_y + screen_h - sc(12)
        draw.rounded_rectangle([(bar_x, bar_y), (bar_x + bar_w, bar_y + bar_h)], radius=bar_h // 2, fill=bg_color + (184,))

        qr_offset_x = screen_x + (screen_w - qr_w) // 2
        qr_offset_y = island_y + island_h + (screen_y + screen_h - sc(16) - (island_y + island_h) - qr_h) // 2
        new_img.paste(qr_img, (qr_offset_x, qr_offset_y), qr_img)
        return new_img

    elif layout_template == "brackets":
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        bw = border_thickness
        blen = max(20, min(new_w, new_h) // 6)
        
        draw.rectangle([0, 0, blen, bw], fill=bg_color)
        draw.rectangle([0, 0, bw, blen], fill=bg_color)
        draw.rectangle([new_w - blen, 0, new_w, bw], fill=bg_color)
        draw.rectangle([new_w - bw, 0, new_w, blen], fill=bg_color)
        draw.rectangle([0, new_h - bw, blen, new_h], fill=bg_color)
        draw.rectangle([0, new_h - blen, bw, new_h], fill=bg_color)
        draw.rectangle([new_w - blen, new_h - bw, new_w, new_h], fill=bg_color)
        draw.rectangle([new_w - bw, new_h - blen, new_w, new_h], fill=bg_color)

        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img

    elif layout_template == "retro_stamp":
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(0, 0), (new_w, new_h)], fill=bg_color)
        
        sr = max(6, border_thickness)
        spacing = sr * 3
        for x in range(spacing, new_w, spacing):
            draw.ellipse([x - sr, -sr, x + sr, sr], fill=(255, 255, 255, 0))
            draw.ellipse([x - sr, new_h - sr, x + sr, new_h + sr], fill=(255, 255, 255, 0))
        for y in range(spacing, new_h, spacing):
            draw.ellipse([-sr, y - sr, sr, y + sr], fill=(255, 255, 255, 0))
            draw.ellipse([new_w - sr, y - sr, new_w + sr, y + sr], fill=(255, 255, 255, 0))
            
        draw.rectangle([(border_thickness, border_thickness), (new_w - border_thickness, new_h - border_thickness)], fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img

    elif layout_template == "hexagon":
        side = max(qr_w, qr_h)
        ring_w = max(2, border_thickness)
        clearance = max(sc(10), int(round(padding * 0.55)))
        r_inner = math.ceil(side * 0.7887 + clearance)
        r_outer = r_inner + ring_w
        margin = max(sc(6), int(round(padding * 0.3)))
        new_w = math.ceil(math.sqrt(3) * r_outer) + margin * 2
        new_h = math.ceil(2 * r_outer) + margin * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx, cy = new_w / 2.0, new_h / 2.0
        def _hex_pts(r):
            return [(cx + r * math.cos(i * math.pi / 3.0 - math.pi / 2.0), cy + r * math.sin(i * math.pi / 3.0 - math.pi / 2.0)) for i in range(6)]

        draw.polygon(_hex_pts(r_outer), fill=bg_color + (255,))
        draw.polygon(_hex_pts(r_inner), fill=(255, 255, 255, 255))
        r_acc = r_inner - max(sc(3), clearance * 0.35)
        acc_pts = _hex_pts(r_acc)
        draw.line(acc_pts + [acc_pts[0]], fill=bg_color + (72,), width=max(1, sc(1.5)), joint="curve")

        new_img.paste(qr_img, ((new_w - qr_w) // 2, (new_h - qr_h) // 2), qr_img)
        return new_img
        
    elif layout_template == "chalkboard":
        frame_w = max(sc(14), border_thickness + sc(6))
        board_pad = max(sc(26), int(round(padding * 1.45)))
        ledge_h = sc(16)
        new_w = qr_w + (frame_w + board_pad) * 2
        new_h = qr_h + (frame_w + board_pad) * 2 + ledge_h
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        body_b = new_h - 1 - int(ledge_h * 0.35)
        draw.rounded_rectangle([0, 0, new_w - 1, body_b], radius=corner_radius, fill=bg_color + (255,))
        draw.rounded_rectangle([sc(1), sc(1), new_w - 1 - sc(1), body_b - sc(1)], radius=max(0, corner_radius - sc(1)), outline=(255, 255, 255, 56), width=max(1, sc(2)))

        bx0, by0 = frame_w, frame_w
        bx1, by1 = new_w - 1 - frame_w, body_b - frame_w
        draw.rounded_rectangle([bx0, by0, bx1, by1], radius=max(0, corner_radius - frame_w), fill=(30, 47, 39, 255))
        draw.rectangle([bx0 + sc(1), by0 + sc(1), bx1 - sc(1), by1 - sc(1)], outline=(0, 0, 0, 96), width=max(2, sc(3)))

        chalk_off = max(sc(8), int(round(board_pad * 0.34)))
        cx0, cy0, cx1, cy1 = bx0 + chalk_off, by0 + chalk_off, bx1 - chalk_off, by1 - chalk_off
        dash_l, gap_l = max(4, sc(9)), max(3, sc(6))
        cw = max(2, sc(2))
        for x in range(cx0, cx1, dash_l + gap_l):
            draw.line([x, cy0, min(x + dash_l, cx1), cy0], fill=(241, 245, 249, 158), width=cw)
            draw.line([x, cy1, min(x + dash_l, cx1), cy1], fill=(241, 245, 249, 158), width=cw)
        for y in range(cy0, cy1, dash_l + gap_l):
            draw.line([cx0, y, cx0, min(y + dash_l, cy1)], fill=(241, 245, 249, 158), width=cw)
            draw.line([cx1, y, cx1, min(y + dash_l, cy1)], fill=(241, 245, 249, 158), width=cw)

        tray_y = new_h - ledge_h
        draw.rounded_rectangle([sc(6), tray_y, new_w - 1 - sc(6), new_h - 1], radius=sc(4), fill=_shade_rgb(bg_color, -22) + (255,))
        stick_h = max(3, int(ledge_h * 0.36))
        stick_y = tray_y - stick_h + sc(2)
        draw.rounded_rectangle([bx0 + sc(18), stick_y, bx0 + sc(48), stick_y + stick_h], radius=sc(2), fill=(248, 250, 252, 255))
        draw.rounded_rectangle([bx0 + sc(54), stick_y, bx0 + sc(78), stick_y + stick_h], radius=sc(2), fill=(253, 230, 138, 255))

        card_pad = max(sc(3), sc(4))
        qr_x = frame_w + board_pad
        qr_y = frame_w + board_pad
        draw.rounded_rectangle(
            [qr_x - card_pad, qr_y - card_pad, qr_x + qr_w + card_pad, qr_y + qr_h + card_pad],
            radius=max(sc(4), int(round(corner_radius * 0.35))),
            fill=(255, 255, 255, 255),
        )
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        return new_img

    elif layout_template == "polaroid_frame":
        sh_m = sc(14)
        side_pad = max(sc(16), padding)
        top_pad = side_pad
        chin_h = max(sc(50), int(round(padding * 2.9)))
        card_w = qr_w + side_pad * 2
        card_h = qr_h + top_pad + chin_h
        new_w = card_w + sh_m * 2
        new_h = card_h + sh_m * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        for i in range(7, 0, -1):
            alpha = int(round((0.065 * (8 - i) / 3.0) * 255))
            draw.rounded_rectangle(
                [sh_m - i, sh_m + sc(4) - int(i * 0.35), sh_m + card_w + i, sh_m + sc(4) + card_h + i],
                radius=sc(5) + i,
                fill=(15, 23, 42, alpha),
            )

        draw.rounded_rectangle([sh_m, sh_m, sh_m + card_w, sh_m + card_h], radius=sc(5), fill=(253, 252, 251, 255), outline=(148, 163, 184, 255), width=max(1, sc(1.4)))

        well_x = sh_m + side_pad - sc(3)
        well_y = sh_m + top_pad - sc(3)
        well_w = qr_w + sc(6)
        well_h = qr_h + sc(6)
        draw.rectangle([well_x, well_y, well_x + well_w, well_y + well_h], fill=(255, 255, 255, 255), outline=bg_color + (184,), width=max(2, sc(2)))
        draw.rectangle([well_x, well_y, well_x + well_w, well_y + sc(3)], fill=(15, 23, 42, 26))
        draw.rectangle([well_x, well_y, well_x + sc(2.5), well_y + well_h], fill=(15, 23, 42, 26))

        chin_cy = sh_m + top_pad + qr_h + chin_h // 2
        rule_w = min(sc(58), int(round(qr_w * 0.25)))
        draw.rounded_rectangle([new_w // 2 - rule_w // 2, chin_cy - sc(1.8), new_w // 2 + rule_w // 2, chin_cy + sc(1.8)], radius=sc(1.8), fill=bg_color + (255,))

        new_img.paste(qr_img, (sh_m + side_pad, sh_m + top_pad), qr_img)
        return new_img
        
    elif layout_template == "scalloped_edge":
        p = max(padding, sc(22))
        bw = max(2, int(round(border_thickness * 0.45)))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        target_r = max(sc(9), int(round(p * 0.46)))
        inner_l, inner_t = target_r, target_r
        inner_r, inner_b = new_w - 1 - target_r, new_h - 1 - target_r
        span_w, span_h = inner_r - inner_l, inner_b - inner_t
        count_x = max(4, int(round(span_w / (target_r * 1.85))))
        count_y = max(4, int(round(span_h / (target_r * 1.85))))

        centers = []
        for i in range(count_x + 1):
            x = inner_l + (span_w * i) / count_x
            centers.append((x, inner_t))
            centers.append((x, inner_b))
        for j in range(1, count_y):
            y = inner_t + (span_h * j) / count_y
            centers.append((inner_l, y))
            centers.append((inner_r, y))

        draw.rectangle([inner_l, inner_t, inner_r, inner_b], fill=bg_color + (255,))
        for cx_s, cy_s in centers:
            draw.ellipse([cx_s - target_r, cy_s - target_r, cx_s + target_r, cy_s + target_r], fill=bg_color + (255,))

        white_r = max(2, target_r - bw)
        draw.rectangle([inner_l, inner_t, inner_r, inner_b], fill=(255, 255, 255, 255))
        for cx_s, cy_s in centers:
            draw.ellipse([cx_s - white_r, cy_s - white_r, cx_s + white_r, cy_s + white_r], fill=(255, 255, 255, 255))

        hair_off = target_r + max(sc(4), int(round(p * 0.22)))
        draw.rounded_rectangle(
            [hair_off, hair_off, new_w - 1 - hair_off, new_h - 1 - hair_off],
            radius=max(0, int(round(corner_radius * 0.4))),
            outline=bg_color + (90,),
            width=max(1, sc(1.5)),
        )

        new_img.paste(qr_img, (p, p), qr_img)
        return new_img
        
    elif layout_template == "art_deco":
        p = max(padding * 2, sc(34))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        draw.rectangle([0, 0, new_w - 1, new_h - 1], fill=(255, 255, 255, 255))

        m1 = max(sc(6), int(round(p * 0.2)))
        m2 = max(m1 + sc(6), int(round(p * 0.44)))
        w1 = max(2, int(round(border_thickness * 0.45)))
        w2 = max(1, int(round(border_thickness * 0.24)))

        draw.rectangle([m1, m1, new_w - 1 - m1, new_h - 1 - m1], outline=bg_color + (255,), width=w1)
        draw.rectangle([m2, m2, new_w - 1 - m2, new_h - 1 - m2], outline=bg_color + (255,), width=w2)

        step_len = max(sc(16), int(round(p * 0.62)))
        corners = [
            (m1, m1, 1, 1),
            (new_w - 1 - m1, m1, -1, 1),
            (m1, new_h - 1 - m1, 1, -1),
            (new_w - 1 - m1, new_h - 1 - m1, -1, -1),
        ]
        for cx_c, cy_c, sx, sy in corners:
            sq = max(sc(5), int(round(m2 - m1)))
            rx0 = cx_c if sx > 0 else cx_c - sq
            ry0 = cy_c if sy > 0 else cy_c - sq
            draw.rectangle([rx0, ry0, rx0 + sq, ry0 + sq], fill=bg_color + (255,))

            s42 = int(round(step_len * 0.42))
            draw.line([
                (cx_c + sx * step_len, cy_c),
                (cx_c + sx * step_len, cy_c + sy * s42),
                (cx_c + sx * s42, cy_c + sy * s42),
                (cx_c + sx * s42, cy_c + sy * step_len),
                (cx_c, cy_c + sy * step_len),
            ], fill=bg_color + (255,), width=w2)

            for frac in (0.35, 0.68):
                draw.line(
                    [(cx_c, cy_c), (cx_c + sx * int(round(step_len * frac)), cy_c + sy * int(round(step_len * (1.05 - frac))))],
                    fill=bg_color + (128,),
                    width=max(1, sc(1.2)),
                )

        pip = max(sc(4), int(round(w1 * 1.1)))
        for px, py in [(new_w // 2, m1), (new_w // 2, new_h - 1 - m1), (m1, new_h // 2), (new_w - 1 - m1, new_h // 2)]:
            draw.polygon([(px, py - pip), (px + pip, py), (px, py + pip), (px - pip, py)], fill=bg_color + (255,))

        new_img.paste(qr_img, (p, p), qr_img)
        return new_img
        
    elif layout_template == "film_strip":
        rail_side = max(int(round(padding * 2.2)), sc(36))
        rail_tb = max(int(round(padding * 1.5)), sc(24))
        new_w = qr_w + rail_side * 2
        new_h = qr_h + rail_tb * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        stock_rgb = _mix_rgb((24, 24, 27), bg_color, 0.22)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=min(sc(10), corner_radius), fill=stock_rgb + (255,))

        gate_pad = max(sc(6), int(round(padding * 0.3)))
        gate_x0 = rail_side - gate_pad
        gate_y0 = rail_tb - gate_pad
        gate_x1 = gate_x0 + qr_w + gate_pad * 2
        gate_y1 = gate_y0 + qr_h + gate_pad * 2
        draw.rounded_rectangle([gate_x0, gate_y0, gate_x1, gate_y1], radius=sc(4), fill=(255, 255, 255, 255))
        draw.rectangle([gate_x0 - sc(2), gate_y0 - sc(2), gate_x1 + sc(2), gate_y1 + sc(2)], outline=bg_color + (180,), width=max(1, sc(1.5)))

        hole_w = max(sc(10), int(round(rail_side * 0.42)))
        hole_h = max(sc(12), int(round(hole_w * 1.2)))
        hole_step = int(round(hole_h * 1.85))
        left_hole_x = (rail_side - gate_pad - hole_w) // 2
        right_hole_x = new_w - left_hole_x - hole_w

        # Punch true transparent sprocket perforations via alpha mask
        alpha = new_img.split()[3]
        a_draw = ImageDraw.Draw(alpha)
        for y in range(int(round(rail_tb * 0.5)), new_h - int(round(rail_tb * 0.5)) - hole_h + 1, hole_step):
            a_draw.rounded_rectangle([left_hole_x, y, left_hole_x + hole_w, y + hole_h], radius=sc(3), fill=0)
            a_draw.rounded_rectangle([right_hole_x, y, right_hole_x + hole_w, y + hole_h], radius=sc(3), fill=0)
        new_img.putalpha(alpha)

        draw = ImageDraw.Draw(new_img)
        for y in range(int(round(rail_tb * 0.5)), new_h - int(round(rail_tb * 0.5)) - hole_h + 1, hole_step):
            draw.rounded_rectangle([left_hole_x, y, left_hole_x + hole_w, y + hole_h], radius=sc(3), outline=(255, 255, 255, 64), width=max(1, sc(1)))
            draw.rounded_rectangle([right_hole_x, y, right_hole_x + hole_w, y + hole_h], radius=sc(3), outline=(255, 255, 255, 64), width=max(1, sc(1)))

        new_img.paste(qr_img, (rail_side, rail_tb), qr_img)
        return new_img
        
    elif layout_template == "ticket_cutout":
        new_w = qr_w + padding * 6
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        bw_t = max(2, border_thickness // 2)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=corner_radius, fill=(255, 255, 255, 255), outline=bg_color + (255,), width=bw_t)
        
        cut_r = padding
        alpha = new_img.split()[3]
        a_draw = ImageDraw.Draw(alpha)
        a_draw.ellipse([-cut_r, new_h // 2 - cut_r, cut_r, new_h // 2 + cut_r], fill=0)
        a_draw.ellipse([new_w - cut_r, new_h // 2 - cut_r, new_w + cut_r, new_h // 2 + cut_r], fill=0)
        new_img.putalpha(alpha)

        draw = ImageDraw.Draw(new_img)
        draw.arc([-cut_r, new_h // 2 - cut_r, cut_r, new_h // 2 + cut_r], start=-90, end=90, fill=bg_color + (255,), width=bw_t)
        draw.arc([new_w - cut_r, new_h // 2 - cut_r, new_w + cut_r, new_h // 2 + cut_r], start=90, end=270, fill=bg_color + (255,), width=bw_t)
        
        dash_y = padding
        while dash_y < new_h - padding:
            draw.line([int(padding * 1.5), dash_y, int(padding * 1.5), min(dash_y + sc(10), new_h - padding)], fill=bg_color + (255,), width=max(1, sc(2)))
            draw.line([new_w - int(padding * 1.5), dash_y, new_w - int(padding * 1.5), min(dash_y + sc(10), new_h - padding)], fill=bg_color + (255,), width=max(1, sc(2)))
            dash_y += max(4, sc(20))
            
        new_img.paste(qr_img, (int(padding * 3), int(padding * 2)), qr_img)
        return new_img
        
    elif layout_template == "drop_shadow_card":
        sh_m = max(sc(16), int(round(padding * 0.85)))
        card_pad = max(sc(16), padding)
        card_w = qr_w + card_pad * 2
        card_h = qr_h + card_pad * 2
        new_w = card_w + sh_m * 2
        new_h = card_h + sh_m * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x = sh_m
        card_y = sh_m - sc(2)
        for i in range(8, 0, -1):
            alpha = int(round((0.062 * (9 - i) / 3.0) * 255))
            draw.rounded_rectangle(
                [card_x - int(i * 0.75), card_y + sc(6) - int(i * 0.25), card_x + card_w + int(i * 0.75), card_y + sc(6) + card_h + int(i * 0.75)],
                radius=corner_radius + i,
                fill=(15, 23, 42, alpha),
            )

        draw.rounded_rectangle(
            [card_x, card_y, card_x + card_w, card_y + card_h],
            radius=corner_radius,
            fill=(255, 255, 255, 255),
            outline=bg_color + (132,),
            width=max(2, sc(2)),
        )

        accent_w = min(sc(64), int(round(card_w * 0.28)))
        draw.rounded_rectangle(
            [card_x + (card_w - accent_w) // 2, card_y + sc(5), card_x + (card_w + accent_w) // 2, card_y + sc(5) + max(2, sc(3))],
            radius=sc(1.5),
            fill=bg_color + (255,),
        )

        new_img.paste(qr_img, (card_x + card_pad, card_y + card_pad), qr_img)
        return new_img
        
    elif layout_template == "coupon_dashed":
        outer_pad = max(sc(22), int(round(padding * 1.5)))
        new_w = qr_w + outer_pad * 2
        new_h = qr_h + outer_pad * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        tint_bg = _mix_rgb((255, 255, 255), bg_color, 0.08) + (255,)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=corner_radius, fill=tint_bg)

        b_margin = max(sc(8), int(round(outer_pad * 0.35)))
        bw = max(2, int(round(border_thickness * 0.35)))
        dash_len, gap_len = max(4, sc(10)), max(3, sc(7))
        r_dash = max(0, corner_radius - b_margin)
        x0_d, y0_d, x1_d, y1_d = b_margin, b_margin, new_w - 1 - b_margin, new_h - 1 - b_margin

        for x in range(x0_d + r_dash, x1_d - r_dash + 1, dash_len + gap_len):
            draw.line([x, y0_d, min(x + dash_len, x1_d - r_dash), y0_d], fill=bg_color + (255,), width=bw)
            draw.line([x, y1_d, min(x + dash_len, x1_d - r_dash), y1_d], fill=bg_color + (255,), width=bw)
        for y in range(y0_d + r_dash, y1_d - r_dash + 1, dash_len + gap_len):
            draw.line([x0_d, y, x0_d, min(y + dash_len, y1_d - r_dash)], fill=bg_color + (255,), width=bw)
            draw.line([x1_d, y, x1_d, min(y + dash_len, y1_d - r_dash)], fill=bg_color + (255,), width=bw)
        if r_dash > 2:
            draw.arc([x0_d, y0_d, x0_d + r_dash * 2, y0_d + r_dash * 2], 180, 270, fill=bg_color + (255,), width=bw)
            draw.arc([x1_d - r_dash * 2, y0_d, x1_d, y0_d + r_dash * 2], 270, 360, fill=bg_color + (255,), width=bw)
            draw.arc([x0_d, y1_d - r_dash * 2, x0_d + r_dash * 2, y1_d], 90, 180, fill=bg_color + (255,), width=bw)
            draw.arc([x1_d - r_dash * 2, y1_d - r_dash * 2, x1_d, y1_d], 0, 90, fill=bg_color + (255,), width=bw)

        inner_pad = max(sc(5), int(round(outer_pad * 0.2)))
        draw.rounded_rectangle(
            [outer_pad - inner_pad, outer_pad - inner_pad, outer_pad + qr_w + inner_pad, outer_pad + qr_h + inner_pad],
            radius=max(sc(4), int(round(corner_radius * 0.4))),
            fill=(255, 255, 255, 255),
        )

        sc_x = max(b_margin + sc(22), int(round(new_w * 0.16)))
        sc_y = b_margin
        lr = max(sc(4), int(round(sc(4.5))))
        draw.rectangle([sc_x - sc(13), sc_y - sc(8), sc_x + sc(13), sc_y + sc(8)], fill=tint_bg)
        sw = max(2, sc(2))
        draw.ellipse([sc_x - sc(6) - lr, sc_y - sc(4) - lr, sc_x - sc(6) + lr, sc_y - sc(4) + lr], outline=bg_color + (255,), width=sw)
        draw.ellipse([sc_x - sc(6) - lr, sc_y + sc(4) - lr, sc_x - sc(6) + lr, sc_y + sc(4) + lr], outline=bg_color + (255,), width=sw)
        draw.line([(sc_x - sc(2), sc_y - sc(2)), (sc_x + sc(10), sc_y + sc(4))], fill=bg_color + (255,), width=sw)
        draw.line([(sc_x - sc(2), sc_y + sc(2)), (sc_x + sc(10), sc_y - sc(4))], fill=bg_color + (255,), width=sw)

        new_img.paste(qr_img, (outer_pad, outer_pad), qr_img)
        return new_img
        
    elif layout_template == "hanging_sign":
        side_pad = max(sc(18), int(round(padding * 1.4)))
        top_drop = max(sc(48), int(round(padding * 2.4)))
        board_w = qr_w + side_pad * 2
        board_h = qr_h + side_pad * 2
        sh_pad = sc(10)
        new_w = board_w + sh_pad * 2
        new_h = top_drop + board_h + sh_pad
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        hook_x, hook_y = new_w // 2, sc(12)
        grom_lx = sh_pad + int(round(board_w * 0.18))
        grom_rx = sh_pad + int(round(board_w * 0.82))
        grom_y = top_drop + sc(10)

        cord_w = max(2, sc(3))
        draw.line([(hook_x, hook_y), (grom_lx, grom_y)], fill=(100, 116, 139, 255), width=cord_w)
        draw.line([(hook_x, hook_y), (grom_rx, grom_y)], fill=(100, 116, 139, 255), width=cord_w)
        pr = max(sc(4), sc(5.5))
        draw.ellipse([hook_x - pr, hook_y - pr, hook_x + pr, hook_y + pr], fill=(51, 65, 85, 255))
        gr = max(1, sc(2))
        draw.ellipse([hook_x - sc(1.5) - gr, hook_y - sc(1.5) - gr, hook_x - sc(1.5) + gr, hook_y - sc(1.5) + gr], fill=(203, 213, 225, 255))

        for i in range(5, 0, -1):
            alpha = int(round((0.04 * (6 - i) / 2.0) * 255))
            draw.rounded_rectangle([sh_pad - i, top_drop + sc(4) - i, sh_pad + board_w + i, top_drop + sc(4) + board_h + i], radius=corner_radius + i, fill=(15, 23, 42, alpha))

        draw.rounded_rectangle([sh_pad, top_drop, sh_pad + board_w, top_drop + board_h], radius=corner_radius, fill=bg_color + (255,))
        bw = max(sc(8), int(round(border_thickness * 0.9)))
        draw.rounded_rectangle([sh_pad + bw, top_drop + bw, sh_pad + board_w - bw, top_drop + board_h - bw], radius=max(0, corner_radius - bw), fill=(255, 255, 255, 255))

        er = max(sc(3.5), sc(4.5))
        for gx in (grom_lx, grom_rx):
            draw.ellipse([gx - er, grom_y - er, gx + er, grom_y + er], fill=(226, 232, 240, 255), outline=(71, 85, 105, 255), width=max(1, sc(1.5)))

        new_img.paste(qr_img, (sh_pad + side_pad, top_drop + side_pad), qr_img)
        return new_img
        
    elif layout_template == "monitor_screen":
        bezel_side = max(sc(14), int(round(padding * 0.85)))
        bezel_top = max(sc(18), padding)
        chin_h = max(sc(26), int(round(padding * 1.4)))
        neck_h = max(sc(26), int(round(padding * 1.3)))
        base_h = max(sc(10), int(round(padding * 0.55)))
        screen_pad = max(sc(10), int(round(padding * 0.65)))

        disp_w = qr_w + (bezel_side + screen_pad) * 2
        disp_h = qr_h + bezel_top + chin_h + screen_pad * 2
        new_w = disp_w
        new_h = disp_h + neck_h + base_h + sc(6)
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        sh_rx = int(round(disp_w * 0.24))
        sh_ry = max(3, sc(4))
        draw.ellipse([cx - sh_rx, new_h - sc(4) - sh_ry, cx + sh_rx, new_h - sc(4) + sh_ry], fill=(15, 23, 42, 36))

        neck_tw = max(sc(28), int(round(disp_w * 0.14)))
        neck_bw = max(sc(42), int(round(disp_w * 0.20)))
        draw.polygon([
            (cx - neck_tw // 2, disp_h - sc(2)),
            (cx + neck_tw // 2, disp_h - sc(2)),
            (cx + neck_bw // 2, disp_h + neck_h),
            (cx - neck_bw // 2, disp_h + neck_h),
        ], fill=_shade_rgb(bg_color, -26) + (255,))

        base_w = max(sc(100), int(round(disp_w * 0.44)))
        draw.rounded_rectangle([cx - base_w // 2, disp_h + neck_h - sc(2), cx + base_w // 2, disp_h + neck_h - sc(2) + base_h], radius=base_h // 2, fill=bg_color + (255,))

        disp_r = max(sc(12), corner_radius)
        draw.rounded_rectangle([0, 0, disp_w - 1, disp_h - 1], radius=disp_r, fill=bg_color + (255,))
        draw.rounded_rectangle([bezel_side, bezel_top, disp_w - 1 - bezel_side, disp_h - 1 - chin_h], radius=max(sc(4), disp_r - bezel_side), fill=(255, 255, 255, 255))

        cam_r = max(2, sc(3))
        draw.ellipse([cx - cam_r, bezel_top // 2 - cam_r, cx + cam_r, bezel_top // 2 + cam_r], fill=(15, 23, 42, 255))
        led_r = max(2, sc(3.5))
        draw.ellipse([cx - led_r, disp_h - chin_h // 2 - led_r, cx + led_r, disp_h - chin_h // 2 + led_r], fill=(255, 255, 255, 184))

        new_img.paste(qr_img, (bezel_side + screen_pad, bezel_top + screen_pad), qr_img)
        return new_img
        
    elif layout_template == "storefront_awning":
        win_pad = max(sc(18), padding)
        over_hang = sc(12)
        canopy_h = max(sc(44), int(round(padding * 2.2)))
        win_w = qr_w + win_pad * 2
        new_w = win_w + over_hang * 2
        scallop_r = max(sc(10), int(round(new_w / 14)))
        top_margin = sc(8)
        wall_y = top_margin + canopy_h
        sill_h = sc(10)
        new_h = wall_y + scallop_r + qr_h + win_pad * 2 + sill_h
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        win_x = over_hang
        win_h = scallop_r + qr_h + win_pad * 2
        draw.rectangle([win_x, wall_y, win_x + win_w, wall_y + win_h], fill=(255, 255, 255, 255), outline=bg_color + (255,), width=max(sc(4), int(round(border_thickness * 0.65))))
        draw.rounded_rectangle([win_x - sc(6), new_h - sill_h, win_x + win_w + sc(6), new_h - 1], radius=sc(3), fill=_shade_rgb(bg_color, -18) + (255,))
        draw.rectangle([win_x + sc(2), wall_y + int(scallop_r * 0.4), win_x + win_w - sc(2), wall_y + int(scallop_r * 0.4) + sc(12)], fill=(15, 23, 42, 30))

        num_stripes = 7
        top_inset = sc(10)
        top_span = new_w - 1 - top_inset * 2
        bot_span = new_w - 1
        for i in range(num_stripes):
            t0, t1 = i / float(num_stripes), (i + 1) / float(num_stripes)
            tx0, tx1 = top_inset + top_span * t0, top_inset + top_span * t1
            bx0, bx1 = bot_span * t0, bot_span * t1
            is_main = (i % 2 == 0)
            c_top = bg_color + (255,) if is_main else (248, 250, 252, 255)
            c_val = _shade_rgb(bg_color, -16) + (255,) if is_main else (226, 232, 240, 255)
            draw.polygon([(tx0, top_margin), (tx1, top_margin), (bx1, wall_y), (bx0, wall_y)], fill=c_top)
            flap_h = int(round(scallop_r * 0.85))
            draw.rectangle([bx0, wall_y, bx1, wall_y + int(flap_h * 0.4)], fill=c_val)
            flap_r = (bx1 - bx0) / 2.0
            cx_f = (bx0 + bx1) / 2.0
            cy_f = wall_y + flap_h * 0.35
            draw.pieslice([cx_f - flap_r, cy_f - flap_r, cx_f + flap_r, cy_f + flap_r], start=0, end=180, fill=c_val)

        draw.polygon([(top_inset, top_margin), (new_w - 1 - top_inset, top_margin), (new_w - 1, wall_y), (0, wall_y)], outline=_shade_rgb(bg_color, -30) + (255,), width=max(2, sc(1.8)))
        new_img.paste(qr_img, (win_x + win_pad, wall_y + scallop_r + int(round(win_pad * 0.85))), qr_img)
        return new_img

    elif layout_template == "modern_polaroid":
        sh_m = sc(12)
        side_pad = max(sc(16), padding)
        chin_h = max(sc(46), int(round(padding * 2.6)))
        card_w = qr_w + side_pad * 2
        card_h = qr_h + side_pad + chin_h
        new_w = card_w + sh_m * 2
        new_h = card_h + sh_m * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        for i in range(6, 0, -1):
            alpha = int(round((0.045 * (7 - i) / 3.0) * 255))
            draw.rounded_rectangle([sh_m - int(i * 0.6), sh_m + sc(4) - int(i * 0.3), sh_m + card_w + int(i * 0.6), sh_m + sc(4) + card_h + int(i * 0.6)], radius=corner_radius + i, fill=(15, 23, 42, alpha))

        draw.rounded_rectangle([sh_m, sh_m, sh_m + card_w, sh_m + card_h], radius=corner_radius, fill=(255, 255, 255, 255), outline=(226, 232, 240, 255), width=max(1, sc(1.2)))
        well_pad = sc(4)
        draw.rounded_rectangle(
            [sh_m + side_pad - well_pad, sh_m + side_pad - well_pad, sh_m + side_pad + qr_w + well_pad, sh_m + side_pad + qr_h + well_pad],
            radius=max(sc(4), int(round(corner_radius * 0.35))),
            outline=bg_color + (255,),
            width=max(2, sc(2.5)),
        )

        chin_y = sh_m + side_pad + qr_h + chin_h // 2
        bar_w = min(sc(44), int(round(qr_w * 0.2)))
        dot_r = max(2, sc(3))
        dx_c = new_w // 2 - bar_w // 2 - sc(8)
        draw.ellipse([dx_c - dot_r, chin_y - dot_r, dx_c + dot_r, chin_y + dot_r], fill=bg_color + (255,))
        draw.rounded_rectangle([new_w // 2 - bar_w // 2 + sc(2), chin_y - sc(1.5), new_w // 2 + bar_w // 2 + sc(2), chin_y + sc(1.5)], radius=sc(1.5), fill=bg_color + (102,))

        new_img.paste(qr_img, (sh_m + side_pad, sh_m + side_pad), qr_img)
        return new_img


    elif layout_template == "minimal_border":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(padding//2, padding//2), (new_w - padding//2, new_h - padding//2)], outline=bg_color, width=max(1, border_thickness//4))
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "museum_mat":
        p = padding * 3
        new_w, new_h = qr_w + p*2, qr_h + p*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 255))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(p - 5, p - 5), (new_w - p + 5, new_h - p + 5)], outline=bg_color, width=1)
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img
    elif layout_template == "neon_glow_frame":
        new_w, new_h = qr_w + padding*3, qr_h + padding*3
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        for i in range(10):
            alpha = int(255 * (1 - i/10.0) * 0.2)
            draw.rounded_rectangle([(padding*1.5 - i, padding*1.5 - i), (new_w - padding*1.5 + i, new_h - padding*1.5 + i)], radius=corner_radius, outline=bg_color + (alpha,), width=2)
        new_img.paste(qr_img, (int(padding*1.5), int(padding*1.5)), qr_img)
        return new_img
    elif layout_template == "glassmorphism_frame":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), bg_color)
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(padding//2, padding//2), (new_w - padding//2, new_h - padding//2)], radius=corner_radius, fill=(255,255,255,180))
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "wireframe":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 255))
        draw = ImageDraw.Draw(new_img)
        step = 20
        for x in range(0, new_w, step):
            draw.line([(x, 0), (x, new_h)], fill=(bg_color[0], bg_color[1], bg_color[2], 50), width=1)
        for y in range(0, new_h, step):
            draw.line([(0, y), (new_w, y)], fill=(bg_color[0], bg_color[1], bg_color[2], 50), width=1)
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "floating_shadow":
        new_w, new_h = qr_w + padding*3, qr_h + padding*3
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        shadow_offset = padding // 2
        for i in range(10):
            alpha = int(100 * (1 - i/10.0))
            draw.rounded_rectangle([(padding + shadow_offset - i, padding + shadow_offset - i), (new_w - padding*2 + shadow_offset + i, new_h - padding*2 + shadow_offset + i)], radius=corner_radius, outline=(0,0,0,alpha), width=2)
        draw.rounded_rectangle([(padding, padding), (new_w - padding*2, new_h - padding*2)], radius=corner_radius, fill=(255,255,255,255))
        new_img.paste(qr_img, (int(padding*1.5), int(padding*1.5)), qr_img)
        return new_img
    elif layout_template == "minimal_rounded":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius * 2, fill=(255,255,255,255))
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "sharp_minimal":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(0, 0), (new_w, new_h)], fill=(255,255,255,255), outline=bg_color, width=1)
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "polaroid_minimal":
        new_w, new_h = qr_w + padding*2, qr_h + padding*4
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 255))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(padding//2, padding//2), (new_w - padding//2, qr_h + int(padding*1.5))], outline=bg_color, width=1)
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
    elif layout_template == "cut_corners":
        new_w, new_h = qr_w + padding*2, qr_h + padding*2
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        c = corner_radius
        pts = [(c, 0), (new_w - c, 0), (new_w, c), (new_w, new_h - c), (new_w - c, new_h), (c, new_h), (0, new_h - c), (0, c)]
        draw.polygon(pts, fill=(255,255,255,255), outline=bg_color, width=2)
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img

    elif layout_template == "pizza_box":
        new_w, new_h = qr_w + padding*4, qr_h + padding*4
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        box_c = (222, 184, 135, 255)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=10, fill=box_c)
        draw.line([(padding, padding), (new_w-padding, padding)], fill=(200, 160, 110, 255), width=2)
        draw.line([(padding, new_h-padding), (new_w-padding, new_h-padding)], fill=(200, 160, 110, 255), width=2)
        draw.line([(padding, padding), (padding, new_h-padding)], fill=(200, 160, 110, 255), width=2)
        draw.line([(new_w-padding, padding), (new_w-padding, new_h-padding)], fill=(200, 160, 110, 255), width=2)
        new_img.paste(qr_img, (padding*2, padding*2), qr_img)
        return new_img

    elif layout_template == "takeout_box":
        new_w, new_h = qr_w + padding*4, qr_h + padding*6
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        pts = [(padding, padding*2), (new_w-padding, padding*2), (new_w-padding*1.5, new_h), (padding*1.5, new_h)]
        draw.polygon(pts, fill=(250, 250, 250, 255))
        draw.polygon([(padding, padding*2), (new_w//2, padding*1.5), (new_w-padding, padding*2)], fill=(240, 240, 240, 255))
        draw.arc([(padding//2, padding), (new_w-padding//2, padding*3)], start=180, end=0, fill=(150, 150, 150, 255), width=3)
        draw.line([(new_w//2 - padding, new_h - padding), (new_w//2 + padding, new_h - padding)], fill=(220, 50, 50, 255), width=4)
        new_img.paste(qr_img, (padding*2, padding*2 + padding//2), qr_img)
        return new_img

    elif layout_template == "boba_cup":
        new_w, new_h = qr_w + padding*4, qr_h + padding*8
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        pts = [(padding, padding*2), (new_w-padding, padding*2), (new_w-padding*1.2, new_h-padding), (padding*1.2, new_h-padding)]
        draw.polygon(pts, fill=(255, 255, 255, 200), outline=(200, 200, 200, 255), width=2)
        draw.ellipse([(padding*1.2, new_h-padding*1.5), (new_w-padding*1.2, new_h-padding//2)], fill=(255, 255, 255, 200))
        draw.rounded_rectangle([(padding*0.8, padding*1.5), (new_w-padding*0.8, padding*2+5)], radius=5, fill=(240, 240, 240, 255))
        draw.line([(new_w//2, padding*2), (new_w//2+padding, padding//2)], fill=(50, 150, 255, 255), width=15)
        import random
        random.seed(42)
        for _ in range(12):
            bx = random.randint(int(padding*1.5), int(new_w-padding*1.5))
            by = random.randint(int(new_h-padding*2.5), int(new_h-padding*1.2))
            draw.ellipse([(bx-6, by-6), (bx+6, by+6)], fill=(40, 20, 10, 255))
        new_img.paste(qr_img, (padding*2, padding*3), qr_img)
        return new_img

    elif layout_template == "wine_label":
        new_w, new_h = qr_w + padding*3, qr_h + padding*6
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(0, 0), (new_w, new_h)], fill=(250, 245, 235, 255))
        gold = (212, 175, 55, 255)
        draw.rectangle([(padding//2, padding//2), (new_w-padding//2, new_h-padding//2)], outline=gold, width=3)
        draw.rectangle([(padding//2+4, padding//2+4), (new_w-padding//2-4, new_h-padding//2-4)], outline=gold, width=1)
        new_img.paste(qr_img, (int(padding*1.5), int(padding*2.5)), qr_img)
        return new_img

    elif layout_template == "beer_coaster":
        new_w, new_h = qr_w + padding*5, qr_h + padding*5
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.ellipse([(4, 4), (new_w, new_h)], fill=(0, 0, 0, 50))
        draw.ellipse([(0, 0), (new_w-4, new_h-4)], fill=(222, 190, 145, 255))
        draw.ellipse([(padding, padding), (new_w-padding-4, new_h-padding-4)], outline=(190, 160, 120, 255), width=3)
        new_img.paste(qr_img, (int(padding*2.5)-2, int(padding*2.5)-2), qr_img)
        return new_img

    elif layout_template == "wooden_peel":
        new_w, new_h = qr_w + padding*6, qr_h + padding*10
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        wood = (180, 130, 80, 255)
        draw.rounded_rectangle([(new_w//2 - padding, new_h - padding*4), (new_w//2 + padding, new_h)], radius=padding//2, fill=wood)
        draw.ellipse([(0, 0), (new_w, new_w)], fill=wood)
        new_img.paste(qr_img, (padding*3, padding*3), qr_img)
        return new_img

    elif layout_template == "ramen_bowl":
        top_h = sc(75)    # Steam wisps & chopsticks
        bowl_h = sc(125)  # Donburi ceramic bowl depth
        new_w = qr_w + padding * 4
        new_h = top_h + qr_h + bowl_h + padding * 2
        
        qr_x = (new_w - qr_w) // 2
        qr_y = padding + top_h
        center_x = new_w // 2
        
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Steam wisps floating above QR
        steam_color = (210, 160, 100, 130)
        for sx_offset in [-sc(60), 0, sc(60)]:
            cx = center_x + sx_offset
            pts = []
            for t in range(0, sc(50), 2):
                wave_x = cx + int(math.sin((t / max(1, sc(50))) * math.pi * 2.5) * sc(8))
                wave_y = qr_y - sc(10) - t
                pts.append((wave_x, wave_y))
            if len(pts) > 1:
                draw.line(pts, fill=steam_color, width=max(1, sc(3)), joint="curve")
                
        # 2. Chopsticks resting across the top of the bowl
        chop_y = qr_y - sc(32)
        c1_start = (qr_x + sc(35), chop_y - sc(8))
        c1_end = (qr_x + qr_w + sc(20), chop_y + sc(12))
        c2_start = (qr_x + sc(50), chop_y - sc(16))
        c2_end = (qr_x + qr_w + sc(25), chop_y + sc(4))
        
        draw.line([c1_start, c1_end], fill="#b8860b", width=max(2, sc(5)))
        draw.line([c2_start, c2_end], fill="#c89650", width=max(2, sc(5)))
        draw.line([c1_start, (c1_start[0] + sc(35), c1_start[1] + sc(5))], fill="#8b0000", width=max(2, sc(5)))
        draw.line([c2_start, (c2_start[0] + sc(35), c2_start[1] + sc(5))], fill="#8b0000", width=max(2, sc(5)))
        draw.line([(c1_start[0] + sc(35), c1_start[1] + sc(5)), (c1_start[0] + sc(38), c1_start[1] + sc(6))], fill="#ffd700", width=max(2, sc(5)))
        draw.line([(c2_start[0] + sc(35), c2_start[1] + sc(5)), (c2_start[0] + sc(38), c2_start[1] + sc(6))], fill="#ffd700", width=max(2, sc(5)))
        
        # 3. Paste QR Code
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # 4. Ceramic Ramen Bowl at the bottom
        bowl_x1 = qr_x - sc(15)
        bowl_x2 = qr_x + qr_w + sc(15)
        bowl_w = bowl_x2 - bowl_x1
        rim_y = qr_y + qr_h - sc(25)
        rim_h = sc(32)
        foot_y = new_h - padding - sc(10)
        foot_w = int(bowl_w * 0.45)
        
        # Shadow under foot
        draw.ellipse([center_x - foot_w // 2 - sc(15), foot_y - sc(4), center_x + foot_w // 2 + sc(15), foot_y + sc(14)], fill=(0, 0, 0, 60))
        
        # Bowl body curved polygon
        bowl_pts = [(bowl_x1, rim_y + rim_h // 2)]
        steps = 15
        for s in range(steps + 1):
            t = s / steps
            bx = int((1 - t)**2 * bowl_x1 + 2 * (1 - t) * t * (bowl_x1 + sc(20)) + t**2 * (center_x - foot_w // 2))
            by = int((1 - t)**2 * (rim_y + rim_h // 2) + 2 * (1 - t) * t * (foot_y - sc(10)) + t**2 * foot_y)
            bowl_pts.append((bx, by))
        bowl_pts.append((center_x + foot_w // 2, foot_y))
        for s in range(steps, -1, -1):
            t = s / steps
            bx = int((1 - t)**2 * bowl_x2 + 2 * (1 - t) * t * (bowl_x2 - sc(20)) + t**2 * (center_x + foot_w // 2))
            by = int((1 - t)**2 * (rim_y + rim_h // 2) + 2 * (1 - t) * t * (foot_y - sc(10)) + t**2 * foot_y)
            bowl_pts.append((bx, by))
            
        draw.polygon(bowl_pts, fill="#1c1c22")
        
        # Foot ring
        foot_h = sc(12)
        draw.rectangle([center_x - foot_w // 2, foot_y - foot_h // 2, center_x + foot_w // 2, foot_y + foot_h // 2], fill="#141418", outline="#2a2a32", width=max(1, sc(1)))
        
        # Ceramic glaze highlight
        highlight_pts = []
        for s in range(steps + 1):
            t = s / steps
            hx = int((1 - t)**2 * (bowl_x1 + sc(16)) + 2 * (1 - t) * t * (bowl_x1 + sc(35)) + t**2 * (center_x - foot_w // 2 + sc(15)))
            hy = int((1 - t)**2 * (rim_y + rim_h // 2 + sc(5)) + 2 * (1 - t) * t * (foot_y - sc(15)) + t**2 * (foot_y - sc(5)))
            highlight_pts.append((hx, hy))
        if len(highlight_pts) > 1:
            draw.line(highlight_pts, fill=(255, 255, 255, 30), width=max(2, sc(5)))
            
        # Broth inside bowl rim
        draw.ellipse([bowl_x1 + sc(6), rim_y, bowl_x2 - sc(6), rim_y + rim_h], fill="#d9822b", outline="#e6a756", width=max(1, sc(2)))
        draw.ellipse([center_x - sc(40), rim_y + sc(6), center_x - sc(30), rim_y + sc(12)], fill="#f1c40f")
        draw.ellipse([center_x + sc(20), rim_y + sc(8), center_x + sc(32), rim_y + sc(15)], fill="#f1c40f")
        
        # Wavy noodles
        noodle_col = "#f5d77f"
        for ny_off in [sc(8), sc(14)]:
            n_pts = []
            for x in range(bowl_x1 + sc(45), bowl_x2 - sc(45), sc(6)):
                y = rim_y + ny_off + int(math.sin(x / sc(12)) * sc(3))
                n_pts.append((x, y))
            if len(n_pts) > 1:
                draw.line(n_pts, fill=noodle_col, width=max(1, sc(2)))
                
        # Nori seaweed sheet
        nori_pts = [
            (bowl_x2 - sc(55), rim_y - sc(22)),
            (bowl_x2 - sc(25), rim_y - sc(32)),
            (bowl_x2 - sc(15), rim_y + sc(10)),
            (bowl_x2 - sc(45), rim_y + sc(18)),
        ]
        draw.polygon(nori_pts, fill="#1e272e", outline="#2f3640")
        
        # Narutomaki 🍥
        naruto_cx = bowl_x1 + sc(48)
        naruto_cy = rim_y + sc(8)
        naruto_r = sc(16)
        draw.ellipse([naruto_cx - naruto_r, naruto_cy - naruto_r, naruto_cx + naruto_r, naruto_cy + naruto_r], fill="#ffffff", outline="#f5f6fa", width=max(1, sc(1)))
        spiral_pts = []
        for deg in range(0, 540, 15):
            rad = math.radians(deg)
            r_dist = (deg / 540.0) * (naruto_r - sc(4))
            sx = naruto_cx + int(math.cos(rad) * r_dist)
            sy = naruto_cy + int(math.sin(rad) * r_dist)
            spiral_pts.append((sx, sy))
        if len(spiral_pts) > 1:
            draw.line(spiral_pts, fill="#e84393", width=max(1, sc(3)), joint="curve")
            
        # Traditional rim decorative band
        draw.ellipse([bowl_x1, rim_y - sc(2), bowl_x2, rim_y + rim_h], outline="#c0392b", width=max(2, sc(5)))
        draw.ellipse([bowl_x1 + sc(3), rim_y + sc(1), bowl_x2 - sc(3), rim_y + rim_h - sc(3)], outline="#e6a756", width=max(1, sc(2)))
        
        return new_img

    elif layout_template == "gold_foil_menu":
        new_w, new_h = qr_w + padding*4, qr_h + padding*4
        new_img = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(0, 0), (new_w, new_h)], fill=(20, 20, 20, 255))
        gold = (212, 175, 55, 255)
        draw.rectangle([(padding, padding), (new_w-padding, new_h-padding)], outline=gold, width=2)
        cr = 6
        draw.ellipse([(padding-cr, padding-cr), (padding+cr, padding+cr)], fill=gold)
        draw.ellipse([(new_w-padding-cr, padding-cr), (new_w-padding+cr, padding+cr)], fill=gold)
        draw.ellipse([(padding-cr, new_h-padding-cr), (padding+cr, new_h-padding+cr)], fill=gold)
        draw.ellipse([(new_w-padding-cr, new_h-padding-cr), (new_w-padding+cr, new_h-padding+cr)], fill=gold)
        new_img.paste(qr_img, (padding*2, padding*2), qr_img)
        return new_img

    elif layout_template == "cellular_automata_frame":
        import numpy as np

        cell_size = max(sc(9), int(round(padding * 0.45)))
        border_cells = 3
        band = cell_size * border_cells
        inner_gap = max(sc(6), int(round(padding * 0.35)))
        p = band + inner_gap
        cols = math.ceil((qr_w + p * 2) / float(cell_size))
        rows = math.ceil((qr_h + p * 2) / float(cell_size))
        new_w = cols * cell_size
        new_h = rows * cell_size
        ox = (new_w - qr_w) // 2
        oy = (new_h - qr_h) // 2

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=min(sc(10), corner_radius), fill=(255, 255, 255, 255))

        half_c = math.ceil(cols / 2.0)
        half_r = math.ceil(rows / 2.0)
        grid = np.zeros((rows, cols), dtype=np.uint8)
        seed = 1337
        for r in range(half_r):
            for c in range(half_c):
                seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
                rnd = seed / 4294967296.0
                in_border = (r < border_cells or c < border_cells)
                val = 1 if (in_border and rnd > 0.38) else 0
                grid[r, c] = val
                grid[r, cols - 1 - c] = val
                grid[rows - 1 - r, c] = val
                grid[rows - 1 - r, cols - 1 - c] = val

        for _ in range(2):
            neighbors = sum(
                np.roll(np.roll(grid, dr, 0), dc, 1)
                for dr in (-1, 0, 1)
                for dc in (-1, 0, 1)
                if (dr != 0 or dc != 0)
            )
            grid = ((neighbors == 3) | ((grid == 1) & ((neighbors == 2) | (neighbors == 4)))).astype(np.uint8)

        tint_col = _mix_rgb((255, 255, 255), bg_color, 0.30) + (255,)
        gap = max(1, int(round(cell_size * 0.14)))
        draw_s = cell_size - gap
        cell_r = max(1, int(round(draw_s * 0.25)))

        for r in range(rows):
            for c in range(cols):
                if border_cells <= r < rows - border_cells and border_cells <= c < cols - border_cells:
                    continue
                if grid[r, c] == 1:
                    col = bg_color + (255,)
                elif (r + c) % 2 == 0:
                    col = tint_col
                else:
                    continue
                cx0 = c * cell_size + gap // 2
                cy0 = r * cell_size + gap // 2
                draw.rounded_rectangle([cx0, cy0, cx0 + draw_s, cy0 + draw_s], radius=cell_r, fill=col)

        card_off = band
        draw.rounded_rectangle(
            [card_off, card_off, new_w - 1 - card_off, new_h - 1 - card_off],
            radius=max(sc(4), int(round(corner_radius * 0.4))),
            fill=(255, 255, 255, 255),
            outline=bg_color + (255,),
            width=max(2, sc(2.2)),
        )
        new_img.paste(qr_img, (ox, oy), qr_img)
        return new_img

    elif layout_template == "sdf_metaball_frame":
        import numpy as np

        p = max(int(round(padding * 2.8)), sc(52))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2

        sdf_scale = min(1.0, 640.0 / float(max(new_w, new_h)))
        sw = max(64, int(round(new_w * sdf_scale)))
        sh = max(64, int(round(new_h * sdf_scale)))
        y_g, x_g = np.ogrid[0:sh, 0:sw]
        x = x_g / sdf_scale
        y = y_g / sdf_scale

        cx, cy = new_w / 2.0, new_h / 2.0
        box_w = qr_w / 2.0 + max(sc(10), padding * 0.65)
        box_h = qr_h / 2.0 + max(sc(10), padding * 0.65)
        r_circle = max(sc(18), padding * 1.1)
        thick = max(sc(5), (border_thickness or 10) * 0.9)
        k_val = max(16.0, float(sc(22)))

        dx = np.abs(x - cx) - box_w
        dy = np.abs(y - cy) - box_h
        dist_box = np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dy, 0) ** 2) + np.minimum(np.maximum(dx, dy), 0)

        c1 = np.sqrt((x - (cx - box_w)) ** 2 + (y - (cy - box_h)) ** 2) - r_circle
        c2 = np.sqrt((x - (cx + box_w)) ** 2 + (y - (cy - box_h)) ** 2) - r_circle
        c3 = np.sqrt((x - (cx - box_w)) ** 2 + (y - (cy + box_h)) ** 2) - r_circle
        c4 = np.sqrt((x - (cx + box_w)) ** 2 + (y - (cy + box_h)) ** 2) - r_circle

        def smin(a, b):
            h = np.maximum(k_val - np.abs(a - b), 0.0) / k_val
            return np.minimum(a, b) - h * h * k_val * 0.25

        d = smin(smin(smin(smin(dist_box, c1), c2), c3), c4)
        aa = 1.5 / sdf_scale
        stroke_edge = np.abs(d) - thick / 2.0
        stroke_cov = np.clip((aa - stroke_edge) / (2.0 * aa), 0.0, 1.0)
        fill_cov = np.clip(-d / aa, 0.0, 1.0)

        rgba = np.zeros((sh, sw, 4), dtype=np.uint8)
        inside_mask = fill_cov > 0
        rgba[inside_mask, 0] = 255
        rgba[inside_mask, 1] = 255
        rgba[inside_mask, 2] = 255
        rgba[inside_mask, 3] = (fill_cov[inside_mask] * 255).astype(np.uint8)

        s_mask = stroke_cov > 0
        a_s = stroke_cov[s_mask]
        a_b = rgba[s_mask, 3] / 255.0
        out_a = a_s + a_b * (1.0 - a_s)
        safe_out = np.where(out_a > 1e-6, out_a, 1.0)
        rgba[s_mask, 0] = ((bg_color[0] * a_s + rgba[s_mask, 0] * a_b * (1.0 - a_s)) / safe_out).astype(np.uint8)
        rgba[s_mask, 1] = ((bg_color[1] * a_s + rgba[s_mask, 1] * a_b * (1.0 - a_s)) / safe_out).astype(np.uint8)
        rgba[s_mask, 2] = ((bg_color[2] * a_s + rgba[s_mask, 2] * a_b * (1.0 - a_s)) / safe_out).astype(np.uint8)
        rgba[s_mask, 3] = (out_a * 255).astype(np.uint8)

        new_img = Image.fromarray(rgba, mode="RGBA")
        if (sw, sh) != (new_w, new_h):
            new_img = new_img.resize((new_w, new_h), Image.Resampling.BILINEAR)
        draw = ImageDraw.Draw(new_img)

        drop_r = max(sc(4), int(round(thick * 0.55)))
        drop_off = int(round(r_circle * 1.42))
        for dx_s, dy_s in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            dcx = cx + dx_s * (box_w + drop_off)
            dcy = cy + dy_s * (box_h + drop_off)
            draw.ellipse([dcx - drop_r, dcy - drop_r, dcx + drop_r, dcy + drop_r], fill=bg_color + (255,))

        inner_pad = max(sc(8), int(round(padding * 0.45)))
        draw.rounded_rectangle(
            [p - inner_pad, p - inner_pad, p + qr_w + inner_pad, p + qr_h + inner_pad],
            radius=max(sc(8), corner_radius),
            fill=(255, 255, 255, 255),
        )
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "modern_arch":
        side_pad = max(sc(24), int(round(padding * 1.5)))
        bot_pad = max(sc(22), int(round(padding * 1.3)))
        new_w = qr_w + side_pad * 2
        arch_radius = new_w // 2
        tympanum_extra = max(sc(20), int(round(arch_radius * 0.22)))
        qr_y = arch_radius + tympanum_extra - int(round(side_pad * 0.35))
        new_h = qr_y + qr_h + bot_pad

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        bw = max(sc(4), int(round(border_thickness * 0.7)))

        draw.pieslice([0, 0, new_w - 1, new_w - 1], start=180, end=360, fill=(255, 255, 255, 255))
        draw.rectangle([0, arch_radius, new_w - 1, new_h - 1], fill=(255, 255, 255, 255))

        inset = bw + sc(6)
        tint_col = _mix_rgb((255, 255, 255), bg_color, 0.08) + (255,)
        draw.pieslice([inset, inset, new_w - 1 - inset, new_w - 1 - inset], start=180, end=360, fill=tint_col)
        draw.rectangle([inset, arch_radius, new_w - 1 - inset, new_h - 1 - inset], fill=tint_col)

        sun_cx = arch_radius
        sun_cy = int(round(arch_radius * 0.56))
        sun_r = max(sc(10), int(round(arch_radius * 0.14)))
        sun_col = bg_color + (140,)
        sw_s = max(2, sc(2))
        draw.arc([sun_cx - sun_r, sun_cy - sun_r, sun_cx + sun_r, sun_cy + sun_r], start=180, end=360, fill=sun_col, width=sw_s)
        draw.line([(sun_cx - int(sun_r * 1.6), sun_cy), (sun_cx + int(sun_r * 1.6), sun_cy)], fill=sun_col, width=sw_s)
        for k in range(5):
            a = math.pi + (k * math.pi) / 4.0
            draw.line([
                (sun_cx + (sun_r + sc(4)) * math.cos(a), sun_cy + (sun_r + sc(4)) * math.sin(a)),
                (sun_cx + (sun_r + sc(12)) * math.cos(a), sun_cy + (sun_r + sc(12)) * math.sin(a)),
            ], fill=sun_col, width=sw_s)

        draw.arc([0, 0, new_w - 1, new_w - 1], start=180, end=360, fill=bg_color + (255,), width=bw)
        hb = bw // 2
        draw.line([(hb, arch_radius), (hb, new_h - 1 - hb), (new_w - 1 - hb, new_h - 1 - hb), (new_w - 1 - hb, arch_radius)], fill=bg_color + (255,), width=bw)

        card_pad = max(sc(6), int(round(side_pad * 0.25)))
        draw.rounded_rectangle(
            [side_pad - card_pad, qr_y - card_pad, side_pad + qr_w + card_pad, qr_y + qr_h + card_pad],
            radius=sc(8),
            fill=(255, 255, 255, 255),
            outline=bg_color + (76,),
            width=max(1, sc(1.5)),
        )
        new_img.paste(qr_img, (side_pad, qr_y), qr_img)
        return new_img

    elif layout_template == "chamfered_monolith":
        p = max(int(round(padding * 1.8)), sc(32))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        ch = max(sc(18), int(round(p * 0.85)))
        def _chamfer_pts(ins):
            c = max(4, ch - int(round(ins * 0.5)))
            return [
                (ins + c, ins),
                (new_w - 1 - ins, ins),
                (new_w - 1 - ins, new_h - 1 - ins - c),
                (new_w - 1 - ins - c, new_h - 1 - ins),
                (ins, new_h - 1 - ins),
                (ins, ins + c),
            ]

        draw.polygon(_chamfer_pts(0), fill=bg_color + (255,))
        bw = max(sc(6), int(round(border_thickness * 0.85)))
        draw.polygon(_chamfer_pts(bw), fill=_mix_rgb((255, 255, 255), bg_color, 0.08) + (255,))

        step_off = bw + sc(5)
        sp_pts = _chamfer_pts(step_off)
        draw.line(sp_pts + [sp_pts[0]], fill=bg_color + (115,), width=max(1, sc(1.5)))

        riv_r = max(2, sc(3))
        for rx, ry in [(new_w - bw - sc(10), bw + sc(10)), (bw + sc(10), new_h - bw - sc(10))]:
            draw.ellipse([rx - riv_r, ry - riv_r, rx + riv_r, ry + riv_r], fill=bg_color + (255,))

        q_pad = max(sc(6), int(round(p * 0.22)))
        draw.rectangle([p - q_pad, p - q_pad, p + qr_w + q_pad, p + qr_h + q_pad], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "aperture_orbit":
        diag = math.hypot(qr_w, qr_h)
        clearance = max(sc(10), int(round(padding * 0.5)))
        r_inner = diag / 2.0 + clearance
        bw = max(sc(4), int(round(border_thickness * 0.65)))
        r_orbit = r_inner + bw / 2.0 + sc(4)
        r_tick_out = r_orbit + bw / 2.0 + sc(12)
        size = int(math.ceil((r_tick_out + sc(6)) * 2.0))
        norm_size = size if size % 2 == 0 else size + 1

        new_img = Image.new("RGBA", (norm_size, norm_size), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        cx = cy = norm_size / 2.0

        r_halo = r_tick_out + sc(2)
        draw.ellipse([cx - r_halo, cy - r_halo, cx + r_halo, cy + r_halo], fill=(255, 255, 255, 255))
        r_in_line = r_inner - sc(1)
        draw.ellipse([cx - r_in_line, cy - r_in_line, cx + r_in_line, cy + r_in_line], outline=bg_color + (72,), width=max(1, sc(1.5)))

        gap_deg = 18
        r_arc_out = r_orbit + bw / 2.0
        cap_r = bw / 2.0
        node_r = max(2.5, bw * 0.45)
        for start_deg in (0, 90, 180, 270):
            a0_deg = start_deg + gap_deg
            a1_deg = start_deg + 90 - gap_deg
            draw.arc([cx - r_arc_out, cy - r_arc_out, cx + r_arc_out, cy + r_arc_out], start=a0_deg, end=a1_deg, fill=bg_color + (255,), width=bw)
            for deg in (a0_deg, a1_deg):
                rad = math.radians(deg)
                px, py = cx + r_orbit * math.cos(rad), cy + r_orbit * math.sin(rad)
                draw.ellipse([px - cap_r, py - cap_r, px + cap_r, py + cap_r], fill=bg_color + (255,))
            mid_rad = math.radians(start_deg + 90)
            nx, ny = cx + r_orbit * math.cos(mid_rad), cy + r_orbit * math.sin(mid_rad)
            draw.ellipse([nx - node_r, ny - node_r, nx + node_r, ny + node_r], fill=bg_color + (255,))

        r_tick_in = r_orbit + bw / 2.0 + sc(5)
        for i in range(24):
            a = (i * math.pi * 2.0) / 24.0
            is_major = (i % 6 == 0)
            r_end = r_tick_out if is_major else r_tick_in + (r_tick_out - r_tick_in) * 0.55
            col = bg_color + ((216 if is_major else 90),)
            lw = max(1, sc(2.2 if is_major else 1.3))
            draw.line([(cx + r_tick_in * math.cos(a), cy + r_tick_in * math.sin(a)), (cx + r_end * math.cos(a), cy + r_end * math.sin(a))], fill=col, width=lw)

        new_img.paste(qr_img, ((norm_size - qr_w) // 2, (norm_size - qr_h) // 2), qr_img)
        return new_img

    elif layout_template == "single_droplet_plaque":
        p = max(int(round(padding * 1.75)), sc(30))
        sh_off = sc(7)
        card_w = qr_w + p * 2
        card_h = qr_h + p * 2
        new_w = card_w + sh_off
        new_h = card_h + sh_off
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        r = max(sc(28), int(round(p * 1.15)))
        def _droplet_poly(ox, oy, w, h, rad):
            rr = min(rad, min(w, h) // 2 - 2)
            pts = [(ox + rr, oy), (ox + w, oy), (ox + w, oy + h - rr)]
            for deg in range(0, 91, 6):
                a = math.radians(deg)
                pts.append((ox + w - rr + rr * math.cos(a), oy + h - rr + rr * math.sin(a)))
            for deg in range(90, 181, 6):
                a = math.radians(deg)
                pts.append((ox + rr + rr * math.cos(a), oy + h - rr + rr * math.sin(a)))
            for deg in range(180, 271, 6):
                a = math.radians(deg)
                pts.append((ox + rr + rr * math.cos(a), oy + rr + rr * math.sin(a)))
            return pts

        draw.polygon(_droplet_poly(sh_off, sh_off, card_w - 1, card_h - 1, r), fill=_mix_rgb((255, 255, 255), bg_color, 0.25) + (255,))
        bw = max(sc(4), int(round(border_thickness * 0.6)))
        main_pts = _droplet_poly(0, 0, card_w - 1, card_h - 1, r)
        draw.polygon(main_pts, fill=(255, 255, 255, 255))
        b_pts = _droplet_poly(bw // 2, bw // 2, card_w - 1 - bw, card_h - 1 - bw, max(4, r - bw // 2))
        draw.line(b_pts + [b_pts[0]], fill=bg_color + (255,), width=bw, joint="curve")

        ins = bw + sc(5)
        i_pts = _droplet_poly(ins, ins, card_w - 1 - ins * 2, card_h - 1 - ins * 2, max(4, r - ins))
        draw.line(i_pts + [i_pts[0]], fill=bg_color + (76,), width=max(1, sc(1.4)), joint="curve")

        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "floating_gallery_canvas":
        sh_m = max(sc(16), int(round(padding * 0.8)))
        molding = max(sc(10), int(round(border_thickness * 0.9)))
        mat_pad = max(sc(22), int(round(padding * 1.25)))
        card_w = qr_w + (molding + mat_pad) * 2
        card_h = qr_h + (molding + mat_pad) * 2
        new_w = card_w + sh_m * 2
        new_h = card_h + sh_m * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        fx, fy = sh_m, sh_m - sc(2)
        for i in range(8, 0, -1):
            alpha = int(round((0.038 * (9 - i) / 3.0) * 255))
            draw.rounded_rectangle([fx - int(i * 0.6), fy + sc(6) - int(i * 0.2), fx + card_w + int(i * 0.6), fy + sc(6) + card_h + int(i * 0.6)], radius=sc(4) + i, fill=(15, 23, 42, alpha))

        draw.rounded_rectangle([fx, fy, fx + card_w, fy + card_h], radius=sc(3), fill=bg_color + (255,))
        m_col = _shade_rgb(bg_color, -28) + (255,)
        mw_l = max(1, sc(1.5))
        draw.line([(fx, fy), (fx + molding, fy + molding)], fill=m_col, width=mw_l)
        draw.line([(fx + card_w, fy), (fx + card_w - molding, fy + molding)], fill=m_col, width=mw_l)
        draw.line([(fx, fy + card_h), (fx + molding, fy + card_h - molding)], fill=m_col, width=mw_l)
        draw.line([(fx + card_w, fy + card_h), (fx + card_w - molding, fy + card_h - molding)], fill=m_col, width=mw_l)

        draw.rectangle([fx + molding, fy + molding, fx + card_w - molding, fy + card_h - molding], fill=(248, 247, 243, 255))
        wx = fx + molding + mat_pad - sc(4)
        wy = fy + molding + mat_pad - sc(4)
        ww, wh = qr_w + sc(8), qr_h + sc(8)
        draw.rectangle([wx, wy, wx + ww, wy + wh], fill=(255, 255, 255, 255), outline=(203, 213, 225, 255), width=max(2, sc(2)))
        draw.rectangle([wx, wy, wx + ww, wy + sc(3)], fill=(15, 23, 42, 26))
        draw.rectangle([wx, wy, wx + sc(3), wy + wh], fill=(15, 23, 42, 26))

        new_img.paste(qr_img, (fx + molding + mat_pad, fy + molding + mat_pad), qr_img)
        return new_img

    elif layout_template == "guilloche_security":
        diag = math.hypot(qr_w, qr_h)
        clearance = max(sc(8), int(round(padding * 0.4)))
        r_inner = diag / 2.0 + clearance
        band_w = max(sc(28), int(round(padding * 1.4)))
        r_outer = r_inner + band_w
        size = int(math.ceil((r_outer + sc(8)) * 2.0))
        norm_size = size if size % 2 == 0 else size + 1

        new_img = Image.new("RGBA", (norm_size, norm_size), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        cx = cy = norm_size / 2.0

        r_bg = r_outer + sc(3)
        draw.ellipse([cx - r_bg, cy - r_bg, cx + r_bg, cy + r_bg], fill=(255, 255, 255, 255))
        tint_band = _mix_rgb((255, 255, 255), bg_color, 0.08) + (255,)
        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=tint_band, width=band_w)

        r_mid = r_inner + band_w / 2.0
        amp = band_w * 0.42
        num_waves = 16
        wave_lw = max(1, sc(1.2))
        for phase in range(0, 360, 30):
            pts = []
            phase_rad = math.radians(phase)
            for angle in range(0, 361, 2):
                rad = math.radians(angle)
                r_vary = r_mid + math.sin(rad * num_waves + phase_rad) * amp
                pts.append((cx + r_vary * math.cos(rad), cy + r_vary * math.sin(rad)))
            draw.line(pts, fill=bg_color + (140,), width=wave_lw)

        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=bg_color + (255,), width=max(2, sc(2.2)))
        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], outline=bg_color + (255,), width=max(2, sc(1.6)))

        new_img.paste(qr_img, ((norm_size - qr_w) // 2, (norm_size - qr_h) // 2), qr_img)
        return new_img

    elif layout_template == "isometric_pedestal":
        p = max(padding * 2, sc(32))
        dx = max(sc(16), int(round(padding * 0.95)))
        dy = max(sc(22), int(round(padding * 1.35)))
        bx1 = max(sc(8), int(round(padding * 0.45)))
        by1 = max(sc(8), int(round(padding * 0.45)))
        card_w = qr_w + (p - bx1) * 2
        card_h = qr_h + (p - by1) * 2
        bx2 = bx1 + card_w
        by2 = by1 + card_h
        new_w = bx2 + dx + bx1
        new_h = by2 + dy + by1
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        draw.polygon([(bx1, by2), (bx1 + dx, by2 + dy), (bx2 + dx, by2 + dy), (bx2, by2)], fill=_shade_rgb(bg_color, -14) + (255,))
        draw.polygon([(bx2, by1), (bx2 + dx, by1 + dy), (bx2 + dx, by2 + dy), (bx2, by2)], fill=_shade_rgb(bg_color, -34) + (255,))
        draw.rectangle([bx1, by1, bx2, by2], fill=(255, 255, 255, 255), outline=bg_color + (255,), width=max(2, border_thickness))

        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "moire_interference":
        p = max(padding * 3, sc(52))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        layer = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 255))
        draw = ImageDraw.Draw(layer)

        shift = max(sc(12), int(round(padding * 0.75)))
        cx1, cy1 = new_w / 2.0 - shift, new_h / 2.0
        cx2, cy2 = new_w / 2.0 + shift, new_h / 2.0
        max_r = int(math.hypot(new_w, new_h) * 0.65)
        step = max(sc(8), int(round(padding * 0.45)))
        lw = max(1, sc(1.4))
        for r in range(step, max_r, step):
            draw.ellipse([cx1 - r, cy1 - r, cx1 + r, cy1 + r], outline=bg_color + (132,), width=lw)
            draw.ellipse([cx2 - r, cy2 - r, cx2 + r, cy2 + r], outline=bg_color + (132,), width=lw)

        r_card = max(sc(8), corner_radius)
        mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=r_card, fill=255)
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        new_img.paste(layer, (0, 0), mask)

        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=r_card, outline=bg_color + (255,), width=max(2, sc(2.2)))

        inner_pad = max(sc(6), int(round(padding * 0.35)))
        draw.rounded_rectangle(
            [p - inner_pad, p - inner_pad, p + qr_w + inner_pad, p + qr_h + inner_pad],
            radius=max(sc(4), int(round(r_card * 0.4))),
            fill=(255, 255, 255, 255),
            outline=bg_color + (255,),
            width=max(2, sc(2)),
        )
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "l_system_fractal":
        p = max(int(round(padding * 2.8)), sc(50))
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([0, 0, new_w - 1, new_h - 1], radius=min(sc(12), corner_radius), fill=(255, 255, 255, 255))

        outer_m = max(sc(6), int(round(padding * 0.3)))
        draw.rectangle([outer_m, outer_m, new_w - 1 - outer_m, new_h - 1 - outer_m], outline=bg_color + (90,), width=max(2, sc(1.8)))

        bud_col = _mix_rgb((255, 255, 255), bg_color, 0.55) + (255,)
        bud_r = max(2, sc(2.5))
        def draw_branch(x, y, angle, depth, length):
            if depth <= 0:
                return
            x2 = x + length * math.cos(angle)
            y2 = y + length * math.sin(angle)
            draw.line([(x, y), (x2, y2)], fill=bg_color + (255,), width=max(1, sc(depth * 0.65)))
            if depth <= 2:
                draw.ellipse([x2 - bud_r, y2 - bud_r, x2 + bud_r, y2 + bud_r], fill=bud_col)
            draw_branch(x2, y2, angle - math.radians(26), depth - 1, length * 0.74)
            draw_branch(x2, y2, angle + math.radians(22), depth - 1, length * 0.78)

        stem_len = max(sc(18), int(round(p * 0.58)))
        draw_branch(outer_m, outer_m, math.radians(45), 5, stem_len)
        draw_branch(new_w - 1 - outer_m, outer_m, math.radians(135), 5, stem_len)
        draw_branch(outer_m, new_h - 1 - outer_m, math.radians(-45), 5, stem_len)
        draw_branch(new_w - 1 - outer_m, new_h - 1 - outer_m, math.radians(-135), 5, stem_len)

        inner_pad = max(sc(8), int(round(padding * 0.4)))
        draw.rectangle(
            [p - inner_pad, p - inner_pad, p + qr_w + inner_pad, p + qr_h + inner_pad],
            fill=(255, 255, 255, 255),
            outline=bg_color + (255,),
            width=max(2, int(round(border_thickness * 0.5))),
        )
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    return qr_img

def apply_text_frame(
    qr_img,
    text_template="none",
    frame_color="#000000",
    text="SCAN ME",
    text_color="#ffffff",
    text_size=40,
    padding=20,
    corner_radius=15,
    border_thickness=10,
    top_text="SCAN ME",
    font_name="Outfit-Bold.ttf",
    scale_factor=1.0,
    silhouette_style="none",
    bg_color_canvas="#ffffff",
    bg_transparent=False,
    effect_shadow="none",
    frame_sublabel="",
):
    if text_template == "none" or not text_template:
        return qr_img

    sc = lambda val: int(round(val * scale_factor))

    if qr_img.mode != 'RGBA':
        qr_img = qr_img.convert('RGBA')
        
    qr_w, qr_h = qr_img.size
    bg_color = hex_to_rgb(frame_color)
    text_rgba = hex_to_rgb(text_color)
    
    # font_name is resolved directly below
    
    resolved_font = resolve_font_path(font_name)

    # Try loading selected font, fallback to arialbd, then default
    try:
        font = ImageFont.truetype(resolved_font, text_size)
    except:
        try:
            font = ImageFont.truetype("arialbd.ttf", text_size)
        except:
            font = ImageFont.load_default()
        
    # Calculate text dimensions dynamically
    dummy_draw = ImageDraw.Draw(Image.new("RGBA", (1,1)))
    
    def get_fitted_font(txt, max_w, initial_size):
        if not txt:
            try:
                f = ImageFont.truetype(resolved_font, initial_size)
            except:
                try:
                    f = ImageFont.truetype("arialbd.ttf", initial_size)
                except:
                    f = ImageFont.load_default()
            return f, 0, 0
        min_font = 12 if initial_size >= 12 else max(4, int(initial_size * 0.5))
        curr_size = initial_size
        f = font
        while curr_size > min_font:
            try:
                f = ImageFont.truetype(resolved_font, curr_size)
            except:
                try:
                    f = ImageFont.truetype("arialbd.ttf", curr_size)
                except:
                    break
            bbox = dummy_draw.textbbox((0, 0), txt, font=f)
            w = bbox[2] - bbox[0]
            if w <= max_w:
                return f, w, bbox[3] - bbox[1]
            curr_size -= 2 if curr_size > 12 else 1
        final_sz = max(min_font, curr_size)
        try:
            f = ImageFont.truetype(resolved_font, final_sz)
        except:
            try:
                f = ImageFont.truetype("arialbd.ttf", final_sz)
            except:
                f = ImageFont.load_default()
        bbox = dummy_draw.textbbox((0, 0), txt, font=f)
        return f, bbox[2] - bbox[0], bbox[3] - bbox[1]

    if text_template in COMMERCIAL_TEXT_STYLES:
        return apply_commercial_frame(
            qr_img=qr_img,
            text_template=text_template,
            frame_color=frame_color,
            text=text,
            text_color=text_color,
            text_size=text_size,
            padding=padding,
            corner_radius=corner_radius,
            border_thickness=border_thickness,
            font_name=font_name,
            scale_factor=scale_factor,
            get_fitted_font=get_fitted_font,
        )

    if text_template in REALWORLD_TEXT_STYLES:
        return apply_realworld_frame(
            qr_img=qr_img,
            text_template=text_template,
            frame_color=frame_color,
            text=text,
            text_color=text_color,
            text_size=text_size,
            padding=padding,
            corner_radius=corner_radius,
            border_thickness=border_thickness,
            font_name=font_name,
            scale_factor=scale_factor,
            get_fitted_font=get_fitted_font,
            bg_color_canvas=bg_color_canvas,
            frame_sublabel=frame_sublabel,
        )

    if resolve_iconic_style(text_template) in ICONIC_50_STYLES:
        return apply_iconic_frame(
            qr_img=qr_img,
            text_template=text_template,
            frame_color=frame_color,
            text=text,
            text_color=text_color,
            text_size=text_size,
            padding=padding,
            corner_radius=corner_radius,
            border_thickness=border_thickness,
            font_name=font_name,
            scale_factor=scale_factor,
            get_fitted_font=get_fitted_font,
            bg_color_canvas=bg_color_canvas,
            top_text=top_text,
        )

    def render_clean_text(txt, font_obj, fill_color, angle=0):
        if not txt or font_obj is None:
            return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
        bbox = dummy_draw.textbbox((0, 0), txt, font=font_obj)
        w = max(1, bbox[2] - bbox[0])
        h = max(1, bbox[3] - bbox[1])
        pad = max(6, int(h * 0.2))
        img_txt = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        d = ImageDraw.Draw(img_txt)
        fc = hex_to_rgb(fill_color) if isinstance(fill_color, str) else fill_color
        d.text((-bbox[0] + pad, -bbox[1] + pad), txt, fill=fc, font=font_obj)
        if angle != 0:
            img_txt = img_txt.rotate(angle, expand=True, resample=Image.BICUBIC)
        return img_txt

    text_w, text_h = 0, 0
    if text:
        text_bbox = dummy_draw.textbbox((0, 0), text, font=font)
        text_w = text_bbox[2] - text_bbox[0]
        text_h = text_bbox[3] - text_bbox[1]
        
    top_w, top_h = 0, 0
    if top_text:
        top_bbox = dummy_draw.textbbox((0, 0), top_text, font=font)
        top_w = top_bbox[2] - top_bbox[0]
        top_h = top_bbox[3] - top_bbox[1]
        
    if text_template in ("floating_pill", "top_pill"):
        sil_key = str(silhouette_style or "none").strip().lower()
        sil_spec = None
        if sil_key != "none":
            from engines.frames.silhouette import SILHOUETTE_SPECS

            sil_spec = SILHOUETTE_SPECS.get(sil_key)
        has_sil = sil_spec is not None
        tuck_sil = bool(has_sil and str(effect_shadow or "none").strip().lower() == "none")
        outer_bg = (
            (255, 255, 255, 0)
            if (not has_sil or bg_transparent)
            else (hex_to_rgb(bg_color_canvas) + (255,))
        )
        pill_h = text_size * 2
        gap = max(4, padding // 3)
        outer_pad = max(6, padding // 2)

        if text_template == "floating_pill":
            new_w = qr_w
            if tuck_sil and sil_spec:
                bottom_ratio = float(sil_spec.get("cta_anchor", {}).get("bottom_y", qr_h / max(1, qr_w)))
                anchor_y = int(round(bottom_ratio * qr_w))
                pill_y = min(qr_h + padding // 2, anchor_y + gap)
                new_h = max(qr_h, pill_y + pill_h + outer_pad)
            else:
                pill_y = qr_h + padding // 2
                new_h = qr_h + pill_h + padding * 2

            new_img = Image.new("RGBA", (new_w, new_h), color=outer_bg)
            new_img.paste(qr_img, (0, 0), qr_img)
            draw = ImageDraw.Draw(new_img)

            f_lbl, tw_lbl, _ = get_fitted_font(text, qr_w, text_size)
            pill_w = max(qr_w // 2, tw_lbl + padding * 4)
            pill_x = (new_w - pill_w) // 2

            for i in range(4):
                alpha = int(30 / (i + 1))
                draw.rounded_rectangle(
                    [pill_x - i, pill_y + 4 - i, pill_x + pill_w + i, pill_y + pill_h + 4 + i],
                    radius=pill_h // 2,
                    fill=(0, 0, 0, alpha),
                )

            draw.rounded_rectangle([pill_x, pill_y, pill_x + pill_w, pill_y + pill_h], radius=pill_h // 2, fill=bg_color)
            if text:
                text_x = pill_x + (pill_w - tw_lbl) // 2
                text_y = pill_y + (pill_h - text_size) // 2 - 2
                draw.text((text_x, text_y), text, fill=text_rgba, font=f_lbl)
            return new_img

        # top_pill
        new_w = qr_w
        if tuck_sil and sil_spec:
            top_ratio = float(sil_spec.get("cta_anchor", {}).get("top_y", 0.0))
            anchor_top_y = int(round(top_ratio * qr_w))
            pill_y = max(4, padding // 2)
            qr_offset_y = max(0, pill_y + pill_h + gap - anchor_top_y)
            new_h = qr_offset_y + qr_h
        else:
            pill_y = padding // 2
            qr_offset_y = pill_h + padding * 2
            new_h = qr_h + pill_h + padding * 2

        new_img = Image.new("RGBA", (new_w, new_h), color=outer_bg)
        new_img.paste(qr_img, (0, qr_offset_y), qr_img)
        draw = ImageDraw.Draw(new_img)

        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        pill_w = max(qr_w // 2, tw_lbl + padding * 4)
        pill_x = (new_w - pill_w) // 2

        for i in range(4):
            alpha = int(30 / (i + 1))
            draw.rounded_rectangle(
                [pill_x - i, pill_y + 4 - i, pill_x + pill_w + i, pill_y + pill_h + 4 + i],
                radius=pill_h // 2,
                fill=(0, 0, 0, alpha),
            )

        draw.rounded_rectangle([pill_x, pill_y, pill_x + pill_w, pill_y + pill_h], radius=pill_h // 2, fill=bg_color)
        if text:
            text_x = pill_x + (pill_w - tw_lbl) // 2
            text_y = pill_y + (pill_h - th_lbl) // 2 - th_lbl // 4
            draw.text((text_x, text_y), text, fill=text_rgba, font=f_lbl)
        return new_img

    elif text_template == "top_text":
        text_area_height = text_h + padding * 2 if text_h > 0 else padding * 2
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + text_area_height
        
        new_img = Image.new("RGBA", (new_w, new_h), color=bg_color + (255,))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        
        # Paste QR centered horizontally, and at the bottom vertically
        qr_pos = ((new_w - qr_w) // 2, padding + text_area_height)
        new_img.paste(qr_img, qr_pos, qr_img)
        
        if text:
            text_x = (new_w - text_w) // 2
            text_y = (text_area_height - text_h) // 2 - text_h // 4
            draw.text((text_x, text_y), text, fill=hex_to_rgb(text_color), font=font)
        return new_img
        
    elif text_template == "bottom_text":
        text_area_height = text_h + padding * 2 if text_h > 0 else padding * 2
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + text_area_height
        
        new_img = Image.new("RGBA", (new_w, new_h), color=bg_color + (255,))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        
        # Paste QR centered horizontally, and at the top vertically
        qr_pos = ((new_w - qr_w) // 2, padding)
        new_img.paste(qr_img, qr_pos, qr_img)
        
        if text:
            text_x = (new_w - text_w) // 2
            text_y = qr_h + padding + (text_area_height - text_h) // 2 - text_h // 4
            draw.text((text_x, text_y), text, fill=hex_to_rgb(text_color), font=font)
        return new_img
        
    elif text_template == "top_bottom_text":
        t_area_h = top_h + padding * 2 if top_h > 0 else padding * 2
        b_area_h = text_h + padding * 2 if text_h > 0 else padding * 2
        
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + t_area_h + b_area_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=bg_color + (255,))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        
        qr_pos = ((new_w - qr_w) // 2, padding + t_area_h)
        new_img.paste(qr_img, qr_pos, qr_img)
        
        if top_text:
            t_x = (new_w - top_w) // 2
            t_y = (t_area_h - top_h) // 2 - top_h // 4
            draw.text((t_x, t_y), top_text, fill=hex_to_rgb(text_color), font=font)
            
        if text:
            b_x = (new_w - text_w) // 2
            b_y = new_h - b_area_h + (b_area_h - text_h) // 2 - text_h // 4
            draw.text((b_x, b_y), text, fill=hex_to_rgb(text_color), font=font)
            
        return new_img
        
    elif text_template == "speech_bubble":
        pointer_h = int(qr_h * 0.05)
        pointer_w = int(qr_w * 0.08)
        bubble_h = text_h + padding * 2 if text_h > 0 else padding * 2
        
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + pointer_h + bubble_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # White background for the upper part
        draw.rounded_rectangle([(0, 0), (new_w, qr_h + padding * 2)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Draw border outline for the upper part
        if border_thickness > 0:
            draw.rounded_rectangle([(border_thickness//2, border_thickness//2), 
                                    (new_w - border_thickness//2, qr_h + padding * 2 - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        # Paste QR
        new_img.paste(qr_img, (padding, padding), qr_img)
        
        # Pointer
        p1 = (new_w // 2, qr_h + padding * 2 - 2)
        p2 = (new_w // 2 - pointer_w // 2, qr_h + padding * 2 + pointer_h)
        p3 = (new_w // 2 + pointer_w // 2, qr_h + padding * 2 + pointer_h)
        draw.polygon([p1, p2, p3], fill=bg_color)
        
        # Bubble
        bubble_y1 = qr_h + padding * 2 + pointer_h - 2
        bubble_y2 = new_h
        draw.rounded_rectangle([(0, bubble_y1), (new_w, bubble_y2)], radius=corner_radius, fill=bg_color)
        
        if text:
            text_x = (new_w - text_w) // 2
            text_y = bubble_y1 + (bubble_h - text_h) // 2 - text_h // 4
            draw.text((text_x, text_y), text, fill=hex_to_rgb(text_color), font=font)
            
        return new_img
        
    elif text_template == "bottom_tab":
        tab_h = text_h + padding * 2 if text_h > 0 else padding * 2
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + tab_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Outer tab card background (solid color)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        
        # Inner white area where QR sits
        draw.rounded_rectangle([(border_thickness, border_thickness), 
                                (new_w - border_thickness, qr_h + padding * 2 - border_thickness//2)], 
                               radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
                               
        # Paste QR
        new_img.paste(qr_img, (padding, padding), qr_img)
        
        if text:
            text_x = (new_w - text_w) // 2
            text_y = qr_h + padding * 2 + (tab_h - text_h) // 2 - text_h // 4
            draw.text((text_x, text_y), text, fill=hex_to_rgb(text_color), font=font)
            
        return new_img

    elif text_template == "side_tab":
        tab_w = text_h + padding * 2 if text_h > 0 else padding * 2
        new_w = qr_w + padding * 2 + tab_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        draw.rounded_rectangle([(tab_w, border_thickness), 
                                (new_w - border_thickness, new_h - border_thickness)], 
                               radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (tab_w + padding, padding), qr_img)
        
        if text:
            rotated_text = render_clean_text(text, font, text_color, angle=90)
            rot_w, rot_h = rotated_text.size
            tx = (tab_w - rot_w) // 2
            ty = (new_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img

    elif text_template == "right_tab":
        tab_w = text_h + padding * 2 if text_h > 0 else padding * 2
        new_w = qr_w + padding * 2 + tab_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        draw.rounded_rectangle([(border_thickness, border_thickness), 
                                (new_w - tab_w, new_h - border_thickness)], 
                               radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (padding, padding), qr_img)
        
        if text:
            rotated_text = render_clean_text(text, font, text_color, angle=270)
            rot_w, rot_h = rotated_text.size
            tx = new_w - tab_w + (tab_w - rot_w) // 2
            ty = (new_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img

    elif text_template == "floating_badge":
        badge_h = text_h + padding if text_h > 0 else padding
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + badge_h // 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_y1 = badge_h // 2
        draw.rounded_rectangle([(0, card_y1), (new_w, new_h)], radius=corner_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(border_thickness//2, card_y1 + border_thickness//2), 
                                    (new_w - border_thickness//2, new_h - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        new_img.paste(qr_img, (padding, card_y1 + padding), qr_img)
        
        if text:
            badge_w = text_w + padding * 2
            bx1 = (new_w - badge_w) // 2
            by1 = 0
            bx2 = bx1 + badge_w
            by2 = badge_h
            draw.rounded_rectangle([(bx1, by1), (bx2, by2)], radius=badge_h // 2, fill=bg_color)
            
            tx = bx1 + padding
            ty = (badge_h - text_h) // 2 - text_h // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=font)
            
        return new_img

    elif text_template == "speech_bubble_top":
        pointer_h = int(qr_h * 0.05)
        pointer_w = int(qr_w * 0.08)
        
        # Fit font for bubble
        max_bubble_w = qr_w + padding * 2
        f_bubble, tw_bubble, th_bubble = get_fitted_font(text, max_bubble_w - padding * 2, text_size)
        bubble_h = th_bubble + padding * 2 if text else padding * 2
        
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + pointer_h + bubble_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw the bubble at the top
        bubble_y1 = 0
        bubble_y2 = bubble_h
        draw.rounded_rectangle([(0, bubble_y1), (new_w, bubble_y2)], radius=corner_radius, fill=bg_color)
        
        if text:
            text_x = (new_w - tw_bubble) // 2
            text_y = bubble_y1 + (bubble_h - th_bubble) // 2 - th_bubble // 4
            draw.text((text_x, text_y), text, fill=hex_to_rgb(text_color), font=f_bubble)
            
        # Draw the pointer pointing down from the bubble
        p1 = (new_w // 2, bubble_h + pointer_h + 2)
        p2 = (new_w // 2 - pointer_w // 2, bubble_h - 2)
        p3 = (new_w // 2 + pointer_w // 2, bubble_h - 2)
        draw.polygon([p1, p2, p3], fill=bg_color)
        
        # White card for QR at the bottom
        qr_card_y1 = bubble_h + pointer_h
        qr_card_y2 = new_h
        
        if border_thickness > 0:
            draw.rounded_rectangle([(0, qr_card_y1), (new_w, qr_card_y2)], radius=corner_radius, fill=bg_color)
            draw.rounded_rectangle([(border_thickness, qr_card_y1 + border_thickness), 
                                    (new_w - border_thickness, qr_card_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(0, qr_card_y1), (new_w, qr_card_y2)], radius=corner_radius, fill=(255, 255, 255, 255))
                                   
        # Paste QR
        new_img.paste(qr_img, (padding, qr_card_y1 + padding), qr_img)
        return new_img

    elif text_template == "drink_cup":
        straw_h = sc(38)
        dome_h = sc(44)
        top_w = int(round(qr_w + padding * 4.4))
        bot_tap = sc(22)
        f_lbl, _, _ = get_fitted_font(text, max(20, top_w - bot_tap - sc(24)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.45)) if text else max(sc(16), padding)
        new_w = top_w + padding * 2
        rim_y = padding + straw_h + dome_h
        body_h = int(round(qr_h + padding * 2.2 + label_h + sc(14)))
        bot_y = rim_y + body_h
        new_h = bot_y + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        lx1, rx1 = padding, new_w - padding
        lx2, rx2 = padding + bot_tap, new_w - padding - bot_tap
        bt = max(2, int(round(border_thickness * 0.5))) if border_thickness > 0 else max(2, sc(4))

        # Candy-striped drinking straw
        st_bx, st_by = cx + sc(8), rim_y - dome_h + sc(12)
        st_tx, st_ty = cx + sc(38), padding + sc(4)
        draw.line([(st_bx, st_by), (st_tx, st_ty)], fill=bg_color + (255,), width=max(sc(8), sc(11)))
        st_len = math.hypot(st_tx - st_bx, st_ty - st_by)
        if st_len > 2:
            d_step = max(4, sc(14))
            d_len = max(2, sc(7))
            d_pos = 0.0
            while d_pos < st_len:
                t1 = d_pos / st_len
                t2 = min(1.0, (d_pos + d_len) / st_len)
                draw.line([
                    (st_bx + (st_tx - st_bx) * t1, st_by + (st_ty - st_by) * t1),
                    (st_bx + (st_tx - st_bx) * t2, st_by + (st_ty - st_by) * t2),
                ], fill=(255, 255, 255, 220), width=max(sc(3), sc(5)))
                d_pos += d_step

        # Clear dome lid
        dome_rx = int(round(top_w * 0.44))
        dome_fill = _mix_rgb((255, 255, 255), bg_color, 0.14)
        draw.pieslice([cx - dome_rx, rim_y - dome_h, cx + dome_rx, rim_y + dome_h], start=180, end=0, fill=dome_fill + (255,))
        draw.arc([cx - dome_rx, rim_y - dome_h, cx + dome_rx, rim_y + dome_h], start=180, end=0, fill=bg_color + (255,), width=bt)

        cup_poly = [(lx1 + sc(6), rim_y), (rx1 - sc(6), rim_y), (rx2, bot_y), (lx2, bot_y)]
        draw.polygon(cup_poly, fill=(255, 255, 255, 255))

        cup_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        c_draw = ImageDraw.Draw(cup_layer)
        liq_y = int(round(rim_y + body_h * 0.30))
        liq_col = _mix_rgb((255, 255, 255), bg_color, 0.24)
        c_draw.rectangle([(0, liq_y), (new_w, bot_y)], fill=liq_col + (255,))
        if text:
            lbl_y1 = bot_y - label_h - sc(6)
            c_draw.rectangle([(0, lbl_y1), (new_w, bot_y)], fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(c_draw, (lx2, lbl_y1, rx2, lbl_y1 + label_h), text, f_lbl, ink + (255,))

        cup_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(cup_mask).polygon(cup_poly, fill=255)
        new_img.paste(cup_layer, (0, 0), cup_mask)
        draw = ImageDraw.Draw(new_img)

        draw.polygon(cup_poly, outline=bg_color + (255,), width=bt)
        draw.rounded_rectangle([(lx1 - sc(4), rim_y - sc(5)), (rx1 + sc(4), rim_y + sc(6))], radius=sc(5), fill=bg_color + (255,))

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(rim_y + padding * 0.9))
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        return new_img

    elif text_template == "ribbon_banner":
        new_w = qr_w + padding * 4
        
        # Fit font for ribbon
        max_ribbon_w = new_w - padding * 3
        f_ribbon, tw_ribbon, th_ribbon = get_fitted_font(text, max_ribbon_w - 20, text_size)
        ribbon_h = th_ribbon + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + ribbon_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Draw base white card for QR code
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding - ribbon_h // 2
        
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=(255, 255, 255, 255))
            
        # Paste QR
        new_img.paste(qr_img, (padding * 2, card_y1 + padding), qr_img)
        
        # 2. Ribbon flaps (tails) sticking out the sides
        rx1 = padding
        rx2 = new_w - padding
        ry1 = card_y2 - ribbon_h // 2 - 10
        ry2 = card_y2 + ribbon_h // 2 - 10
        
        v_offset = 20
        lt_pts = [
            (rx1 + 20, ry1 + 10), 
            (rx1 + 20, ry2 + 10), 
            (0, ry2 + 10), 
            (v_offset, (ry1 + ry2) // 2 + 10), 
            (0, ry1 + 10)
        ]
        rt_pts = [
            (rx2 - 20, ry1 + 10), 
            (rx2 - 20, ry2 + 10), 
            (new_w, ry2 + 10), 
            (new_w - v_offset, (ry1 + ry2) // 2 + 10), 
            (new_w, ry1 + 10)
        ]
        
        shadow_color = tuple(max(0, c - 40) for c in bg_color)
        
        # Draw tails
        draw.polygon(lt_pts, fill=shadow_color)
        draw.polygon(rt_pts, fill=shadow_color)
        
        # Ribbon folds
        draw.polygon([(rx1 + 20, ry2), (rx1 + 20, ry2 + 10), (rx1 + 40, ry2)], fill=shadow_color)
        draw.polygon([(rx2 - 20, ry2), (rx2 - 20, ry2 + 10), (rx2 - 40, ry2)], fill=shadow_color)
        
        # 3. Main ribbon banner rectangle in front
        draw.rectangle([(rx1 + 20, ry1), (rx2 - 20, ry2)], fill=bg_color)
        if border_thickness > 0:
            draw.rectangle([(rx1 + 20, ry1), (rx2 - 20, ry2)], outline=(255, 255, 255, 255), width=max(1, border_thickness // 4))
            
        if text:
            tx = (new_w - tw_ribbon) // 2
            ty = ry1 + (ribbon_h - th_ribbon) // 2 - th_ribbon // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_ribbon)
            
        return new_img

    elif text_template == "coffee_cup":
        steam_h = sc(24)
        lid_h = sc(22)
        top_w = int(round(qr_w + padding * 5.0))
        bot_tap = sc(34)
        f_bag, _, _ = get_fitted_font(text, max(20, top_w - bot_tap * 2 - sc(16)), text_size)
        font_sz_approx = getattr(f_bag, "size", text_size)
        sleeve_h = int(round(font_sz_approx + padding * 1.45)) if text else max(sc(22), padding)
        new_w = top_w + padding * 2
        cup_top_y = padding + steam_h + lid_h
        cup_body_h = int(round(qr_h + padding * 2.2 + sleeve_h + sc(16)))
        cup_bot_y = cup_top_y + cup_body_h
        new_h = cup_bot_y + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        lx1, rx1 = padding, new_w - padding
        lx2, rx2 = padding + bot_tap, new_w - padding - bot_tap
        bt = max(2, int(round(border_thickness * 0.5))) if border_thickness > 0 else max(2, sc(4))

        for dx in (-sc(16), sc(16)):
            sx = cx + dx
            pts = _cubic_pts((sx, padding + steam_h - sc(4)), (sx - sc(8), padding + steam_h * 0.55), (sx + sc(8), padding + steam_h * 0.3), (sx, padding), 14)
            draw.line(pts, fill=(148, 163, 184, 184), width=max(2, sc(3)), joint="curve")

        cup_poly = [(lx1 + sc(6), cup_top_y), (rx1 - sc(6), cup_top_y), (rx2, cup_bot_y), (lx2, cup_bot_y)]
        draw.polygon(cup_poly, fill=(250, 245, 237, 255))

        sl_y1 = int(round(cup_top_y + padding + qr_h + padding * 0.9))
        sl_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(sl_layer)
        s_draw.rectangle([(0, sl_y1), (new_w, sl_y1 + sleeve_h)], fill=bg_color + (255,))
        hi_col = _mix_rgb(bg_color, (255, 255, 255), 0.22)
        s_draw.rectangle([(0, sl_y1), (new_w, sl_y1 + max(2, sc(2)))], fill=hi_col + (255,))
        s_draw.rectangle([(0, sl_y1 + sleeve_h - max(2, sc(2))), (new_w, sl_y1 + sleeve_h)], fill=hi_col + (255,))
        cup_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(cup_mask).polygon(cup_poly, fill=255)
        new_img.paste(sl_layer, (0, 0), cup_mask)
        draw = ImageDraw.Draw(new_img)

        draw.polygon(cup_poly, outline=bg_color + (255,), width=bt)

        crown_w = int(round(top_w * 0.84))
        draw.rounded_rectangle([(cx - crown_w // 2, cup_top_y - lid_h), (cx + crown_w // 2, cup_top_y - sc(4))], radius=sc(8), corners=(True, True, False, False), fill=_shade_rgb(bg_color, -14) + (255,))
        sip_col = _mix_rgb(_shade_rgb(bg_color, -14), (255, 255, 255), 0.38)
        draw.rounded_rectangle([(cx + int(round(crown_w * 0.16)), cup_top_y - lid_h + sc(3)), (cx + int(round(crown_w * 0.16)) + sc(14), cup_top_y - lid_h + sc(7))], radius=sc(2), fill=sip_col + (255,))
        draw.rounded_rectangle([(lx1 - sc(4), cup_top_y - sc(9)), (rx1 + sc(4), cup_top_y + sc(2))], radius=sc(5), fill=bg_color + (255,))

        mat_pad = sc(5)
        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(cup_top_y + padding * 0.95))
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(6), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (lx2, sl_y1, rx2, sl_y1 + sleeve_h), text, f_bag, ink + (255,))

        return new_img

    elif text_template == "food_dome":
        new_w = int(round(qr_w + padding * 5.6))
        f_dome, _, _ = get_fitted_font(text, max(20, qr_w + padding - sc(12)), text_size)
        font_sz_approx = getattr(f_dome, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.35)) if text else 0
        knob_h = sc(24)
        dome_rx = (new_w - padding * 2.4) / 2.0
        dome_ry = max(float(qr_h + sc(56)), dome_rx * 0.92)
        platter_y = int(round(padding + knob_h + dome_ry))
        platter_h = sc(16)
        new_h = platter_y + platter_h + (sc(10) + label_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        bt = max(2, int(round(border_thickness * 0.55))) if border_thickness > 0 else max(2, sc(4))

        kr = sc(11)
        draw.ellipse([cx - kr, padding + sc(12) - kr, cx + kr, padding + sc(12) + kr], fill=bg_color + (255,))
        draw.ellipse([cx - sc(3) - sc(3.5), padding + sc(9) - sc(3.5), cx - sc(3) + sc(3.5), padding + sc(9) + sc(3.5)], fill=_mix_rgb(bg_color, (255, 255, 255), 0.35) + (255,))

        dome_fill = _mix_rgb((248, 250, 252), bg_color, 0.22)
        draw.pieslice([cx - dome_rx, platter_y - dome_ry, cx + dome_rx, platter_y + dome_ry], start=180, end=0, fill=dome_fill + (255,))
        draw.arc([cx - dome_rx * 0.84, platter_y - dome_ry * 0.84, cx + dome_rx * 0.84, platter_y + dome_ry * 0.84], start=202, end=256, fill=(255, 255, 255, 190), width=max(sc(4), sc(7)))
        draw.arc([cx - dome_rx, platter_y - dome_ry, cx + dome_rx, platter_y + dome_ry], start=180, end=0, fill=bg_color + (255,), width=bt)
        draw.line([(cx - dome_rx, platter_y), (cx + dome_rx, platter_y)], fill=bg_color + (255,), width=bt)

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        qr_y = platter_y - qr_h - sc(16)
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255), outline=_mix_rgb((255, 255, 255), bg_color, 0.40) + (255,), width=max(2, sc(2)))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        tray_x1 = int(round(padding * 0.6))
        tray_w = int(round(new_w - padding * 1.2))
        tray_x2 = tray_x1 + tray_w
        tray_col = _shade_rgb(bg_color, -18)
        draw.rounded_rectangle([(tray_x1, platter_y), (tray_x2, platter_y + platter_h)], radius=max(2, platter_h // 2), fill=tray_col + (255,))
        draw.rectangle([(tray_x1 + sc(14), platter_y + sc(3)), (tray_x2 - sc(14), platter_y + sc(3) + max(2, sc(3)))], fill=_mix_rgb(tray_col, (255, 255, 255), 0.30) + (255,))

        if text:
            ban_w = min(tray_w - sc(16), qr_w + padding * 2)
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = platter_y + platter_h + sc(10)
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=min(sc(10), label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_dome, ink + (255,))

        return new_img

    elif text_template == "shopping_bag":
        handle_h = sc(56)
        cuff_h = sc(22)
        new_w = qr_w + padding * 4
        max_bag_w = new_w - padding * 4
        f_bag, _, _ = get_fitted_font(text, max_bag_w - sc(20), text_size)
        font_sz_approx = getattr(f_bag, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.7)) if text else padding
        bt = max(2, int(round(border_thickness * 0.6))) if border_thickness > 0 else max(2, sc(4))
        new_h = int(round(padding + handle_h + cuff_h + qr_h + padding * 2.2 + label_h + padding))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        bag_x1 = padding
        bag_y1 = padding + handle_h
        bag_x2 = new_w - padding - 1
        bag_y2 = new_h - padding - 1
        bag_w = bag_x2 - bag_x1
        rad = min(sc(14), max(sc(6), corner_radius))
        cx = new_w / 2.0

        def bezier_handle(x0, x3, y_end, y_ctrl):
            pts = []
            for s in range(25):
                t = s / 24.0
                mt = 1.0 - t
                px = mt**3 * x0 + 3 * mt**2 * t * x0 + 3 * mt * t**2 * x3 + t**3 * x3
                py = mt**3 * y_end + 3 * mt**2 * t * y_ctrl + 3 * mt * t**2 * y_ctrl + t**3 * y_end
                pts.append((px, py))
            return pts

        grom_dist = min(bag_w * 0.28, float(sc(56)))
        grom_y = bag_y1 + cuff_h * 0.62

        # Back cord handle hint
        back_pts = bezier_handle(cx - grom_dist + sc(6), cx + grom_dist + sc(6), grom_y, padding)
        draw.line(back_pts, fill=_shade_rgb(bg_color, -34) + (255,), width=max(3, sc(7)), joint="curve")

        # Bag interior clipped for gussets, cuff & footer
        interior = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        i_draw = ImageDraw.Draw(interior)
        i_draw.rectangle([(bag_x1, bag_y1), (bag_x2, bag_y2)], fill=(255, 255, 255, 255))

        gusset_w = max(sc(8), int(round(padding * 0.45)))
        gus_col = _mix_rgb((255, 255, 255), bg_color, 0.10)
        i_draw.rectangle([(bag_x1, bag_y1), (bag_x1 + gusset_w, bag_y2)], fill=gus_col + (255,))
        i_draw.rectangle([(bag_x2 - gusset_w, bag_y1), (bag_x2, bag_y2)], fill=gus_col + (255,))

        cuff_col = _mix_rgb((255, 255, 255), bg_color, 0.16)
        i_draw.rectangle([(bag_x1, bag_y1), (bag_x2, bag_y1 + cuff_h)], fill=cuff_col + (255,))
        cuff_sep = _mix_rgb((255, 255, 255), bg_color, 0.35)
        i_draw.rectangle([(bag_x1, bag_y1 + cuff_h - max(1, sc(2))), (bag_x2, bag_y1 + cuff_h)], fill=cuff_sep + (255,))

        if text:
            lbl_y1 = bag_y2 - label_h
            i_draw.rectangle([(bag_x1, lbl_y1), (bag_x2, bag_y2)], fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(i_draw, (bag_x1, lbl_y1, bag_x2, bag_y2), text, f_bag, ink + (255,))

        bag_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(bag_mask).rounded_rectangle([(bag_x1, bag_y1), (bag_x2, bag_y2)], radius=rad, fill=255)
        new_img.paste(interior, (0, 0), bag_mask)
        draw = ImageDraw.Draw(new_img)

        draw.rounded_rectangle([(bag_x1, bag_y1), (bag_x2, bag_y2)], radius=rad, outline=bg_color + (255,), width=bt)

        # Metallic eyelets + front cord handle
        er = max(sc(4), sc(5.5))
        for ex in (cx - grom_dist, cx + grom_dist):
            draw.ellipse([ex - er, grom_y - er, ex + er, grom_y + er], fill=(51, 65, 85, 255), outline=(203, 213, 225, 255), width=max(1, sc(2)))

        front_pts = bezier_handle(cx - grom_dist, cx + grom_dist, grom_y, padding - sc(4))
        draw.line(front_pts, fill=bg_color + (255,), width=max(3, sc(8)), joint="curve")

        well_top = bag_y1 + cuff_h
        well_bot = bag_y2 - (label_h if text else bt)
        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(well_top + (well_bot - well_top - qr_h) / 2.0))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        return new_img

    elif text_template == "ticket_stub":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, _ = get_fitted_font(text, max_label_w - sc(20), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.9)) if text else padding * 2
        bt = max(2, int(round(border_thickness * 0.65))) if border_thickness > 0 else max(2, sc(4))
        notch_gap = sc(14)
        new_h = qr_h + padding * 3 + notch_gap + label_h + padding
        y_div = padding * 2 + qr_h + notch_gap // 2 + sc(6)

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding - 1
        card_y2 = new_h - padding - 1
        t_rad = max(sc(10), corner_radius)

        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=t_rad, fill=(255, 255, 255, 255))

        if text:
            stub_y = y_div + sc(6)
            stub_x1 = card_x1 + bt // 2
            stub_x2 = card_x2 - bt // 2
            stub_y2 = card_y2 - bt // 2
            inner_r = max(0, t_rad - bt // 2)
            if stub_y2 > stub_y and stub_x2 > stub_x1:
                draw.rounded_rectangle(
                    [(stub_x1, stub_y), (stub_x2, stub_y2)],
                    radius=inner_r,
                    corners=(False, False, True, True),
                    fill=bg_color + (255,),
                )

        draw.rounded_rectangle(
            [(card_x1, card_y1), (card_x2, card_y2)],
            radius=t_rad,
            outline=bg_color + (255,),
            width=bt,
        )

        # Semicircular side tear notches via explicit alpha punch
        cut_r = max(sc(8), sc(14))
        alpha = new_img.split()[3]
        a_draw = ImageDraw.Draw(alpha)
        a_draw.ellipse([card_x1 - cut_r, y_div - cut_r, card_x1 + cut_r, y_div + cut_r], fill=0)
        a_draw.ellipse([card_x2 - cut_r, y_div - cut_r, card_x2 + cut_r, y_div + cut_r], fill=0)
        new_img.putalpha(alpha)
        draw = ImageDraw.Draw(new_img)

        draw.arc([card_x1 - cut_r, y_div - cut_r, card_x1 + cut_r, y_div + cut_r], start=270, end=90, fill=bg_color + (255,), width=bt)
        draw.arc([card_x2 - cut_r, y_div - cut_r, card_x2 + cut_r, y_div + cut_r], start=90, end=270, fill=bg_color + (255,), width=bt)

        # Perforation dots along y_div
        dot_color = _mix_rgb((255, 255, 255), bg_color, 0.75)
        step_dot = max(4, sc(12))
        dot_r = max(1, sc(3))
        for x in range(card_x1 + cut_r + sc(8), card_x2 - cut_r - sc(8), step_dot):
            draw.ellipse([x - dot_r, y_div - dot_r, x + dot_r, y_div + dot_r], fill=dot_color + (255,))

        new_img.paste(qr_img, (padding * 2, card_y1 + padding), qr_img)

        if text:
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (card_x1, y_div + sc(6), card_x2, card_y2 - bt // 2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "polaroid_photo":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(16), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 2.2)) if text else padding * 2
        new_h = int(round(qr_h + padding * 4.5 + label_h))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding - 1
        card_y2 = new_h - padding - 1
        p_radius = max(sc(6), sc(8))

        # Elevated drop shadow
        for i in range(5, 0, -1):
            sh_a = int(round(255 * (0.05 * (6 - i)) / 2.0))
            draw.rounded_rectangle(
                [(card_x1 - i // 2, card_y1 + sc(4) - i // 3), (card_x2 + i // 2, card_y2 + sc(4) + i // 2)],
                radius=p_radius + i,
                fill=(15, 23, 42, sh_a),
            )

        draw.rounded_rectangle(
            [(card_x1, card_y1), (card_x2, card_y2)],
            radius=p_radius,
            fill=(253, 252, 251, 255),
            outline=(203, 213, 225, 255),
            width=max(1, sc(2)),
        )

        photo_x1 = int(round(padding * 1.75))
        photo_y1 = int(round(padding * 1.75))
        photo_x2 = new_w - int(round(padding * 1.75)) - 1
        photo_y2 = int(round(new_h - padding * 0.75 - label_h))
        photo_border = _mix_rgb((255, 255, 255), bg_color, 0.55)
        draw.rectangle(
            [(photo_x1, photo_y1), (photo_x2, photo_y2)],
            fill=(255, 255, 255, 255),
            outline=photo_border + (255,),
            width=max(1, sc(2)),
        )

        # Inner recessed shadow along top and left edges
        draw.rectangle([(photo_x1, photo_y1), (photo_x2, min(photo_y2, photo_y1 + max(1, sc(3))))], fill=(15, 23, 42, 20))
        draw.rectangle([(photo_x1, photo_y1), (min(photo_x2, photo_x1 + max(1, sc(2))), photo_y2)], fill=(15, 23, 42, 20))

        qr_x = (new_w - qr_w) // 2
        qr_y = photo_y1 + (photo_y2 - photo_y1 - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ink = _ensure_readable_ink(text_rgba, (253, 252, 251), dark_fallback=_ensure_readable_ink(bg_color, (253, 252, 251)))
            _draw_centered_text(draw, (card_x1, photo_y2, card_x2, card_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "price_tag":
        string_h = sc(28)
        taper_h = sc(60)
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(20), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.8)) if text else int(round(padding * 1.5))
        new_h = int(round(string_h + qr_h + padding * 3.5 + taper_h + label_h))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        y_peak = padding + string_h
        y_top = y_peak + taper_h
        y_bottom = new_h - padding - 1
        hx = new_w // 2
        hy = y_peak + sc(24)
        taper_offset = max(sc(34), int(round((new_w - padding * 2) * 0.16)))
        bt = max(sc(4), int(round(border_thickness * 0.7))) if border_thickness > 0 else 0

        # Twine loop above eyelet (quadratic Bezier arc)
        twine_pts = []
        p0x, p0y = hx - sc(10), sc(6)
        p1x, p1y = hx, hy - sc(4)
        p2x, p2y = hx + sc(10), sc(6)
        for step in range(17):
            t = step / 16.0
            bx = (1 - t) ** 2 * p0x + 2 * (1 - t) * t * p1x + t ** 2 * p2x
            by = (1 - t) ** 2 * p0y + 2 * (1 - t) * t * p1y + t ** 2 * p2y
            twine_pts.append((bx, by))
        draw.line(twine_pts, fill=(148, 163, 184, 255), width=max(2, sc(3)))

        def tag_poly(ins):
            sh_off = int(round(ins * 0.5))
            return [
                (padding + ins, y_top + sh_off),
                (hx - taper_offset + sh_off, y_peak + ins),
                (hx + taper_offset - sh_off, y_peak + ins),
                (new_w - padding - 1 - ins, y_top + sh_off),
                (new_w - padding - 1 - ins, y_bottom - ins),
                (padding + ins, y_bottom - ins),
            ]

        if bt > 0:
            draw.polygon(tag_poly(0), fill=bg_color + (255,))
            draw.polygon(tag_poly(bt), fill=(255, 255, 255, 255))
        else:
            draw.polygon(tag_poly(0), fill=(255, 255, 255, 255))

        # Subtle inner stitched accent line
        stitch_pts = tag_poly(bt + sc(6))
        stitch_color = _mix_rgb((255, 255, 255), bg_color, 0.25)
        for i in range(len(stitch_pts)):
            ax, ay = stitch_pts[i]
            bx, by = stitch_pts[(i + 1) % len(stitch_pts)]
            seg_len = math.hypot(bx - ax, by - ay)
            if seg_len < 1:
                continue
            dash_step = max(4, sc(10))
            dash_len = max(2, sc(6))
            d = 0.0
            while d < seg_len:
                d2 = min(seg_len, d + dash_len)
                t1, t2 = d / seg_len, d2 / seg_len
                draw.line([(ax + (bx - ax) * t1, ay + (by - ay) * t1), (ax + (bx - ax) * t2, ay + (by - ay) * t2)], fill=stitch_color + (255,), width=max(1, sc(2)))
                d += dash_step

        # Punched grommet hole via alpha mask + eyelet ring
        hr = max(sc(5), sc(9))
        alpha = new_img.split()[3]
        a_draw = ImageDraw.Draw(alpha)
        a_draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=0)
        new_img.putalpha(alpha)
        draw = ImageDraw.Draw(new_img)
        ring_r = hr + sc(2)
        draw.ellipse([hx - ring_r, hy - ring_r, hx + ring_r, hy + ring_r], outline=bg_color + (255,), width=max(2, sc(3)))

        qr_x = (new_w - qr_w) // 2
        qr_y = y_top + (y_bottom - bt - label_h - y_top - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            lbl_y1 = y_bottom - bt - label_h
            lbl_x1 = padding + bt
            lbl_x2 = new_w - padding - 1 - bt
            lbl_y2 = y_bottom - bt
            if lbl_y2 > lbl_y1 and lbl_x2 > lbl_x1:
                draw.rounded_rectangle(
                    [(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)],
                    radius=sc(4),
                    corners=(False, False, True, True),
                    fill=bg_color + (255,),
                )
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (lbl_x1, lbl_y1, lbl_x2, lbl_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "browser_window":
        header_h = sc(50)
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(20), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.8)) if text else 0
        new_h = int(round(qr_h + padding * 3.5 + header_h + label_h))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding - 1
        card_y2 = new_h - padding - 1
        b_rad = max(sc(12), corner_radius)
        bt = max(2, int(round(border_thickness * 0.55))) if border_thickness > 0 else 0

        # Subtle soft shadow
        draw.rounded_rectangle([(card_x1, card_y1 + sc(4)), (card_x2, card_y2 + sc(4))], radius=b_rad, fill=(15, 23, 42, 26))

        # White window body
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=b_rad, fill=(255, 255, 255, 255))

        in_x1 = card_x1 + bt
        in_y1 = card_y1 + bt
        in_x2 = card_x2 - bt
        in_y2 = card_y2 - bt
        in_r = max(0, b_rad - bt)

        # Tinted chrome header bar + separator line
        hdr_tint = _mix_rgb((255, 255, 255), bg_color, 0.10)
        draw.rounded_rectangle([(in_x1, in_y1), (in_x2, in_y1 + header_h)], radius=in_r, corners=(True, True, False, False), fill=hdr_tint + (255,))
        sep_color = _mix_rgb((255, 255, 255), bg_color, 0.22)
        draw.rectangle([(in_x1, in_y1 + header_h - max(1, sc(2))), (in_x2, in_y1 + header_h)], fill=sep_color + (255,))

        # macOS traffic lights
        cy = in_y1 + header_h // 2
        dot_r = max(2, sc(5))
        for idx, col in enumerate(((255, 95, 86), (255, 189, 46), (39, 201, 63))):
            dx = in_x1 + sc(18) + idx * sc(15)
            draw.ellipse([dx - dot_r, cy - dot_r, dx + dot_r, cy + dot_r], fill=col + (255,))

        # Sleek URL bar with mini lock glyph + skeleton line
        addr_x1 = in_x1 + sc(64)
        addr_x2 = max(addr_x1 + sc(40), in_x2 - sc(16))
        addr_h = sc(24)
        addr_y1 = cy - addr_h // 2
        addr_y2 = addr_y1 + addr_h
        addr_border = _mix_rgb((255, 255, 255), bg_color, 0.25)
        draw.rounded_rectangle([(addr_x1, addr_y1), (addr_x2, addr_y2)], radius=addr_h // 2, fill=(255, 255, 255, 255), outline=addr_border + (255,), width=max(1, sc(1)))

        # Mini padlock inside URL bar
        lk_x = addr_x1 + sc(10)
        lk_r = max(2, sc(3))
        draw.arc([lk_x + sc(1), cy - sc(4), lk_x + sc(1) + lk_r * 2, cy - sc(4) + lk_r * 2], start=180, end=0, fill=(100, 116, 139, 255), width=max(1, sc(1)))
        draw.rectangle([(lk_x, cy - sc(1)), (lk_x + sc(6), cy + sc(4))], fill=(100, 116, 139, 255))

        skel_w = min(int(round((addr_x2 - addr_x1) * 0.45)), sc(72))
        draw.rounded_rectangle([(lk_x + sc(12), cy - sc(2)), (lk_x + sc(12) + skel_w, cy + sc(2))], radius=sc(2), fill=(203, 213, 225, 255))

        # Bottom label banner
        if text:
            lbl_y1 = in_y2 - label_h
            draw.rounded_rectangle([(in_x1, lbl_y1), (in_x2, in_y2)], radius=in_r, corners=(False, False, True, True), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (in_x1, lbl_y1, in_x2, in_y2), text, f_lbl, ink + (255,))

        # Outer border stroke
        if bt > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=b_rad, outline=bg_color + (255,), width=bt)

        content_top = in_y1 + header_h
        content_bot = in_y2 - label_h
        qr_x = (new_w - qr_w) // 2
        qr_y = content_top + (content_bot - content_top - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        return new_img

    elif text_template == "coffee_mug":
        handle_w = sc(54)
        steam_h = sc(24)
        mug_w = int(round(qr_w + padding * 2.6))
        new_w = padding + mug_w + handle_w + padding
        f_lbl, _, _ = get_fitted_font(text, max(20, mug_w - sc(16)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.45)) if text else sc(14)
        mug_h = int(round(qr_h + padding * 2.2 + label_h + sc(10)))
        new_h = padding + steam_h + mug_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        mug_x1 = padding
        mug_y1 = padding + steam_h
        mug_x2 = mug_x1 + mug_w
        mug_y2 = mug_y1 + mug_h
        mug_cx = mug_x1 + mug_w // 2
        bt = max(2, int(round(border_thickness * 0.55))) if border_thickness > 0 else max(2, sc(4))

        for dx in (-sc(18), sc(18)):
            sx = mug_cx + dx
            s_pts = _cubic_pts((sx, mug_y1 - sc(5)), (sx - sc(8), mug_y1 - sc(14)), (sx + sc(8), mug_y1 - sc(20)), (sx, padding), 14)
            draw.line(s_pts, fill=(148, 163, 184, 184), width=max(2, sc(3)), joint="curve")

        h_top_y = mug_y1 + mug_h * 0.24
        h_bot_y = mug_y1 + mug_h * 0.70
        h_mid_y = (h_top_y + h_bot_y) / 2.0
        h_tip_x = mug_x2 + handle_w - sc(8)
        h_pts = _cubic_pts((mug_x2 - sc(4), h_top_y), (h_tip_x, h_top_y - sc(6)), (h_tip_x, h_bot_y + sc(6)), (mug_x2 - sc(4), h_bot_y), 20)
        draw.line(h_pts, fill=bg_color + (255,), width=max(sc(10), sc(14)), joint="curve")
        hi_pts = _cubic_pts((mug_x2 + sc(2), h_top_y + sc(2)), (h_tip_x - sc(5), h_mid_y - sc(16)), (h_tip_x - sc(5), h_mid_y + sc(16)), (mug_x2 + sc(2), h_bot_y - sc(2)), 20)
        draw.line(hi_pts, fill=_mix_rgb((255, 255, 255), bg_color, 0.35) + (255,), width=max(sc(3), sc(5)), joint="curve")

        bot_r = min(sc(34), int(round(mug_w * 0.16)))
        body_pts = []
        for cx_a, cy_a, rr, a0, a1 in [
            (mug_x2 - sc(6), mug_y1 + sc(6), sc(6), -90, 0),
            (mug_x2 - bot_r, mug_y2 - bot_r, bot_r, 0, 90),
            (mug_x1 + bot_r, mug_y2 - bot_r, bot_r, 90, 180),
            (mug_x1 + sc(6), mug_y1 + sc(6), sc(6), 180, 270),
        ]:
            for s in range(9):
                ang = math.radians(a0 + (a1 - a0) * (s / 8.0))
                body_pts.append((cx_a + rr * math.cos(ang), cy_a + rr * math.sin(ang)))

        mug_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        m_draw = ImageDraw.Draw(mug_layer)
        m_draw.rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], fill=(255, 255, 255, 255))
        m_draw.rectangle([(mug_x1, mug_y1), (mug_x2, mug_y1 + sc(12))], fill=_mix_rgb((255, 255, 255), bg_color, 0.14) + (255,))
        if text:
            lbl_y1 = mug_y2 - label_h
            m_draw.rectangle([(mug_x1, lbl_y1), (mug_x2, mug_y2)], fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(m_draw, (mug_x1, lbl_y1, mug_x2, mug_y2 - sc(1)), text, f_lbl, ink + (255,))

        mug_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(mug_mask).polygon(body_pts, fill=255)
        new_img.paste(mug_layer, (0, 0), mug_mask)
        draw = ImageDraw.Draw(new_img)

        draw.line(body_pts + [body_pts[0]], fill=bg_color + (255,), width=bt, joint="curve")

        qr_x = mug_cx - qr_w // 2
        qr_y = mug_y1 + sc(14) + (mug_h - sc(14) - (label_h if text else bt) - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        return new_img

    elif text_template == "award_badge":
        diag = math.hypot(qr_w, qr_h)
        f_lbl, tw_lbl, _ = get_fitted_font(text, max(20, qr_w - sc(10)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.1)) if text else 0
        clearance = max(sc(10), int(round(padding * 0.55)))
        r_inner = int(math.ceil(diag / 2.0 + clearance))
        ring_w = max(sc(10), int(round(border_thickness * 1.05)))
        r_outer = r_inner + ring_w
        lobe_r = max(sc(10), int(round(r_outer * 0.085)))
        ribbon_h = max(sc(66), int(round(padding * 3.2)))
        side_margin = lobe_r + padding
        new_w = int(math.ceil((r_outer + side_margin) * 2))
        cx = new_w // 2
        cy = padding + lobe_r + r_outer
        new_h = cy + r_outer + ribbon_h

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        # Twin folded swallowtail ribbon tails
        tail_y0 = int(round(cy + r_outer * 0.65))
        tail_y1 = new_h - padding
        tail_half = max(sc(22), int(round(r_outer * 0.22)))
        tail_spread = max(sc(42), int(round(r_outer * 0.42)))
        tail_main_col = _shade_rgb(bg_color, -26)
        tail_fold_col = _shade_rgb(bg_color, -45)

        for d_dir in (-1, 1):
            inner_x = cx + d_dir * sc(8)
            outer_x = cx + d_dir * tail_spread
            mid_x = (inner_x + outer_x) / 2.0
            tip_shift = d_dir * sc(16)
            draw.polygon([
                (inner_x, tail_y0),
                (outer_x, tail_y0 - sc(8)),
                (outer_x + tip_shift, tail_y1),
                (int(round(mid_x + tip_shift * 0.85)), tail_y1 - sc(16)),
                (int(round(inner_x + tip_shift * 0.5)), tail_y1),
            ], fill=tail_main_col + (255,))
            draw.polygon([
                (inner_x, tail_y0),
                (int(round(inner_x + d_dir * tail_half * 0.35)), tail_y0),
                (int(round(inner_x + tip_shift * 0.5 + d_dir * tail_half * 0.28)), tail_y1 - sc(4)),
                (int(round(inner_x + tip_shift * 0.5)), tail_y1),
            ], fill=tail_fold_col + (255,))

        # 20-lobe scalloped rosette perimeter
        lobes = 20
        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], fill=bg_color + (255,))
        for i in range(lobes):
            ang = (i * math.pi * 2.0) / lobes
            lx = cx + (r_outer - lobe_r * 0.25) * math.cos(ang)
            ly = cy + (r_outer - lobe_r * 0.25) * math.sin(ang)
            draw.ellipse([lx - lobe_r, ly - lobe_r, lx + lobe_r, ly + lobe_r], fill=bg_color + (255,))

        # Accent ring + clean circular white QR well (zero QR corner clipping!)
        acc_col = _mix_rgb((255, 255, 255), bg_color, 0.22)
        draw.ellipse([cx - r_inner - sc(4), cy - r_inner - sc(4), cx + r_inner + sc(4), cy + r_inner + sc(4)], fill=acc_col + (255,))
        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=(255, 255, 255, 255))

        new_img.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)

        # Sculpted floating banner across bottom rim
        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.4)), int(round(r_outer * 1.15))))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = int(round(cy + r_outer - label_h * 0.45))
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1 + sc(3)), (ban_x2, ban_y2 + sc(3))], radius=max(1, label_h // 2), fill=(15, 23, 42, 51))
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, label_h // 2), fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(3)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "vintage_stamp":
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        
        # Draw solid background in frame color
        draw.rectangle([(card_x1, card_y1), (card_x2, card_y2)], fill=bg_color)
        
        # Scallop holes along edges
        hole_r = max(2, sc(7))
        step_hole = max(6, sc(24))
        # Top and bottom edges
        for x in range(card_x1 + sc(15), card_x2, step_hole):
            draw.ellipse([x - hole_r, card_y1 - hole_r, x + hole_r, card_y1 + hole_r], fill=(255, 255, 255, 0))
            draw.ellipse([x - hole_r, card_y2 - hole_r, x + hole_r, card_y2 + hole_r], fill=(255, 255, 255, 0))
        # Left and right edges
        for y in range(card_y1 + sc(15), card_y2, step_hole):
            draw.ellipse([card_x1 - hole_r, y - hole_r, card_x1 + hole_r, y + hole_r], fill=(255, 255, 255, 0))
            draw.ellipse([card_x2 - hole_r, y - hole_r, card_x2 + hole_r, y + hole_r], fill=(255, 255, 255, 0))
            
        # Draw inner stamp body in white
        bt = border_thickness if border_thickness > 0 else max(2, sc(6))
        draw.rectangle([(card_x1 + bt, card_y1 + bt), (card_x2 - bt, card_y2 - bt)], fill=(255, 255, 255, 255))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = card_y1 + bt + (card_y2 - card_y1 - bt * 2 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Write text at bottom
        if text:
            lbl_y1 = card_y2 - bt - label_h
            lbl_y2 = card_y2 - bt
            draw.rectangle([(card_x1 + bt, lbl_y1), (card_x2 - bt, lbl_y2)], fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "chat_bubble":
        tail_h = sc(24)
        header_h = sc(40)
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, _ = get_fitted_font(text, max_label_w - sc(24), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.6)) if text else padding
        new_h = int(round(qr_h + padding * 3.5 + tail_h + label_h + header_h))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        bx1 = padding
        by1 = padding
        bx2 = new_w - padding - 1
        by2 = new_h - padding - tail_h
        bt = max(sc(4), int(round(border_thickness * 0.7)) if border_thickness > 0 else sc(6))
        b_rad = max(sc(14), corner_radius)

        def draw_bubble_pass(ins, fill_rgba):
            x1, y1, x2, y2 = bx1 + ins, by1 + ins, bx2 - ins, by2 - ins
            r = max(sc(4), b_rad - ins)
            tx_tip = bx2 - sc(20) - ins * 0.4
            ty_tip = new_h - padding - 1 - ins * 1.3
            tx_start = bx2 - sc(56)
            tx_end = bx2 - sc(24) - ins
            draw.rounded_rectangle([(x1, y1), (x2, y2)], radius=r, fill=fill_rgba)
            pts = [(tx_end, y2 - 2)]
            for s in range(1, 9):
                t = s / 8.0
                cx1, cy1 = tx_end + sc(2), ty_tip - sc(4)
                px = (1 - t) ** 2 * tx_end + 2 * (1 - t) * t * cx1 + t ** 2 * tx_tip
                py = (1 - t) ** 2 * y2 + 2 * (1 - t) * t * cy1 + t ** 2 * ty_tip
                pts.append((px, py))
            for s in range(1, 9):
                t = s / 8.0
                cx2, cy2 = tx_start + sc(10), y2 + sc(4)
                px = (1 - t) ** 2 * tx_tip + 2 * (1 - t) * t * cx2 + t ** 2 * tx_start
                py = (1 - t) ** 2 * ty_tip + 2 * (1 - t) * t * cy2 + t ** 2 * y2
                pts.append((px, py))
            pts.append((tx_start, y2 - 2))
            draw.polygon(pts, fill=fill_rgba)

        draw_bubble_pass(0, bg_color + (255,))
        draw_bubble_pass(bt, (255, 255, 255, 255))

        # Language-neutral messenger header bar (avatar + typing dots + online status dot)
        hdr_x1 = bx1 + bt
        hdr_y1 = by1 + bt
        hdr_x2 = bx2 - bt
        hdr_y2 = hdr_y1 + header_h
        hdr_r = max(0, b_rad - bt)
        draw.rounded_rectangle([(hdr_x1, hdr_y1), (hdr_x2, hdr_y2)], radius=hdr_r, corners=(True, True, False, False), fill=bg_color + (255,))

        hdr_cy = hdr_y1 + header_h // 2
        av_x = hdr_x1 + sc(22)
        av_r = sc(11)
        draw.ellipse([av_x - av_r, hdr_cy - av_r, av_x + av_r, hdr_cy + av_r], fill=_mix_rgb(bg_color, (255, 255, 255), 0.24) + (255,))
        hr_a = max(2, sc(3.5))
        draw.ellipse([av_x - hr_a, hdr_cy - sc(2.5) - hr_a, av_x + hr_a, hdr_cy - sc(2.5) + hr_a], fill=(255, 255, 255, 255))
        sh_r = max(3, sc(6))
        draw.pieslice([av_x - sh_r, hdr_cy + sc(6.5) - sh_r, av_x + sh_r, hdr_cy + sc(6.5) + sh_r], start=180, end=0, fill=(255, 255, 255, 255))

        for i in range(3):
            dcx = av_x + sc(22) + i * sc(10)
            dr = max(1, sc(3))
            d_col = _mix_rgb(bg_color, (255, 255, 255), 0.55 + i * 0.2)
            draw.ellipse([dcx - dr, hdr_cy - dr, dcx + dr, hdr_cy + dr], fill=d_col + (255,))

        dot_x = bx2 - bt - sc(20)
        dot_r = max(3, sc(5.5))
        draw.ellipse([dot_x - dot_r, hdr_cy - dot_r, dot_x + dot_r, hdr_cy + dot_r], fill=(34, 197, 94, 255), outline=(255, 255, 255, 220), width=max(1, sc(2)))

        body_top = hdr_y2
        body_bot = by2 - bt - label_h - sc(8) if text else by2 - bt
        qr_x = (new_w - qr_w) // 2
        qr_y = body_top + (body_bot - body_top - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            hdr_w = hdr_x2 - hdr_x1
            lbl_w = min(hdr_w - sc(16), max(tw_lbl + int(round(padding * 2.2)), sc(120)))
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_x2 = lbl_x1 + lbl_w
            lbl_y1 = by2 - bt - label_h - sc(4)
            pill_h = max(sc(10), label_h - sc(4))
            lbl_y2 = lbl_y1 + pill_h
            draw.rounded_rectangle([(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)], radius=pill_h // 2, fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (lbl_x1, lbl_y1, lbl_x2, lbl_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "vinyl_record":
        sleeve_w = qr_w + padding * 4
        rr = int(qr_h * 0.52)
        sr = int(rr * 0.30)
        
        sx1 = padding
        sy1 = padding
        sx2 = sleeve_w - padding
        
        # Position vinyl center so label is fully outside the sleeve
        rx = sx2 + sr + sc(18)
        new_w = rx + rr + padding
        
        # Fit font for label
        max_label_w = sleeve_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + label_h
        sy2 = new_h - padding
        
        # Detect sleeve background from QR corner to blend seamlessly with dark/light themes
        try:
            corner_px = qr_img.getpixel((0, 0))
            if len(corner_px) == 4 and corner_px[3] > 10:
                sleeve_bg = (corner_px[0], corner_px[1], corner_px[2], 255)
            else:
                sleeve_bg = (255, 255, 255, 255)
        except Exception:
            sleeve_bg = (255, 255, 255, 255)
            
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Vertical center for QR, notch, and vinyl disc
        qr_x = sx1 + (sx2 - sx1 - qr_w) // 2
        qr_y = sy1 + (sy2 - sy1 - label_h - qr_h) // 2
        ry = qr_y + qr_h // 2
        
        # 1. Draw vinyl record peeking out on the right
        # Soft shadow
        draw.ellipse([rx - rr + sc(4), ry - rr + sc(4), rx + rr + sc(4), ry + rr + sc(4)], fill=(0, 0, 0, 70))
        # Main vinyl disc (deep obsidian black)
        draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill="#111114", outline="#36363e", width=max(1, sc(2)))
        draw.ellipse([rx - rr + sc(3), ry - rr + sc(3), rx + rr - sc(3), ry + rr - sc(3)], outline="#222228", width=max(1, sc(1)))
        
        # Concentric grooves with track gaps
        dead_wax = sr + sc(16)
        step = max(3, sc(6))
        track_gap1 = int(rr * 0.72)
        track_gap2 = int(rr * 0.52)
        
        for r in range(rr - sc(8), dead_wax, -step):
            if abs(r - track_gap1) < sc(4) or abs(r - track_gap2) < sc(4):
                continue
            col = "#2c2c34" if (r // step) % 2 == 0 else "#1a1a20"
            draw.ellipse([rx - r, ry - r, rx + r, ry + r], outline=col, width=max(1, sc(1)))
            
        # Dead wax area & runout spiral
        draw.ellipse([rx - dead_wax, ry - dead_wax, rx + dead_wax, ry + dead_wax], outline="#22222a", width=max(1, sc(1)))
        draw.arc([rx - dead_wax + sc(4), ry - dead_wax + sc(4), rx + dead_wax - sc(4), ry + dead_wax - sc(4)], start=20, end=200, fill="#2a2a34", width=max(1, sc(1)))
        
        # Center record label
        draw.ellipse([rx - sr, ry - sr, rx + sr, ry + sr], fill=bg_color, outline="#0a0a0c", width=max(1, sc(1)))
        draw.ellipse([rx - sr + sc(6), ry - sr + sc(6), rx + sr - sc(6), ry + sr - sc(6)], outline=(0, 0, 0, 70), width=max(1, sc(1)))
        draw.ellipse([rx - sr + sc(12), ry - sr + sc(12), rx + sr - sc(12), ry + sr - sc(12)], outline=(255, 255, 255, 70), width=max(1, sc(1)))
        
        # Center spindle hole with silver grommet ring
        spindle_r = max(2, sc(5))
        grommet_r = spindle_r + max(1, sc(2))
        draw.ellipse([rx - grommet_r, ry - grommet_r, rx + grommet_r, ry + grommet_r], fill="#c0c0c8")
        draw.ellipse([rx - spindle_r, ry - spindle_r, rx + spindle_r, ry + spindle_r], fill="#000000")
        
        # 2. Draw Record Sleeve using a separate layer with notch cutout (never corrupts vinyl disc underneath)
        s_rad = sc(16)
        notch_w = sc(22)
        notch_h = sc(38)
        
        sleeve_img = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(sleeve_img)
        
        # Outer sleeve body
        s_draw.rounded_rectangle([(sx1, sy1), (sx2, sy2)], radius=s_rad, fill=sleeve_bg)
        # Cutout notch cleanly on the sleeve layer ONLY
        s_draw.ellipse([sx2 - notch_w, ry - notch_h, sx2 + notch_w, ry + notch_h], fill=(0, 0, 0, 0))
        
        # Border outline
        if border_thickness > 0:
            s_draw.rounded_rectangle([(sx1, sy1), (sx2, sy2)], radius=s_rad, outline=bg_color, width=border_thickness)
            # Re-clear notch inside and stroke notch curve
            s_draw.ellipse([sx2 - notch_w, ry - notch_h, sx2 + notch_w, ry + notch_h], fill=(0, 0, 0, 0))
            s_draw.arc([sx2 - notch_w, ry - notch_h, sx2 + notch_w, ry + notch_h], start=90, end=270, fill=bg_color, width=border_thickness)
            
        new_img.alpha_composite(sleeve_img)
        draw = ImageDraw.Draw(new_img)
        
        # 3. Paste QR centered in the sleeve
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # 4. Sleeve text label at bottom
        if text:
            lbl_y1 = sy2 - label_h
            lbl_y2 = sy2 - border_thickness
            bot_r = max(0, s_rad - border_thickness)
            draw.rounded_rectangle([(sx1 + border_thickness, lbl_y1), 
                                    (sx2 - border_thickness, lbl_y2)], 
                                   radius=bot_r, fill=bg_color)
            
            tx = sx1 + (sx2 - sx1 - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "security_shield":
        new_w = int(round(qr_w + padding * 4.4))
        max_label_w = int(round(new_w - padding * 4.4))
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(16), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else padding
        crest_h = sc(30)
        tip_h = sc(48)
        new_h = int(round(padding + crest_h + qr_h + padding * 1.6 + label_h + tip_h + padding))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        bt = max(sc(5), int(round(border_thickness * 0.75)) if border_thickness > 0 else sc(8))
        sh_x1 = padding
        sh_x2 = new_w - padding - 1
        sh_top_peak = padding + sc(12)
        sh_shoulder_y = sh_top_peak + sc(20)
        sh_curve_y = new_h - padding - tip_h - sc(8)
        sh_tip_y = new_h - padding - 1

        def shield_pts(ins):
            x1, x2 = sh_x1 + ins, sh_x2 - ins
            top_y = sh_top_peak + ins
            sh_y = sh_shoulder_y + ins * 0.6
            c_y = sh_curve_y - ins * 0.4
            bot_y = sh_tip_y - ins * 1.1
            pts = [(cx, top_y), (x2, sh_y), (x2, c_y)]
            for s in range(1, 13):
                t = s / 12.0
                mt = 1.0 - t
                pts.append((mt**2 * x2 + 2 * mt * t * x2 + t**2 * cx, mt**2 * c_y + 2 * mt * t * (bot_y - sc(12)) + t**2 * bot_y))
            for s in range(1, 13):
                t = s / 12.0
                mt = 1.0 - t
                pts.append((mt**2 * cx + 2 * mt * t * x1 + t**2 * x1, mt**2 * bot_y + 2 * mt * t * (bot_y - sc(12)) + t**2 * c_y))
            pts.append((x1, sh_y))
            return pts

        draw.polygon(shield_pts(0), fill=bg_color + (255,))
        bevel_pts = shield_pts(max(2, int(round(bt * 0.4))))
        draw.line(bevel_pts + [bevel_pts[0]], fill=_mix_rgb((255, 255, 255), bg_color, 0.35) + (255,), width=max(2, sc(2)), joint="curve")

        inner_pts = shield_pts(bt)
        draw.polygon(inner_pts, fill=(255, 255, 255, 255))

        if text:
            ban_top = sh_curve_y - label_h - sc(4)
            v_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
            v_draw = ImageDraw.Draw(v_layer)
            v_draw.rectangle([(sh_x1, ban_top), (sh_x2, sh_tip_y)], fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(v_draw, (sh_x1, ban_top, sh_x2, ban_top + label_h + sc(4)), text, f_lbl, ink + (255,))
            v_mask = Image.new("L", (new_w, new_h), 0)
            ImageDraw.Draw(v_mask).polygon(inner_pts, fill=255)
            new_img.paste(v_layer, (0, 0), v_mask)
            draw = ImageDraw.Draw(new_img)

        # Verified crest medallion
        badge_y = sh_top_peak + sc(6)
        brr = sc(16)
        draw.ellipse([cx - brr, badge_y - brr, cx + brr, badge_y + brr], fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(3)))
        chk_ink = _ensure_readable_ink((255, 255, 255), bg_color)
        draw.line(
            [(cx - sc(6), badge_y + sc(1)), (cx - sc(1.5), badge_y + sc(5.5)), (cx + sc(7), badge_y - sc(4.5))],
            fill=chk_ink + (255,),
            width=max(2, sc(3)),
            joint="curve",
        )

        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(sh_shoulder_y + padding * 0.9))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        return new_img

    elif text_template == "laptop_mockup":
        deck_h = sc(30)
        deck_lip = sc(6)
        deck_flare = sc(18)
        side_pad = padding + deck_flare + sc(14)
        new_w = qr_w + side_pad * 2
        f_lbl, _, _ = get_fitted_font(text, qr_w + padding * 2 - sc(16), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else 0
        bez_pad = sc(12)
        screen_h = qr_h + padding * 2 + bez_pad
        new_h = padding + screen_h + deck_h + deck_lip + (sc(12) + label_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        scr_x1 = side_pad - sc(10)
        scr_w = qr_w + sc(20) + padding * 2
        scr_x2 = scr_x1 + scr_w
        scr_y1 = padding
        scr_y2 = scr_y1 + screen_h
        cx = new_w // 2

        draw.rounded_rectangle([(scr_x1, scr_y1), (scr_x2, scr_y2)], radius=sc(14), corners=(True, True, False, False), fill=(15, 23, 42, 255), outline=(100, 116, 139, 255), width=max(2, sc(2)))

        cam_r = max(2, sc(3))
        draw.ellipse([cx - cam_r, scr_y1 + sc(7) - cam_r, cx + cam_r, scr_y1 + sc(7) + cam_r], fill=(51, 65, 85, 255))
        led_r = max(1, sc(1.5))
        draw.ellipse([cx + sc(8) - led_r, scr_y1 + sc(7) - led_r, cx + sc(8) + led_r, scr_y1 + sc(7) + led_r], fill=(34, 197, 94, 255))

        draw.rounded_rectangle([(scr_x1 + bez_pad, scr_y1 + bez_pad), (scr_x2 - bez_pad, scr_y2 - sc(8))], radius=sc(6), fill=(255, 255, 255, 255))

        qr_x = (new_w - qr_w) // 2
        qr_y = scr_y1 + bez_pad + (screen_h - bez_pad - sc(8) - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        deck_y1 = scr_y2
        deck_y2 = deck_y1 + deck_h
        draw.polygon([(scr_x1, deck_y1), (scr_x2, deck_y1), (scr_x2 + deck_flare, deck_y2), (scr_x1 - deck_flare, deck_y2)], fill=(203, 213, 225, 255))
        draw.polygon([
            (scr_x1 + sc(16), deck_y1 + sc(5)),
            (scr_x2 - sc(16), deck_y1 + sc(5)),
            (scr_x2 - sc(8), deck_y1 + int(round(deck_h * 0.56))),
            (scr_x1 + sc(8), deck_y1 + int(round(deck_h * 0.56))),
        ], fill=(148, 163, 184, 255))

        draw.rounded_rectangle([(scr_x1 - deck_flare, deck_y2), (scr_x2 + deck_flare, deck_y2 + deck_lip)], radius=sc(6), corners=(False, False, True, True), fill=(100, 116, 139, 255))
        draw.rounded_rectangle([(cx - sc(24), deck_y2), (cx + sc(24), deck_y2 + max(2, sc(4)))], radius=sc(2), fill=(71, 85, 105, 255))

        if text:
            ban_y1 = deck_y2 + deck_lip + sc(10)
            ban_w = min(new_w - padding * 2, scr_w + deck_flare)
            ban_x1 = (new_w - ban_w) // 2
            ban_x2 = ban_x1 + ban_w
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=min(sc(10), label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "chef_hat":
        new_w = int(round(qr_w + padding * 4.8))
        f_lbl, _, _ = get_fitted_font(text, max(20, qr_w + padding - sc(12)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        band_h = max(sc(42), int(round(font_sz_approx + padding * 1.45))) if text else max(sc(28), int(round(padding * 1.4)))
        bt = max(sc(4), int(round(border_thickness * 0.6)) if border_thickness > 0 else sc(5))
        puff_pad = sc(56)
        cx = new_w // 2
        crown_bot = int(round(padding + puff_pad + qr_h + padding * 1.6))
        new_h = crown_bot + band_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cuff_w = int(round(qr_w + padding * 2.2))
        cuff_x1 = cx - cuff_w // 2
        cuff_x2 = cuff_x1 + cuff_w
        crown_cy = padding + sc(56)
        lobes = [
            (cx - cuff_w * 0.50, crown_cy + sc(14), sc(40)),
            (cx + cuff_w * 0.50, crown_cy + sc(14), sc(40)),
            (cx - cuff_w * 0.26, crown_cy - sc(6), sc(44)),
            (cx + cuff_w * 0.26, crown_cy - sc(6), sc(44)),
            (cx, crown_cy - sc(14), sc(50)),
        ]

        for lx, ly, lr in lobes:
            draw.ellipse([lx - lr - bt, ly - lr - bt, lx + lr + bt, ly + lr + bt], fill=bg_color + (255,))
        draw.rectangle([(cuff_x1 - bt, crown_cy + sc(10)), (cuff_x2 + bt, crown_bot)], fill=bg_color + (255,))

        for lx, ly, lr in lobes:
            draw.ellipse([lx - lr, ly - lr, lx + lr, ly + lr], fill=(255, 255, 255, 255))
        draw.rectangle([(cuff_x1, crown_cy + sc(10)), (cuff_x2, crown_bot)], fill=(255, 255, 255, 255))

        for px in (cx - sc(38), cx, cx + sc(38)):
            draw.line([(px, crown_cy - sc(14)), (px, crown_cy + sc(12))], fill=(203, 213, 225, 255), width=max(2, sc(2)))

        new_img.paste(qr_img, (cx - qr_w // 2, crown_cy + sc(18)), qr_img)

        draw.rounded_rectangle([(cuff_x1 - bt, crown_bot), (cuff_x2 + bt, crown_bot + band_h)], radius=sc(10), corners=(False, False, True, True), fill=bg_color + (255,))
        draw.rectangle([(cuff_x1, crown_bot + sc(4)), (cuff_x2, crown_bot + sc(4) + max(2, sc(2)))], fill=_mix_rgb(bg_color, (255, 255, 255), 0.24) + (255,))

        if text:
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (cuff_x1, crown_bot, cuff_x2, crown_bot + band_h), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "game_console":
        controls_h = sc(122)
        new_w = int(round(qr_w + padding * 4.5))
        max_label_w = int(round(new_w - padding * 4.5))
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(16), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.5)) if text else 0
        bez_pad = sc(14)
        bezel_top = int(round(padding * 1.6))
        bezel_h = qr_h + bez_pad * 2 + sc(8)
        new_h = bezel_top + bezel_h + controls_h + (label_h + sc(10) if text else padding) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        def asym_rrect_pts(x1, y1, x2, y2, r_tl, r_tr, r_br, r_bl):
            pts = []
            for cx_a, cy_a, rr, a0, a1 in [
                (x2 - r_tr, y1 + r_tr, r_tr, -90, 0),
                (x2 - r_br, y2 - r_br, r_br, 0, 90),
                (x1 + r_bl, y2 - r_bl, r_bl, 90, 180),
                (x1 + r_tl, y1 + r_tl, r_tl, 180, 270),
            ]:
                for s in range(9):
                    ang = math.radians(a0 + (a1 - a0) * (s / 8.0))
                    pts.append((cx_a + rr * math.cos(ang), cy_a + rr * math.sin(ang)))
            return pts

        cx1, cy1 = padding, padding
        cx2, cy2 = new_w - padding - 1, new_h - padding - 1
        bt = max(2, int(round(border_thickness * 0.5))) if border_thickness > 0 else sc(4)
        shell_bg = _mix_rgb((241, 245, 249), bg_color, 0.10)
        br_corner = max(sc(28), corner_radius * 2)
        shell_pts = asym_rrect_pts(cx1, cy1, cx2, cy2, sc(16), sc(16), br_corner, sc(16))
        draw.polygon(shell_pts, fill=shell_bg + (255,))
        draw.line(shell_pts + [shell_pts[0]], fill=bg_color + (255,), width=bt, joint="curve")

        # Glossy LCD bezel with signature asymmetric bottom-right curve
        scr_bez_x1 = int(round(cx1 + padding * 0.85))
        scr_bez_x2 = int(round(cx2 - padding * 0.85))
        scr_bez_y1 = bezel_top
        scr_bez_y2 = bezel_top + bezel_h
        bez_pts = asym_rrect_pts(scr_bez_x1, scr_bez_y1, scr_bez_x2, scr_bez_y2, sc(10), sc(10), sc(20), sc(10))
        draw.polygon(bez_pts, fill=(30, 41, 59, 255))

        led_x = scr_bez_x1 + sc(8)
        led_y = int(round(bezel_top + bezel_h * 0.42))
        led_r = max(2, sc(3))
        draw.ellipse([led_x - led_r, led_y - led_r, led_x + led_r, led_y + led_r], fill=(239, 68, 68, 255))

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        qr_y = bezel_top + bez_pad
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(4), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        ctrl_mid_y = bezel_top + bezel_h + sc(48)
        d_cx = int(round(cx1 + padding * 1.5 + sc(16)))
        arm_len = max(sc(28), sc(34))
        arm_w = max(sc(8), sc(11))
        draw.rounded_rectangle([(d_cx - arm_w // 2, ctrl_mid_y - arm_len // 2), (d_cx + arm_w // 2, ctrl_mid_y + arm_len // 2)], radius=sc(3), fill=(51, 65, 85, 255))
        draw.rounded_rectangle([(d_cx - arm_len // 2, ctrl_mid_y - arm_w // 2), (d_cx + arm_len // 2, ctrl_mid_y + arm_w // 2)], radius=sc(3), fill=(51, 65, 85, 255))
        pivot_r = max(2, int(round(arm_w * 0.35)))
        draw.ellipse([d_cx - pivot_r, ctrl_mid_y - pivot_r, d_cx + pivot_r, ctrl_mid_y + pivot_r], fill=(30, 41, 59, 255))

        btn_area_x = int(round(cx2 - padding * 1.6 - sc(26)))
        btn_r = max(sc(9), sc(11.5))
        for bpx, bpy in ((btn_area_x, ctrl_mid_y + sc(11)), (btn_area_x + sc(26), ctrl_mid_y - sc(9))):
            draw.ellipse([bpx - btn_r, bpy + sc(2) - btn_r, bpx + btn_r, bpy + sc(2) + btn_r], fill=(15, 23, 42, 64))
            draw.ellipse([bpx - btn_r, bpy - btn_r, bpx + btn_r, bpy + btn_r], fill=bg_color + (255,))

        pill_y = ctrl_mid_y + sc(38)
        draw.rounded_rectangle([(new_w // 2 - sc(30), pill_y), (new_w // 2 - sc(6), pill_y + sc(7))], radius=sc(3), fill=(100, 116, 139, 255))
        draw.rounded_rectangle([(new_w // 2 + sc(6), pill_y), (new_w // 2 + sc(30), pill_y + sc(7))], radius=sc(3), fill=(100, 116, 139, 255))

        for i in range(4):
            gx = cx2 - sc(46) + i * sc(8)
            gy = ctrl_mid_y + sc(34) + i * sc(2)
            draw.line([(gx, gy), (gx + sc(8), gy + sc(14))], fill=(148, 163, 184, 255), width=max(2, sc(2)))

        if text:
            ban_w = int(round((cx2 - cx1) - padding * 1.7))
            ban_x1 = (new_w - ban_w) // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = int(round(cy2 - label_h - padding * 0.55))
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=min(sc(10), label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "map_pin":
        diag = math.hypot(qr_w, qr_h)
        f_lbl, tw_lbl, _ = get_fitted_font(text, qr_w, text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.15)) if text else 0
        clearance = max(sc(10), int(round(padding * 0.55)))
        r_inner = int(math.ceil(diag / 2.0 + clearance))
        ring_w = max(sc(14), int(round(border_thickness * 1.25)))
        r_outer = r_inner + ring_w
        pointer_h = max(sc(64), int(round(r_outer * 0.55)))
        shadow_gap = sc(14)
        new_w = (r_outer + padding) * 2
        cx = new_w // 2
        cy = padding + r_outer
        tip_y = cy + r_outer + pointer_h
        new_h = tip_y + shadow_gap + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        sh_rx = int(round(r_outer * 0.36))
        sh_ry = max(sc(5), sc(8))
        draw.ellipse([cx - sh_rx, tip_y + sc(4) - sh_ry, cx + sh_rx, tip_y + sc(4) + sh_ry], fill=(15, 23, 42, 42))

        ang = 0.44
        tan_x = r_outer * math.cos(ang)
        tan_y = cy + r_outer * math.sin(ang)
        cone_pts = [(cx - tan_x, tan_y)]
        for s in range(1, 13):
            t = s / 12.0
            mt = 1.0 - t
            cone_pts.append((mt**2 * (cx - tan_x) + 2 * mt * t * (cx - tan_x * 0.55) + t**2 * cx, mt**2 * tan_y + 2 * mt * t * (tip_y - pointer_h * 0.38) + t**2 * tip_y))
        for s in range(1, 13):
            t = s / 12.0
            mt = 1.0 - t
            cone_pts.append((mt**2 * cx + 2 * mt * t * (cx + tan_x * 0.55) + t**2 * (cx + tan_x), mt**2 * tip_y + 2 * mt * t * (tip_y - pointer_h * 0.38) + t**2 * tan_y))

        draw.polygon(cone_pts, fill=bg_color + (255,))
        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], fill=bg_color + (255,))

        acc_col = _mix_rgb((255, 255, 255), bg_color, 0.25)
        draw.ellipse([cx - r_inner - sc(3), cy - r_inner - sc(3), cx + r_inner + sc(3), cy + r_inner + sc(3)], fill=acc_col + (255,))
        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=(255, 255, 255, 255))

        new_img.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), int(round(r_outer * 1.08))))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = int(round(cy + r_inner + ring_w * 0.45))
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1 + sc(3)), (ban_x2, ban_y2 + sc(3))], radius=max(1, label_h // 2), fill=(15, 23, 42, 46))
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, label_h // 2), fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(2)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "rsvp_envelope":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(20), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.6)) if text else padding
        pocket_body_h = sc(62) + label_h
        card_overlap = sc(24)
        card_h = qr_h + padding * 2 + card_overlap
        new_h = padding + card_h + pocket_body_h - card_overlap + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        env_x1 = padding
        env_x2 = new_w - padding - 1
        env_y1 = int(round(padding + qr_h + padding * 1.6))
        env_y2 = new_h - padding - 1

        # Back envelope interior wall
        draw.rounded_rectangle([(env_x1, env_y1 - sc(10)), (env_x2, env_y2)], radius=sc(10), fill=_shade_rgb(bg_color, -34) + (255,))

        # Cream invitation card emerging from pocket
        card_x1 = int(round(padding * 1.75))
        card_x2 = new_w - card_x1 - 1
        card_y1 = padding
        draw.rounded_rectangle(
            [(card_x1, card_y1), (card_x2, card_y1 + card_h)],
            radius=sc(10),
            fill=(255, 253, 248, 255),
            outline=bg_color + (255,),
            width=max(2, sc(3)),
        )
        new_img.paste(qr_img, ((new_w - qr_w) // 2, card_y1 + padding), qr_img)

        # Front envelope pocket clipped to bottom rounded rect
        pocket = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        p_draw = ImageDraw.Draw(pocket)
        p_draw.rectangle([(env_x1, env_y1), (env_x2, env_y2)], fill=bg_color + (255,))
        apex_y = env_y1 + sc(42)
        side_col = _shade_rgb(bg_color, -14)
        bot_col = _shade_rgb(bg_color, -26)
        p_draw.polygon([(env_x1, env_y1), (new_w // 2, apex_y), (env_x1, env_y2)], fill=side_col + (255,))
        p_draw.polygon([(env_x2, env_y1), (new_w // 2, apex_y), (env_x2, env_y2)], fill=side_col + (255,))
        p_draw.polygon([(env_x1, env_y2), (new_w // 2, apex_y - sc(6)), (env_x2, env_y2)], fill=bot_col + (255,))

        crease_col = _mix_rgb(bg_color, (255, 255, 255), 0.35)
        lw = max(1, sc(2))
        p_draw.line([(env_x1, env_y1), (new_w // 2, apex_y), (env_x2, env_y1)], fill=crease_col + (255,), width=lw)
        p_draw.line([(env_x1, env_y2), (new_w // 2, apex_y - sc(6)), (env_x2, env_y2)], fill=crease_col + (255,), width=lw)

        if text:
            lbl_y1 = env_y2 - label_h
            p_draw.rectangle([(env_x1, lbl_y1), (env_x2, env_y2)], fill=bg_color + (255,))
            p_draw.rectangle([(env_x1, lbl_y1), (env_x2, lbl_y1 + max(1, sc(2)))], fill=_mix_rgb(bg_color, (255, 255, 255), 0.28) + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(p_draw, (env_x1, lbl_y1, env_x2, env_y2), text, f_lbl, ink + (255,))

        p_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(p_mask).rounded_rectangle([(env_x1, env_y1), (env_x2, env_y2)], radius=sc(12), corners=(False, False, True, True), fill=255)
        new_img.paste(pocket, (0, 0), p_mask)
        draw = ImageDraw.Draw(new_img)

        # Scalloped wax seal sitting cleanly above bottom band
        wax_x = new_w // 2
        wax_y = env_y1 + sc(26)
        wax_r = sc(16)
        for i in range(10):
            a = (i * math.pi * 2.0) / 10.0
            sx = wax_x + wax_r * 0.72 * math.cos(a)
            sy = wax_y + wax_r * 0.72 * math.sin(a)
            sr = wax_r * 0.36
            draw.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(185, 28, 28, 255))
        draw.ellipse([wax_x - wax_r * 0.8, wax_y - wax_r * 0.8, wax_x + wax_r * 0.8, wax_y + wax_r * 0.8], fill=(220, 38, 38, 255))
        ring_r = wax_r * 0.52
        draw.ellipse([wax_x - ring_r, wax_y - ring_r, wax_x + ring_r, wax_y + ring_r], outline=(255, 255, 255, 115), width=max(1, sc(2)))

        return new_img

    elif text_template == "diploma_scroll":
        roller_h = sc(24)
        roll_hang = sc(14)
        new_w = int(round(qr_w + padding * 4.5 + roll_hang * 2))
        sheet_w = new_w - padding * 2 - roll_hang * 2
        f_lbl, _, _ = get_fitted_font(text, sheet_w - sc(24), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else 0
        sheet_h = int(round(qr_h + padding * 2.4 + (label_h + sc(12) if text else 0)))
        new_h = padding * 2 + roller_h * 2 + sheet_h

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        sheet_x1 = padding + roll_hang
        sheet_y1 = padding + roller_h
        sheet_x2 = sheet_x1 + sheet_w
        sheet_y2 = sheet_y1 + sheet_h

        sheet_rim = _mix_rgb((255, 253, 242), bg_color, 0.35)
        draw.rectangle([(sheet_x1, sheet_y1), (sheet_x2, sheet_y2)], fill=(255, 253, 242, 255), outline=sheet_rim + (255,), width=max(2, sc(2)))

        in_m = sc(9)
        draw.rectangle([(sheet_x1 + in_m, sheet_y1 + in_m), (sheet_x2 - in_m, sheet_y2 - in_m)], outline=bg_color + (255,), width=max(2, sc(2)))
        inner_rule = _mix_rgb((255, 253, 242), bg_color, 0.45)
        draw.rectangle([(sheet_x1 + in_m + sc(4), sheet_y1 + in_m + sc(4)), (sheet_x2 - in_m - sc(4), sheet_y2 - in_m - sc(4))], outline=inner_rule + (255,), width=max(1, sc(1)))

        def draw_roller(ry):
            rx1 = padding
            rx2 = new_w - padding - 1
            draw.rounded_rectangle([(rx1, ry), (rx2, ry + roller_h)], radius=max(2, roller_h // 2), fill=_shade_rgb(bg_color, -18) + (255,))
            hi_col = _mix_rgb((255, 255, 255), bg_color, 0.38)
            draw.rounded_rectangle([(rx1 + sc(6), ry + sc(4)), (rx2 - sc(6), ry + sc(4) + max(3, sc(5)))], radius=sc(2), fill=hi_col + (255,))
            cap_w = sc(12)
            draw.rounded_rectangle([(max(0, rx1 - sc(3)), ry + sc(2)), (max(0, rx1 - sc(3)) + cap_w, ry + roller_h - sc(2))], radius=sc(4), fill=(217, 119, 6, 255))
            draw.rounded_rectangle([(min(new_w - 1, rx2 + sc(3)) - cap_w, ry + sc(2)), (min(new_w - 1, rx2 + sc(3)), ry + roller_h - sc(2))], radius=sc(4), fill=(217, 119, 6, 255))

        draw_roller(padding)
        draw_roller(sheet_y2)

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(sheet_y1 + padding * 1.15))
        draw.rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = sheet_w - sc(28)
            ban_x1 = (new_w - ban_w) // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = qr_y + qr_h + sc(12)
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=sc(6), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "pizza_slice":
        f_lbl, tw_lbl, _ = get_fitted_font(text, max(20, qr_w + padding - sc(12)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.35)) if text else 0
        mat_pad = sc(6)
        new_w = int(round(qr_w * 2.25)) + padding * 2
        slice_half_w = (new_w - padding * 2) / 2.0
        qr_need_half = qr_w / 2.0 + mat_pad + sc(16)
        crust_top_y = padding + sc(14)
        y_crust_base = crust_top_y + sc(26)
        qr_y = int(round(y_crust_base + padding * 0.55))
        min_tip_h = int(math.ceil(((qr_y - y_crust_base + qr_h + mat_pad) * slice_half_w) / max(12.0, slice_half_w - qr_need_half)))
        tip_y = max(qr_y + qr_h + sc(90), y_crust_base + min_tip_h)
        new_h = tip_y + (sc(14) + label_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        p_lx, p_rx = padding, new_w - padding

        # Golden baked top crust arc
        crust_top = _quad_pts((p_lx, y_crust_base), (cx, crust_top_y - sc(18)), (p_rx, y_crust_base), 18)
        crust_bot = _quad_pts((p_rx - sc(14), y_crust_base + sc(12)), (cx, crust_top_y + sc(6)), (p_lx + sc(14), y_crust_base + sc(12)), 18)
        crust_poly = crust_top + crust_bot
        draw.polygon(crust_poly, fill=(217, 119, 6, 255))
        draw.line(crust_poly + [crust_poly[0]], fill=bg_color + (255,), width=max(2, sc(3)), joint="curve")

        # Melted cheese triangle wide enough to frame QR without overlap
        cheese_top = _quad_pts((p_lx + sc(14), y_crust_base + sc(10)), (cx, crust_top_y + sc(14)), (p_rx - sc(14), y_crust_base + sc(10)), 18)
        cheese_poly = cheese_top + [(cx, tip_y)]
        draw.polygon(cheese_poly, fill=(254, 243, 199, 255))
        draw.line(cheese_poly + [cheese_poly[0]], fill=(245, 158, 11, 255), width=max(2, sc(3)), joint="curve")

        # Pepperoni toppings strictly outside QR box
        for ppx, ppy, ppr in (
            (p_lx + sc(42), y_crust_base + sc(32), sc(10)),
            (p_rx - sc(42), y_crust_base + sc(32), sc(10)),
            (cx - sc(14), tip_y - sc(42), sc(9)),
            (cx + sc(14), tip_y - sc(28), sc(8)),
        ):
            draw.ellipse([ppx - ppr, ppy - ppr, ppx + ppr, ppy + ppr], fill=(220, 38, 38, 255))
            gx, gy, gr = ppx - ppr * 0.25, ppy - ppr * 0.25, ppr * 0.20
            draw.ellipse([gx - gr, gy - gr, gx + gr, gy + gr], fill=(252, 165, 165, 255))

        qr_x = cx - qr_w // 2
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), qr_w + padding))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = tip_y + sc(10)
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "thought_cloud":
        f_lbl, tw_lbl, _ = get_fitted_font(text, max(20, qr_w - sc(10)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.5)) if text else 0
        bt = max(sc(4), int(round(border_thickness * 0.65)) if border_thickness > 0 else sc(6))
        body_w = qr_w + padding * 2
        body_h = int(round(qr_h + padding * 1.5 + (label_h + sc(10) if text else 0)))
        max_puff_r = max(float(sc(46)), body_w * 0.25, body_h * 0.23)
        puff_pad = int(math.ceil(max_puff_r + bt + sc(14)))
        bot_trail_pad = max(puff_pad, sc(76))
        new_w = body_w + puff_pad * 2
        new_h = puff_pad + body_h + bot_trail_pad

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        cloud_top = puff_pad
        cloud_bot = puff_pad + body_h
        cloud_left = puff_pad

        puffs = [
            (cx, cloud_top - sc(4), max(sc(46), body_w * 0.25)),
            (cloud_left + body_w * 0.20, cloud_top + sc(4), max(sc(40), body_w * 0.22)),
            (new_w - puff_pad - body_w * 0.20, cloud_top + sc(4), max(sc(40), body_w * 0.22)),
            (cloud_left - sc(4), cloud_top + body_h * 0.22, max(sc(38), body_h * 0.22)),
            (new_w - puff_pad + sc(4), cloud_top + body_h * 0.22, max(sc(38), body_h * 0.22)),
            (cloud_left - sc(8), cloud_top + body_h * 0.48, max(sc(40), body_h * 0.23)),
            (new_w - puff_pad + sc(8), cloud_top + body_h * 0.48, max(sc(40), body_h * 0.23)),
            (cloud_left - sc(4), cloud_top + body_h * 0.74, max(sc(38), body_h * 0.22)),
            (new_w - puff_pad + sc(4), cloud_top + body_h * 0.74, max(sc(38), body_h * 0.22)),
            (cloud_left + body_w * 0.22, cloud_bot - sc(4), max(sc(38), body_w * 0.21)),
            (new_w - puff_pad - body_w * 0.22, cloud_bot - sc(4), max(sc(38), body_w * 0.21)),
            (cx, cloud_bot + sc(2), max(sc(42), body_w * 0.23)),
        ]

        # Pass 1: outer cloud silhouette
        draw.rounded_rectangle([(cloud_left - sc(10), cloud_top), (cloud_left + body_w + sc(10), cloud_top + body_h)], radius=sc(24), fill=bg_color + (255,))
        for px, py, pr in puffs:
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=bg_color + (255,))

        # Pass 2: merged seamless white interior
        draw.rounded_rectangle([(cloud_left - sc(10) + bt, cloud_top + bt), (cloud_left + body_w + sc(10) - bt, cloud_top + body_h - bt)], radius=max(0, sc(24) - bt), fill=(255, 255, 255, 255))
        for px, py, pr in puffs:
            ir = max(2.0, pr - bt)
            draw.ellipse([px - ir, py - ir, px + ir, py + ir], fill=(255, 255, 255, 255))

        # 3 graduated trailing thought bubbles at bottom-left
        trail_w = max(2, int(round(bt * 0.6)))
        for bx, by, br in [
            (cloud_left + body_w * 0.22, cloud_bot + sc(24), sc(12)),
            (cloud_left + body_w * 0.13, cloud_bot + sc(46), sc(8)),
            (cloud_left + body_w * 0.06, cloud_bot + sc(62), sc(5)),
        ]:
            draw.ellipse([bx - br, by - br, bx + br, by + br], fill=(255, 255, 255, 255), outline=bg_color + (255,), width=trail_w)

        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(cloud_top + padding * 0.65))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            lbl_w = min(body_w - sc(8), max(tw_lbl + padding * 2, sc(120)))
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_x2 = lbl_x1 + lbl_w
            lbl_y1 = qr_y + qr_h + sc(10)
            lbl_y2 = lbl_y1 + label_h
            draw.rounded_rectangle([(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)], radius=max(1, label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (lbl_x1, lbl_y1, lbl_x2, lbl_y2), text, f_lbl, ink + (255,))

        return new_img
        
    elif text_template == "app_store_badge":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(32), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.8)) if text else 0
        new_h = qr_h + padding * 4 + label_h + (sc(16) if text else 0)

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x1, card_y1 = padding, padding
        card_x2, card_y2 = new_w - padding - 1, new_h - padding - 1
        c_rad = max(sc(14), corner_radius)

        card_bg = _mix_rgb((17, 24, 39), bg_color, 0.18)
        rim_col = _mix_rgb(card_bg, bg_color, 0.85)
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=c_rad, fill=card_bg + (255,), outline=rim_col + (255,), width=max(2, sc(3)))

        qr_x = (new_w - qr_w) // 2
        qr_y = card_y1 + padding
        mat_pad = sc(6)
        draw.rounded_rectangle(
            [(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)],
            radius=max(sc(6), c_rad - sc(6)),
            fill=(255, 255, 255, 255),
        )
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            btn_x1 = card_x1 + padding
            btn_x2 = card_x2 - padding
            btn_y1 = qr_y + qr_h + padding + sc(4)
            btn_y2 = card_y2 - padding
            btn_h = max(4, btn_y2 - btn_y1)
            btn_r = min(sc(12), btn_h // 2)
            draw.rounded_rectangle(
                [(btn_x1, btn_y1), (btn_x2, btn_y2)],
                radius=btn_r,
                fill=bg_color + (255,),
                outline=_mix_rgb(bg_color, (255, 255, 255), 0.35) + (255,),
                width=max(1, sc(2)),
            )
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (btn_x1, btn_y1, btn_x2, btn_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "shipping_label":
        hdr_h = sc(34)
        barcode_h = sc(32)
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, _, _ = get_fitted_font(text, max_label_w - sc(20), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.7)) if text else padding
        new_h = int(round(hdr_h + qr_h + padding * 3.5 + barcode_h + label_h + padding))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        card_x1, card_y1 = padding, padding
        card_x2, card_y2 = new_w - padding - 1, new_h - padding - 1
        card_w = card_x2 - card_x1
        bw = max(sc(3), int(round(border_thickness * 0.55)))
        rad = min(sc(10), corner_radius)

        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=rad, fill=(255, 255, 255, 255))

        hdr_tint = _mix_rgb((255, 255, 255), bg_color, 0.14)
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y1 + hdr_h)], radius=rad, corners=(True, True, False, False), fill=hdr_tint + (255,))

        p_box_x = card_x1 + sc(16)
        p_box_y = card_y1 + (hdr_h - sc(18)) // 2
        draw.rectangle([(p_box_x, p_box_y), (p_box_x + sc(18), p_box_y + sc(18))], fill=bg_color + (255,))
        draw.line([(p_box_x, p_box_y + sc(6)), (p_box_x + sc(18), p_box_y + sc(6))], fill=(255, 255, 255, 255), width=max(1, sc(2)))
        draw.line([(p_box_x + sc(9), p_box_y), (p_box_x + sc(9), p_box_y + sc(6))], fill=(255, 255, 255, 255), width=max(1, sc(2)))

        skel_col = _mix_rgb((255, 255, 255), bg_color, 0.45)
        draw.rounded_rectangle([(p_box_x + sc(28), p_box_y + sc(3)), (p_box_x + sc(28) + min(int(round(card_w * 0.38)), sc(96)), p_box_y + sc(7))], radius=sc(2), fill=skel_col + (255,))
        draw.rounded_rectangle([(p_box_x + sc(28), p_box_y + sc(11)), (p_box_x + sc(28) + min(int(round(card_w * 0.24)), sc(58)), p_box_y + sc(15))], radius=sc(2), fill=skel_col + (255,))

        draw.line([(card_x1, card_y1 + hdr_h), (card_x2, card_y1 + hdr_h)], fill=bg_color + (255,), width=max(2, sc(2)))

        qr_x = (new_w - qr_w) // 2
        qr_y = int(round(card_y1 + hdr_h + padding * 0.85))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        # Barcode cleanly ABOVE solid CTA footer bar
        bar_y1 = int(round(qr_y + qr_h + padding * 0.6))
        bar_y2 = bar_y1 + barcode_h
        div_col = _mix_rgb((255, 255, 255), bg_color, 0.35)
        draw.line([(card_x1 + sc(12), bar_y1 - sc(6)), (card_x2 - sc(12), bar_y1 - sc(6))], fill=div_col + (255,), width=max(1, sc(2)))

        bx = card_x1 + padding
        bar_idx = 0
        while bx < card_x2 - padding:
            b_thick = max(1, sc(((bar_idx * 7 + 3) % 4) + 1.5))
            if bx + b_thick > card_x2 - padding:
                break
            draw.rectangle([(bx, bar_y1), (bx + b_thick, bar_y2)], fill=(15, 23, 42, 255))
            bx += b_thick + max(2, sc(((bar_idx * 5) % 3) + 2.5))
            bar_idx += 1

        if text:
            lbl_y1 = bar_y2 + sc(10)
            if card_y2 > lbl_y1:
                draw.rounded_rectangle([(card_x1, lbl_y1), (card_x2, card_y2)], radius=rad, corners=(False, False, True, True), fill=bg_color + (255,))
                ink = _ensure_readable_ink(text_rgba, bg_color)
                _draw_centered_text(draw, (card_x1, lbl_y1, card_x2, card_y2), text, f_lbl, ink + (255,))

        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=rad, outline=bg_color + (255,), width=bw)
        return new_img

    elif text_template == "ufo_abduction":
        f_lbl, tw_lbl, _ = get_fitted_font(text, max(20, qr_w - sc(10)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else 0
        ufo_w = min(qr_w + padding, sc(170))
        ufo_h = sc(44)
        new_w = int(round(qr_w + padding * 4.5))
        ufo_y = padding + sc(22)
        qr_y = ufo_y + ufo_h + sc(28)
        new_h = qr_y + qr_h + padding + (label_h + sc(14) if text else padding)

        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        cx = new_w // 2

        draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=max(sc(14), corner_radius), fill=(9, 13, 31, 255))

        for sx, sy, sr in [
            (sc(28), sc(28), 2.2), (new_w - sc(32), sc(36), 1.8), (sc(48), sc(84), 1.4),
            (new_w - sc(50), sc(98), 2.0), (sc(22), new_h - sc(74), 1.6), (new_w - sc(26), new_h - sc(62), 2.2),
            (cx - sc(95), sc(48), 1.3), (cx + sc(92), sc(56), 1.5),
        ]:
            r_s = max(1.0, sc(sr))
            draw.ellipse([sx - r_s, sy - r_s, sx + r_s, sy + r_s], fill=(226, 232, 240, 217))

        # Layered translucent tractor beam cone
        beam_top_w = ufo_w * 0.36
        beam_bot_w = qr_w + padding * 1.8
        beam_bot_y = new_h - padding - (label_h + sc(6) if text else 0)
        beam_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        b_draw = ImageDraw.Draw(beam_layer)
        b_draw.polygon([
            (cx - beam_top_w / 2, ufo_y + ufo_h * 0.65),
            (cx + beam_top_w / 2, ufo_y + ufo_h * 0.65),
            (cx + beam_bot_w / 2, beam_bot_y),
            (cx - beam_bot_w / 2, beam_bot_y),
        ], fill=bg_color + (72,))
        b_draw.polygon([
            (cx - beam_top_w * 0.28, ufo_y + ufo_h * 0.65),
            (cx + beam_top_w * 0.28, ufo_y + ufo_h * 0.65),
            (cx + (qr_w + sc(16)) / 2, beam_bot_y),
            (cx - (qr_w + sc(16)) / 2, beam_bot_y),
        ], fill=(255, 255, 255, 26))
        new_img = Image.alpha_composite(new_img, beam_layer)
        draw = ImageDraw.Draw(new_img)

        # Cockpit cyan glass dome
        dome_rx = ufo_w * 0.24
        dome_ry = sc(20)
        dome_cy = ufo_y + sc(4)
        draw.pieslice([cx - dome_rx, dome_cy - dome_ry, cx + dome_rx, dome_cy + dome_ry], start=180, end=0, fill=(56, 189, 248, 255))
        draw.arc([cx - ufo_w * 0.08 - sc(6), ufo_y - sc(11), cx - ufo_w * 0.08 + sc(6), ufo_y + sc(1)], start=200, end=300, fill=(255, 255, 255, 140), width=max(1, sc(2)))

        # Metallic saucer disc + rim lights
        draw.ellipse([cx - ufo_w / 2, ufo_y + ufo_h * 0.10, cx + ufo_w / 2, ufo_y + ufo_h * 0.86], fill=(100, 116, 139, 255))
        draw.ellipse([cx - ufo_w * 0.44, ufo_y + ufo_h * 0.12, cx + ufo_w * 0.44, ufo_y + ufo_h * 0.56], fill=(203, 213, 225, 255))
        for i, lc in enumerate(((239, 68, 68), (250, 204, 21), (34, 197, 94), (250, 204, 21), (239, 68, 68))):
            lx = cx + (i - 2) * (ufo_w * 0.16)
            ly = ufo_y + ufo_h * 0.48 + (sc(3) if abs(i - 2) == 0 else 0)
            lr = max(2, sc(3.6))
            draw.ellipse([lx - lr, ly - lr, lx + lr, ly + lr], fill=lc + (255,))

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + padding * 2, qr_w + sc(16)))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = qr_y + qr_h + sc(12)
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle(
                [(ban_x1, ban_y1), (ban_x2, ban_y2)],
                radius=max(1, label_h // 2),
                fill=bg_color + (255,),
                outline=_mix_rgb(bg_color, (255, 255, 255), 0.35) + (255,),
                width=max(1, sc(2)),
            )
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "retro_tv_set":
        panel_w = sc(74)
        bez_pad = sc(14)
        ant_h = sc(44)
        legs_h = sc(22)
        f_lbl, _, _ = get_fitted_font(text, max(20, qr_w + panel_w - sc(16)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else sc(14)
        cab_w = qr_w + bez_pad * 2 + padding * 2 + panel_w
        new_w = cab_w + padding * 2
        cab_y1 = padding + ant_h
        scr_h = qr_h + bez_pad * 2
        cab_h = int(round(padding + scr_h + label_h + padding * 1.5))
        new_h = cab_y1 + cab_h + legs_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)

        cab_x1 = padding
        cab_x2 = cab_x1 + cab_w
        cab_y2 = cab_y1 + cab_h
        cx = new_w // 2

        # Mid-century angled wooden TV legs
        leg_col = _shade_rgb(bg_color, -34)
        draw.polygon([(cab_x1 + sc(26), cab_y2 - sc(4)), (cab_x1 + sc(42), cab_y2 - sc(4)), (cab_x1 + sc(24), cab_y2 + legs_h), (cab_x1 + sc(12), cab_y2 + legs_h)], fill=leg_col + (255,))
        draw.polygon([(cab_x2 - sc(42), cab_y2 - sc(4)), (cab_x2 - sc(26), cab_y2 - sc(4)), (cab_x2 - sc(12), cab_y2 + legs_h), (cab_x2 - sc(24), cab_y2 + legs_h)], fill=leg_col + (255,))

        # Rabbit-ear V-antennas
        draw.pieslice([cx - sc(14), cab_y1 - sc(12), cx + sc(14), cab_y1 + sc(16)], start=180, end=0, fill=(51, 65, 85, 255))
        draw.line([(cx - sc(4), cab_y1), (cx - sc(54), padding + sc(6))], fill=(71, 85, 105, 255), width=max(2, sc(4)))
        draw.line([(cx + sc(4), cab_y1), (cx + sc(50), padding + sc(2))], fill=(71, 85, 105, 255), width=max(2, sc(4)))
        for tx_a, ty_a in ((cx - sc(54), padding + sc(6)), (cx + sc(50), padding + sc(2))):
            tr = max(3, sc(5.5))
            draw.ellipse([tx_a - tr, ty_a - tr, tx_a + tr, ty_a + tr], fill=(100, 116, 139, 255))
            hr_t = max(1, sc(2))
            draw.ellipse([tx_a - sc(1) - hr_t, ty_a - sc(1) - hr_t, tx_a - sc(1) + hr_t, ty_a - sc(1) + hr_t], fill=(226, 232, 240, 255))

        # Console cabinet
        draw.rounded_rectangle([(cab_x1, cab_y1), (cab_x2, cab_y2)], radius=max(sc(16), corner_radius), fill=bg_color + (255,), outline=_shade_rgb(bg_color, -38) + (255,), width=max(2, sc(4)))

        scr_x1 = cab_x1 + padding
        scr_y1 = cab_y1 + padding
        scr_w = qr_w + bez_pad * 2
        draw.rounded_rectangle([(scr_x1, scr_y1), (scr_x1 + scr_w, scr_y1 + scr_h)], radius=sc(16), fill=(30, 41, 59, 255))

        mat_pad = sc(6)
        qr_x = scr_x1 + bez_pad
        qr_y = scr_y1 + bez_pad
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(10), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        pnl_x1 = scr_x1 + scr_w + sc(8)
        pnl_w = panel_w - sc(12)
        draw.rounded_rectangle([(pnl_x1, scr_y1), (pnl_x1 + pnl_w, scr_y1 + scr_h)], radius=sc(10), fill=_shade_rgb(bg_color, -22) + (255,))

        dial_cx = pnl_x1 + pnl_w // 2
        knob_r = min(sc(14), max(sc(9), int(round(pnl_w * 0.24))))
        for dy in (scr_y1 + sc(26), scr_y1 + sc(66)):
            draw.ellipse([dial_cx - knob_r, dy - knob_r, dial_cx + knob_r, dy + knob_r], fill=(15, 23, 42, 255))
            kr2 = knob_r * 0.58
            draw.ellipse([dial_cx - kr2, dy - kr2, dial_cx + kr2, dy + kr2], fill=(203, 213, 225, 255))
            draw.line([(dial_cx, dy - knob_r * 0.48), (dial_cx + sc(3), dy)], fill=(51, 65, 85, 255), width=max(1, sc(2)))

        grill_top = min(scr_y1 + scr_h - sc(46), scr_y1 + sc(96))
        gr_col = _shade_rgb(bg_color, -55)
        for i in range(5):
            draw.line([(dial_cx - pnl_w * 0.28, grill_top + i * sc(8)), (dial_cx + pnl_w * 0.28, grill_top + i * sc(8))], fill=gr_col + (255,), width=max(2, sc(3)))

        if text:
            ban_bg = _shade_rgb(bg_color, -30)
            ban_y1 = int(round(scr_y1 + scr_h + padding * 0.65))
            ban_x1 = cab_x1 + padding
            ban_x2 = cab_x2 - padding
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=min(sc(8), label_h // 2), fill=ban_bg + (255,))
            ink = _ensure_readable_ink(text_rgba, ban_bg)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "magic_mirror":
        new_w = qr_w + padding * 5
        f_lbl, tw_lbl, _ = get_fitted_font(text, max(20, qr_w + padding - sc(12)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.4)) if text else 0
        crown_h = sc(28)
        frame_thick = sc(16)
        inner_arch_top = padding + crown_h + frame_thick
        arch_r = (new_w - padding * 2) // 2
        inner_arch_r = arch_r - frame_thick
        qr_y = inner_arch_top + max(sc(22), int(round(inner_arch_r * 0.24)))
        sill_bot = int(round(qr_y + qr_h + padding * 1.4 + (label_h * 0.45 if text else sc(10))))
        new_h = int(math.ceil(sill_bot + (label_h * 0.65 if text else sc(12)) + padding))

        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        mx1, mx2 = padding, new_w - padding - 1
        arch_cy = padding + crown_h + arch_r

        # Crown finial spire
        crown_pts = [(cx - sc(28), padding + crown_h + sc(6))]
        for s in range(1, 9):
            t = s / 8.0
            mt = 1.0 - t
            crown_pts.append((mt**2 * (cx - sc(28)) + 2 * mt * t * (cx - sc(14)) + t**2 * cx, mt**2 * (padding + crown_h + sc(6)) + 2 * mt * t * (padding + sc(10)) + t**2 * (padding + sc(2))))
        for s in range(1, 9):
            t = s / 8.0
            mt = 1.0 - t
            crown_pts.append((mt**2 * cx + 2 * mt * t * (cx + sc(14)) + t**2 * (cx + sc(28)), mt**2 * (padding + sc(2)) + 2 * mt * t * (padding + sc(10)) + t**2 * (padding + crown_h + sc(6))))
        draw.polygon(crown_pts, fill=bg_color + (255,))
        jewel_r = sc(4)
        draw.ellipse([cx - jewel_r, padding + sc(7) - jewel_r, cx + jewel_r, padding + sc(7) + jewel_r], fill=_mix_rgb((255, 255, 255), bg_color, 0.35) + (255,))

        # Arched outer mirror frame + beveled trim
        draw.pieslice([cx - arch_r, arch_cy - arch_r, cx + arch_r, arch_cy + arch_r], start=180, end=0, fill=bg_color + (255,))
        draw.rectangle([(mx1, arch_cy), (mx2, sill_bot)], fill=bg_color + (255,))
        bevel_col = _mix_rgb((255, 255, 255), bg_color, 0.40)
        draw.arc([cx - arch_r + sc(6), arch_cy - arch_r + sc(6), cx + arch_r - sc(6), arch_cy + arch_r - sc(6)], start=180, end=0, fill=bevel_col + (255,), width=max(2, sc(2)))
        draw.line([(mx1 + sc(6), arch_cy), (mx1 + sc(6), sill_bot - sc(6)), (mx2 - sc(6), sill_bot - sc(6)), (mx2 - sc(6), arch_cy)], fill=bevel_col + (255,), width=max(2, sc(2)))

        # Reflective mirror glass well + diagonal specular streak clipped to arch
        gx1, gx2 = mx1 + frame_thick, mx2 - frame_thick
        g_bot = sill_bot - frame_thick
        glass_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        g_draw = ImageDraw.Draw(glass_layer)
        g_draw.rectangle([(gx1, inner_arch_top - sc(10)), (gx2, g_bot)], fill=_mix_rgb((238, 242, 255), bg_color, 0.14) + (255,))
        g_draw.polygon([
            (gx1, int(round(arch_cy - inner_arch_r * 0.2))),
            (gx1 + sc(58), inner_arch_top - sc(10)),
            (gx1 + sc(86), inner_arch_top - sc(10)),
            (gx1, arch_cy + sc(12)),
        ], fill=(255, 255, 255, 132))
        g_mask = Image.new("L", (new_w, new_h), 0)
        gm_draw = ImageDraw.Draw(g_mask)
        gm_draw.pieslice([cx - inner_arch_r, arch_cy - inner_arch_r, cx + inner_arch_r, arch_cy + inner_arch_r], start=180, end=0, fill=255)
        gm_draw.rectangle([(gx1, arch_cy), (gx2, g_bot)], fill=255)
        new_img.paste(glass_layer, (0, 0), g_mask)
        draw = ImageDraw.Draw(new_img)

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            plq_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), int(round(qr_w + padding * 0.8))))
            plq_x1 = cx - plq_w // 2
            plq_x2 = plq_x1 + plq_w
            plq_y1 = int(round(sill_bot - label_h * 0.45))
            plq_y2 = plq_y1 + label_h
            draw.rounded_rectangle([(plq_x1, plq_y1 + sc(3)), (plq_x2, plq_y2 + sc(3))], radius=max(1, label_h // 2), fill=(15, 23, 42, 41))
            draw.rounded_rectangle([(plq_x1, plq_y1), (plq_x2, plq_y2)], radius=max(1, label_h // 2), fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(2)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (plq_x1, plq_y1, plq_x2, plq_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "open_book":
        new_w = qr_w * 2 + padding * 5
        new_h = int(round(qr_h + padding * 3.5))

        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        cov_pad = sc(10)
        draw.rounded_rectangle([(cov_pad, cov_pad), (new_w - cov_pad - 1, new_h - cov_pad - 1)], radius=sc(12), fill=bg_color + (255,), outline=_shade_rgb(bg_color, -34) + (255,), width=max(2, sc(3)))

        page_m = sc(20)
        spine_w = sc(8)
        draw.rounded_rectangle([(page_m - sc(4), page_m + sc(3)), (new_w - page_m + sc(4), new_h - page_m)], radius=sc(6), fill=(226, 217, 200, 255))

        lx1, ly1, lx2, ly2 = page_m, page_m, cx - spine_w // 2, new_h - page_m
        rx1, ry1, rx2, ry2 = cx + spine_w // 2, page_m, new_w - page_m, new_h - page_m
        draw.rounded_rectangle([(lx1, ly1), (lx2, ly2)], radius=sc(6), fill=(255, 253, 247, 255))
        draw.rounded_rectangle([(rx1, ry1), (rx2, ry2)], radius=sc(6), fill=(255, 253, 247, 255))

        draw.rectangle([(cx - spine_w // 2, ly1), (cx + spine_w // 2, ly2)], fill=(210, 200, 188, 255))
        draw.polygon([(cx - sc(8), ly2 - sc(2)), (cx + sc(8), ly2 - sc(2)), (cx + sc(8), ly2 + sc(14)), (cx, ly2 + sc(8)), (cx - sc(8), ly2 + sc(14))], fill=_shade_rgb(bg_color, -22) + (255,))

        qx = rx1 + (rx2 - rx1 - qr_w) // 2
        qy = ry1 + (ry2 - ry1 - qr_h) // 2
        draw.rectangle([(qx - sc(4), qy - sc(4)), (qx + qr_w + sc(4), qy + qr_h + sc(4))], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qx, qy), qr_img)

        left_w = lx2 - lx1
        left_cx = (lx1 + lx2) // 2
        left_cy = (ly1 + ly2) // 2
        rule_col = _mix_rgb((255, 253, 247), bg_color, 0.25)
        draw.rectangle([(lx1 + sc(22), ly1 + sc(22)), (lx2 - sc(22), ly1 + sc(22) + max(1, sc(2)))], fill=rule_col + (255,))
        draw.rectangle([(lx1 + sc(22), ly2 - sc(22)), (lx2 - sc(22), ly2 - sc(22) + max(1, sc(2)))], fill=rule_col + (255,))

        if text:
            card_w = left_w - sc(32)
            f_lbl, _, _ = get_fitted_font(text, card_w - sc(20), text_size)
            font_sz_approx = getattr(f_lbl, "size", text_size)
            card_h = min(ly2 - ly1 - sc(64), max(sc(64), font_sz_approx + padding * 2))
            card_x1 = left_cx - card_w // 2
            card_y1 = left_cy - card_h // 2
            card_x2 = card_x1 + card_w
            card_y2 = card_y1 + card_h
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(10), fill=bg_color + (255,))
            draw.rounded_rectangle([(card_x1 + sc(4), card_y1 + sc(4)), (card_x2 - sc(4), card_y2 - sc(4))], radius=sc(6), outline=_mix_rgb(bg_color, (255, 255, 255), 0.35) + (255,), width=max(1, sc(2)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (card_x1, card_y1, card_x2, card_y2), text, f_lbl, ink + (255,))
        else:
            line_col = _mix_rgb((255, 253, 247), bg_color, 0.20)
            for i in range(-2, 3):
                draw.rounded_rectangle([(lx1 + sc(28), left_cy + i * sc(18)), (lx2 - sc(28), left_cy + i * sc(18) + sc(4))], radius=sc(2), fill=line_col + (255,))

        return new_img

    elif text_template == "padlock":
        shackle_r = int(qr_w * 0.42) + padding
        shackle_thick = max(sc(16), sc(24))
        f_lbl, _, _ = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.6)) if text else padding
        new_w = qr_w + padding * 4
        shackle_top = padding
        body_y1 = shackle_top + shackle_r + sc(18)
        body_h = int(round(qr_h + padding * 2.5 + label_h))
        new_h = body_y1 + body_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        arch_cy = shackle_top + shackle_r

        # Brushed steel U-shackle + inner specular highlight with smooth arc + vertical legs
        draw.arc([cx - shackle_r, shackle_top, cx + shackle_r, shackle_top + shackle_r * 2], start=180, end=0, fill=(100, 116, 139, 255), width=shackle_thick)
        draw.rectangle([(cx - shackle_r, arch_cy), (cx - shackle_r + shackle_thick, body_y1 + sc(6))], fill=(100, 116, 139, 255))
        draw.rectangle([(cx + shackle_r - shackle_thick, arch_cy), (cx + shackle_r, body_y1 + sc(6))], fill=(100, 116, 139, 255))

        hi_inset = max(2, int(round(shackle_thick * 0.29)))
        hi_w = max(2, int(round(shackle_thick * 0.42)))
        draw.arc([cx - shackle_r + hi_inset, shackle_top + hi_inset, cx + shackle_r - hi_inset, shackle_top + shackle_r * 2 - hi_inset], start=180, end=0, fill=(203, 213, 225, 255), width=hi_w)
        draw.rectangle([(cx - shackle_r + hi_inset, arch_cy), (cx - shackle_r + hi_inset + hi_w, body_y1 + sc(4))], fill=(203, 213, 225, 255))
        draw.rectangle([(cx + shackle_r - hi_inset - hi_w, arch_cy), (cx + shackle_r - hi_inset, body_y1 + sc(4))], fill=(203, 213, 225, 255))

        # Metallic collar rings at body entry
        col_w = shackle_thick + sc(8)
        col_h = sc(8)
        draw.rounded_rectangle([(cx - shackle_r - sc(4), body_y1 - col_h + sc(2)), (cx - shackle_r - sc(4) + col_w, body_y1 + sc(2))], radius=sc(3), fill=(71, 85, 105, 255))
        draw.rounded_rectangle([(cx + shackle_r - shackle_thick - sc(4), body_y1 - col_h + sc(2)), (cx + shackle_r - shackle_thick - sc(4) + col_w, body_y1 + sc(2))], radius=sc(3), fill=(71, 85, 105, 255))

        body_x1 = padding
        body_x2 = new_w - padding - 1
        body_y2 = body_y1 + body_h
        b_rad = max(sc(18), corner_radius)
        draw.rounded_rectangle([(body_x1, body_y1), (body_x2, body_y2)], radius=b_rad, fill=bg_color + (255,))
        draw.rounded_rectangle(
            [(body_x1 + sc(2), body_y1 + sc(2)), (body_x2 - sc(2), body_y2 - sc(2))],
            radius=max(0, b_rad - sc(2)),
            outline=_mix_rgb(bg_color, (255, 255, 255), 0.25) + (255,),
            width=max(2, sc(2)),
        )

        qr_x = (new_w - qr_w) // 2
        qr_y = body_y1 + int(round(padding * 1.1))
        plate_pad = sc(6)
        draw.rounded_rectangle([(qr_x - plate_pad, qr_y - plate_pad), (qr_x + qr_w + plate_pad, qr_y + qr_h + plate_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            plate_y1 = qr_y + qr_h + sc(12)
            plate_y2 = body_y2 - sc(10)
            plate_h = max(4, plate_y2 - plate_y1)
            plate_bg = _shade_rgb(bg_color, -28)
            draw.rounded_rectangle([(qr_x - plate_pad, plate_y1), (qr_x + qr_w + plate_pad, plate_y2)], radius=min(sc(8), plate_h // 2), fill=plate_bg + (255,))
            ink = _ensure_readable_ink(text_rgba, plate_bg)
            _draw_centered_text(draw, (qr_x - plate_pad, plate_y1, qr_x + qr_w + plate_pad, plate_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "vertical_card_badge":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        hole_radius = sc(12)
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 4 + th_lbl + sc(40)
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        draw.ellipse([(new_w//2 - hole_radius, sc(15)), (new_w//2 + hole_radius, sc(15) + hole_radius*2)], fill=(255, 255, 255, 0))
        
        qr_y = padding + sc(30)
        new_img.paste(qr_img, (padding, qr_y), qr_img)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = qr_y + qr_h + padding + (new_h - (qr_y + qr_h + padding) - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
        return new_img

    elif text_template == "vertical_ribbon_left":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, int((qr_h + padding * 2) * 0.75), text_size) if text else (None, 0, 0)
        ribbon_w = max(sc(52), int(th_lbl + padding * 1.5)) if th_lbl > 0 else max(sc(52), padding * 2)
        new_w = qr_w + padding * 2 + ribbon_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_x1 = max(0, ribbon_w - sc(6))
        draw.rounded_rectangle([(card_x1, 0), (new_w - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1 + border_thickness//2, border_thickness//2), 
                                    (new_w - 1 - border_thickness//2, new_h - 1 - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        new_img.paste(qr_img, (ribbon_w + padding, padding), qr_img)
        
        r_color = hex_to_rgb(bg_color) if isinstance(bg_color, str) else bg_color
        notch_d = max(sc(16), int(ribbon_w * 0.35))
        ribbon_pts = [(0, 0), (ribbon_w - 1, 0), (ribbon_w - 1, new_h - 1), (ribbon_w // 2, new_h - 1 - notch_d), (0, new_h - 1)]
        draw.polygon(ribbon_pts, fill=r_color)
        
        if text:
            rotated_text = render_clean_text(text, f_lbl, text_color, angle=90)
            rot_w, rot_h = rotated_text.size
            tx = (ribbon_w - rot_w) // 2
            available_h = new_h - notch_d
            ty = (available_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img

    elif text_template == "vertical_ribbon_right":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, int((qr_h + padding * 2) * 0.75), text_size) if text else (None, 0, 0)
        ribbon_w = max(sc(52), int(th_lbl + padding * 1.5)) if th_lbl > 0 else max(sc(52), padding * 2)
        new_w = qr_w + padding * 2 + ribbon_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_x2 = min(new_w, new_w - ribbon_w + sc(6))
        draw.rounded_rectangle([(0, 0), (card_x2 - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(border_thickness//2, border_thickness//2), 
                                    (card_x2 - 1 - border_thickness//2, new_h - 1 - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        new_img.paste(qr_img, (padding, padding), qr_img)
        
        r_color = hex_to_rgb(bg_color) if isinstance(bg_color, str) else bg_color
        rx = new_w - ribbon_w
        notch_d = max(sc(16), int(ribbon_w * 0.35))
        ribbon_pts = [(rx, 0), (new_w - 1, 0), (new_w - 1, new_h - 1), (rx + ribbon_w // 2, new_h - 1 - notch_d), (rx, new_h - 1)]
        draw.polygon(ribbon_pts, fill=r_color)
        
        if text:
            rotated_text = render_clean_text(text, f_lbl, text_color, angle=270)
            rot_w, rot_h = rotated_text.size
            tx = rx + (ribbon_w - rot_w) // 2
            available_h = new_h - notch_d
            ty = (available_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img

    elif text_template == "vertical_side_badge_left":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_h - padding * 4, text_size) if text else (None, 0, 0)
        badge_w = max(sc(50), th_lbl + padding * 2) if th_lbl > 0 else max(sc(50), padding * 3)
        badge_h = qr_h - padding * 2
        new_w = qr_w + padding * 2 + badge_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Draw the badge capsule first
        by1 = (new_h - badge_h) // 2
        by2 = by1 + badge_h
        draw.rounded_rectangle([(0, by1), (badge_w * 2, by2)], radius=badge_w//2, fill=bg_color)
        
        # 2. Draw the card on top of the capsule's right half
        draw.rounded_rectangle([(badge_w, 0), (new_w - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(badge_w + border_thickness//2, border_thickness//2), 
                                    (new_w - 1 - border_thickness//2, new_h - 1 - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        new_img.paste(qr_img, (badge_w + padding, padding), qr_img)
        
        if text:
            rotated_text = render_clean_text(text, f_lbl, text_color, angle=90)
            rot_w, rot_h = rotated_text.size
            tx = (badge_w - rot_w) // 2
            ty = by1 + (badge_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img

    elif text_template == "vertical_side_badge_right":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_h - padding * 4, text_size) if text else (None, 0, 0)
        badge_w = max(sc(50), th_lbl + padding * 2) if th_lbl > 0 else max(sc(50), padding * 3)
        badge_h = qr_h - padding * 2
        new_w = qr_w + padding * 2 + badge_w
        new_h = qr_h + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Draw the badge capsule first
        bx1 = new_w - badge_w * 2
        by1 = (new_h - badge_h) // 2
        by2 = by1 + badge_h
        draw.rounded_rectangle([(bx1, by1), (new_w - 1, by2)], radius=badge_w//2, fill=bg_color)
        
        # 2. Draw the card on top of the capsule's left half
        card_w = new_w - badge_w
        draw.rounded_rectangle([(0, 0), (card_w - 1, new_h - 1)], radius=corner_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(border_thickness//2, border_thickness//2), 
                                    (card_w - 1 - border_thickness//2, new_h - 1 - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
                                   
        new_img.paste(qr_img, (padding, padding), qr_img)
        
        if text:
            rotated_text = render_clean_text(text, f_lbl, text_color, angle=270)
            rot_w, rot_h = rotated_text.size
            tx = card_w + (badge_w - rot_w) // 2
            ty = by1 + (badge_h - rot_h) // 2
            new_img.paste(rotated_text, (tx, ty), rotated_text)
            
        return new_img
        
    elif text_template == "menu_board":
        board_pad = max(sc(14), int(round(padding * 0.85)))
        board_w = qr_w + board_pad * 2
        board_h = qr_h + board_pad * 2
        leg_w = max(sc(10), int(round(padding * 0.65)))
        leg_h = max(sc(28), int(round(padding * 1.4)))
        f_lbl, _, _ = get_fitted_font(text, board_w - sc(12), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        plank_h = int(round(font_sz_approx + padding * 1.4)) if text else max(sc(22), padding)
        frame_thick = max(sc(8), int(round(padding * 0.45)))
        new_w = board_w + frame_thick * 2 + leg_w * 2
        new_h = padding + plank_h + board_h + frame_thick + leg_h

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        leg_col = _shade_rgb(bg_color, -28)
        draw.polygon([(leg_w, padding + sc(10)), (leg_w + frame_thick, padding + sc(10)), (sc(14), int(round(new_h - padding * 0.3))), (sc(4), int(round(new_h - padding * 0.3)))], fill=leg_col + (255,))
        draw.polygon([(new_w - leg_w - frame_thick, padding + sc(10)), (new_w - leg_w, padding + sc(10)), (new_w - sc(4), int(round(new_h - padding * 0.3))), (new_w - sc(14), int(round(new_h - padding * 0.3)))], fill=leg_col + (255,))

        outer_x1 = leg_w
        outer_y1 = padding
        outer_x2 = new_w - leg_w - 1
        outer_y2 = outer_y1 + plank_h + board_h + frame_thick
        draw.rounded_rectangle([(outer_x1, outer_y1), (outer_x2, outer_y2)], radius=sc(12), fill=bg_color + (255,))

        sep_col = _mix_rgb(bg_color, (255, 255, 255), 0.20)
        draw.rectangle([(outer_x1 + frame_thick, outer_y1 + plank_h - max(1, sc(2))), (outer_x2 - frame_thick, outer_y1 + plank_h)], fill=sep_col + (255,))

        slate_x1 = outer_x1 + frame_thick
        slate_y1 = outer_y1 + plank_h
        slate_x2 = slate_x1 + board_w
        slate_y2 = slate_y1 + board_h
        draw.rounded_rectangle([(slate_x1, slate_y1), (slate_x2, slate_y2)], radius=sc(6), fill=(30, 36, 43, 255))

        chalk_col = (90, 96, 102, 255)
        cx_a, cy_a, cx_b, cy_b = slate_x1 + sc(6), slate_y1 + sc(6), slate_x2 - sc(6), slate_y2 - sc(6)
        dash, gap = max(2, sc(6)), max(2, sc(5))
        lw = max(1, sc(2))
        for x in range(cx_a, cx_b, dash + gap):
            x2d = min(cx_b, x + dash)
            draw.line([(x, cy_a), (x2d, cy_a)], fill=chalk_col, width=lw)
            draw.line([(x, cy_b), (x2d, cy_b)], fill=chalk_col, width=lw)
        for y in range(cy_a, cy_b, dash + gap):
            y2d = min(cy_b, y + dash)
            draw.line([(cx_a, y), (cx_a, y2d)], fill=chalk_col, width=lw)
            draw.line([(cx_b, y), (cx_b, y2d)], fill=chalk_col, width=lw)

        mat_pad = sc(6)
        qr_x = (new_w - qr_w) // 2
        qr_y = slate_y1 + board_pad
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(6), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (outer_x1, outer_y1, outer_x2, outer_y1 + plank_h), text, f_lbl, ink + (255,))
        else:
            flourish_col = _mix_rgb(bg_color, (255, 255, 255), 0.45)
            fy = outer_y1 + plank_h // 2
            draw.rounded_rectangle([(new_w // 2 - sc(26), fy - sc(2)), (new_w // 2 + sc(26), fy + sc(2))], radius=sc(2), fill=flourish_col + (255,))

        return new_img

    elif text_template == "wine_glass":
        bowl_w = int(round(qr_w + padding * 4.2))
        new_w = bowl_w + padding * 2
        f_lbl, _, _ = get_fitted_font(text, max(20, bowl_w - sc(16)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.3)) if text else 0
        bowl_top_y = padding
        bowl_h = int(round(qr_h + padding * 2.8))
        bowl_bot_y = bowl_top_y + bowl_h
        stem_h = max(sc(42), int(round(padding * 2.2)))
        foot_h = max(sc(14), sc(16))
        new_h = bowl_bot_y + stem_h + foot_h + (sc(8) + label_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        bt = max(2, int(round(border_thickness * 0.45))) if border_thickness > 0 else max(2, sc(4))
        half_w = bowl_w / 2.0

        bowl_pts = [(cx - half_w * 0.86, bowl_top_y), (cx + half_w * 0.86, bowl_top_y)]
        bowl_pts += _cubic_pts((cx + half_w * 0.86, bowl_top_y), (cx + half_w * 1.04, bowl_top_y + bowl_h * 0.62), (cx + half_w * 0.65, bowl_bot_y), (cx + sc(5), bowl_bot_y), 16)[1:]
        bowl_pts.append((cx - sc(5), bowl_bot_y))
        bowl_pts += _cubic_pts((cx - sc(5), bowl_bot_y), (cx - half_w * 0.65, bowl_bot_y), (cx - half_w * 1.04, bowl_top_y + bowl_h * 0.62), (cx - half_w * 0.86, bowl_top_y), 16)[1:]

        draw.polygon(bowl_pts, fill=(255, 255, 255, 255))

        wave_y = bowl_top_y + bowl_h * 0.56
        w_pts = _quad_pts((0, wave_y), (cx - half_w * 0.4, wave_y - sc(10)), (cx, wave_y), 10)
        w_pts += _quad_pts((cx, wave_y), (cx + half_w * 0.4, wave_y + sc(10)), (new_w, wave_y), 10)[1:]
        w_pts += [(new_w, bowl_bot_y + sc(10)), (0, bowl_bot_y + sc(10))]
        w_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        ImageDraw.Draw(w_layer).polygon(w_pts, fill=_mix_rgb((255, 255, 255), bg_color, 0.24) + (255,))
        b_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(b_mask).polygon(bowl_pts, fill=255)
        new_img.paste(w_layer, (0, 0), b_mask)
        draw = ImageDraw.Draw(new_img)

        draw.line(bowl_pts + [bowl_pts[0]], fill=bg_color + (255,), width=bt, joint="curve")

        stem_w = max(sc(8), sc(10))
        foot_y = bowl_bot_y + stem_h
        draw.rectangle([(cx - stem_w // 2, bowl_bot_y - sc(2)), (cx + stem_w // 2, foot_y + sc(2))], fill=bg_color + (255,))

        foot_w = int(round(bowl_w * 0.58))
        draw.ellipse([cx - foot_w // 2, foot_y, cx + foot_w // 2, foot_y + foot_h], fill=bg_color + (255,))

        mat_pad = sc(5)
        qr_x = cx - qr_w // 2
        qr_y = int(round(bowl_top_y + padding * 0.85))
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(6), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(qr_w + padding, foot_w + padding))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = foot_y + foot_h + sc(6)
            ban_y2 = ban_y1 + label_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=min(sc(10), label_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "burger_shape":
        new_w = int(round(qr_w + padding * 5.2))
        bun_w = new_w - padding * 2
        f_lbl, _, _ = get_fitted_font(text, max(20, bun_w - sc(24)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        bun_top_h = sc(56)
        let_h = sc(16)
        qr_wrap_h = int(round(qr_h + padding * 1.1))
        patty_h = sc(20)
        bun_bot_h = max(sc(42), int(round(font_sz_approx + padding * 1.4))) if text else sc(34)
        new_h = padding + bun_top_h + let_h + qr_wrap_h + patty_h + bun_bot_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        bun_x1 = padding
        bun_x2 = bun_x1 + bun_w
        bun_top_y = padding + bun_top_h

        # Domed brioche top bun + sesame seeds
        draw.pieslice([bun_x1, bun_top_y - bun_top_h, bun_x2, bun_top_y + bun_top_h], start=180, end=0, fill=bg_color + (255,))
        seed_col = _mix_rgb(bg_color, (255, 255, 255), 0.72) + (255,)
        for dx, dy in ((-sc(46), -sc(18)), (-sc(14), -sc(36)), (sc(18), -sc(32)), (sc(48), -sc(18)), (0, -sc(16))):
            sx_c, sy_c = cx + dx, bun_top_y + dy
            draw.ellipse([sx_c - sc(5), sy_c - sc(2.8), sx_c + sc(5), sy_c + sc(2.8)], fill=seed_col)

        # Wavy fresh green lettuce
        let_pts = [(bun_x1 - sc(6), bun_top_y + let_h * 0.45)]
        waves = 6
        seg_w = (bun_w + sc(12)) / float(waves)
        for i in range(waves):
            wx = bun_x1 - sc(6) + (i + 0.5) * seg_w
            nx = bun_x1 - sc(6) + (i + 1.0) * seg_w
            let_pts += _quad_pts(let_pts[-1], (wx, bun_top_y + let_h * 1.45), (nx, bun_top_y + let_h * 0.45), 6)[1:]
        let_pts += [(bun_x2 + sc(6), bun_top_y), (bun_x1 - sc(6), bun_top_y)]
        draw.polygon(let_pts, fill=(34, 197, 94, 255))

        wrap_y1 = bun_top_y + sc(10)
        wrap_y2 = wrap_y1 + qr_wrap_h
        draw.polygon([(bun_x1 + sc(6), wrap_y1), (bun_x1 + sc(32), wrap_y1), (bun_x1 + sc(16), wrap_y1 + sc(22))], fill=(250, 204, 21, 255))
        draw.polygon([(bun_x2 - sc(6), wrap_y1), (bun_x2 - sc(32), wrap_y1), (bun_x2 - sc(16), wrap_y1 + sc(22))], fill=(250, 204, 21, 255))

        wrap_w = qr_w + sc(20)
        draw.rounded_rectangle([(cx - wrap_w // 2, wrap_y1), (cx + wrap_w // 2, wrap_y2)], radius=sc(10), fill=(255, 255, 255, 255), outline=_mix_rgb((255, 255, 255), bg_color, 0.35) + (255,), width=max(2, sc(2)))
        new_img.paste(qr_img, (cx - qr_w // 2, wrap_y1 + (qr_wrap_h - qr_h) // 2), qr_img)

        pat_y1 = wrap_y2 - sc(4)
        draw.rounded_rectangle([(bun_x1 - sc(6), pat_y1), (bun_x2 + sc(6), pat_y1 + patty_h)], radius=max(2, patty_h // 2), fill=_shade_rgb(bg_color, -48) + (255,))

        bot_y1 = pat_y1 + patty_h - sc(2)
        bot_y2 = bot_y1 + bun_bot_h
        draw.rounded_rectangle([(bun_x1, bot_y1), (bun_x2, bot_y2)], radius=sc(22), corners=(False, False, True, True), fill=bg_color + (255,))
        draw.rounded_rectangle([(bun_x1, bot_y1), (bun_x2, bot_y1 + sc(12))], radius=sc(6), corners=(True, True, False, False), fill=bg_color + (255,))

        if text:
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (bun_x1, bot_y1, bun_x2, bot_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "plate_fork_knife":
        diag = math.hypot(qr_w, qr_h)
        clearance = max(sc(10), int(round(padding * 0.5)))
        r_well = int(math.ceil(diag / 2.0 + clearance))
        rim_w = max(sc(16), int(round(padding * 0.9)))
        r_plate = r_well + rim_w
        plate_d = r_plate * 2
        ut_w = max(sc(34), int(round(padding * 1.9)))
        ut_gap = sc(10)
        f_lbl, tw_lbl, _ = get_fitted_font(text, plate_d - sc(16), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.35)) if text else 0
        new_w = padding + ut_w + ut_gap + plate_d + ut_gap + ut_w + padding
        new_h = padding + plate_d + (sc(12) + lbl_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        pcx = new_w // 2
        pcy = padding + r_plate

        draw.ellipse([pcx - r_plate, pcy + sc(4) - r_plate, pcx + r_plate, pcy + sc(4) + r_plate], fill=(15, 23, 42, 36))
        draw.ellipse([pcx - r_plate, pcy - r_plate, pcx + r_plate, pcy + r_plate], fill=(255, 255, 255, 255), outline=bg_color + (255,), width=max(2, sc(3)))
        mid_r = r_well + int(round(rim_w * 0.45))
        draw.ellipse([pcx - mid_r, pcy - mid_r, pcx + mid_r, pcy + mid_r], outline=_mix_rgb((255, 255, 255), bg_color, 0.35) + (255,), width=max(2, sc(2)))
        draw.ellipse([pcx - r_well, pcy - r_well, pcx + r_well, pcy + r_well], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (pcx - qr_w // 2, pcy - qr_h // 2), qr_img)

        # 4-tine fork on left
        f_cx = padding + ut_w // 2
        ut_top = int(round(pcy - r_plate * 0.72))
        ut_bot = int(round(pcy + r_plate * 0.72))
        tine_bot = ut_top + sc(42)
        draw.rounded_rectangle([(f_cx - sc(4), tine_bot - sc(4)), (f_cx + sc(4), ut_bot)], radius=sc(4), fill=bg_color + (255,))
        draw.rounded_rectangle([(f_cx - sc(11), tine_bot - sc(10)), (f_cx + sc(11), tine_bot + sc(2))], radius=sc(5), fill=bg_color + (255,))
        t_lw = max(2, sc(3))
        for dx in (-sc(9), -sc(3), sc(3), sc(9)):
            draw.line([(f_cx + dx, ut_top), (f_cx + dx, tine_bot - sc(4))], fill=bg_color + (255,), width=t_lw)

        # Curved dinner knife on right
        k_cx = new_w - padding - ut_w // 2
        blade_mid = pcy + sc(10)
        draw.rounded_rectangle([(k_cx - sc(4), blade_mid - sc(6)), (k_cx + sc(5), ut_bot)], radius=sc(4), fill=bg_color + (255,))
        knife_pts = [(k_cx - sc(4), blade_mid), (k_cx + sc(5), blade_mid), (k_cx + sc(5), ut_top + sc(16))]
        knife_pts += _quad_pts((k_cx + sc(5), ut_top + sc(16)), (k_cx + sc(5), ut_top), (k_cx - sc(4), ut_top + sc(6)), 10)[1:]
        draw.polygon(knife_pts, fill=bg_color + (255,))

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), int(round(plate_d * 0.78))))
            ban_x1 = pcx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = pcy + r_plate + sc(12)
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, lbl_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "coffee_bean":
        f_lbl, tw_lbl, _ = get_fitted_font(text, qr_w, text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.45)) if text else 0
        bean_w = int(round(qr_w + padding * 5.2))
        bean_h = int(round(qr_h + padding * 5.8 + lbl_h))
        new_w = bean_w + padding * 2
        new_h = bean_h + padding * 2

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w / 2.0
        cy = new_h / 2.0
        rx = bean_w / 2.0
        ry = bean_h / 2.0

        draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=_shade_rgb(bg_color, -24) + (255,))
        draw.ellipse([cx - rx + sc(8), cy - ry + sc(8), cx + rx - sc(8), cy + ry - sc(8)], fill=bg_color + (255,))

        crease_pts = _cubic_pts((cx - sc(8), cy - ry + sc(16)), (cx + sc(26), cy - ry * 0.35), (cx - sc(26), cy + ry * 0.35), (cx + sc(8), cy + ry - sc(16)), 24)
        draw.line(crease_pts, fill=_shade_rgb(bg_color, -55) + (255,), width=max(sc(8), sc(11)), joint="curve")

        mat_pad = sc(10)
        qr_x = int(cx - qr_w // 2)
        qr_y = int(cy - (qr_h + (lbl_h + sc(10) if text else 0)) // 2)
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(12), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = min(bean_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), qr_w + sc(12)))
            ban_x1 = int(cx - ban_w // 2)
            ban_x2 = ban_x1 + ban_w
            ban_y1 = qr_y + qr_h + mat_pad + sc(10)
            ban_y2 = ban_y1 + lbl_h
            pill_bg = _shade_rgb(bg_color, -18)
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, lbl_h // 2), fill=pill_bg + (255,), outline=(255, 255, 255, 255), width=max(2, sc(2)))
            ink = _ensure_readable_ink(text_rgba, pill_bg)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "sushi_roll":
        f_lbl, tw_lbl, _ = get_fitted_font(text, qr_w + padding, text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.45)) if text else 0
        nori_thick = sc(14)
        rice_pad = sc(18)
        body_w = qr_w + (nori_thick + rice_pad) * 2
        body_h = qr_h + (nori_thick + rice_pad) * 2
        top_chop_h = sc(24)
        new_w = body_w + padding * 2
        new_h = padding + top_chop_h + body_h + (sc(14) + lbl_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2
        bx, by = padding, padding + top_chop_h
        nori_r = max(sc(28), corner_radius * 2)

        # Pair of tapered wooden chopsticks above roll
        draw.polygon([(bx + sc(16), padding + sc(5)), (bx + body_w - sc(8), padding), (bx + body_w - sc(8), padding + sc(6)), (bx + sc(16), padding + sc(8))], fill=(146, 64, 14, 255))
        draw.polygon([(bx + sc(16), padding + sc(13)), (bx + body_w - sc(8), padding + sc(10)), (bx + body_w - sc(8), padding + sc(16)), (bx + sc(16), padding + sc(16))], fill=(180, 83, 9, 255))

        draw.rounded_rectangle([(bx, by), (bx + body_w, by + body_h)], radius=nori_r, fill=(24, 36, 27, 255))
        rice_r = max(sc(14), nori_r - nori_thick)
        draw.rounded_rectangle([(bx + nori_thick, by + nori_thick), (bx + body_w - nori_thick, by + body_h - nori_thick)], radius=rice_r, fill=(255, 255, 255, 255))

        strip_w = sc(8)
        strip_h = sc(44)
        sy_top = by + body_h // 2 - strip_h // 2
        draw.rounded_rectangle([(bx + nori_thick + sc(5), sy_top), (bx + nori_thick + sc(5) + strip_w, sy_top + strip_h)], radius=max(1, strip_w // 2), fill=(251, 113, 133, 255))
        draw.rounded_rectangle([(bx + body_w - nori_thick - sc(5) - strip_w, sy_top), (bx + body_w - nori_thick - sc(5), sy_top + strip_h)], radius=max(1, strip_w // 2), fill=(132, 204, 22, 255))

        new_img.paste(qr_img, (bx + nori_thick + rice_pad, by + nori_thick + rice_pad), qr_img)

        if text:
            ban_w = min(body_w, max(tw_lbl + int(round(padding * 2.2)), qr_w + padding))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = by + body_h + sc(14)
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=sc(10), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img


    elif text_template == "ice_cream_cone":
        diag = math.hypot(qr_w, qr_h)
        clearance = max(sc(10), int(round(padding * 0.55)))
        r_inner = int(math.ceil(diag / 2.0 + clearance))
        ring_w = max(sc(10), int(round(border_thickness * 0.9)))
        r_outer = r_inner + ring_w
        f_lbl, tw_lbl, _ = get_fitted_font(text, int(round(r_outer * 1.4)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.3)) if text else 0
        cone_h = int(round(r_outer * 1.25))
        new_w = (r_outer + padding) * 2
        cx = new_w // 2
        cy = padding + r_outer
        cone_top_y = cy + r_outer - sc(10)
        new_h = cone_top_y + cone_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cone_half = r_outer * 0.72
        cone_bot_y = new_h - padding
        cone_poly = [(cx - cone_half, cone_top_y), (cx + cone_half, cone_top_y), (cx, cone_bot_y)]

        cone_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        cl_draw = ImageDraw.Draw(cone_layer)
        cl_draw.polygon(cone_poly, fill=(245, 158, 11, 255))
        step_x = max(6, sc(20))
        for x in range(int(cx - cone_half * 2), int(cx + cone_half * 2) + step_x, step_x):
            cl_draw.line([(x, cone_top_y - sc(10)), (x + cone_h, cone_bot_y + sc(10))], fill=(180, 83, 9, 255), width=max(2, sc(2)))
            cl_draw.line([(x, cone_top_y - sc(10)), (x - cone_h, cone_bot_y + sc(10))], fill=(180, 83, 9, 255), width=max(2, sc(2)))

        cone_mask = Image.new("L", (new_w, new_h), 0)
        ImageDraw.Draw(cone_mask).polygon(cone_poly, fill=255)
        new_img.paste(cone_layer, (0, 0), cone_mask)
        draw = ImageDraw.Draw(new_img)

        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], fill=bg_color + (255,))
        dollops = 5
        dol_span = cone_half * 1.9
        dol_r = max(sc(14), dol_span / (dollops * 1.8))
        for i in range(dollops):
            dx = cx - dol_span / 2.0 + dol_span * (i / float(dollops - 1))
            dy_d = cone_top_y - sc(2)
            draw.ellipse([dx - dol_r, dy_d - dol_r, dx + dol_r, dy_d + dol_r], fill=bg_color + (255,))

        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), int(round(r_outer * 1.15))))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = cone_top_y - int(round(lbl_h * 0.45))
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, lbl_h // 2), fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(2)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "tea_pot":
        diag = math.hypot(qr_w, qr_h)
        r_inner = int(math.ceil(diag / 2.0 + max(sc(10), int(round(padding * 0.55)))))
        ring_w = max(sc(12), int(round(border_thickness * 1.1)))
        r_outer = r_inner + ring_w
        handle_w = max(sc(58), int(round(padding * 2.8)))
        spout_w = max(sc(62), int(round(padding * 3.0)))
        lid_h = sc(32)
        f_lbl, tw_lbl, _ = get_fitted_font(text, int(round(r_outer * 1.5)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.35)) if text else 0
        new_w = padding + handle_w + r_outer * 2 + spout_w + padding
        cx = padding + handle_w + r_outer
        cy = padding + lid_h + r_outer
        new_h = cy + r_outer + (sc(10) + lbl_h if text else 0) + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        h_pts = _cubic_pts(
            (cx - r_outer * 0.78, cy - r_outer * 0.45),
            (padding + sc(16), cy - r_outer * 0.58),
            (padding + sc(16), cy + r_outer * 0.58),
            (cx - r_outer * 0.78, cy + r_outer * 0.45),
            20,
        )
        draw.line(h_pts, fill=bg_color + (255,), width=max(sc(11), sc(14)), joint="curve")

        sp_tip_x = new_w - padding - sc(6)
        sp_tip_y = cy - r_outer * 0.52
        sp_pts = _cubic_pts(
            (cx + r_outer * 0.72, cy + r_outer * 0.30),
            (cx + r_outer + sc(26), cy + r_outer * 0.16),
            (sp_tip_x - sc(10), sp_tip_y + sc(28)),
            (sp_tip_x, sp_tip_y),
            16,
        )
        sp_pts.append((sp_tip_x - sc(14), sp_tip_y - sc(5)))
        sp_pts += _cubic_pts(
            (sp_tip_x - sc(14), sp_tip_y - sc(5)),
            (sp_tip_x - sc(24), sp_tip_y + sc(18)),
            (cx + r_outer + sc(12), cy - r_outer * 0.16),
            (cx + r_outer * 0.74, cy - r_outer * 0.24),
            16,
        )[1:]
        draw.polygon(sp_pts, fill=bg_color + (255,))

        lid_rx = int(round(r_outer * 0.56))
        draw.pieslice([cx - lid_rx, cy - r_outer + sc(6) - sc(18), cx + lid_rx, cy - r_outer + sc(6) + sc(18)], start=180, end=0, fill=_shade_rgb(bg_color, -18) + (255,))
        draw.ellipse([cx - sc(8), cy - r_outer - sc(22), cx + sc(8), cy - r_outer - sc(6)], fill=bg_color + (255,))

        draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], fill=bg_color + (255,))
        acc_col = _mix_rgb((255, 255, 255), bg_color, 0.22)
        draw.ellipse([cx - r_inner - sc(3), cy - r_inner - sc(3), cx + r_inner + sc(3), cy + r_inner + sc(3)], fill=acc_col + (255,))
        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=(255, 255, 255, 255))

        new_img.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(tw_lbl + int(round(padding * 2.2)), int(round(r_outer * 1.25))))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = cy + r_outer - int(round(lbl_h * 0.35))
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, lbl_h // 2), fill=bg_color + (255,), outline=(255, 255, 255, 255), width=max(2, sc(2)))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img

    elif text_template == "hot_soup_bowl":
        bowl_w = int(round(qr_w + padding * 6.8))
        new_w = bowl_w + padding * 2
        f_lbl, _, _ = get_fitted_font(text, max(20, qr_w + padding - sc(12)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        lbl_h = int(round(font_sz_approx + padding * 1.35)) if text else 0
        steam_h = sc(34)
        rim_y = padding + steam_h
        bowl_rx = bowl_w / 2.0
        bowl_ry = max(float(qr_h + sc(66)), bowl_rx * 0.90)
        foot_h = sc(14)
        new_h = int(round(rim_y + bowl_ry + foot_h + (sc(10) + lbl_h if text else 0) + padding))

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        cx = new_w // 2

        draw.line([(cx - sc(26), rim_y - sc(14)), (new_w - padding, rim_y - sc(24))], fill=(146, 64, 14, 255), width=max(2, sc(4)))
        draw.line([(cx - sc(22), rim_y - sc(6)), (new_w - padding, rim_y - sc(12))], fill=(180, 83, 9, 255), width=max(2, sc(4)))

        for dx in (-sc(38), 0, sc(38)):
            sx = cx + dx
            s_pts = _cubic_pts((sx, rim_y - sc(4)), (sx - sc(9), rim_y - steam_h * 0.45), (sx + sc(9), rim_y - steam_h * 0.70), (sx, padding), 14)
            draw.line(s_pts, fill=(148, 163, 184, 184), width=max(2, sc(3)), joint="curve")

        foot_rx = int(round(bowl_rx * 0.42))
        foot_y = int(round(rim_y + bowl_ry))
        draw.rounded_rectangle([(cx - foot_rx, foot_y - sc(6)), (cx + foot_rx, foot_y + foot_h)], radius=sc(5), fill=_shade_rgb(bg_color, -26) + (255,))
        draw.pieslice([cx - bowl_rx, rim_y - bowl_ry, cx + bowl_rx, rim_y + bowl_ry], start=0, end=180, fill=bg_color + (255,))

        draw.rounded_rectangle([(cx - bowl_rx, rim_y - sc(4)), (cx + bowl_rx, rim_y + sc(4))], radius=sc(4), fill=(255, 255, 255, 255), outline=bg_color + (255,), width=max(2, sc(2)))

        mat_pad = sc(6)
        qr_x = cx - qr_w // 2
        qr_y = rim_y + sc(14)
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(8), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        if text:
            ban_w = min(new_w - padding * 2, max(qr_w + padding, int(round(bowl_rx * 1.15))))
            ban_x1 = cx - ban_w // 2
            ban_x2 = ban_x1 + ban_w
            ban_y1 = foot_y + foot_h + sc(6)
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(ban_x1, ban_y1), (ban_x2, ban_y2)], radius=max(1, lbl_h // 2), fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(draw, (ban_x1, ban_y1, ban_x2, ban_y2), text, f_lbl, ink + (255,))

        return new_img


    elif text_template == "minimal_pill":
        new_h = qr_h + padding + text_size
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        pill_w = text_w + padding*2
        pill_h = text_h + padding
        px = (qr_w - pill_w) // 2
        py = qr_h - pill_h // 2
        draw.rounded_rectangle([(px, py), (px + pill_w, py + pill_h)], radius=pill_h//2, fill=bg_color)
        draw.text((px + padding, py + padding//2), text, font=font, fill=hex_to_rgb(text_color))
        return new_img
    elif text_template == "floating_tag":
        new_w = qr_w + text_w + padding
        new_img = Image.new("RGBA", (new_w, qr_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([(qr_w - padding, padding), (new_w, padding + text_h + padding)], fill=bg_color)
        draw.text((qr_w, padding + padding//2), text, font=font, fill=hex_to_rgb(text_color))
        return new_img
    elif text_template == "minimal_tab":
        new_h = qr_h + text_h + padding
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        tab_w = text_w + padding*2
        px = (qr_w - tab_w) // 2
        draw.rounded_rectangle([(px, qr_h), (px + tab_w, new_h)], radius=5, fill=bg_color)
        draw.text((px + padding, qr_h + padding//2), text, font=font, fill=hex_to_rgb(text_color))
        return new_img
    elif text_template == "subtle_underline":
        new_h = qr_h + text_h + padding*2
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        px = (qr_w - text_w) // 2
        py = qr_h + padding
        draw.text((px, py), text, font=font, fill=bg_color)
        draw.line([(px, py + text_h + 2), (px + text_w, py + text_h + 2)], fill=bg_color, width=2)
        return new_img
    elif text_template == "sidebar_text":
        side_w = max(45, text_h + padding * 2)
        new_w = qr_w + side_w
        new_img = Image.new("RGBA", (new_w, qr_h), (255,255,255,0))
        new_img.paste(qr_img, (side_w, 0), qr_img)
        if text:
            txt_img = render_clean_text(text, font, bg_color, angle=90)
            rot_w, rot_h = txt_img.size
            new_img.paste(txt_img, ((side_w - rot_w)//2, (qr_h - rot_h)//2), txt_img)
        return new_img
    elif text_template == "minimal_bracket_text":
        mod_text = f"[ {text} ]"
        try:
            bbox = font.getbbox(mod_text)
            mt_w, mt_h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        except:
            mt_w, mt_h = font.getsize(mod_text) if hasattr(font, 'getsize') else (text_w + 20, text_h)
        new_h = qr_h + mt_h + padding*2
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        draw.text(((qr_w - mt_w)//2, qr_h + padding), mod_text, font=font, fill=bg_color)
        return new_img
    elif text_template == "minimal_slash_text":
        mod_text = f"/ {text} /"
        try:
            bbox = font.getbbox(mod_text)
            mt_w, mt_h = bbox[2] - bbox[0], bbox[3] - bbox[1]
        except:
            mt_w, mt_h = font.getsize(mod_text) if hasattr(font, 'getsize') else (text_w + 20, text_h)
        new_h = qr_h + mt_h + padding*2
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        draw.text(((qr_w - mt_w)//2, qr_h + padding), mod_text, font=font, fill=bg_color)
        return new_img
    elif text_template == "circular_text":
        new_h = qr_h + text_h + padding*2
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        # Approximate by just spacing out letters slightly curved
        px = (qr_w - text_w) // 2
        py = qr_h + padding
        draw.text((px, py), text, font=font, fill=bg_color)
        return new_img
    elif text_template == "minimal_tooltip":
        new_h = qr_h + text_h + padding*2 + 10
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        tt_w = text_w + padding*2
        px = (qr_w - tt_w) // 2
        py = qr_h + 10
        draw.rounded_rectangle([(px, py), (px + tt_w, py + text_h + padding)], radius=5, fill=bg_color)
        draw.polygon([(qr_w//2 - 5, py), (qr_w//2 + 5, py), (qr_w//2, qr_h)], fill=bg_color)
        draw.text((px + padding, py + padding//2), text, font=font, fill=hex_to_rgb(text_color))
        return new_img
    elif text_template == "hollow_pill":
        new_h = qr_h + text_h + padding*3
        new_img = Image.new("RGBA", (qr_w, new_h), (255,255,255,0))
        new_img.paste(qr_img, (0, 0), qr_img)
        draw = ImageDraw.Draw(new_img)
        pill_w = text_w + padding*2
        pill_h = text_h + padding
        px = (qr_w - pill_w) // 2
        py = qr_h + padding
        draw.rounded_rectangle([(px, py), (px + pill_w, py + pill_h)], radius=pill_h//2, outline=bg_color, width=2)
        draw.text((px + padding, py + padding//2), text, font=font, fill=bg_color)
        return new_img

    elif text_template == "mail_envelope":
        env_w = qr_w + padding * 4
        
        # Fit font for bottom flap
        max_flap_w = env_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_flap_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        env_h = qr_h + padding * 4 + label_h
        
        new_img = Image.new("RGBA", (env_w, env_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw white card (letter)
        card_x1 = padding * 1.5
        card_y1 = padding
        card_x2 = env_w - padding * 1.5
        card_y2 = env_h - padding * 2
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(8), fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(8), outline=bg_color, width=max(1, border_thickness // 3))
            
        # Paste QR Code on the upper part of the letter
        qr_x = (env_w - qr_w) // 2
        qr_y = card_y1 + padding
        new_img.paste(qr_img, (int(qr_x), int(qr_y)), qr_img)
        
        # Draw envelope back
        env_y1 = qr_y + qr_h - padding
        env_y2 = env_h - padding
        draw.rectangle([(padding, env_y1), (env_w - padding, env_y2)], fill=(245, 245, 245, 255))
        if border_thickness > 0:
            draw.rectangle([(padding, env_y1), (env_w - padding, env_y2)], outline=bg_color, width=border_thickness)
            
        # Draw side flaps (triangles)
        mid_y = (env_y1 + env_y2) // 2
        draw.polygon([(padding, env_y1), (padding + padding * 2.5, mid_y), (padding, env_y2)], fill=(235, 235, 235, 255), outline=bg_color)
        draw.polygon([(env_w - padding, env_y1), (env_w - padding - padding * 2.5, mid_y), (env_w - padding, env_y2)], fill=(235, 235, 235, 255), outline=bg_color)
        
        # Draw bottom flap
        draw.polygon([(padding, env_y2), (env_w // 2, env_y1 + padding), (env_w - padding, env_y2)], fill=(255, 255, 255, 255), outline=bg_color)
        
        # Thicken outline of bottom flap
        if border_thickness > 0:
            draw.line([(padding, env_y2), (env_w // 2, env_y1 + padding), (env_w - padding, env_y2)], fill=bg_color, width=max(2, border_thickness // 2))
            
        # Draw text on the bottom flap
        if text:
            tx = (env_w - tw_lbl) // 2
            ty = env_y2 - padding - th_lbl
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "video_play_pill":
        # Square outer frame around QR, and a detached pill below
        new_w = qr_w + padding * 4
        
        # Fit font for pill
        max_pill_w = new_w - padding * 4 - sc(30) # leave room for play button
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_pill_w - sc(20), text_size)
        pill_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 5 + pill_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Frame for QR
        frame_x1 = padding
        frame_y1 = padding
        frame_x2 = new_w - padding
        frame_y2 = padding * 3 + qr_h
        draw.rectangle([(frame_x1, frame_y1), (frame_x2, frame_y2)], fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rectangle([(frame_x1, frame_y1), (frame_x2, frame_y2)], outline=bg_color, width=border_thickness)
            
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        
        # Detached Pill
        pill_w = tw_lbl + sc(40) + padding * 2
        pill_x1 = (new_w - pill_w) // 2
        pill_y1 = frame_y2 + padding
        pill_x2 = pill_x1 + pill_w
        pill_y2 = pill_y1 + pill_h
        
        draw.rounded_rectangle([(pill_x1, pill_y1), (pill_x2, pill_y2)], radius=pill_h // 2, fill=bg_color)
        
        # Play button icon (white triangle)
        icon_size = max(4, sc(14))
        icon_x = pill_x1 + padding
        icon_y = pill_y1 + pill_h // 2
        draw.polygon([
            (icon_x, icon_y - icon_size // 2), 
            (icon_x + icon_size, icon_y), 
            (icon_x, icon_y + icon_size // 2)
        ], fill=(255, 255, 255, 255))
        
        # Text
        if text:
            tx = icon_x + icon_size + sc(10)
            ty = pill_y1 + (pill_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "waiter_tray":
        tray_h = sc(20)
        new_w = qr_w + padding * 6
        
        # Fit font for top floating text
        max_txt_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_txt_w - sc(20), text_size)
        txt_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = txt_h + qr_h + padding * 4 + tray_h + padding * 2 # space for arm
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Text floating top
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = padding
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        qr_y = padding + txt_h + padding
        qr_x = (new_w - qr_w) // 2
        
        # QR Code on white card (menu card)
        card_p = sc(8)
        draw.rounded_rectangle([(qr_x - card_p, qr_y - card_p), (qr_x + qr_w + card_p, qr_y + qr_h + card_p)], radius=sc(6), fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(qr_x - card_p, qr_y - card_p), (qr_x + qr_w + card_p, qr_y + qr_h + card_p)], radius=sc(6), outline=bg_color, width=max(1, border_thickness // 3))
            
        new_img.paste(qr_img, (int(qr_x), int(qr_y)), qr_img)
        
        tray_y = qr_y + qr_h + card_p
        
        # Draw Tray (grey/silver ellipse)
        tray_color = (150, 150, 150, 255)
        tray_w = qr_w + padding * 4
        tray_x = (new_w - tray_w) // 2
        draw.rounded_rectangle([(tray_x, tray_y), (tray_x + tray_w, tray_y + tray_h)], radius=tray_h // 2, fill=tray_color)
        
        # Draw arm and hand
        arm_color = hex_to_rgb(frame_color)
        skin_color = (240, 210, 180, 255)
        
        # Arm from left bottom
        arm_x1 = 0
        arm_y1 = tray_y + tray_h + padding * 2
        arm_x2 = tray_x + tray_w // 2 - sc(20)
        arm_y2 = tray_y + tray_h + sc(10)
        draw.polygon([(arm_x1, arm_y1), (arm_x1, arm_y1 - sc(40)), (arm_x2, arm_y2), (arm_x2 - sc(10), arm_y2 + sc(30))], fill=arm_color)
        
        # Hand holding tray
        draw.ellipse([(arm_x2 - sc(15), tray_y + tray_h - sc(5)), (arm_x2 + sc(25), tray_y + tray_h + sc(20))], fill=skin_color)
        
        # Fingers wrapping up (small ellipses)
        draw.ellipse([(arm_x2 + sc(10), tray_y + tray_h - sc(10)), (arm_x2 + sc(22), tray_y + tray_h + sc(5))], fill=skin_color)
        draw.ellipse([(arm_x2 + sc(18), tray_y + tray_h - sc(8)), (arm_x2 + sc(28), tray_y + tray_h + sc(8))], fill=skin_color)
        
        return new_img

    elif text_template == "speed_lines_frame":
        import random
        # Base rectangle
        new_w = qr_w + padding * 4
        
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, new_w - padding*2 - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        # Add space for speed lines outside the frame
        sp = sc(40) # speed line margin
        
        new_h = qr_h + padding * 4 + label_h
        full_w = new_w + sp * 2
        full_h = new_h + sp * 2
        
        new_img = Image.new("RGBA", (full_w, full_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_x1 = sp
        card_y1 = sp
        card_x2 = sp + new_w
        card_y2 = sp + new_h
        
        # Outer Border
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(15), fill=bg_color, outline=hex_to_rgb(frame_color), width=border_thickness)
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(15), fill=bg_color)
            
        # Draw dynamic speed lines around the border
        line_color = hex_to_rgb(frame_color)
        # Fixed set of lines for consistency
        lines = [
            # Top-left
            (card_x1 - sc(20), card_y1 + sc(10), -30), (card_x1 - sc(10), card_y1 - sc(10), -30), (card_x1 + sc(30), card_y1 - sc(25), -30),
            # Top-right
            (card_x2 + sc(20), card_y1 + sc(20), -30), (card_x2 + sc(10), card_y1 - sc(15), -30), (card_x2 - sc(30), card_y1 - sc(25), -30),
            # Bottom-left
            (card_x1 - sc(25), card_y2 - sc(20), -30), (card_x1 - sc(10), card_y2 + sc(10), -30), (card_x1 + sc(20), card_y2 + sc(25), -30),
            # Bottom-right
            (card_x2 + sc(25), card_y2 - sc(10), -30), (card_x2 + sc(10), card_y2 + sc(15), -30), (card_x2 - sc(20), card_y2 + sc(25), -30),
            # Sides
            (card_x1 - sc(25), card_y1 + (card_y2-card_y1)//2, -30),
            (card_x2 + sc(25), card_y1 + (card_y2-card_y1)//2, -30),
        ]
        line_width = max(1, sc(4))
        for lx, ly, angle_deg in lines:
            length = random.randint(sc(15), sc(35))
            rad = math.radians(angle_deg)
            ex = lx + length * math.cos(rad)
            ey = ly + length * math.sin(rad)
            draw.line([(lx, ly), (ex, ey)], fill=line_color, width=line_width)
            
        # Paste QR Code
        qr_x = card_x1 + padding * 2
        qr_y = card_y1 + padding * 2
        new_img.paste(qr_img, (int(qr_x), int(qr_y)), qr_img)
        
        # Text Block at bottom
        lbl_y1 = card_y2 - label_h
        lbl_y2 = card_y2
        draw.rounded_rectangle([(card_x1, lbl_y1), (card_x2, lbl_y2)], radius=sc(15), fill=hex_to_rgb(frame_color))
        # Fill corners to attach squarely
        draw.rectangle([(card_x1, lbl_y1), (card_x2, lbl_y1 + sc(15))], fill=hex_to_rgb(frame_color))
        
        if text:
            tx = card_x1 + (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "beer_mug":
        foam_h = sc(54)
        mug_w = int(round(qr_w + padding * 3.2))
        handle_w = sc(52)
        f_lbl, _, _ = get_fitted_font(text, max(20, mug_w - sc(16)), text_size)
        font_sz_approx = getattr(f_lbl, "size", text_size)
        label_h = int(round(font_sz_approx + padding * 1.45)) if text else sc(14)
        mug_h = qr_h + padding * 2 + label_h + sc(16)
        new_w = padding + mug_w + handle_w + padding
        new_h = padding + foam_h + mug_h + padding

        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)

        mug_x1 = padding
        mug_y1 = padding + foam_h
        mug_x2 = mug_x1 + mug_w
        mug_y2 = mug_y1 + mug_h
        bt = max(2, int(round(border_thickness * 0.55))) if border_thickness > 0 else max(2, sc(4))

        h_top_y = mug_y1 + mug_h * 0.20
        h_bot_y = mug_y1 + mug_h * 0.72
        h_mid_y = (h_top_y + h_bot_y) / 2.0
        h_tip_x = mug_x2 + handle_w - sc(6)
        h_pts = _cubic_pts((mug_x2 - sc(4), h_top_y), (h_tip_x, h_top_y - sc(4)), (h_tip_x, h_bot_y + sc(4)), (mug_x2 - sc(4), h_bot_y), 20)
        draw.line(h_pts, fill=bg_color + (255,), width=max(sc(12), sc(16)), joint="curve")
        hi_pts = _cubic_pts((mug_x2 + sc(2), h_top_y + sc(3)), (h_tip_x - sc(6), h_mid_y - sc(18)), (h_tip_x - sc(6), h_mid_y + sc(18)), (mug_x2 + sc(2), h_bot_y - sc(3)), 20)
        draw.line(hi_pts, fill=_mix_rgb((255, 255, 255), bg_color, 0.30) + (255,), width=max(sc(4), sc(6)), joint="curve")

        body_layer = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        b_draw = ImageDraw.Draw(body_layer)
        b_draw.rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], fill=(255, 251, 235, 255))
        flute_w = max(sc(8), int(round(padding * 0.45)))
        b_draw.rectangle([(mug_x1 + sc(6), mug_y1), (mug_x1 + sc(6) + flute_w, mug_y2)], fill=(253, 230, 138, 255))
        b_draw.rectangle([(mug_x2 - sc(6) - flute_w, mug_y1), (mug_x2 - sc(6), mug_y2)], fill=(253, 230, 138, 255))

        if text:
            lbl_y1 = mug_y2 - label_h
            b_draw.rectangle([(mug_x1, lbl_y1), (mug_x2, mug_y2)], fill=bg_color + (255,))
            ink = _ensure_readable_ink(text_rgba, bg_color)
            _draw_centered_text(b_draw, (mug_x1, lbl_y1, mug_x2, mug_y2), text, f_lbl, ink + (255,))

        body_mask = Image.new("L", (new_w, new_h), 0)
        bm_draw = ImageDraw.Draw(body_mask)
        bm_draw.rounded_rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], radius=sc(16), fill=255)
        bm_draw.rectangle([(mug_x1, mug_y1), (mug_x2, mug_y1 + sc(18))], fill=255)
        new_img.paste(body_layer, (0, 0), body_mask)
        draw = ImageDraw.Draw(new_img)

        draw.rounded_rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], radius=sc(16), outline=bg_color + (255,), width=bt)

        mat_pad = sc(6)
        qr_x = mug_x1 + (mug_w - qr_w) // 2
        qr_y = mug_y1 + sc(18)
        draw.rounded_rectangle([(qr_x - mat_pad, qr_y - mat_pad), (qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad)], radius=sc(6), fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)

        r_main = max(sc(26), int(round(mug_w * 0.165)))
        puffs = [
            (mug_x1 + mug_w * 0.10, mug_y1 - sc(2), r_main * 0.78),
            (mug_x1 + mug_w * 0.30, mug_y1 - sc(14), r_main * 0.96),
            (mug_x1 + mug_w * 0.52, mug_y1 - sc(20), r_main * 1.08),
            (mug_x1 + mug_w * 0.74, mug_y1 - sc(12), r_main * 0.94),
            (mug_x1 + mug_w * 0.90, mug_y1 - sc(2), r_main * 0.76),
            (mug_x1 + mug_w * 0.14, mug_y1 + sc(10), sc(11)),
            (mug_x1 + mug_w * 0.84, mug_y1 + sc(14), sc(13)),
        ]
        for fx, fy, fr in puffs:
            draw.ellipse([fx - fr - bt, fy - fr - bt, fx + fr + bt, fy + fr + bt], fill=bg_color + (255,))
        draw.rectangle([(mug_x1 + bt, mug_y1 - sc(4)), (mug_x2 - bt, mug_y1 + sc(8))], fill=(255, 255, 255, 255))
        for fx, fy, fr in puffs:
            draw.ellipse([fx - fr, fy - fr, fx + fr, fy + fr], fill=(255, 255, 255, 255))

        return new_img

    elif text_template == "delivery_scooter":
        box_w = qr_w + padding * 4
        
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, box_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        box_h = qr_h + padding * 2 + label_h
        
        scooter_w = sc(200)
        scooter_offset_x = box_w - sc(30) # Overlap slightly
        
        full_w = scooter_offset_x + scooter_w + sc(30)
        full_h = box_h + sc(150) # wheels below
        
        new_img = Image.new("RGBA", (full_w, full_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        scooter_color = hex_to_rgb(frame_color)
        wheel_color = (50, 50, 50, 255)
        
        box_x = sc(20)
        box_y = sc(20)
        
        # Delivery Box (Backpack/Trunk)
        draw.rounded_rectangle([(box_x, box_y), (box_x + box_w, box_y + box_h)], radius=sc(15), fill=bg_color, outline=scooter_color, width=max(1, sc(8)))
        
        # Label section
        lbl_y1 = box_y + box_h - label_h
        draw.rounded_rectangle([(box_x, lbl_y1), (box_x + box_w, box_y + box_h)], radius=sc(15), fill=scooter_color)
        draw.rectangle([(box_x, lbl_y1), (box_x + box_w, lbl_y1 + sc(15))], fill=scooter_color)
        
        # QR
        qr_x = box_x + padding * 2
        qr_y = box_y + padding
        new_img.paste(qr_img, (int(qr_x), int(qr_y)), qr_img)
        
        # Text
        if text:
            tx = box_x + (box_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        # --- Scooter ---
        ground_y = box_y + box_h + sc(80)
        wheel_r = sc(35)
        
        rear_wheel_x = box_x + box_w // 2
        front_wheel_x = rear_wheel_x + sc(180)
        
        # Wheels
        for wx in (rear_wheel_x, front_wheel_x):
            draw.ellipse([(wx - wheel_r, ground_y - wheel_r*2), (wx + wheel_r, ground_y)], fill=wheel_color)
            draw.ellipse([(wx - wheel_r//2, ground_y - int(wheel_r*1.5)), (wx + wheel_r//2, ground_y - int(wheel_r*0.5))], fill=(200,200,200,255))
            
        # Chassis / Body
        chassis_y = ground_y - wheel_r*2 + sc(10)
        # Curved scooter body
        draw.polygon([
            (rear_wheel_x - sc(20), chassis_y), 
            (rear_wheel_x + sc(60), chassis_y), 
            (rear_wheel_x + sc(80), chassis_y + sc(40)), # floorboard
            (front_wheel_x - sc(40), chassis_y + sc(40)), 
            (front_wheel_x - sc(10), chassis_y - sc(30)), # front column
            (front_wheel_x - sc(40), chassis_y - sc(40)),
            (rear_wheel_x + sc(40), chassis_y - sc(20))
        ], fill=scooter_color)
        
        # Mudguards
        draw.arc([(rear_wheel_x - wheel_r - sc(10), ground_y - wheel_r*2 - sc(10)), (rear_wheel_x + wheel_r + sc(10), ground_y + sc(10))], start=180, end=360, fill=scooter_color, width=max(1, sc(15)))
        draw.arc([(front_wheel_x - wheel_r - sc(10), ground_y - wheel_r*2 - sc(10)), (front_wheel_x + wheel_r + sc(10), ground_y + sc(10))], start=180, end=300, fill=scooter_color, width=max(1, sc(15)))
        
        # Seat
        seat_x = rear_wheel_x + sc(10)
        seat_y = chassis_y - sc(30)
        draw.rounded_rectangle([(seat_x, seat_y), (seat_x + sc(80), seat_y + sc(20))], radius=sc(10), fill=(40,40,40,255))
        
        # Handlebars & column
        head_x = front_wheel_x - sc(10)
        head_y = chassis_y - sc(80)
        draw.line([(front_wheel_x, ground_y - wheel_r), (head_x, head_y)], fill=(100,100,100,255), width=max(1, sc(10)))
        # Handlebar
        draw.line([(head_x - sc(20), head_y), (head_x + sc(10), head_y - sc(10))], fill=(50,50,50,255), width=max(1, sc(12)))
        
        # Headlight
        draw.ellipse([(head_x + sc(5), head_y - sc(10)), (head_x + sc(25), head_y + sc(10))], fill=(255,255,200,255), outline=(200,200,200,255), width=max(1, sc(4)))
        
        return new_img

    return qr_img


def apply_frame(qr_img, layout_template="none", text_template="none", frame_color="#000000", text="SCAN ME", text_color="#ffffff", text_size=40, padding=20, corner_radius=15, border_thickness=10, top_text="SCAN ME", frame_template=None, font_name="Outfit-Bold.ttf", scale_factor=1.0):
    # Backward compatibility checks:
    # 1. If keyword argument 'frame_template' is passed:
    if frame_template is not None:
        if frame_template in {"circle_sprinkles", "circle_sunburst", "double_border"}:
            layout_template = frame_template
            text_template = "none"
        else:
            layout_template = "none"
            text_template = frame_template
            
    # 2. If positional arguments shifted (e.g. text_template holds a color string starting with '#' and layout_template is an old template name)
    text_templates = {"none", "top_text", "bottom_text", "top_bottom_text", "speech_bubble", "bottom_tab"}
    if text_template not in text_templates and layout_template in {"top_text", "bottom_text", "top_bottom_text", "speech_bubble", "bottom_tab", "circle_sprinkles", "circle_sunburst", "double_border"}:
        # Positional arguments shifted
        old_frame_template = layout_template
        old_frame_color = text_template
        old_text = frame_color
        old_text_color = text
        old_text_size = text_color
        old_padding = text_size
        old_corner_radius = padding
        old_border_thickness = corner_radius
        old_top_text = border_thickness if isinstance(border_thickness, str) else "SCAN ME"
        
        if old_frame_template in {"circle_sprinkles", "circle_sunburst", "double_border"}:
            layout_template = old_frame_template
            text_template = "none"
        else:
            layout_template = "none"
            text_template = old_frame_template
            
        frame_color = old_frame_color
        text = old_text
        text_color = old_text_color
        text_size = old_text_size
        padding = old_padding
        corner_radius = old_corner_radius
        border_thickness = old_border_thickness
        top_text = old_top_text

    # Apply layout frame first
    framed_img = apply_layout_frame(
        qr_img, 
        layout_template=layout_template, 
        frame_color=frame_color, 
        padding=padding, 
        corner_radius=corner_radius, 
        border_thickness=border_thickness,
        scale_factor=scale_factor
    )
    
    # Then apply text frame
    final_img = apply_text_frame(
        framed_img, 
        text_template=text_template, 
        frame_color=frame_color, 
        text=text, 
        text_color=text_color, 
        text_size=text_size, 
        padding=padding, 
        corner_radius=corner_radius, 
        border_thickness=border_thickness, 
        top_text=top_text,
        font_name=font_name,
        scale_factor=scale_factor
    )
    
    return final_img
