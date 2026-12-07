import math
import os
from PIL import Image, ImageDraw, ImageFont

from engines.core.utils import hex_to_rgb
from engines.frames.commercial_frames import COMMERCIAL_TEXT_STYLES, apply_commercial_frame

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
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Draw border
        if border_thickness > 0:
            draw.rounded_rectangle([(border_thickness//2, border_thickness//2), 
                                    (new_w - border_thickness//2, new_h - border_thickness//2)], 
                                   radius=corner_radius, outline=bg_color, width=border_thickness)
        
        # Paste QR Code
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
        
    elif layout_template == "double_border":
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw outer solid frame
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=corner_radius, fill=bg_color)
        
        # Draw white inner area
        draw.rounded_rectangle([(border_thickness, border_thickness), 
                                (new_w - border_thickness, new_h - border_thickness)], 
                               radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        
        # Draw inner line
        inner_line_offset = border_thickness * 2
        if border_thickness > 0:
            draw.rounded_rectangle([(inner_line_offset, inner_line_offset), 
                                    (new_w - inner_line_offset, new_h - inner_line_offset)], 
                                   radius=max(0, corner_radius - inner_line_offset), outline=bg_color, width=max(1, border_thickness // 3))
        
        # Paste QR
        new_img.paste(qr_img, (padding, padding), qr_img)
        return new_img
        
    elif layout_template == "circle":
        diag = int(math.hypot(qr_w, qr_h))
        new_w = diag + padding * 2
        new_h = diag + padding * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # White circle background
        draw.ellipse([(padding, padding), (new_w - padding, new_h - padding)], fill=(255, 255, 255, 255))
        
        # Circle border
        if border_thickness > 0:
            draw.ellipse([(padding + border_thickness//2, padding + border_thickness//2), 
                          (new_w - padding - border_thickness//2, new_h - padding - border_thickness//2)], 
                         outline=bg_color, width=border_thickness)
                         
        offset = (new_w - qr_w) // 2
        new_img.paste(qr_img, (offset, offset), qr_img)
        return new_img
        
    elif layout_template == "circle_sunburst":
        diag = int(math.hypot(qr_w, qr_h))
        new_w = diag + padding * 4
        new_h = diag + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # White circle background
        draw.ellipse([(padding*2, padding*2), (new_w - padding*2, new_h - padding*2)], fill=(255, 255, 255, 255))
        
        # Circle border
        if border_thickness > 0:
            draw.ellipse([(padding*2 + border_thickness//2, padding*2 + border_thickness//2), 
                          (new_w - padding*2 - border_thickness//2, new_h - padding*2 - border_thickness//2)], 
                         outline=bg_color, width=border_thickness)
                         
        offset = (new_w - qr_w) // 2
        new_img.paste(qr_img, (offset, offset), qr_img)
        
        # Sunburst rays
        cx = new_w // 2
        cy = new_h // 2
        r_orbit = (new_w - padding * 4) // 2
        num_rays = 36
        for i in range(num_rays):
            angle = i * (2 * math.pi / num_rays)
            ray_len = int(border_thickness * 1.5) if i % 2 == 0 else int(border_thickness * 0.8)
            x1 = int(cx + r_orbit * math.cos(angle))
            y1 = int(cy + r_orbit * math.sin(angle))
            x2 = int(cx + (r_orbit + ray_len) * math.cos(angle))
            y2 = int(cy + (r_orbit + ray_len) * math.sin(angle))
            draw.line([(x1, y1), (x2, y2)], fill=bg_color, width=max(2, border_thickness // 3))
            
        return new_img
        
    elif layout_template == "circle_sprinkles":
        diag = int(math.hypot(qr_w, qr_h))
        new_w = diag + padding * 4
        new_h = diag + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # White circle background
        draw.ellipse([(padding*2, padding*2), (new_w - padding*2, new_h - padding*2)], fill=(255, 255, 255, 255))
        
        # Circle border
        if border_thickness > 0:
            draw.ellipse([(padding*2 + border_thickness//2, padding*2 + border_thickness//2), 
                          (new_w - padding*2 - border_thickness//2, new_h - padding*2 - border_thickness//2)], 
                         outline=bg_color, width=border_thickness)
                         
        offset = (new_w - qr_w) // 2
        new_img.paste(qr_img, (offset, offset), qr_img)
        
        # Sprinkles
        cx = new_w // 2
        cy = new_h // 2
        r_orbit = (new_w - padding * 4) // 2 + border_thickness
        sprinkle_r = max(4, border_thickness * 3 // 4)
        for i in range(8):
            angle = i * (2 * math.pi / 8)
            sx = int(cx + r_orbit * math.cos(angle))
            sy = int(cy + r_orbit * math.sin(angle))
            draw.ellipse([sx - sprinkle_r, sy - sprinkle_r, sx + sprinkle_r, sy + sprinkle_r], fill=bg_color)
            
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
        top_bar = sc(50)
        bottom_bar = sc(40)
        side_bar = sc(16)
        
        new_w = qr_w + (padding + side_bar) * 2
        new_h = qr_h + top_bar + bottom_bar + padding * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        
        chassis_radius = max(sc(24), corner_radius + sc(10))
        
        # 1. Draw outer chassis body
        draw.rounded_rectangle([(0, 0), (new_w - 1, new_h - 1)], radius=chassis_radius, fill=bg_color)
        
        # 2. Side Buttons
        draw.rounded_rectangle([(0, top_bar + sc(30)), (sc(3), top_bar + sc(75))], radius=sc(2), fill=bg_color)
        draw.rounded_rectangle([(0, top_bar + sc(85)), (sc(3), top_bar + sc(130))], radius=sc(2), fill=bg_color)
        draw.rounded_rectangle([(new_w - sc(4), top_bar + sc(50)), (new_w - 1, top_bar + sc(110))], radius=sc(2), fill=bg_color)
        
        # 3. Inner White Screen area
        screen_x1 = side_bar
        screen_y1 = top_bar // 2
        screen_x2 = new_w - side_bar
        screen_y2 = new_h - (bottom_bar // 2)
        draw.rounded_rectangle([(screen_x1, screen_y1), (screen_x2, screen_y2)], radius=max(sc(12), corner_radius), fill=(255, 255, 255, 255))
        
        # 4. Dynamic Island / Top Notch
        island_w = min(sc(110), new_w // 3)
        island_h = sc(20)
        island_x1 = (new_w - island_w) // 2
        island_y1 = screen_y1 + sc(8)
        draw.rounded_rectangle([(island_x1, island_y1), (island_x1 + island_w, island_y1 + island_h)], radius=sc(10), fill=bg_color)
        lens_cx = island_x1 + island_w - sc(16)
        lens_cy = island_y1 + island_h // 2
        lens_r = max(1, sc(4))
        draw.ellipse([(lens_cx - lens_r, lens_cy - lens_r), (lens_cx + lens_r, lens_cy + lens_r)], fill=(20, 20, 20, 255))
        
        # 5. Home Indicator Bar (Bottom)
        bar_w = min(sc(120), new_w // 2)
        bar_h = max(2, sc(4))
        bar_x1 = (new_w - bar_w) // 2
        bar_y1 = screen_y2 - sc(12)
        draw.rounded_rectangle([(bar_x1, bar_y1), (bar_x1 + bar_w, bar_y1 + bar_h)], radius=sc(2), fill=bg_color)
        
        # 6. Paste QR code onto white screen area
        qr_offset_x = (screen_x1 + screen_x2 - qr_w) // 2
        qr_offset_y = (screen_y1 + screen_y2 - qr_h) // 2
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

    elif layout_template == "phone_frame":
        new_w = qr_w + padding * 2
        new_h = qr_h + padding * 2 + 40
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=30, fill=(255, 255, 255, 255))
        draw.rounded_rectangle([(0, 0), (new_w, new_h)], radius=30, outline=bg_color, width=6)
        
        notch_w = new_w // 3
        draw.rounded_rectangle([(new_w // 2 - notch_w // 2, 4), (new_w // 2 + notch_w // 2, 18)], radius=6, fill=bg_color)
        
        bar_w = new_w // 4
        draw.rounded_rectangle([(new_w // 2 - bar_w // 2, new_h - 16), (new_w // 2 + bar_w // 2, new_h - 10)], radius=3, fill=bg_color)
        
        new_img.paste(qr_img, (padding, padding + 20), qr_img)
        return new_img

    elif layout_template == "hexagon":
        new_w = qr_w + padding * 3
        new_h = qr_h + padding * 3
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        cx = new_w // 2
        cy = new_h // 2
        R_val = new_w // 2
        
        p_out = []
        for i in range(6):
            angle = i * math.pi / 3 - math.pi / 2
            p_out.append((int(cx + R_val * math.cos(angle)), int(cy + R_val * math.sin(angle))))
        draw.polygon(p_out, fill=bg_color)
        
        
        R_in = R_val - border_thickness
        p_in = []
        for i in range(6):
            angle = i * math.pi / 3 - math.pi / 2
            p_in.append((int(cx + R_in * math.cos(angle)), int(cy + R_in * math.sin(angle))))
        draw.polygon(p_in, fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (int(padding * 1.5), int(padding * 1.5)), qr_img)
        return new_img
        
    elif layout_template == "chalkboard":
        bg_color = hex_to_rgb(frame_color)
        board_color = (40, 53, 43, 255) # Classic chalkboard green
        
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Outer wooden frame
        draw.rounded_rectangle([0, 0, new_w, new_h], radius=corner_radius, fill=bg_color)
        # Inner chalkboard
        draw.rectangle([border_thickness, border_thickness, new_w - border_thickness, new_h - border_thickness], fill=board_color)
        
        # Inner wooden lip shadow (darker line)
        draw.rectangle([border_thickness, border_thickness, new_w - border_thickness, new_h - border_thickness], outline=(20, 20, 20, 100), width=3)
        
        # Chalk border effect
        chalk_margin = border_thickness + max(2, padding // 4)
        draw.rectangle([chalk_margin, chalk_margin, new_w - chalk_margin, new_h - chalk_margin], outline=(255, 255, 255, 150), width=2)
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img

    elif layout_template == "polaroid_frame":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 8
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rectangle([0, 0, new_w, new_h], fill=(250, 250, 250, 255))
        draw.rectangle([0, 0, new_w, new_h], outline=bg_color, width=2)
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "scalloped_edge":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        scallop_r = max(4, padding // 2)
        draw.rectangle([scallop_r, scallop_r, new_w - scallop_r, new_h - scallop_r], fill=(255, 255, 255, 255))
        draw.rectangle([scallop_r, scallop_r, new_w - scallop_r, new_h - scallop_r], outline=bg_color, width=border_thickness or 2)
        
        for x in range(scallop_r * 2, new_w - scallop_r * 2, scallop_r * 4):
            draw.ellipse([x - scallop_r, -scallop_r, x + scallop_r, scallop_r], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness or 2)
            draw.ellipse([x - scallop_r, new_h - scallop_r, x + scallop_r, new_h + scallop_r], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness or 2)
            
        for y in range(scallop_r * 2, new_h - scallop_r * 2, scallop_r * 4):
            draw.ellipse([-scallop_r, y - scallop_r, scallop_r, y + scallop_r], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness or 2)
            draw.ellipse([new_w - scallop_r, y - scallop_r, new_w + scallop_r, y + scallop_r], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness or 2)
            
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "art_deco":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rectangle([0, 0, new_w, new_h], fill=(255, 255, 255, 255))
        draw.rectangle([padding // 2, padding // 2, new_w - padding // 2, new_h - padding // 2], outline=bg_color, width=max(1, border_thickness // 2))
        draw.rectangle([padding, padding, new_w - padding, new_h - padding], outline=bg_color, width=max(1, border_thickness // 4))
        
        cw = int(padding * 1.5)
        draw.line([padding // 2, padding // 2 + cw, padding // 2 + cw, padding // 2], fill=bg_color, width=max(1, border_thickness // 2))
        draw.line([new_w - padding // 2, padding // 2 + cw, new_w - padding // 2 - cw, padding // 2], fill=bg_color, width=max(1, border_thickness // 2))
        draw.line([padding // 2, new_h - padding // 2 - cw, padding // 2 + cw, new_h - padding // 2], fill=bg_color, width=max(1, border_thickness // 2))
        draw.line([new_w - padding // 2, new_h - padding // 2 - cw, new_w - padding // 2 - cw, new_h - padding // 2], fill=bg_color, width=max(1, border_thickness // 2))
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "film_strip":
        new_w = qr_w + padding * 6
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rectangle([0, 0, new_w, new_h], fill=(30, 30, 30, 255))
        draw.rectangle([padding * 2.5, padding * 1.5, new_w - padding * 2.5, new_h - padding * 1.5], fill=(255, 255, 255, 255))
        
        hole_s = padding // 1.5
        
        # We don't want alpha blending for cutout holes, so we just fill with fully transparent color but PIL ImageDraw with RGBA blending might not replace pixels.
        # So instead we draw them as white holes for now, assuming white background, or we mask it. Wait, the holes should just be white or transparent. Let's make them white.
        for y in range(int(padding), new_h - int(padding), int(hole_s * 2.5)):
            draw.rectangle([padding // 2, y, padding // 2 + hole_s, y + hole_s], fill=(255, 255, 255, 255))
            draw.rectangle([new_w - padding // 2 - hole_s, y, new_w - padding // 2, y + hole_s], fill=(255, 255, 255, 255))
            
        new_img.paste(qr_img, (int(padding * 3), int(padding * 2)), qr_img)
        return new_img
        
    elif layout_template == "ticket_cutout":
        new_w = qr_w + padding * 6
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rounded_rectangle([0, 0, new_w, new_h], radius=corner_radius, fill=(255, 255, 255, 255), outline=bg_color, width=max(2, border_thickness // 2))
        
        cut_r = padding
        # Draw white cutouts
        draw.ellipse([-cut_r, new_h // 2 - cut_r, cut_r, new_h // 2 + cut_r], fill=(255, 255, 255, 0), outline=bg_color, width=max(2, border_thickness // 2))
        draw.ellipse([new_w - cut_r, new_h // 2 - cut_r, new_w + cut_r, new_h // 2 + cut_r], fill=(255, 255, 255, 0), outline=bg_color, width=max(2, border_thickness // 2))
        # Clear out the inside of the semi-circles to be transparent (using a separate mask or just let it be)
        # We can draw over it with a transparent fill, but PIL's default draw doesn't replace.
        
        dash_y = padding
        while dash_y < new_h - padding:
            draw.line([padding * 1.5, dash_y, padding * 1.5, dash_y + 10], fill=bg_color, width=2)
            draw.line([new_w - padding * 1.5, dash_y, new_w - padding * 1.5, dash_y + 10], fill=bg_color, width=2)
            dash_y += 20
            
        new_img.paste(qr_img, (int(padding * 3), int(padding * 2)), qr_img)
        return new_img
        
    elif layout_template == "drop_shadow_card":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw soft shadow (layers of rectangles)
        shadow_layers = 5
        for i in range(shadow_layers, 0, -1):
            alpha = int(60 / (i + 1))
            draw.rounded_rectangle([padding // 2 - i, padding // 2 - i, new_w - padding // 2 + i, new_h - padding // 2 + i], radius=corner_radius + i, fill=(0, 0, 0, alpha))
            
        # Draw main card
        draw.rounded_rectangle([padding // 2, padding // 2, new_w - padding // 2, new_h - padding // 2], radius=corner_radius, fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "coupon_dashed":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rectangle([0, 0, new_w, new_h], fill=(255, 255, 255, 255))
        
        # Dashed border
        dash_len = 15
        gap_len = 10
        b_margin = padding // 2
        bw = max(2, border_thickness // 2)
        
        # Top and Bottom
        for x in range(b_margin, new_w - b_margin, dash_len + gap_len):
            draw.line([x, b_margin, min(x + dash_len, new_w - b_margin), b_margin], fill=bg_color, width=bw)
            draw.line([x, new_h - b_margin, min(x + dash_len, new_w - b_margin), new_h - b_margin], fill=bg_color, width=bw)
            
        # Left and Right
        for y in range(b_margin, new_h - b_margin, dash_len + gap_len):
            draw.line([b_margin, y, b_margin, min(y + dash_len, new_h - b_margin)], fill=bg_color, width=bw)
            draw.line([new_w - b_margin, y, new_w - b_margin, min(y + dash_len, new_h - b_margin)], fill=bg_color, width=bw)
            
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "hanging_sign":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 6
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Ropes
        draw.line([new_w // 4, padding // 2, new_w // 4, padding * 2], fill=(100, 100, 100, 255), width=max(2, border_thickness // 3))
        draw.line([new_w * 3 // 4, padding // 2, new_w * 3 // 4, padding * 2], fill=(100, 100, 100, 255), width=max(2, border_thickness // 3))
        
        # Nail heads
        draw.ellipse([new_w // 4 - 4, padding // 2 - 4, new_w // 4 + 4, padding // 2 + 4], fill=(50, 50, 50, 255))
        draw.ellipse([new_w * 3 // 4 - 4, padding // 2 - 4, new_w * 3 // 4 + 4, padding // 2 + 4], fill=(50, 50, 50, 255))
        
        # Sign board
        draw.rounded_rectangle([padding // 2, padding * 2, new_w - padding // 2, new_h - padding // 2], radius=corner_radius, fill=bg_color)
        draw.rounded_rectangle([padding, padding * 2 + padding // 2, new_w - padding, new_h - padding], radius=corner_radius // 2, fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (padding * 2, int(padding * 2.5 + padding // 2)), qr_img)
        return new_img
        
    elif layout_template == "monitor_screen":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 6
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Screen frame
        draw.rounded_rectangle([0, 0, new_w, new_h - padding * 2], radius=corner_radius // 2, fill=bg_color)
        # Screen inner
        draw.rectangle([padding, padding, new_w - padding, new_h - padding * 3], fill=(255, 255, 255, 255))
        
        # Stand neck
        draw.rectangle([new_w // 2 - padding, new_h - padding * 2, new_w // 2 + padding, new_h - padding // 2], fill=bg_color)
        # Stand base
        draw.ellipse([new_w // 2 - padding * 2, new_h - padding, new_w // 2 + padding * 2, new_h], fill=bg_color)
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        return new_img
        
    elif layout_template == "storefront_awning":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 5
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Background
        draw.rectangle([padding, padding * 3, new_w - padding, new_h - padding], fill=(255, 255, 255, 255))
        draw.rectangle([padding, padding * 3, new_w - padding, new_h - padding], outline=bg_color, width=max(2, border_thickness // 2))
        
        # Awning
        awning_h = padding * 3
        stripe_w = padding * 1.5
        x = 0
        color1 = bg_color
        color2 = (255, 255, 255, 255)
        is_color1 = True
        
        while x < new_w:
            c = color1 if is_color1 else color2
            draw.rectangle([x, padding, min(x + stripe_w, new_w), awning_h], fill=c)
            # Scallop at bottom of stripe
            draw.ellipse([x, awning_h - stripe_w // 2, min(x + stripe_w, new_w), awning_h + stripe_w // 2], fill=c)
            x += stripe_w
            is_color1 = not is_color1
            
        new_img.paste(qr_img, (padding * 2, int(padding * 3.5)), qr_img)
        return new_img

    elif layout_template == "modern_polaroid":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 7
        new_img = Image.new("RGBA", (new_w + 20, new_h + 20), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Draw shadow
        shadow_offset = 10
        for i in range(5):
            alpha = int(40 / (i + 1))
            draw.rounded_rectangle([shadow_offset - i, shadow_offset - i, new_w + shadow_offset + i, new_h + shadow_offset + i], radius=corner_radius, fill=(0, 0, 0, alpha))
        
        # Draw frame
        draw.rounded_rectangle([0, 0, new_w, new_h], radius=corner_radius, fill=(255, 255, 255, 255))
        draw.rectangle([padding, padding, new_w - padding, new_w - padding], fill=bg_color)
        
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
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
        import random
        import numpy as np
        
        p = padding * 3
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        scale = 2
        gw = new_w // scale
        gh = new_h // scale
        grid = np.zeros((gh, gw), dtype=np.uint8)
        
        inner_x = p // scale
        inner_y = p // scale
        outer_x = (new_w - p) // scale
        outer_y = (new_h - p) // scale
        thick = max(1, (border_thickness or 10) // scale)
        
        grid[inner_y:outer_y, inner_x:outer_x] = 1
        grid[inner_y+thick:outer_y-thick, inner_x+thick:outer_x-thick] = 0
        
        random.seed(42)
        for _ in range(gw * 3):
            rx = random.randint(0, gw - 1)
            ry = random.randint(0, gh - 1)
            if not (inner_y+thick <= ry <= outer_y-thick and inner_x+thick <= rx <= outer_x-thick):
                grid[ry, rx] = random.choice([0, 1])
                
        for _ in range(5):
            neighbors = sum(np.roll(np.roll(grid, i, 0), j, 1)
                         for i in (-1, 0, 1) for j in (-1, 0, 1)
                         if (i != 0 or j != 0))
            grid = (neighbors == 3) | (grid & ((neighbors == 2) | (neighbors == 3) | (neighbors == 4)))
            
        grid[inner_y:outer_y, inner_x:outer_x] = 0
        
        mask_arr = (grid * 255).astype(np.uint8)
        mask = Image.fromarray(mask_arr, mode='L').resize((new_w, new_h), Image.NEAREST)
        
        color_patch = Image.new("RGBA", (new_w, new_h), bg_color)
        color_patch.putalpha(mask)
        new_img.paste(color_patch, (0, 0), color_patch)
        
        draw.rectangle([p, p, new_w - p, new_h - p], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "sdf_metaball_frame":
        import numpy as np
        
        p = padding * 3
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        
        y, x = np.ogrid[0:new_h, 0:new_w]
        cx, cy = new_w / 2.0, new_h / 2.0
        box_w = qr_w / 2.0 + padding
        box_h = qr_h / 2.0 + padding
        
        dx = np.abs(x - cx) - box_w
        dy = np.abs(y - cy) - box_h
        dist_box = np.sqrt(np.maximum(dx, 0)**2 + np.maximum(dy, 0)**2) + np.minimum(np.maximum(dx, dy), 0)
        
        r_circle = padding * 1.5
        c1 = np.sqrt((x - (cx - box_w))**2 + (y - (cy - box_h))**2) - r_circle
        c2 = np.sqrt((x - (cx + box_w))**2 + (y - (cy - box_h))**2) - r_circle
        c3 = np.sqrt((x - (cx - box_w))**2 + (y - (cy + box_h))**2) - r_circle
        c4 = np.sqrt((x - (cx + box_w))**2 + (y - (cy + box_h))**2) - r_circle
        
        def smin(a, b, k=20.0):
            h = np.maximum(k - np.abs(a - b), 0.0) / k
            return np.minimum(a, b) - h * h * k * (1.0 / 4.0)
            
        d = dist_box
        d = smin(d, c1)
        d = smin(d, c2)
        d = smin(d, c3)
        d = smin(d, c4)
        
        thick = max(1, border_thickness * 1.5)
        frame_dist = np.abs(d) - thick/2.0
        
        mask = (frame_dist < 0).astype(np.uint8) * 255
        mask_img = Image.fromarray(mask, mode='L')
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        color_patch = Image.new("RGBA", (new_w, new_h), bg_color)
        color_patch.putalpha(mask_img)
        new_img.paste(color_patch, (0, 0), color_patch)
        
        draw = ImageDraw.Draw(new_img)
        draw.rectangle([p, p, new_w - p, new_h - p], fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "modern_arch":
        p = padding * 2
        new_w = qr_w + p * 2
        arch_radius = new_w // 2
        new_h = qr_h + p * 2 + arch_radius - p
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.pieslice([0, 0, new_w, new_w], start=180, end=360, fill=(255, 255, 255, 255))
        draw.rectangle([0, arch_radius, new_w, new_h], fill=(255, 255, 255, 255))
        
        if border_thickness > 0:
            bw = max(1, border_thickness//2)
            draw.arc([bw, bw, new_w - bw, new_w - bw], start=180, end=360, fill=bg_color, width=bw)
            draw.line([bw, arch_radius, bw, new_h - bw], fill=bg_color, width=bw)
            draw.line([new_w - bw, arch_radius, new_w - bw, new_h - bw], fill=bg_color, width=bw)
            draw.line([bw, new_h - bw, new_w - bw, new_h - bw], fill=bg_color, width=bw)
            
        new_img.paste(qr_img, (p, arch_radius + p - padding), qr_img)
        return new_img

    elif layout_template == "chamfered_monolith":
        p = padding * 2
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        chamfer = p
        pts = [
            (chamfer, 0), (new_w, 0),
            (new_w, new_h - chamfer), (new_w - chamfer, new_h),
            (0, new_h), (0, chamfer)
        ]
        
        draw.polygon(pts, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            bw = max(1, border_thickness // 2)
            pts_inner = [
                (chamfer, bw), (new_w - bw, bw),
                (new_w - bw, new_h - chamfer), (new_w - chamfer, new_h - bw),
                (bw, new_h - bw), (bw, chamfer)
            ]
            draw.line(pts_inner + [pts_inner[0]], fill=bg_color, width=bw, joint="curve")
            
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "aperture_orbit":
        p = padding * 3
        size = max(qr_w, qr_h) + p * 2
        new_img = Image.new("RGBA", (size, size), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.ellipse([p//2, p//2, size - p//2, size - p//2], fill=(255, 255, 255, 255))
        
        bw = max(2, border_thickness)
        gap = 15 
        for start_angle in [0, 90, 180, 270]:
            draw.arc([p//2, p//2, size - p//2, size - p//2], start=start_angle + gap, end=start_angle + 90, fill=bg_color, width=bw)
            
            cx, cy = size / 2, size / 2
            r = (size - p) / 2
            
            rad_start = math.radians(start_angle + gap)
            rad_end = math.radians(start_angle + 90)
            
            sx, sy = cx + r * math.cos(rad_start), cy + r * math.sin(rad_start)
            ex, ey = cx + r * math.cos(rad_end), cy + r * math.sin(rad_end)
            
            draw.ellipse([sx - bw/2, sy - bw/2, sx + bw/2, sy + bw/2], fill=bg_color)
            draw.ellipse([ex - bw/2, ey - bw/2, ex + bw/2, ey + bw/2], fill=bg_color)
            
        offset_x = (size - qr_w) // 2
        offset_y = (size - qr_h) // 2
        new_img.paste(qr_img, (offset_x, offset_y), qr_img)
        return new_img

    elif layout_template == "single_droplet_plaque":
        p = padding * 2
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        r = p
        draw.rectangle([r, 0, new_w, new_h - r], fill=(255, 255, 255, 255))
        draw.rectangle([0, r, new_w - r, new_h], fill=(255, 255, 255, 255))
        draw.pieslice([0, 0, r*2, r*2], 180, 270, fill=(255, 255, 255, 255))
        draw.pieslice([0, new_h - r*2, r*2, new_h], 90, 180, fill=(255, 255, 255, 255))
        draw.pieslice([new_w - r*2, new_h - r*2, new_w, new_h], 0, 90, fill=(255, 255, 255, 255))
        
        if border_thickness > 0:
            bw = max(1, border_thickness // 2)
            
            draw.line([new_w - bw, r, new_w - bw, 0], fill=bg_color, width=bw)
            draw.line([new_w - r, 0, new_w, 0], fill=bg_color, width=bw)
            
            draw.line([r, bw, new_w - r, bw], fill=bg_color, width=bw) 
            draw.line([new_w - bw, r, new_w - bw, new_h - r], fill=bg_color, width=bw) 
            draw.line([r, new_h - bw, new_w - r, new_h - bw], fill=bg_color, width=bw) 
            draw.line([bw, r, bw, new_h - r], fill=bg_color, width=bw) 
            
            draw.arc([bw, bw, r*2, r*2], 180, 270, fill=bg_color, width=bw)
            draw.arc([bw, new_h - r*2 - bw, r*2, new_h - bw], 90, 180, fill=bg_color, width=bw)
            draw.arc([new_w - r*2 - bw, new_h - r*2 - bw, new_w - bw, new_h - bw], 0, 90, fill=bg_color, width=bw)
            
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "floating_gallery_canvas":
        p = padding * 3
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        
        canvas_w = new_w + padding * 2
        canvas_h = new_h + padding * 2
        
        new_img = Image.new("RGBA", (canvas_w, canvas_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        shadow_layers = 8
        shadow_offset_y = padding // 2
        for i in range(shadow_layers):
            spread = i * 4
            alpha = int(45 / (i + 1.5))
            draw.rounded_rectangle([
                padding - spread, 
                padding + shadow_offset_y - spread + (i*2), 
                padding + new_w + spread, 
                padding + new_h + shadow_offset_y + spread + (i*2)
            ], radius=padding, fill=(0, 0, 0, alpha))
            
        draw.rounded_rectangle([padding, padding, padding + new_w, padding + new_h], radius=max(2, padding // 2), fill=(255, 255, 255, 255))
        
        new_img.paste(qr_img, (padding + p, padding + p), qr_img)
        return new_img

    elif layout_template == "guilloche_security":
        p = padding * 3
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        draw.rectangle([padding, padding, new_w - padding, new_h - padding], fill=(255, 255, 255, 255))
        
        cx, cy = new_w / 2, new_h / 2
        R_base = (max(qr_w, qr_h) // 2) + padding
        num_waves = 12
        amplitude = padding * 0.8
        
        for phase in range(0, 360, 15):
            pts = []
            phase_rad = math.radians(phase)
            for angle in range(0, 361, 2):
                rad = math.radians(angle)
                r_vary = R_base + math.sin(rad * num_waves + phase_rad) * amplitude
                x = cx + r_vary * math.cos(rad)
                y = cy + r_vary * math.sin(rad)
                pts.append((x, y))
            draw.line(pts, fill=bg_color, width=1)
            
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img


    elif layout_template == "isometric_pedestal":
        p = padding * 3
        new_w = qr_w + p * 2
        depth = padding * 2
        new_h = qr_h + p * 2 + depth
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        bx1, by1 = p - padding, p - padding
        bx2, by2 = new_w - p + padding, new_h - depth - p + padding
        
        dx = padding
        dy = padding * 1.5
        
        draw.polygon([
            (bx1, by2), (bx1 + dx, by2 + dy), (bx2 + dx, by2 + dy), (bx2, by2)
        ], fill=bg_color)
        draw.polygon([
            (bx2, by1), (bx2 + dx, by1 + dy), (bx2 + dx, by2 + dy), (bx2, by2)
        ], fill=bg_color)
        
        draw.rectangle([bx1, by1, bx2, by2], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness)
        
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "moire_interference":
        p = padding * 4
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 255))
        draw = ImageDraw.Draw(new_img)
        
        cx1, cy1 = new_w / 2 - padding, new_h / 2
        cx2, cy2 = new_w / 2 + padding, new_h / 2
        
        max_r = int(math.hypot(new_w, new_h) / 1.5)
        step = max(4, padding // 2)
        
        for r in range(10, max_r, step):
            draw.ellipse([cx1 - r, cy1 - r, cx1 + r, cy1 + r], outline=bg_color, width=1)
            draw.ellipse([cx2 - r, cy2 - r, cx2 + r, cy2 + r], outline=bg_color, width=1)
            
        draw.rectangle([p - padding//2, p - padding//2, new_w - p + padding//2, new_h - p + padding//2], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (p, p), qr_img)
        return new_img

    elif layout_template == "l_system_fractal":
        p = padding * 3
        new_w = qr_w + p * 2
        new_h = qr_h + p * 2
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 255))
        draw = ImageDraw.Draw(new_img)
        
        def draw_branch(x, y, angle, depth, length):
            if depth == 0:
                return
            x2 = x + length * math.cos(angle)
            y2 = y + length * math.sin(angle)
            draw.line([(x, y), (x2, y2)], fill=bg_color, width=max(1, depth))
            draw_branch(x2, y2, angle - math.radians(25), depth - 1, length * 0.75)
            draw_branch(x2, y2, angle + math.radians(15), depth - 1, length * 0.8)
            
        draw_branch(0, 0, math.radians(45), 6, padding * 1.5)
        draw_branch(new_w, 0, math.radians(135), 6, padding * 1.5)
        draw_branch(0, new_h, math.radians(-45), 6, padding * 1.5)
        draw_branch(new_w, new_h, math.radians(-135), 6, padding * 1.5)
        
        draw.rectangle([p - padding//2, p - padding//2, new_w - p + padding//2, new_h - p + padding//2], fill=(255, 255, 255, 255), outline=bg_color, width=border_thickness)
        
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
        straw_h = int(qr_h * 0.18)
        new_w = qr_w + padding * 4
        
        # Fit font for bottom cup label
        max_label_w = new_w - padding * 4.5
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + straw_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Straw
        sx = new_w // 2
        sy1 = straw_h + padding
        sy2 = padding * 2
        draw.line([(sx, sy1), (sx, sy2)], fill=bg_color, width=max(2, sc(16)))
        draw.line([(sx, sy2), (sx - sc(30), padding)], fill=bg_color, width=max(2, sc(16)))
        
        # 2. Cup body tapered polygon
        y_top = straw_h + padding * 2
        y_bottom = new_h - padding
        
        pt_tl = (padding, y_top)
        pt_tr = (new_w - padding, y_top)
        pt_br = (new_w - padding * 2, y_bottom)
        pt_bl = (padding * 2, y_bottom)
        
        # White background cup
        draw.polygon([pt_tl, pt_tr, pt_br, pt_bl], fill=(255, 255, 255, 255))
        
        # 3. Liquid level
        y_liquid = y_top + int((y_bottom - y_top) * 0.25)
        liq_l_x = padding + int((pt_bl[0] - pt_tl[0]) * 0.25)
        liq_r_x = new_w - padding - int((pt_tr[0] - pt_br[0]) * 0.25)
        
        # Draw liquid fill (semi-transparent)
        liq_img = Image.new("RGBA", (new_w, new_h), (0,0,0,0))
        liq_draw = ImageDraw.Draw(liq_img)
        liq_color = bg_color + (100,)
        liq_draw.polygon([(liq_l_x, y_liquid), (liq_r_x, y_liquid), pt_br, pt_bl], fill=liq_color)
        
        new_img = Image.alpha_composite(new_img, liq_img)
        draw = ImageDraw.Draw(new_img)
        
        # Cup outline
        draw.polygon([pt_tl, pt_tr, pt_br, pt_bl], outline=bg_color, width=border_thickness)
        # Lip of the cup (rim)
        draw.rounded_rectangle([(padding - sc(10), y_top - sc(5)), (new_w - padding + sc(10), y_top + sc(10))], radius=sc(6), fill=bg_color)
        
        # 4. QR card inside cup
        qr_x = (new_w - qr_w) // 2
        qr_y = y_top + (y_bottom - y_top - label_h - qr_h) // 2
        
        # White backing card for QR
        card_p = sc(10)
        cx1, cy1 = qr_x - card_p, qr_y - card_p
        cx2, cy2 = qr_x + qr_w + card_p, qr_y + qr_h + card_p
        
        if border_thickness > 0:
            bt_half = max(2, border_thickness // 2)
            draw.rounded_rectangle([(cx1, cy1), (cx2, cy2)], radius=sc(12), fill=bg_color)
            draw.rounded_rectangle([(cx1 + bt_half, cy1 + bt_half), (cx2 - bt_half, cy2 - bt_half)], radius=max(0, sc(12) - bt_half), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(cx1, cy1), (cx2, cy2)], radius=sc(12), fill=(255, 255, 255, 255))
        
        # Paste QR
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # 5. Label banner at the bottom
        if text:
            lbl_w = max(tw_lbl + padding * 2, new_w - padding * 4.5)
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_y1 = y_bottom - label_h
            lbl_x2 = lbl_x1 + lbl_w
            lbl_y2 = y_bottom
            
            draw.rounded_rectangle([(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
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
        cup_w = sc(90)
        new_w = qr_w + padding * 4 + cup_w
        
        # Fit font for bottom bag label
        max_bag_w = qr_w + padding * 2
        f_bag, tw_bag, th_bag = get_fitted_font(text, max_bag_w - sc(20), text_size)
        bag_h = th_bag + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + bag_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Main Bag body
        bag_x1 = padding + cup_w
        bag_y1 = padding + sc(20)
        bag_x2 = new_w - padding
        bag_y2 = new_h - padding
        
        # Bag background and border
        if border_thickness > 0:
            draw.rounded_rectangle([(bag_x1, bag_y1), (bag_x2, bag_y2)], radius=corner_radius, fill=bg_color)
            draw.rounded_rectangle([(bag_x1 + border_thickness, bag_y1 + border_thickness), 
                                    (bag_x2 - border_thickness, bag_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(bag_x1, bag_y1), (bag_x2, bag_y2)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Bag top fold (paper bag look)
        fold_y = bag_y1 + sc(15)
        draw.polygon([(bag_x1 + border_thickness, bag_y1 + border_thickness), 
                      (bag_x2 - border_thickness, bag_y1 + border_thickness), 
                      (bag_x2 - sc(15) - border_thickness, fold_y), 
                      (bag_x1 + sc(15) + border_thickness, fold_y)], fill=bg_color)
            
        # Paste QR Code on the bag
        new_img.paste(qr_img, (bag_x1 + padding, bag_y1 + padding + sc(10)), qr_img)
        
        # 2. Coffee Cup on the left
        cx_c = padding + cup_w // 2 - sc(10)
        cy_c = new_h // 2 + sc(10)
        
        cup_y1 = cy_c - sc(50)
        cup_y2 = cy_c + sc(60)
        cup_tx = sc(30)
        cup_bx = sc(20)
        
        draw.polygon([(cx_c - cup_tx, cup_y1), (cx_c + cup_tx, cup_y1), 
                      (cx_c + cup_bx, cup_y2), (cx_c - cup_bx, cup_y2)], fill=(255, 255, 255, 255))
                      
        draw.polygon([(cx_c - sc(26), cy_c - sc(20)), (cx_c + sc(26), cy_c - sc(20)), 
                      (cx_c + sc(23), cy_c + sc(20)), (cx_c - sc(23), cy_c + sc(20))], fill=bg_color)
                      
        draw.polygon([(cx_c - cup_tx, cup_y1), (cx_c + cup_tx, cup_y1), 
                      (cx_c + cup_bx, cup_y2), (cx_c - cup_bx, cup_y2)], outline=bg_color, width=max(1, sc(6)))
                      
        draw.rounded_rectangle([(cx_c - cup_tx - sc(4), cup_y1 - sc(10)), (cx_c + cup_tx + sc(4), cup_y1)], radius=sc(4), fill=bg_color)
        draw.rectangle([(cx_c - sc(6), cup_y1 - sc(15)), (cx_c + sc(6), cup_y1 - sc(10))], fill=bg_color)
        
        # 3. Label text at the bottom of the bag
        if text:
            lbl_y1 = bag_y2 - bag_h
            lbl_y2 = bag_y2
            draw.rounded_rectangle([(bag_x1 + border_thickness, lbl_y1 - border_thickness//2), 
                                    (bag_x2 - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=bg_color)
            
            tx = bag_x1 + (bag_x2 - bag_x1 - tw_bag) // 2
            ty = lbl_y1 + (bag_h - th_bag) // 2 - th_bag // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_bag)
            
        return new_img

    elif text_template == "food_dome":
        dome_h = int(qr_h * 0.15)
        new_w = qr_w + padding * 4
        
        # Fit font for dome label
        max_dome_w = new_w - padding * 4
        f_dome, tw_dome, th_dome = get_fitted_font(text, max_dome_w - sc(20), text_size)
        label_h = th_dome + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + dome_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        y_platter = new_h - padding - label_h - sc(15)
        dome_y1 = padding + dome_h
        dome_y2 = y_platter
        
        # Fill dome transparently
        dome_img = Image.new("RGBA", (new_w, new_h), (0,0,0,0))
        dome_draw = ImageDraw.Draw(dome_img)
        dome_draw.chord([(padding, dome_y1), (new_w - padding, dome_y2 + sc(20))], start=180, end=360, fill=bg_color + (60,))
        new_img = Image.alpha_composite(new_img, dome_img)
        draw = ImageDraw.Draw(new_img)
        
        draw.arc([(padding, dome_y1), (new_w - padding, dome_y2 + sc(20))], start=180, end=360, fill=bg_color, width=border_thickness)
        
        knob_r = sc(14)
        draw.ellipse([(new_w//2 - knob_r, dome_y1 - knob_r + sc(4)), (new_w//2 + knob_r, dome_y1 + knob_r)], fill=bg_color)
        
        draw.rounded_rectangle([(padding - sc(15), y_platter), (new_w - padding + sc(15), y_platter + sc(16))], radius=sc(8), fill=bg_color)
        
        # QR card inside
        qr_x = (new_w - qr_w) // 2
        qr_y = dome_y1 + (y_platter - dome_y1 - qr_h) // 2 + sc(10)
        
        card_p = sc(10)
        cx1, cy1 = qr_x - card_p, qr_y - card_p
        cx2, cy2 = qr_x + qr_w + card_p, qr_y + qr_h + card_p
        
        if border_thickness > 0:
            bt_half = max(2, border_thickness // 2)
            draw.rounded_rectangle([(cx1, cy1), (cx2, cy2)], radius=sc(12), fill=bg_color)
            draw.rounded_rectangle([(cx1 + bt_half, cy1 + bt_half), (cx2 - bt_half, cy2 - bt_half)], radius=max(0, sc(12) - bt_half), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(cx1, cy1), (cx2, cy2)], radius=sc(12), fill=(255, 255, 255, 255))
            
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Text label at the bottom
        if text:
            lbl_y1 = y_platter + sc(25)
            lbl_y2 = new_h - padding
            draw.rounded_rectangle([(padding + sc(10), lbl_y1), (new_w - padding - sc(10), lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_dome) // 2
            ty = lbl_y1 + (label_h - th_dome) // 2 - th_dome // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_dome)
            
        return new_img

    elif text_template == "shopping_bag":
        handle_h = sc(70)
        new_w = qr_w + padding * 4
        
        # Fit font for bag label
        max_bag_w = new_w - padding * 4
        f_bag, tw_bag, th_bag = get_fitted_font(text, max_bag_w - sc(20), text_size)
        label_h = th_bag + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + handle_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Handle (arc at the top)
        handle_box = [(new_w // 2 - sc(60), padding), (new_w // 2 + sc(60), padding + handle_h + sc(10))]
        draw.arc(handle_box, start=180, end=360, fill=bg_color, width=max(2, sc(12)))
        
        # Bag body
        bag_y1 = padding + handle_h
        bag_y2 = new_h - padding
        
        if border_thickness > 0:
            draw.rounded_rectangle([(padding, bag_y1), (new_w - padding, bag_y2)], radius=corner_radius, fill=bg_color)
            draw.rounded_rectangle([(padding + border_thickness, bag_y1 + border_thickness), 
                                    (new_w - padding - border_thickness, bag_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(padding, bag_y1), (new_w - padding, bag_y2)], radius=corner_radius, fill=(255, 255, 255, 255))
            
        qr_x = (new_w - qr_w) // 2
        qr_y = bag_y1 + (bag_y2 - bag_y1 - label_h - qr_h) // 2 + sc(5)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Label text at the bottom of the bag
        if text:
            lbl_y1 = bag_y2 - label_h
            lbl_y2 = bag_y2
            draw.rounded_rectangle([(padding + border_thickness, lbl_y1 - border_thickness//2), 
                                    (new_w - padding - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=bg_color)
            
            tx = (new_w - tw_bag) // 2
            ty = lbl_y1 + (label_h - th_bag) // 2 - th_bag // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_bag)
            
        return new_img

    elif text_template == "ticket_stub":
        new_w = qr_w + padding * 4
        
        # Fit font for ticket label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + label_h
        y_div = new_h - label_h - int(round(padding * 1.5))
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Ticket background
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=(255, 255, 255, 255))
            
        # Draw ticket cutouts (notches) using transparent circles on alpha channel
        cut_r = sc(16)
        draw.ellipse([card_x1 - cut_r, y_div - cut_r, card_x1 + cut_r, y_div + cut_r], fill=(255, 255, 255, 0))
        draw.ellipse([card_x2 - cut_r, y_div - cut_r, card_x2 + cut_r, y_div + cut_r], fill=(255, 255, 255, 0))
        
        # Draw borders around the notches if border_thickness > 0
        if border_thickness > 0:
            draw.arc([card_x1 - cut_r, y_div - cut_r, card_x1 + cut_r, y_div + cut_r], start=270, end=90, fill=bg_color, width=border_thickness)
            draw.arc([card_x2 - cut_r, y_div - cut_r, card_x2 + cut_r, y_div + cut_r], start=90, end=270, fill=bg_color, width=border_thickness)
            
        # Draw dotted ticket division line
        step_dot = max(4, sc(15))
        dot_r = max(1, sc(3))
        for x in range(card_x1 + cut_r + sc(4), card_x2 - cut_r - sc(4), step_dot):
            draw.ellipse([x - dot_r, y_div - dot_r, x + dot_r, y_div + dot_r], fill=bg_color)
            
        # Paste QR
        new_img.paste(qr_img, (padding * 2, card_y1 + padding), qr_img)
        
        # Draw label at bottom
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = y_div + (label_h - th_lbl) // 2 + sc(10)
            draw.text((tx, ty), text, fill=hex_to_rgb(frame_color), font=f_lbl)
            
        return new_img

    elif text_template == "polaroid_photo":
        new_w = qr_w + padding * 4
        
        # Polaroid bottom margin is extra wide
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 3 if text else padding * 3
        
        new_h = qr_h + padding * 5 + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Polaroid thick white card body
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        
        p_radius = sc(12)
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=p_radius, fill=(255, 255, 255, 255))
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=p_radius, outline=bg_color, width=border_thickness)
            
        # Photo area (dark/gray background)
        photo_x1 = padding * 2
        photo_y1 = padding * 2
        photo_x2 = new_w - padding * 2
        photo_y2 = new_h - padding * 2 - label_h
        
        draw.rectangle([(photo_x1, photo_y1), (photo_x2, photo_y2)], fill=(245, 245, 245, 255))
        if border_thickness > 0:
            draw.rectangle([(photo_x1, photo_y1), (photo_x2, photo_y2)], outline=bg_color, width=max(2, border_thickness // 3))
            
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = photo_y1 + (photo_y2 - photo_y1 - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Polaroid label text at bottom
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = photo_y2 + (label_h - th_lbl) // 2
            draw.text((tx, ty), text, fill=hex_to_rgb(frame_color), font=f_lbl)
            
        return new_img

    elif text_template == "price_tag":
        taper_h = sc(65)
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + taper_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Tag polygon points (outer)
        y_top = padding + taper_h
        y_bottom = new_h - padding
        
        pt_tl = (padding, y_top)
        pt_tc1 = (new_w // 2 - sc(40), padding)
        pt_tc2 = (new_w // 2 + sc(40), padding)
        pt_tr = (new_w - padding, y_top)
        pt_br = (new_w - padding, y_bottom)
        pt_bl = (padding, y_bottom)
        
        if border_thickness > 0:
            draw.polygon([pt_tl, pt_tc1, pt_tc2, pt_tr, pt_br, pt_bl], fill=bg_color)
            
            # Inner white tag body
            bt = border_thickness
            pt_tl_in = (padding + bt, y_top + bt // 2)
            pt_tc1_in = (new_w // 2 - sc(40) + bt // 2, padding + bt)
            pt_tc2_in = (new_w // 2 + sc(40) - bt // 2, padding + bt)
            pt_tr_in = (new_w - padding - bt, y_top + bt // 2)
            pt_br_in = (new_w - padding - bt, y_bottom - bt)
            pt_bl_in = (padding + bt, y_bottom - bt)
            
            draw.polygon([pt_tl_in, pt_tc1_in, pt_tc2_in, pt_tr_in, pt_br_in, pt_bl_in], fill=(255, 255, 255, 255))
        else:
            draw.polygon([pt_tl, pt_tc1, pt_tc2, pt_tr, pt_br, pt_bl], fill=(255, 255, 255, 255))
            
        # Draw hole at top
        hx, hy = new_w // 2, padding + sc(24)
        hr = sc(8)
        draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=(255, 255, 255, 0))
        if border_thickness > 0:
            draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], outline=bg_color, width=max(1, sc(3)))
            
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = y_top + (y_bottom - y_top - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Label text banner at bottom
        if text:
            lbl_y1 = y_bottom - label_h
            lbl_y2 = y_bottom
            draw.rounded_rectangle([(padding + border_thickness, lbl_y1 - border_thickness//2), 
                                    (new_w - padding - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "browser_window":
        header_h = sc(55)
        new_w = qr_w + padding * 4
        
        # Fit font for bottom label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + header_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Outer browser card body
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        bRad = sc(15)
        
        if border_thickness > 0 and card_x2 - border_thickness > card_x1 + border_thickness and card_y2 - border_thickness > card_y1 + border_thickness:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=bRad, fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(2, bRad - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=bRad, fill=(255, 255, 255, 255))
            
        # Draw Browser Header (soft gray background)
        header_y1 = card_y1 + border_thickness
        header_y2 = header_y1 + header_h
        header_color = tuple(min(255, c + 220) for c in hex_to_rgb("#e0e0e0"))
        draw.rectangle([(card_x1 + border_thickness, header_y1), (card_x2 - border_thickness, header_y2)], fill=header_color)
        
        # Draw macOS-style window control dots (red, yellow, green)
        dot_r = max(2, sc(5))
        cy = header_y1 + header_h // 2
        draw.ellipse([card_x1 + border_thickness + sc(20) - dot_r, cy - dot_r, card_x1 + border_thickness + sc(20) + dot_r, cy + dot_r], fill="#FF5F56")
        draw.ellipse([card_x1 + border_thickness + sc(36) - dot_r, cy - dot_r, card_x1 + border_thickness + sc(36) + dot_r, cy + dot_r], fill="#FFBD2E")
        draw.ellipse([card_x1 + border_thickness + sc(52) - dot_r, cy - dot_r, card_x1 + border_thickness + sc(52) + dot_r, cy + dot_r], fill="#27C93F")
        
        # Draw address bar
        addr_x1 = card_x1 + border_thickness + sc(70)
        addr_x2 = card_x2 - border_thickness - sc(20)
        addr_y1 = cy - sc(10)
        addr_y2 = cy + sc(10)
        draw.rounded_rectangle([(addr_x1, addr_y1), (addr_x2, addr_y2)], radius=sc(6), fill=(255, 255, 255, 255), outline="#cccccc", width=max(1, sc(1)))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = header_y2 + (card_y2 - border_thickness - header_y2 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Label banner at bottom
        if text:
            lbl_y1 = card_y2 - border_thickness - label_h
            lbl_y2 = card_y2 - border_thickness
            draw.rounded_rectangle([(card_x1 + border_thickness, lbl_y1), (card_x2 - border_thickness, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "coffee_mug":
        handle_w = sc(60)
        new_w = qr_w + padding * 4 + handle_w
        
        # Fit font for label
        max_label_w = qr_w + padding * 2
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Mug main body card
        mug_x1 = padding
        mug_y1 = padding
        mug_x2 = new_w - padding - handle_w
        mug_y2 = new_h - padding
        
        # Handle (solid outer, transparent inner)
        hx1 = mug_x2 - sc(10)
        hx2 = new_w - padding
        hy1 = padding + sc(80)
        hy2 = mug_y2 - sc(80)
        
        draw.rounded_rectangle([(hx1, hy1), (hx2, hy2)], radius=sc(25), fill=bg_color)
        handle_inner_x1 = hx1
        handle_inner_x2 = max(hx1 + 4, hx2 - border_thickness - sc(10))
        handle_inner_y1 = hy1 + border_thickness + sc(10)
        handle_inner_y2 = max(handle_inner_y1 + 4, hy2 - border_thickness - sc(10))
        if handle_inner_x2 > handle_inner_x1 and handle_inner_y2 > handle_inner_y1:
            draw.rounded_rectangle([(handle_inner_x1, handle_inner_y1), (handle_inner_x2, handle_inner_y2)], radius=max(2, sc(15) - border_thickness), fill=(255, 255, 255, 0))
        
        # Mug body outline and white background
        if border_thickness > 0 and mug_x2 - border_thickness > mug_x1 + border_thickness and mug_y2 - border_thickness > mug_y1 + border_thickness:
            draw.rounded_rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], radius=max(2, corner_radius), fill=bg_color)
            draw.rounded_rectangle([(mug_x1 + border_thickness, mug_y1 + border_thickness), 
                                    (mug_x2 - border_thickness, mug_y2 - border_thickness)], 
                                   radius=max(2, corner_radius - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(mug_x1, mug_y1), (mug_x2, mug_y2)], radius=max(2, corner_radius), fill=(255, 255, 255, 255))
            
        # Paste QR
        qr_x = mug_x1 + (mug_x2 - mug_x1 - qr_w) // 2
        qr_y = mug_y1 + (mug_y2 - mug_y1 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Label banner at bottom
        if text:
            lbl_y1 = mug_y2 - label_h
            lbl_y2 = mug_y2
            draw.rounded_rectangle([(mug_x1 + border_thickness, lbl_y1 - border_thickness//2), 
                                    (mug_x2 - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=max(0, corner_radius - border_thickness), fill=bg_color)
            
            tx = mug_x1 + (mug_x2 - mug_x1 - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "award_badge":
        ribbon_h = sc(90)
        
        # Fit font for circular label
        max_label_w = qr_w
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        # Medallion circle diameter needs to fit QR code, gap, and label
        circle_d = qr_h + label_h + padding * 2 + sc(20)
        r = circle_d // 2
        
        new_w = circle_d + padding * 4
        new_h = circle_d + padding * 4 + ribbon_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Draw ribbon tails at bottom first (so badge sits on top)
        # Left ribbon tail
        ry_top = new_h - ribbon_h - sc(40)
        lt_pts = [
            (new_w // 2 - sc(40), ry_top),
            (new_w // 2 - sc(80), new_h - padding),
            (new_w // 2 - sc(55), new_h - padding - sc(15)),
            (new_w // 2 - sc(25), new_h - padding),
            (new_w // 2 - sc(10), ry_top)
        ]
        # Right ribbon tail
        rt_pts = [
            (new_w // 2 + sc(10), ry_top),
            (new_w // 2 + sc(25), new_h - padding),
            (new_w // 2 + sc(55), new_h - padding - sc(15)),
            (new_w // 2 + sc(80), new_h - padding),
            (new_w // 2 + sc(40), ry_top)
        ]
        
        shadow_color = tuple(max(0, c - 40) for c in bg_color)
        draw.polygon(lt_pts, fill=shadow_color)
        draw.polygon(rt_pts, fill=shadow_color)
        
        # 2. Draw circular badge outer border
        cx = new_w // 2
        cy = padding * 2 + r
        
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg_color)
        
        # 3. Create a canvas for the inner white area of the badge
        badge_canvas = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 255))
        canvas_draw = ImageDraw.Draw(badge_canvas)
        
        # Paste QR onto the canvas
        qr_x = (new_w - qr_w) // 2
        qr_y = cy - r + border_thickness + padding + sc(10)
        badge_canvas.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Draw label text inside the medallion bottom on the canvas
        if text:
            lbl_y1 = qr_y + qr_h + sc(15)
            lbl_y2 = lbl_y1 + label_h
            lbl_w = max(tw_lbl + padding * 2, sc(120))
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_x2 = lbl_x1 + lbl_w
            
            canvas_draw.rounded_rectangle([(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            canvas_draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        # Create badge mask for the inner circle
        badge_mask = Image.new("L", (new_w, new_h), 0)
        mask_draw = ImageDraw.Draw(badge_mask)
        inner_r = r - border_thickness if border_thickness > 0 else r
        mask_draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=255)
        
        # Paste canvas onto new_img using the circular mask
        new_img.paste(badge_canvas, (0, 0), badge_mask)
        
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
        header_h = sc(45)
        new_w = qr_w + padding * 4
        
        # Fit font for bubble label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + tail_h + label_h + header_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Bubble body card coordinates
        bx1 = padding
        by1 = padding
        bx2 = new_w - padding
        by2 = new_h - padding - tail_h
        
        bt = border_thickness if border_thickness > 0 else max(2, sc(8))
        
        # 1. Draw outer solid balloon and tail
        tail_pts = [
            (bx2 - sc(50), by2 - max(1, sc(2))),
            (bx2 - sc(20), new_h - padding),
            (bx2 - sc(20), by2 - max(1, sc(2)))
        ]
        draw.rounded_rectangle([(bx1, by1), (bx2, by2)], radius=corner_radius, fill=bg_color)
        draw.polygon(tail_pts, fill=bg_color)
        
        # 2. Draw inner white body and tail to form the border outline
        inner_tail_pts = [
            (bx2 - sc(50) + bt, by2 - bt),
            (bx2 - sc(20) - bt, new_h - padding - bt),
            (bx2 - sc(20) - bt, by2 - bt)
        ]
        draw.rounded_rectangle([(bx1 + bt, by1 + bt), (bx2 - bt, by2 - bt)], 
                               radius=max(0, corner_radius - bt), fill=(255, 255, 255, 255))
        draw.polygon(inner_tail_pts, fill=(255, 255, 255, 255))
        
        # 3. Draw colored Chat Header at the top inside the outline
        hdr_y1 = by1 + bt
        hdr_y2 = hdr_y1 + header_h
        draw.rounded_rectangle([(bx1 + bt, hdr_y1), (bx2 - bt, hdr_y2)], radius=max(0, corner_radius - bt), fill=bg_color)
        # Cover bottom corners of header rounded rectangle to make it flat at the bottom
        draw.rectangle([(bx1 + bt, hdr_y2 - sc(10)), (bx2 - bt, hdr_y2)], fill=bg_color)
        
        # 4. Draw Support Icon (small white bubble) in the header
        icon_cx = bx1 + bt + sc(25)
        icon_cy = hdr_y1 + header_h // 2
        draw.ellipse([icon_cx - sc(10), icon_cy - sc(8), icon_cx + sc(10), icon_cy + sc(8)], fill=(255, 255, 255, 255))
        draw.polygon([(icon_cx - sc(6), icon_cy + sc(6)), (icon_cx - sc(10), icon_cy + sc(10)), (icon_cx - sc(2), icon_cy + sc(8))], fill=(255, 255, 255, 255))
        
        # 5. Draw "Support Online" text in header
        f_hdr, tw_hdr, th_hdr = get_fitted_font("Support Online", sc(130), max(10, sc(18)))
        tx_hdr = icon_cx + sc(18)
        ty_hdr = hdr_y1 + (header_h - th_hdr) // 2 - th_hdr // 4
        draw.text((tx_hdr, ty_hdr), "Support Online", fill=(255, 255, 255, 255), font=f_hdr)
        
        # 6. Draw Green Status Dot in header
        dot_cx = bx2 - bt - sc(20)
        dot_cy = hdr_y1 + header_h // 2
        dot_r = max(2, sc(5))
        draw.ellipse([dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r], fill="#2ecc71")
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = hdr_y2 + (by2 - hdr_y2 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Chat bubble label pill at bottom
        if text:
            lbl_y1 = by2 - label_h
            lbl_y2 = by2
            lbl_w = max(tw_lbl + padding * 2, sc(130))
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_x2 = lbl_x1 + lbl_w
            
            draw.rounded_rectangle([(lbl_x1, lbl_y1 - bt//2), (lbl_x2, lbl_y2 - bt)], radius=sc(12), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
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
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        # Shield geometry where the entire shield contains the QR and the text banner inside its outline
        new_h = qr_h + padding * 4 + label_h + sc(30)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Shield polygon coordinates (outer)
        y_top = padding + sc(25)
        y_bottom = new_h - padding
        
        pt_tc = (new_w // 2, padding)
        pt_tr = (new_w - padding, y_top)
        pt_br = (new_w - padding, y_bottom - sc(45))
        pt_tip = (new_w // 2, y_bottom)
        pt_bl = (padding, y_bottom - sc(45))
        pt_tl = (padding, y_top)
        
        bt = border_thickness if border_thickness > 0 else max(2, sc(8))
        
        # Draw outer shield solid in frame color
        draw.polygon([pt_tc, pt_tr, pt_br, pt_tip, pt_bl, pt_tl], fill=bg_color)
        
        # Draw inner shield solid in white
        pt_tc_in = (new_w // 2, padding + bt)
        pt_tr_in = (new_w - padding - bt, y_top + bt // 2)
        pt_br_in = (new_w - padding - bt, y_bottom - sc(45) - bt // 2)
        pt_tip_in = (new_w // 2, y_bottom - bt)
        pt_bl_in = (padding + bt, y_bottom - sc(45) - bt // 2)
        pt_tl_in = (padding + bt, y_top + bt // 2)
        
        draw.polygon([pt_tc_in, pt_tr_in, pt_br_in, pt_tip_in, pt_bl_in, pt_tl_in], fill=(255, 255, 255, 255))
        
        # Draw checkmark badge at top center
        badge_x, badge_y = new_w // 2, padding + sc(15)
        brr = sc(14)
        draw.ellipse([badge_x - brr, badge_y - brr, badge_x + brr, badge_y + brr], fill=bg_color)
        draw.line([(badge_x - sc(6), badge_y), (badge_x - sc(2), badge_y + sc(4))], fill=hex_to_rgb(text_color), width=max(1, sc(3)))
        draw.line([(badge_x - sc(2), badge_y + sc(4)), (badge_x + sc(6), badge_y - sc(4))], fill=hex_to_rgb(text_color), width=max(1, sc(3)))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = y_top + (y_bottom - y_top - label_h - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Label V-banner at bottom inside the shield
        if text:
            # We draw the V-banner at the bottom of the white area
            lbl_y1 = y_bottom - sc(45) - bt // 2 - label_h
            
            lbl_pts = [
                (padding + bt, lbl_y1),
                (new_w - padding - bt, lbl_y1),
                (new_w - padding - bt, y_bottom - sc(45) - bt // 2),
                (new_w // 2, y_bottom - bt),
                (padding + bt, y_bottom - sc(45) - bt // 2)
            ]
            draw.polygon(lbl_pts, fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "laptop_mockup":
        deck_h = sc(30)
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + deck_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Laptop screen bezel
        screen_x1 = padding
        screen_y1 = padding
        screen_x2 = new_w - padding
        screen_y2 = new_h - padding - deck_h - label_h
        
        # Draw screen background bezel (dark gray MacBook style)
        draw.rounded_rectangle([(screen_x1, screen_y1), (screen_x2, screen_y2)], radius=sc(15), fill="#1e1e1e")
        # Draw inner display content area (white)
        inner_screen_x1 = screen_x1 + sc(10)
        inner_screen_y1 = screen_y1 + sc(10)
        inner_screen_x2 = max(inner_screen_x1 + 4, screen_x2 - sc(10))
        inner_screen_y2 = max(inner_screen_y1 + 4, screen_y2 - sc(10))
        draw.rounded_rectangle([(inner_screen_x1, inner_screen_y1), (inner_screen_x2, inner_screen_y2)], radius=sc(10), fill=(255, 255, 255, 255))
        
        # Draw camera dot at the top bezel
        cam_r = max(2, sc(2))
        draw.ellipse([new_w // 2 - cam_r, screen_y1 + sc(4), new_w // 2 + cam_r, screen_y1 + sc(4) + cam_r * 2], fill="#333333")
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = screen_y1 + (screen_y2 - screen_y1 - qr_h) // 2 + sc(4)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Keyboard deck (trapezoid at the base of the screen)
        deck_y1 = screen_y2
        deck_y2 = deck_y1 + deck_h
        
        d_pts = [
            (screen_x1 - sc(15), deck_y2),
            (screen_x2 + sc(15), deck_y2),
            (screen_x2, deck_y1),
            (screen_x1, deck_y1)
        ]
        # Draw keyboard deck in anodized aluminum silver
        draw.polygon(d_pts, fill="#d2d2d2")
        # Bottom edge highlight
        draw.line([(screen_x1 - sc(15), deck_y2), (screen_x2 + sc(15), deck_y2)], fill="#b0b0b0", width=max(1, sc(3)))
        # Display notch cutout (thumb groove for opening screen)
        draw.rounded_rectangle([(new_w // 2 - sc(25), deck_y1), (new_w // 2 + sc(25), deck_y1 + max(2, sc(6)))], radius=max(1, sc(3)), fill="#333333")
        
        # Write text label below the laptop deck
        if text:
            lbl_y1 = deck_y2 + sc(10)
            lbl_y2 = new_h - padding
            draw.rounded_rectangle([(padding + border_thickness, lbl_y1), (new_w - padding - border_thickness, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "chef_hat":
        puff_h = sc(70)
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + puff_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        card_x1 = padding
        card_y1 = padding + puff_h
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        
        cy_puff = padding + sc(40)
        bt = border_thickness if border_thickness > 0 else max(2, sc(6))
        
        # 1. Draw outer silhouette of chef hat puffs and base card in orange
        draw.ellipse([(padding + sc(25), cy_puff - sc(25)), (padding + sc(105), cy_puff + sc(55))], fill=bg_color)
        draw.ellipse([(new_w - padding - sc(105), cy_puff - sc(25)), (new_w - padding - sc(25), cy_puff + sc(55))], fill=bg_color)
        draw.ellipse([(new_w // 2 - sc(50), padding), (new_w // 2 + sc(50), padding + sc(90))], fill=bg_color)
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=bg_color)
        
        # 2. Draw inner white areas to merge puffs and cuff
        draw.ellipse([(padding + sc(25) + bt, cy_puff - sc(25) + bt), (padding + sc(105) - bt, cy_puff + sc(55) - bt)], fill=(255, 255, 255, 255))
        draw.ellipse([(new_w - padding - sc(105) + bt, cy_puff - sc(25) + bt), (new_w - padding - sc(25) - bt, cy_puff + sc(55) - bt)], fill=(255, 255, 255, 255))
        draw.ellipse([(new_w // 2 - sc(50) + bt, padding + bt), (new_w // 2 + sc(50) - bt, padding + sc(90) - bt)], fill=(255, 255, 255, 255))
        draw.rounded_rectangle([(card_x1 + bt, card_y1 + bt), (card_x2 - bt, card_y2 - bt)], radius=max(0, corner_radius - bt), fill=(255, 255, 255, 255))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = card_y1 + (card_y2 - card_y1 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        # Cuff text banner at bottom
        if text:
            lbl_y1 = card_y2 - label_h
            lbl_y2 = card_y2
            draw.rounded_rectangle([(card_x1 + bt, lbl_y1 - bt//2), (card_x2 - bt, lbl_y2 - bt)], 
                                   radius=max(0, corner_radius - bt), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "game_console":
        controls_h = sc(135)
        new_w = qr_w + padding * 4
        
        # Fit font for console label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + controls_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Console body card
        card_x1 = padding
        card_y1 = padding
        card_x2 = new_w - padding
        card_y2 = new_h - padding
        gRad = sc(20)
        
        if border_thickness > 0 and card_x2 - border_thickness > card_x1 + border_thickness and card_y2 - border_thickness > card_y1 + border_thickness:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=gRad, fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(2, gRad - border_thickness), fill=(245, 245, 245, 255))
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=gRad, fill=(245, 245, 245, 255))
            
        # Screen area (white backdrop for QR)
        scr_x1 = padding * 2
        scr_y1 = padding * 2
        scr_x2 = new_w - padding * 2
        scr_y2 = qr_h + padding * 2
        
        draw.rectangle([(scr_x1, scr_y1), (scr_x2, scr_y2)], fill=(255, 255, 255, 255))
        draw.rectangle([(scr_x1, scr_y1), (scr_x2, scr_y2)], outline="#333333", width=max(1, sc(3)))
        
        # Paste QR
        new_img.paste(qr_img, (padding * 2, padding * 2), qr_img)
        
        # Draw D-pad cross on bottom left
        dx = padding * 2 + sc(40)
        dy = scr_y2 + sc(50)
        cross_w = max(2, sc(12))
        cross_l = max(4, sc(36))
        draw.rectangle([(dx - cross_w//2, dy - cross_l//2), (dx + cross_w//2, dy + cross_l//2)], fill=bg_color)
        draw.rectangle([(dx - cross_l//2, dy - cross_w//2), (dx + cross_l//2, dy + cross_w//2)], fill=bg_color)
        
        # Draw A/B Buttons on bottom right
        bx = new_w - padding * 2 - sc(50)
        by = scr_y2 + sc(50)
        btn_r = max(2, sc(12))
        btn_h = max(4, sc(24))
        draw.ellipse([bx - btn_r, by + sc(5), bx + btn_r, by + sc(5) + btn_h], fill="#e74c3c")  # B Button
        draw.ellipse([bx + sc(16), by - sc(15), bx + sc(16) + btn_h, by - sc(15) + btn_h], fill="#e74c3c") # A Button
        
        # Draw Select/Start slanted buttons
        sx = new_w // 2
        sy = scr_y2 + sc(75)
        draw.rounded_rectangle([(sx - sc(35), sy), (sx - sc(10), sy + sc(8))], radius=max(1, sc(3)), fill="#888888")
        draw.rounded_rectangle([(sx + sc(10), sy), (sx + sc(35), sy + sc(8))], radius=max(1, sc(3)), fill="#888888")
        
        # Console text label banner at bottom
        if text:
            lbl_y1 = card_y2 - label_h
            lbl_y2 = card_y2
            draw.rounded_rectangle([(card_x1 + border_thickness, lbl_y1 - border_thickness//2), 
                                    (card_x2 - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "map_pin":
        pointer_h = sc(75)
        
        # Fit font for pin label
        max_label_w = qr_w - sc(20)
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        circle_d = qr_h + label_h + padding * 2 + sc(30)
        r = circle_d // 2
        
        new_w = circle_d + padding * 4
        new_h = circle_d + padding * 4 + pointer_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        cx = new_w // 2
        cy = padding * 2 + r
        
        # 1. Draw pointer tip solid in frame color
        tip_x, tip_y = cx, new_h - padding
        sh_y = cy + int(r * 0.7)
        sh_offset = int(r * 0.7)
        draw.polygon([(cx - sh_offset, sh_y), (tip_x, tip_y), (cx + sh_offset, sh_y)], fill=bg_color)
        
        # 2. Draw outer circle solid in frame color
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg_color)
        
        # 3. Draw inner white circle
        bt = border_thickness if border_thickness > 0 else max(2, sc(8))
        inner_r = r - bt
        draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=(255, 255, 255, 255))
        
        # Draw inner pointer tip in white to merge inside
        draw.polygon([(cx - sh_offset + bt, sh_y - bt), (tip_x, tip_y - bt * 2), (cx + sh_offset - bt, sh_y - bt)], fill=(255, 255, 255, 255))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = cy - r + bt + padding + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Draw label banner at the bottom of the inner white area
        if text:
            lbl_y1 = cy + inner_r - label_h - sc(15)
            lbl_y2 = cy + inner_r - sc(15)
            lbl_w = max(tw_lbl + padding * 2, sc(130))
            lbl_x1 = (new_w - lbl_w) // 2
            lbl_x2 = lbl_x1 + lbl_w
            
            draw.rounded_rectangle([(lbl_x1, lbl_y1), (lbl_x2, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "rsvp_envelope":
        envelope_h = sc(100)
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + envelope_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # 1. Draw card sliding out from the top of the envelope
        card_x1 = padding * 2
        card_y1 = padding
        card_x2 = new_w - padding * 2
        card_y2 = padding + qr_h + sc(40)
        
        if border_thickness > 0:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(10), fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(0, sc(10) - border_thickness), fill=(255, 255, 255, 255))
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=sc(10), fill=(255, 255, 255, 255))
            
        # Paste QR centered in the peeking card
        new_img.paste(qr_img, (padding * 2, padding + sc(20)), qr_img)
        
        # 2. Draw Envelope Pocket at the bottom (overlapping card bottom)
        env_x1 = padding
        env_y1 = card_y2 - sc(20)
        env_x2 = new_w - padding
        env_y2 = new_h - padding
        
        draw.rectangle([(env_x1, env_y1), (env_x2, env_y2)], fill=bg_color)
        
        # Draw triangular flap opening lines on pocket
        draw.polygon([(env_x1, env_y1), (new_w // 2, env_y1 + sc(45)), (env_x1, env_y2)], outline="#ffffff", width=max(1, sc(2)))
        draw.polygon([(env_x2, env_y1), (new_w // 2, env_y1 + sc(45)), (env_x2, env_y2)], outline="#ffffff", width=max(1, sc(2)))
        
        # Draw wax seal in center of pocket
        wax_x, wax_y = new_w // 2, env_y1 + sc(40)
        draw.ellipse([wax_x - sc(18), wax_y - sc(18), wax_x + sc(18), wax_y + sc(18)], fill="#d35400")
        # Draw small inner seal swirl
        draw.arc([wax_x - sc(10), wax_y - sc(10), wax_x + sc(10), wax_y + sc(10)], start=0, end=270, fill="#ffffff", width=max(1, sc(2)))
        
        # Envelope text banner at bottom
        if text:
            lbl_y1 = env_y2 - label_h
            lbl_y2 = env_y2
            draw.rounded_rectangle([(env_x1 + border_thickness, lbl_y1 - border_thickness//2), 
                                    (env_x2 - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "diploma_scroll":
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
        dRad = sc(15)
        
        # Draw parchment base scroll card
        parchment_color = (255, 253, 240, 255)  # Soft cream
        if border_thickness > 0 and card_x2 - border_thickness > card_x1 + border_thickness and card_y2 - border_thickness > card_y1 + border_thickness:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=dRad, fill=bg_color)
            draw.rounded_rectangle([(card_x1 + border_thickness, card_y1 + border_thickness), 
                                    (card_x2 - border_thickness, card_y2 - border_thickness)], 
                                   radius=max(2, dRad - border_thickness), fill=parchment_color)
        else:
            draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=dRad, fill=parchment_color)
            
        # Draw curly roll lines at sides
        draw.arc([card_x1 - sc(10), card_y1 + sc(10), card_x1 + sc(10), card_y2 - sc(10)], start=90, end=270, fill=bg_color, width=max(1, sc(2)))
        draw.arc([card_x2 - sc(10), card_y1 + sc(10), card_x2 + sc(10), card_y2 - sc(10)], start=270, end=90, fill=bg_color, width=max(1, sc(2)))
        
        # Draw Graduation Cap tilted at top-left
        cap_cx, cap_cy = card_x1 + sc(35), card_y1 + sc(25)
        # Cap diamond top
        draw.polygon([
            (cap_cx, cap_cy - sc(12)),
            (cap_cx + sc(25), cap_cy),
            (cap_cx, cap_cy + sc(12)),
            (cap_cx - sc(25), cap_cy)
        ], fill=bg_color)
        # Cap base
        draw.polygon([
            (cap_cx - sc(12), cap_cy + sc(6)),
            (cap_cx + sc(12), cap_cy + sc(6)),
            (cap_cx + sc(8), cap_cy + sc(15)),
            (cap_cx - sc(8), cap_cy + sc(15))
        ], fill=bg_color)
        # Tassel
        draw.line([(cap_cx + sc(10), cap_cy + sc(4)), (cap_cx + sc(20), cap_cy + sc(16))], fill="#d35400", width=max(1, sc(2)))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = card_y1 + (card_y2 - card_y1 - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Scroll text banner at bottom (ribbon styled)
        if text:
            lbl_y1 = card_y2 - label_h
            lbl_y2 = card_y2
            draw.rounded_rectangle([(card_x1 + border_thickness, lbl_y1 - border_thickness//2), 
                                    (card_x2 - border_thickness, lbl_y2 - border_thickness)], 
                                   radius=sc(8), fill=bg_color)
            
            # Gold outline for ribbon text
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "pizza_slice":
        crust_h = sc(45)
        new_w = qr_w + padding * 4
        
        # Fit font for label
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        new_h = qr_h + padding * 4 + crust_h + label_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Pizza triangular slice points
        y_top = padding + crust_h
        y_bottom = new_h - padding - label_h
        
        pt_tl = (padding, y_top)
        pt_tr = (new_w - padding, y_top)
        pt_tip = (new_w // 2, y_bottom)
        
        # 1. Draw yellow cheese base polygon
        cheese_color = (255, 245, 230, 255)  # Warm yellow-white
        draw.polygon([pt_tl, pt_tr, pt_tip], fill=cheese_color)
        
        # 2. Paste QR code centered on the cheese area
        qr_x = (new_w - qr_w) // 2
        qr_y = y_top + (y_bottom - y_top - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # 3. Draw pepperoni toppings over cheese/QR
        draw.ellipse([new_w // 2 - sc(25), y_top + sc(45), new_w // 2 - sc(5), y_top + sc(65)], fill="#e74c3c")
        draw.ellipse([new_w // 2 + sc(10), y_top + sc(65), new_w // 2 + sc(30), y_top + sc(85)], fill="#e74c3c")
        draw.ellipse([new_w // 2 - sc(15), y_top + sc(105), new_w // 2 + sc(5), y_top + sc(125)], fill="#e74c3c")
        
        # 4. Draw outer orange outline lines OVER the QR code corners
        bt = border_thickness if border_thickness > 0 else max(2, sc(8))
        draw.line([pt_tl, pt_tr], fill=bg_color, width=bt + max(1, sc(4)))  # Thicker top crust
        draw.line([pt_tr, pt_tip], fill=bg_color, width=bt)     # Right edge
        draw.line([pt_tip, pt_tl], fill=bg_color, width=bt)     # Left edge
        
        # 5. Top crust label banner
        if text:
            # We place the label at the bottom of the slice
            lbl_y1 = y_bottom + sc(15)
            lbl_y2 = lbl_y1 + label_h
            
            draw.rounded_rectangle([(padding + border_thickness, lbl_y1), (new_w - padding - border_thickness, lbl_y2)], radius=sc(10), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "thought_cloud":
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
        
        bt = border_thickness if border_thickness > 0 else max(2, sc(6))
        
        # Draw three trailing cloud circles at bottom left
        c1_cx, c1_cy = padding + sc(40), card_y2 - sc(25)
        c2_cx, c2_cy = padding + sc(20), card_y2 - sc(5)
        c3_cx, c3_cy = padding + sc(5), card_y2 + sc(8)
        
        draw.ellipse([c1_cx - sc(15), c1_cy - sc(15), c1_cx + sc(15), c1_cy + sc(15)], fill=bg_color)
        draw.ellipse([c2_cx - sc(10), c2_cy - sc(10), c2_cx + sc(10), c2_cy + sc(10)], fill=bg_color)
        draw.ellipse([c3_cx - sc(6), c3_cy - sc(6), c3_cx + sc(6), c3_cy + sc(6)], fill=bg_color)
        
        bt1 = min(bt, sc(12))
        bt2 = min(bt, sc(8))
        bt3 = min(bt, sc(4))
        
        draw.ellipse([c1_cx - sc(15) + bt1, c1_cy - sc(15) + bt1, c1_cx + sc(15) - bt1, c1_cy + sc(15) - bt1], fill=(255, 255, 255, 255))
        draw.ellipse([c2_cx - sc(10) + bt2, c2_cy - sc(10) + bt2, c2_cx + sc(10) - bt2, c2_cy + sc(10) - bt2], fill=(255, 255, 255, 255))
        draw.ellipse([c3_cx - sc(6) + bt3, c3_cy - sc(6) + bt3, c3_cx + sc(6) - bt3, c3_cy + sc(6) - bt3], fill=(255, 255, 255, 255))
        
        # Draw main puffy cloud silhouette (overlapping circles)
        # We draw the solid frame color silhouette first
        card_x1 = padding * 2
        card_y1 = padding + sc(40)
        card_x2 = new_w - padding * 2
        card_y2 = new_h - padding
        
        # Left puff (orange silhouette)
        draw.ellipse([(card_x1 - sc(50), card_y1), (card_x1 + sc(50), card_y1 + sc(100))], fill=bg_color)
        # Right puff (orange silhouette)
        draw.ellipse([(card_x2 - sc(50), card_y1), (card_x2 + sc(50), card_y1 + sc(100))], fill=bg_color)
        # Top tall puff (orange silhouette)
        draw.ellipse([(new_w // 2 - sc(65), card_y1 - sc(35)), (new_w // 2 + sc(65), card_y1 + sc(95))], fill=bg_color)
        # Base cloud card (orange silhouette)
        draw.rounded_rectangle([(card_x1, card_y1 + sc(25)), (card_x2, card_y2)], radius=sc(15), fill=bg_color)
        
        # Draw inner white areas to merge puffs
        # Left puff (white inner)
        draw.ellipse([(card_x1 - sc(50) + bt, card_y1 + bt), (card_x1 + sc(50) - bt, card_y1 + sc(100) - bt)], fill=(255, 255, 255, 255))
        # Right puff (white inner)
        draw.ellipse([(card_x2 - sc(50) + bt, card_y1 + bt), (card_x2 + sc(50) - bt, card_y1 + sc(100) - bt)], fill=(255, 255, 255, 255))
        # Top tall puff (white inner)
        draw.ellipse([(new_w // 2 - sc(65) + bt, card_y1 - sc(35) + bt), (new_w // 2 + sc(65) - bt, card_y1 + sc(95) - bt)], fill=(255, 255, 255, 255))
        # Base cloud card (white inner)
        draw.rounded_rectangle([(card_x1 + bt, card_y1 + sc(25) + bt), (card_x2 - bt, card_y2 - bt)], radius=max(0, sc(15) - bt), fill=(255, 255, 255, 255))
        
        # Paste QR
        qr_x = (new_w - qr_w) // 2
        qr_y = card_y1 + sc(25) + (card_y2 - card_y1 - sc(25) - label_h - qr_h) // 2 + sc(10)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        # Cloud label banner at bottom
        if text:
            lbl_y1 = card_y2 - label_h
            lbl_y2 = card_y2
            draw.rounded_rectangle([(card_x1 + bt, lbl_y1 - bt//2), (card_x2 - bt, lbl_y2 - bt)], 
                                   radius=max(0, sc(15) - bt), fill=bg_color)
            
            tx = (new_w - tw_lbl) // 2
            ty = lbl_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img
        
    elif text_template == "app_store_badge":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(40), text_size)
        label_h = th_lbl + padding * 2 + sc(20)
        new_h = qr_h + padding * 4 + label_h
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        card_x1, card_y1, card_x2, card_y2 = padding, padding, new_w - padding, new_h - padding
        
        bg_black = (20, 20, 20, 255)
        draw.rounded_rectangle([(card_x1, card_y1), (card_x2, card_y2)], radius=corner_radius, fill=bg_black)
        
        qr_x, qr_y = (new_w - qr_w) // 2, card_y1 + sc(15)
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        if text:
            btn_x1, btn_x2 = card_x1 + padding, card_x2 - padding
            btn_y1, btn_y2 = qr_y + qr_h + sc(15), card_y2 - sc(15)
            draw.rounded_rectangle([(btn_x1, btn_y1), (btn_x2, btn_y2)], radius=sc(10), outline=(255, 255, 255, 255), width=max(1, sc(3)))
            tx = btn_x1 + (btn_x2 - btn_x1 - tw_lbl) // 2
            ty = btn_y1 + (btn_y2 - btn_y1 - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=(255, 255, 255, 255), font=f_lbl)
        return new_img

    elif text_template == "shipping_label":
        new_w = qr_w + padding * 4
        max_label_w = new_w - padding * 4
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, max_label_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 + sc(40)
        new_h = qr_h + padding * 4 + label_h
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        card_x1, card_y1, card_x2, card_y2 = padding, padding, new_w - padding, new_h - padding
        
        draw.rectangle([(card_x1, card_y1), (card_x2, card_y2)], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255), width=max(1, border_thickness))
        
        qr_x, qr_y = (new_w - qr_w) // 2, card_y1 + padding
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        if text:
            bar_y1 = qr_y + qr_h + sc(15)
            bar_y2 = card_y2 - padding - th_lbl - sc(15)
            if bar_y2 > bar_y1:
                bx = card_x1 + padding
                while bx < card_x2 - padding:
                    bw = (bx % 5) + max(1, sc(2))
                    if bx + bw > card_x2 - padding: break
                    draw.rectangle([(bx, bar_y1), (bx + bw, bar_y2)], fill=(0, 0, 0, 255))
                    bx += bw + max(2, sc(4))
            tx = (new_w - tw_lbl) // 2
            ty = card_y2 - padding - th_lbl
            draw.text((tx, ty), text, fill=(0, 0, 0, 255), font=f_lbl)
        return new_img

    elif text_template == "ufo_abduction":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size)
        
        ufo_w, ufo_h = sc(160), sc(60)
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 2 + ufo_h + sc(100) + th_lbl + sc(20)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(10, 10, 30, 255))
        draw = ImageDraw.Draw(new_img)
        
        cx = new_w // 2
        ufo_y = padding
        
        beam_top_w = sc(60)
        beam_bottom_w = qr_w + padding * 2
        p1 = (cx - beam_top_w // 2, ufo_y + ufo_h // 2)
        p2 = (cx + beam_top_w // 2, ufo_y + ufo_h // 2)
        p3 = (cx + beam_bottom_w // 2, new_h - th_lbl - padding)
        p4 = (cx - beam_bottom_w // 2, new_h - th_lbl - padding)
        
        overlay = Image.new("RGBA", (new_w, new_h), (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        beam_color = bg_color
        overlay_draw.polygon([p1, p2, p3, p4], fill=beam_color + (80,))
        new_img = Image.alpha_composite(new_img, overlay)
        draw = ImageDraw.Draw(new_img)
        
        draw.ellipse([cx - ufo_w//2, ufo_y, cx + ufo_w//2, ufo_y + ufo_h], fill=(150, 150, 160, 255))
        draw.ellipse([cx - ufo_w//4, ufo_y - sc(20), cx + ufo_w//4, ufo_y + ufo_h//2 - sc(10)], fill=(173, 216, 230, 200))
        draw.ellipse([cx - ufo_w//2 + sc(20), ufo_y + ufo_h//2, cx - ufo_w//2 + sc(30), ufo_y + ufo_h//2 + sc(10)], fill=(255, 0, 0, 255))
        draw.ellipse([cx - sc(5), ufo_y + ufo_h//2 + sc(5), cx + sc(5), ufo_y + ufo_h//2 + sc(15)], fill=(0, 255, 0, 255))
        draw.ellipse([cx + ufo_w//2 - sc(30), ufo_y + ufo_h//2, cx + ufo_w//2 - sc(20), ufo_y + ufo_h//2 + sc(10)], fill=(255, 0, 0, 255))
        
        qr_y = ufo_y + ufo_h + sc(40)
        new_img.paste(qr_img, (cx - qr_w // 2, qr_y), qr_img)
        
        if text:
            tx = cx - tw_lbl // 2
            ty = new_h - padding - th_lbl
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
        return new_img

    elif text_template == "retro_tv_set":
        panel_w = sc(80)
        tv_padding = sc(30)
        new_w = qr_w + tv_padding * 2 + panel_w
        new_h = qr_h + tv_padding * 2 + sc(120)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        
        ax = new_w // 2
        ay = sc(50)
        draw.line([ax - sc(10), ay, ax - sc(60), sc(10)], fill=(180, 180, 180, 255), width=max(1, sc(4)))
        draw.ellipse([ax - sc(65), sc(5), ax - sc(55), sc(15)], fill=(200, 200, 200, 255))
        draw.line([ax + sc(10), ay, ax + sc(50), sc(5)], fill=(180, 180, 180, 255), width=max(1, sc(4)))
        draw.ellipse([ax + sc(45), 0, ax + sc(55), sc(10)], fill=(200, 200, 200, 255))
        
        wood_color = bg_color
        tv_y1 = sc(50)
        draw.rounded_rectangle([(0, tv_y1), (new_w, new_h)], radius=sc(20), fill=wood_color)
        draw.rounded_rectangle([(0, tv_y1), (new_w, new_h)], radius=sc(20), outline=(80, 40, 20, 255), width=max(1, sc(5)))
        
        screen_x1, screen_y1 = tv_padding - sc(10), tv_y1 + tv_padding - sc(10)
        screen_x2, screen_y2 = max(screen_x1 + 4, screen_x1 + qr_w + sc(20)), max(screen_y1 + 4, screen_y1 + qr_h + sc(20))
        draw.rounded_rectangle([(screen_x1, screen_y1), (screen_x2, screen_y2)], radius=sc(15), fill=(40, 40, 40, 255))
        
        new_img.paste(qr_img, (tv_padding, tv_y1 + tv_padding), qr_img)
        
        dial_cx = screen_x2 + panel_w // 2
        dial_y = screen_y1 + sc(30)
        draw.ellipse([dial_cx - sc(15), dial_y, dial_cx + sc(15), dial_y + sc(30)], fill=(100, 100, 100, 255))
        draw.ellipse([dial_cx - sc(15), dial_y + sc(60), dial_cx + sc(15), dial_y + sc(90)], fill=(100, 100, 100, 255))
        
        grill_y = dial_y + sc(120)
        for i in range(5):
            draw.line([dial_cx - sc(15), grill_y + i * sc(8), dial_cx + sc(15), grill_y + i * sc(8)], fill=(30, 15, 10, 255), width=max(1, sc(3)))
            
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, new_w - sc(40), text_size)
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = screen_y2 + (new_h - screen_y2 - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
        return new_img

    elif text_template == "magic_mirror":
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 5 + sc(100)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        
        gold = (212, 175, 55, 255)
        inner_bg = bg_color
        
        mx1, my1, mx2, my2 = padding, sc(80), new_w - padding, new_h - padding
        draw.pieslice([mx1, my1, mx2, my1 + (mx2-mx1)], 180, 360, fill=gold)
        draw.rectangle([mx1, my1 + (mx2-mx1)//2, mx2, my2], fill=gold)
        draw.rounded_rectangle([mx1, my1, mx2, my2], radius=sc(30), fill=gold)
        
        gx1, gy1, gx2, gy2 = mx1 + sc(20), my1 + sc(20), mx2 - sc(20), my2 - sc(20)
        draw.pieslice([gx1, gy1, gx2, gy1 + (gx2-gx1)], 180, 360, fill=inner_bg)
        draw.rectangle([gx1, gy1 + (gx2-gx1)//2, gx2, gy2], fill=inner_bg)
        draw.rounded_rectangle([gx1, gy1, gx2, gy2], radius=sc(15), fill=inner_bg)
        
        draw.ellipse([new_w//2 - sc(60), sc(20), new_w//2 + sc(60), sc(100)], fill=gold)
        
        qr_x = (new_w - qr_w) // 2
        qr_y = gy1 + (gy2 - gy1 - qr_h) // 2
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        if text:
            f_lbl, tw_lbl, th_lbl = get_fitted_font(text, sc(100), text_size)
            tx = (new_w - tw_lbl) // 2
            ty = sc(60) - th_lbl // 2
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
        return new_img

    elif text_template == "open_book":
        new_w = qr_w * 2 + padding * 4
        new_h = qr_h + padding * 3
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        
        book_color = bg_color
        page_color = (253, 245, 230, 255)
        
        draw.rounded_rectangle([(sc(10), sc(10)), (new_w - sc(10), new_h - sc(10))], radius=sc(15), fill=book_color)
        
        lx1, ly1, lx2, ly2 = sc(25), sc(25), new_w // 2 - sc(5), new_h - sc(25)
        draw.rounded_rectangle([(lx1, ly1), (lx2, ly2)], radius=sc(10), fill=page_color)
        
        rx1, ry1, rx2, ry2 = new_w // 2 + sc(5), sc(25), new_w - sc(25), new_h - sc(25)
        draw.rounded_rectangle([(rx1, ry1), (rx2, ry2)], radius=sc(10), fill=page_color)
        
        draw.rectangle([(new_w // 2 - sc(5), sc(20)), (new_w // 2 + sc(5), new_h - sc(20))], fill=(200, 190, 175, 255))
        
        qx = rx1 + (rx2 - rx1 - qr_w) // 2
        qy = ry1 + (ry2 - ry1 - qr_h) // 2
        new_img.paste(qr_img, (qx, qy), qr_img)
        
        if text:
            import textwrap
            f_lbl, tw_lbl, th_lbl = get_fitted_font(text, lx2 - lx1 - sc(40), text_size)
            lines = textwrap.wrap(text, width=15)
            line_y = ly1 + sc(50)
            for line in lines:
                l_bbox = dummy_draw.textbbox((0, 0), line, font=f_lbl)
                lw = l_bbox[2] - l_bbox[0]
                lx = lx1 + (lx2 - lx1 - lw) // 2
                draw.text((lx, line_y), line, fill=hex_to_rgb(text_color), font=f_lbl)
                line_y += (l_bbox[3] - l_bbox[1]) + sc(10)
                
        return new_img

    elif text_template == "padlock":
        shackle_r = qr_w // 2 + padding
        shackle_thick = sc(30)
        
        new_w = qr_w + padding * 4
        new_h = qr_h + padding * 4 + shackle_r + sc(60)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(0, 0, 0, 0))
        draw = ImageDraw.Draw(new_img)
        
        body_color = bg_color
        silver = (180, 180, 190, 255)
        
        cx = new_w // 2
        cy = shackle_r + sc(20)
        draw.pieslice([(cx - shackle_r, sc(20)), (cx + shackle_r, sc(20) + shackle_r*2)], 180, 360, fill=silver)
        draw.pieslice([(cx - shackle_r + shackle_thick, sc(20) + shackle_thick), 
                       (cx + shackle_r - shackle_thick, sc(20) + shackle_r*2 - shackle_thick)], 180, 360, fill=(0,0,0,0))
                       
        draw.rectangle([(cx - shackle_r, cy), (cx - shackle_r + shackle_thick, cy + sc(40))], fill=silver)
        draw.rectangle([(cx + shackle_r - shackle_thick, cy), (cx + shackle_r, cy + sc(40))], fill=silver)
        
        body_y1 = cy + sc(30)
        body_y2 = new_h
        draw.rounded_rectangle([(padding, body_y1), (new_w - padding, body_y2)], radius=sc(20), fill=body_color)
        
        qr_x = (new_w - qr_w) // 2
        qr_y = body_y1 + padding
        new_img.paste(qr_img, (qr_x, qr_y), qr_img)
        
        if text:
            f_lbl, tw_lbl, th_lbl = get_fitted_font(text, new_w - padding * 4, text_size)
            tx = (new_w - tw_lbl) // 2
            ty = body_y2 - padding - th_lbl
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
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
        # A-frame sidewalk menu board
        board_h = qr_h + padding * 2
        board_w = qr_w + padding * 2
        leg_w = padding
        leg_h = padding * 2
        
        # Fit font for top wooden plank
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, board_w - padding, text_size) if text else (None, 0, 0)
        plank_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        new_w = board_w + leg_w * 2
        new_h = board_h + plank_h + leg_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Wooden legs
        draw.polygon([(leg_w, 0), (leg_w * 2, 0), (leg_w, new_h), (0, new_h)], fill=bg_color)
        draw.polygon([(new_w - leg_w * 2, 0), (new_w - leg_w, 0), (new_w, new_h), (new_w - leg_w, new_h)], fill=bg_color)
        
        # Chalkboard base
        board_y1 = plank_h
        board_y2 = board_y1 + board_h
        board_x1 = leg_w
        board_x2 = new_w - leg_w
        draw.rectangle([(board_x1, board_y1), (board_x2, board_y2)], fill=(40, 40, 40, 255))
        
        # Wooden plank header
        draw.rectangle([(0, 0), (new_w, plank_h)], fill=bg_color)
        
        # Paste QR on chalkboard
        new_img.paste(qr_img, (board_x1 + padding, board_y1 + padding), qr_img)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = (plank_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "wine_glass":
        # Wine glass silhouette
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding if th_lbl > 0 else padding
        
        bowl_w = qr_w + padding * 4
        bowl_h = qr_h + padding * 2 + lbl_h
        stem_w = padding
        stem_h = padding * 4
        base_w = bowl_w // 2
        
        new_w = bowl_w
        new_h = bowl_h + stem_h + padding
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Wine inside the bowl (semi-transparent)
        wine_h = int(bowl_h * 0.6)
        draw.chord([(0, 0), (bowl_w, bowl_h * 2)], 180, 360, fill=bg_color)
        
        # Stem
        draw.rectangle([(new_w // 2 - stem_w // 2, bowl_h - padding), (new_w // 2 + stem_w // 2, bowl_h + stem_h)], fill=bg_color)
        
        # Base
        draw.polygon([(new_w // 2 - base_w // 2, bowl_h + stem_h + padding), 
                      (new_w // 2 + base_w // 2, bowl_h + stem_h + padding), 
                      (new_w // 2 + stem_w // 2, bowl_h + stem_h), 
                      (new_w // 2 - stem_w // 2, bowl_h + stem_h)], fill=bg_color)
        
        # White background for QR code
        draw.rounded_rectangle([(padding, padding + lbl_h), (new_w - padding, bowl_h - padding)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Paste QR
        new_img.paste(qr_img, (padding * 2, padding + lbl_h + padding // 2), qr_img)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = padding
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "burger_shape":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding if th_lbl > 0 else padding
        
        bun_top_h = lbl_h + padding * 2
        bun_bottom_h = padding * 3
        patty_h = padding
        lettuce_h = padding // 2
        
        new_w = qr_w + padding * 4
        qr_area_h = qr_h + padding * 2
        new_h = bun_top_h + lettuce_h + patty_h + qr_area_h + bun_bottom_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Top Bun (semi ellipse)
        draw.chord([(0, 0), (new_w, bun_top_h * 2)], 180, 360, fill=bg_color)
        
        # Lettuce (zig zag)
        ly = bun_top_h
        draw.rectangle([(padding // 2, ly), (new_w - padding // 2, ly + lettuce_h)], fill=(max(0, hex_to_rgb(bg_color)[0]-40), min(255, hex_to_rgb(bg_color)[1]+40), max(0, hex_to_rgb(bg_color)[2]-40), 255))
        
        # Patty
        py = ly + lettuce_h
        draw.rounded_rectangle([(padding, py), (new_w - padding, py + patty_h)], radius=patty_h//2, fill=(max(0, hex_to_rgb(bg_color)[0]-80), max(0, hex_to_rgb(bg_color)[1]-80), max(0, hex_to_rgb(bg_color)[2]-80), 255))
        
        # White QR Area
        qy = py + patty_h
        draw.rectangle([(padding * 2, qy), (new_w - padding * 2, qy + qr_area_h)], fill=(255, 255, 255, 255))
        new_img.paste(qr_img, (padding * 2, qy + padding), qr_img)
        
        # Bottom Bun
        by = qy + qr_area_h
        draw.rounded_rectangle([(padding, by), (new_w - padding, by + bun_bottom_h)], radius=corner_radius, fill=bg_color)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = bun_top_h - lbl_h - padding // 2
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "plate_fork_knife":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w * 1.5, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        plate_d = max(qr_w + padding * 4, qr_h + padding * 4)
        utensil_w = padding * 2
        
        new_w = plate_d + utensil_w * 2 + padding * 2
        new_h = plate_d + lbl_h + padding
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Banner at top
        banner_y1 = 0
        banner_y2 = lbl_h
        draw.rounded_rectangle([(new_w // 2 - tw_lbl // 2 - padding, banner_y1), (new_w // 2 + tw_lbl // 2 + padding, banner_y2)], radius=corner_radius, fill=bg_color)
        
        # Plate
        px1 = utensil_w + padding
        py1 = lbl_h + padding
        px2 = px1 + plate_d
        py2 = py1 + plate_d
        draw.ellipse([(px1, py1), (px2, py2)], fill=bg_color)
        draw.ellipse([(px1 + padding, py1 + padding), (px2 - padding, py2 - padding)], fill=(255,255,255,255))
        
        # Paste QR
        new_img.paste(qr_img, (px1 + (plate_d - qr_w) // 2, py1 + (plate_d - qr_h) // 2), qr_img)
        
        # Fork (left)
        fx = padding // 2
        fy1 = py1 + padding
        fy2 = py2 - padding
        draw.rectangle([(fx + utensil_w // 2 - 2, fy1 + utensil_w), (fx + utensil_w // 2 + 2, fy2)], fill=bg_color) # handle
        draw.rectangle([(fx, fy1), (fx + utensil_w, fy1 + utensil_w)], fill=bg_color) # head
        
        # Knife (right)
        kx = px2 + padding // 2
        ky1 = py1 + padding
        ky2 = py2 - padding
        draw.rectangle([(kx + utensil_w // 2 - 2, ky1 + utensil_w), (kx + utensil_w // 2 + 2, ky2)], fill=bg_color) # handle
        draw.polygon([(kx + utensil_w // 2, ky1), (kx + utensil_w, ky1 + utensil_w), (kx + utensil_w // 2, ky1 + utensil_w)], fill=bg_color) # blade
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = (lbl_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "coffee_bean":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        new_w = int((qr_w + padding * 4) * 1.2)
        new_h = int((qr_h + lbl_h + padding * 6) * 1.2)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Large Bean Oval
        draw.ellipse([(0, 0), (new_w, new_h)], fill=bg_color)
        
        # Crease
        draw.rectangle([(new_w // 2 - padding // 2, 0), (new_w // 2 + padding // 2, new_h)], fill=(255, 255, 255, 80))
        
        # White QR base
        qx1 = (new_w - qr_w) // 2 - padding
        qy1 = (new_h - qr_h - lbl_h) // 2 - padding
        qx2 = qx1 + qr_w + padding * 2
        qy2 = qy1 + qr_h + padding * 2
        draw.rounded_rectangle([(qx1, qy1), (qx2, qy2)], radius=corner_radius, fill=(255, 255, 255, 255))
        
        # Paste QR
        new_img.paste(qr_img, (qx1 + padding, qy1 + padding), qr_img)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = qy2 + padding
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "sushi_roll":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        new_w = qr_w + padding * 6
        new_h = qr_h + padding * 6 + lbl_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Nori Border (Dark seaweed)
        nori_r = max(corner_radius, 40)
        draw.rounded_rectangle([(0, 0), (new_w, new_h - lbl_h)], radius=nori_r, fill=(20, 30, 20, 255))
        
        # Rice (White area)
        rice_x1 = padding
        rice_y1 = padding
        rice_x2 = max(rice_x1 + 4, new_w - padding)
        rice_y2 = max(rice_y1 + 4, new_h - lbl_h - padding)
        draw.rounded_rectangle([(rice_x1, rice_y1), (rice_x2, rice_y2)], radius=max(2, nori_r - padding), fill=(255, 255, 255, 255))
        
        # Filling Accents (Salmon/Avocado squares around QR)
        accent_s = padding * 1.5
        draw.rounded_rectangle([(padding * 2, padding * 2), (padding * 2 + accent_s, padding * 2 + accent_s)], radius=4, fill=(255, 127, 80, 255)) # Salmon
        draw.rounded_rectangle([(new_w - padding * 2 - accent_s, padding * 2), (new_w - padding * 2, padding * 2 + accent_s)], radius=4, fill=(173, 255, 47, 255)) # Avocado
        
        # Paste QR centered in rice
        qx = (new_w - qr_w) // 2
        qy = (new_h - lbl_h - qr_h) // 2
        new_img.paste(qr_img, (qx, qy), qr_img)
        
        # Soy Sauce / Tag below
        tag_y1 = new_h - lbl_h - padding
        tag_y2 = new_h
        tag_x1 = (new_w - tw_lbl - padding * 2) // 2
        tag_x2 = tag_x1 + tw_lbl + padding * 2
        draw.rounded_rectangle([(tag_x1, tag_y1), (tag_x2, tag_y2)], radius=8, fill=bg_color)
        
        if text:
            tx = (new_w - tw_lbl) // 2
            ty = tag_y1 + (lbl_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img


    elif text_template == "ice_cream_cone":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        scoop_d = max(qr_w, qr_h) + padding * 4
        cone_h = qr_h * 1.5
        
        new_w = scoop_d
        new_h = scoop_d + int(cone_h)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Cone (Triangle)
        cx1 = padding
        cy1 = scoop_d - padding * 2
        cx2 = new_w - padding
        cy2 = cy1
        cx3 = new_w // 2
        cy3 = new_h
        draw.polygon([(cx1, cy1), (cx2, cy2), (cx3, cy3)], fill=(210, 180, 140, 255)) # Tan cone color
        
        # Scoop (Circle)
        draw.ellipse([(0, 0), (scoop_d, scoop_d)], fill=bg_color)
        draw.ellipse([(padding, padding), (scoop_d - padding, scoop_d - padding)], fill=(255, 255, 255, 255))
        
        # Paste QR
        new_img.paste(qr_img, ((new_w - qr_w) // 2, (scoop_d - qr_h) // 2), qr_img)
        
        # Text on banner across the intersection
        if text:
            ban_y1 = scoop_d - lbl_h // 2
            ban_y2 = ban_y1 + lbl_h
            draw.rounded_rectangle([(0, ban_y1), (new_w, ban_y2)], radius=8, fill=bg_color)
            tx = (new_w - tw_lbl) // 2
            ty = ban_y1 + (lbl_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "tea_pot":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        pot_w = qr_w + padding * 4
        pot_h = qr_h + padding * 4
        spout_w = padding * 3
        handle_w = padding * 3
        
        new_w = pot_w + spout_w + handle_w
        new_h = pot_h + padding * 2 + (lbl_h if text else 0)
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Handle (left)
        draw.ellipse([(0, pot_h // 3), (handle_w * 2, pot_h)], outline=bg_color, width=padding)
        
        # Spout (right)
        draw.polygon([(handle_w + pot_w - padding, pot_h // 2), 
                      (new_w, pot_h // 3), 
                      (new_w - padding, pot_h // 3 + padding), 
                      (handle_w + pot_w - padding, pot_h // 2 + padding * 2)], fill=bg_color)
        
        # Pot Body
        draw.ellipse([(handle_w, padding * 2), (handle_w + pot_w, pot_h + padding * 2)], fill=bg_color)
        draw.ellipse([(handle_w + padding, padding * 3), (handle_w + pot_w - padding, pot_h + padding)], fill=(255, 255, 255, 255))
        
        # Lid
        draw.chord([(handle_w + pot_w // 4, 0), (handle_w + pot_w - pot_w // 4, padding * 4)], 180, 360, fill=bg_color)
        
        # Paste QR
        new_img.paste(qr_img, (handle_w + padding * 2, padding * 4), qr_img)
        
        if text:
            # Banner below teapot
            by1 = pot_h + padding
            by2 = by1 + lbl_h
            draw.rounded_rectangle([(handle_w + padding, by1), (handle_w + pot_w - padding, by2)], radius=10, fill=bg_color)
            tx = handle_w + (pot_w - tw_lbl) // 2
            ty = by1 + (lbl_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        return new_img

    elif text_template == "hot_soup_bowl":
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, qr_w, text_size) if text else (None, 0, 0)
        lbl_h = th_lbl + padding * 2 if th_lbl > 0 else padding * 2
        
        bowl_w = qr_w + padding * 6
        bowl_h = qr_h + padding * 4
        steam_h = padding * 3
        
        new_w = bowl_w
        new_h = bowl_h + steam_h + lbl_h
        
        new_img = Image.new("RGBA", (new_w, new_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        # Steam lines
        for i in range(3):
            sx = new_w // 2 + (i - 1) * padding * 2
            draw.line([(sx, 0), (sx + padding, steam_h // 2), (sx, steam_h)], fill=(200, 200, 200, 200), width=padding//2)
            
        # Bowl (Chord)
        draw.chord([(0, steam_h - bowl_h + padding * 2), (bowl_w, steam_h + bowl_h)], 0, 180, fill=bg_color)
        draw.chord([(padding, steam_h - bowl_h + padding * 3), (bowl_w - padding, steam_h + bowl_h - padding)], 0, 180, fill=(255, 255, 255, 255))
        
        # Paste QR
        new_img.paste(qr_img, ((new_w - qr_w) // 2, steam_h + padding * 2), qr_img)
        
        if text:
            # Banner below bowl
            by1 = steam_h + bowl_h - padding * 2
            by2 = by1 + lbl_h
            draw.rounded_rectangle([(padding * 2, by1), (new_w - padding * 2, by2)], radius=10, fill=bg_color)
            tx = (new_w - tw_lbl) // 2
            ty = by1 + (lbl_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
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
        import math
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
        foam_h = sc(60)
        base_h = sc(50)
        mug_w = qr_w + padding * 4
        mug_h = qr_h + padding * 2
        
        # Fit font for bottom base
        f_lbl, tw_lbl, th_lbl = get_fitted_font(text, mug_w - sc(20), text_size)
        label_h = th_lbl + padding * 2 if text else padding * 2
        
        full_w = mug_w + sc(100) # room for handle
        full_h = foam_h + mug_h + label_h + sc(20)
        
        new_img = Image.new("RGBA", (full_w, full_h), color=(255, 255, 255, 0))
        draw = ImageDraw.Draw(new_img)
        
        mug_x = sc(20) # foam overhang left
        mug_y = foam_h
        
        outline_c = hex_to_rgb(frame_color)
        
        # Handle (Right side)
        handle_w = sc(60)
        handle_h = mug_h - sc(40)
        handle_x = mug_x + mug_w
        handle_y = mug_y + sc(30)
        draw.rounded_rectangle([(handle_x - sc(20), handle_y), (handle_x + handle_w, handle_y + handle_h)], radius=sc(20), outline=outline_c, width=max(1, sc(12)))
        
        # Mug Body
        draw.rectangle([(mug_x, mug_y), (mug_x + mug_w, mug_y + mug_h)], fill=(255,255,255,255), outline=outline_c, width=max(1, sc(8)))
        
        # Base/Text Area
        base_y1 = mug_y + mug_h
        base_y2 = base_y1 + label_h
        draw.rounded_rectangle([(mug_x, base_y1), (mug_x + mug_w, base_y2)], radius=sc(10), fill=outline_c)
        draw.rectangle([(mug_x, base_y1), (mug_x + mug_w, base_y1 + sc(10))], fill=outline_c) # square top
        
        # Paste QR
        qr_x = mug_x + padding * 2
        qr_y = mug_y + padding
        new_img.paste(qr_img, (int(qr_x), int(qr_y)), qr_img)
        
        # Text
        if text:
            tx = mug_x + (mug_w - tw_lbl) // 2
            ty = base_y1 + (label_h - th_lbl) // 2 - th_lbl // 4
            draw.text((tx, ty), text, fill=hex_to_rgb(text_color), font=f_lbl)
            
        # Foam on top
        foam_color = (255, 255, 255, 255)
        foam_circles = [
            (mug_x - sc(10), mug_y - sc(20), sc(50)),
            (mug_x + sc(20), mug_y - sc(40), sc(70)),
            (mug_x + sc(70), mug_y - sc(50), sc(90)),
            (mug_x + sc(130), mug_y - sc(40), sc(80)),
            (mug_x + mug_w - sc(50), mug_y - sc(30), sc(60)),
            (mug_x - sc(20), mug_y + sc(10), sc(40)), # drip
            (mug_x + mug_w - sc(20), mug_y + sc(10), sc(30)) # right drip
        ]
        foam_stroke = max(1, sc(6))
        for fx, fy, fsize in foam_circles:
            draw.ellipse([(fx, fy), (fx + fsize, fy + fsize)], fill=foam_color, outline=outline_c, width=foam_stroke)
            
        # Remove inner overlapping foam lines by drawing slightly smaller fill-only ellipses
        for fx, fy, fsize in foam_circles:
            draw.ellipse([(fx + foam_stroke, fy + foam_stroke), (fx + fsize - foam_stroke, fy + fsize - foam_stroke)], fill=foam_color)
            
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
