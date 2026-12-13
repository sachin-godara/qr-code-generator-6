import math
from PIL import Image, ImageDraw
from engines.core.noise import generate_deckled_rect
from engines.eyes.eye_frames import find_coeffs

def make_eyeball_sharp_corner(draw, ebx, eby, corner, s, r2, color):
    if r2 <= 0:
        return
    if corner == "TL":
        draw.rectangle([ebx, eby, ebx + r2 - 1, eby + r2 - 1], fill=color)
    elif corner == "TR":
        draw.rectangle([ebx + 3*s - r2, eby, ebx + 3*s - 1, eby + r2 - 1], fill=color)
    elif corner == "BL":
        draw.rectangle([ebx, eby + 3*s - r2, ebx + r2 - 1, eby + 3*s - 1], fill=color)
    elif corner == "BR":
        draw.rectangle([ebx + 3*s - r2, eby + 3*s - r2, ebx + 3*s - 1, eby + 3*s - 1], fill=color)

def draw_eyeball(draw, ebx, eby, px, py, s, eyeball_style, eyeball_rgb, bg, img=None):
    """
    Renders inner eyeball onto draw canvas at ebx=px+2*s, eby=py+2*s with module size s.
    """
    if eyeball_style == "none":
        return
    if s <= 1:
        draw.rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
        return

    r2 = int(s * 0.75)
    s2 = s // 2

    if eyeball_style == "rounded":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
    elif eyeball_style == "octagon":
        x1, y1, x2, y2 = ebx, eby, ebx + 3*s - 1, eby + 3*s - 1
        d = s
        p_eb = [
            (x1 + d, y1), (x2 - d, y1),
            (x2, y1 + d), (x2, y2 - d),
            (x2 - d, y2), (x1 + d, y2),
            (x1, y2 - d), (x1, y1 + d)
        ]
        draw.polygon(p_eb, fill=eyeball_rgb + (255,))
    elif eyeball_style == "hexagon":
        cx = ebx + 1.5 * s
        cy = eby + 1.5 * s
        r_eb = 1.5 * s
        p_eb = []
        for i in range(6):
            angle = i * math.pi / 3 - math.pi / 2
            p_eb.append((cx + r_eb * math.cos(angle), cy + r_eb * math.sin(angle)))
        draw.polygon(p_eb, fill=eyeball_rgb + (255,))
    elif eyeball_style == "diamond":
        p1 = (ebx + 1.5*s, eby)
        p2 = (ebx + 3*s - 1, eby + 1.5*s)
        p3 = (ebx + 1.5*s, eby + 3*s - 1)
        p4 = (ebx, eby + 1.5*s)
        draw.polygon([p1, p2, p3, p4], fill=eyeball_rgb + (255,))
    elif eyeball_style == "squircle":
        draw.rounded_rectangle([px + 2*s, py + 2*s, px + 5*s - 1, py + 5*s - 1], radius=int(1.2*s), fill=eyeball_rgb + (255,))
    elif eyeball_style == "notched_ring":
        draw.ellipse([px + 2*s, py + 2*s, px + 5*s - 1, py + 5*s - 1], fill=eyeball_rgb + (255,))
        draw.ellipse([px + 3*s, py + 3*s, px + 4*s - 1, py + 4*s - 1], fill=bg + (255,))
    elif eyeball_style == "circuit_trace":
        pts = [
            (px + 2*s, py + 2*s), (px + 4*s, py + 2*s), (px + 5*s, py + 3*s),
            (px + 5*s, py + 5*s), (px + 3*s, py + 5*s), (px + 2*s, py + 4*s)
        ]
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "fluted_bezel":
        draw.ellipse([px + 2*s, py + 2*s, px + 5*s - 1, py + 5*s - 1], fill=eyeball_rgb + (255,))
    elif eyeball_style == "cushion_cut":
        pts = []
        steps = 15
        def curve_edge(p1, p2, bow_out_vec):
            edge_pts = []
            for i in range(steps):
                t = i / steps
                x = px + (p1[0] + t * (p2[0] - p1[0])) * s
                y = py + (p1[1] + t * (p2[1] - p1[1])) * s
                bow = math.sin(t * math.pi) * 0.25 * s
                x += bow * bow_out_vec[0]
                y += bow * bow_out_vec[1]
                edge_pts.append((x, y))
            return edge_pts
        pts.extend(curve_edge((2, 2), (5, 2), (0, -1)))
        pts.extend(curve_edge((5, 2), (5, 5), (1, 0)))
        pts.extend(curve_edge((5, 5), (2, 5), (0, 1)))
        pts.extend(curve_edge((2, 5), (2, 2), (-1, 0)))
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "hex_nut":
        pts = []
        cx, cy = px + 3.5*s, py + 3.5*s
        for i in range(6):
            rad = math.radians(i * 60 - 30)
            x = cx + 1.5 * s * math.cos(rad)
            y = cy + 1.5 * s * math.sin(rad)
            pts.append((x, y))
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "split_crosshairs":
        draw.rectangle([px + 2*s, py + 2*s, px + 5*s - 1, py + 5*s - 1], fill=eyeball_rgb + (255,))
        cx, cy = px + 3.5*s, py + 3.5*s
        gap = 0.25 * s
        draw.rectangle([cx - gap, py + 1.8*s, cx + gap, py + 2.4*s], fill=bg + (255,))
        draw.rectangle([cx - gap, py + 4.6*s, cx + gap, py + 5.2*s], fill=bg + (255,))
        draw.rectangle([px + 1.8*s, cy - gap, px + 2.4*s, cy + gap], fill=bg + (255,))
        draw.rectangle([px + 4.6*s, cy - gap, px + 5.2*s, cy + gap], fill=bg + (255,))
    elif eyeball_style == "starburst":
        cx = ebx + 1.5 * s
        cy = eby + 1.5 * s
        r_sun = 1.5 * s
        num_points = 12
        for i in range(num_points):
            angle = i * (2 * math.pi / num_points)
            x2 = cx + r_sun * math.cos(angle)
            y2 = cy + r_sun * math.sin(angle)
            draw.line([(cx, cy), (x2, y2)], fill=eyeball_rgb + (255,), width=max(2, s // 2))
        draw.ellipse([cx - s, cy - s, cx + s, cy + s], fill=eyeball_rgb + (255,))
    elif eyeball_style == "gear":
        cx = ebx + 1.5 * s
        cy = eby + 1.5 * s
        
        pts = [
            (cx - 1.167 * s, cy - 1.646 * s), (cx - 1.167 * s, cy - 0.646 * s),
            (cx - 0.792 * s, cy - 0.646 * s), (cx - 0.771 * s, cy - 0.625 * s),
            (cx - 0.833 * s, cy - 0.562 * s), (cx - 0.833 * s, cy - 0.542 * s),
            (cx - 0.875 * s, cy - 0.5 * s), (cx - 1.812 * s, cy - 0.5 * s),
            (cx - 1.812 * s, cy + 0.5 * s), (cx - 0.875 * s, cy + 0.5 * s),
            (cx - 0.833 * s, cy + 0.542 * s), (cx - 0.833 * s, cy + 0.562 * s),
            (cx - 0.792 * s, cy + 0.604 * s), (cx - 0.812 * s, cy + 0.625 * s),
            (cx - 1.167 * s, cy + 0.625 * s), (cx - 1.167 * s, cy + 1.625 * s),
            (cx - 0.167 * s, cy + 1.625 * s), (cx - 0.167 * s, cy + 1.0 * s),
            (cx - 0.146 * s, cy + 0.979 * s), (cx - 0.125 * s, cy + 1.0 * s),
            (cx + 0.125 * s, cy + 1.0 * s), (cx + 0.146 * s, cy + 1.021 * s),
            (cx + 0.146 * s, cy + 1.625 * s), (cx + 1.146 * s, cy + 1.625 * s),
            (cx + 1.146 * s, cy + 0.625 * s), (cx + 0.812 * s, cy + 0.625 * s),
            (cx + 0.792 * s, cy + 0.604 * s), (cx + 0.833 * s, cy + 0.562 * s),
            (cx + 0.833 * s, cy + 0.542 * s), (cx + 0.875 * s, cy + 0.5 * s),
            (cx + 1.792 * s, cy + 0.5 * s), (cx + 1.792 * s, cy - 0.5 * s),
            (cx + 0.875 * s, cy - 0.5 * s), (cx + 0.833 * s, cy - 0.542 * s),
            (cx + 0.833 * s, cy - 0.562 * s), (cx + 0.771 * s, cy - 0.625 * s),
            (cx + 0.792 * s, cy - 0.646 * s), (cx + 1.146 * s, cy - 0.646 * s),
            (cx + 1.146 * s, cy - 1.646 * s), (cx + 0.146 * s, cy - 1.646 * s),
            (cx + 0.146 * s, cy - 1.021 * s), (cx + 0.125 * s, cy - 1.0 * s),
            (cx - 0.125 * s, cy - 1.0 * s), (cx - 0.146 * s, cy - 0.979 * s),
            (cx - 0.167 * s, cy - 1.0 * s), (cx - 0.167 * s, cy - 1.646 * s)
        ]
        
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "flower_cut":
        draw.rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
        cut_r = s // 2
        draw.ellipse([ebx + 1.5*s - cut_r, eby - cut_r, ebx + 1.5*s + cut_r, eby + cut_r], fill=bg + (255,))
        draw.ellipse([ebx + 1.5*s - cut_r, eby + 3*s - cut_r, ebx + 1.5*s + cut_r, eby + 3*s + cut_r], fill=bg + (255,))
        draw.ellipse([ebx - cut_r, eby + 1.5*s - cut_r, ebx + cut_r, eby + 1.5*s + cut_r], fill=bg + (255,))
        draw.ellipse([ebx + 3*s - cut_r, eby + 1.5*s - cut_r, ebx + 3*s + cut_r, eby + 1.5*s + cut_r], fill=bg + (255,))
    elif eyeball_style == "clover":
        cx = ebx + 1.5 * s
        cy = eby + 1.5 * s
        cr = s // 2
        draw.ellipse([cx - cr, cy - 1.2*s, cx + cr, cy - 0.2*s], fill=eyeball_rgb + (255,))
        draw.ellipse([cx - cr, cy + 0.2*s, cx + cr, cy + 1.2*s], fill=eyeball_rgb + (255,))
        draw.ellipse([cx - 1.2*s, cy - cr, cx - 0.2*s, cy + cr], fill=eyeball_rgb + (255,))
        draw.ellipse([cx + 0.2*s, cy - cr, cx + 1.2*s, cy + cr], fill=eyeball_rgb + (255,))
        draw.rectangle([cx - 0.5*s, cy - 0.5*s, cx + 0.5*s, cy + 0.5*s], fill=eyeball_rgb + (255,))
    elif eyeball_style == "plus":
        draw.rectangle([ebx, eby + s, ebx + 3*s - 1, eby + 2*s - 1], fill=eyeball_rgb + (255,))
        draw.rectangle([ebx + s, eby, ebx + 2*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
    elif eyeball_style == "cross":
        th = int(0.7 * s)
        draw.polygon([
            (ebx + th, eby),
            (ebx, eby + th),
            (ebx + 3*s - 1 - th, eby + 3*s - 1),
            (ebx + 3*s - 1, eby + 3*s - 1 - th)
        ], fill=eyeball_rgb + (255,))
        draw.polygon([
            (ebx + 3*s - 1 - th, eby),
            (ebx + 3*s - 1, eby + th),
            (ebx + th, eby + 3*s - 1),
            (ebx, eby + 3*s - 1 - th)
        ], fill=eyeball_rgb + (255,))
    elif eyeball_style == "flower":
        cx = ebx + 1.5 * s
        cy = eby + 1.5 * s
        cr = s // 2
        d = 0.6 * s
        for angle in [math.pi/4, 3*math.pi/4, 5*math.pi/4, 7*math.pi/4]:
            px_petal = cx + d * math.cos(angle)
            py_petal = cy + d * math.sin(angle)
            draw.ellipse([px_petal - cr, py_petal - cr, px_petal + cr, py_petal + cr], fill=eyeball_rgb + (255,))
        draw.ellipse([cx - 0.6*s, cy - 0.6*s, cx + 0.6*s, cy + 0.6*s], fill=eyeball_rgb + (255,))
    elif eyeball_style == "heart":
        hr = 0.75 * s
        draw.ellipse([ebx + 1.5*s - 2*hr, eby, ebx + 1.5*s, eby + 2*hr], fill=eyeball_rgb + (255,))
        draw.ellipse([ebx + 1.5*s, eby, ebx + 1.5*s + 2*hr, eby + 2*hr], fill=eyeball_rgb + (255,))
        draw.polygon([(ebx, eby + hr), (ebx + 3*s - 1, eby + hr), (ebx + 1.5*s, eby + 3*s - 1)], fill=eyeball_rgb + (255,))
    elif eyeball_style == "rhombus":
        cx, cy = ebx + 1.5*s, eby + 1.5*s
        draw.polygon([(cx, eby), (ebx + 3*s - 1, cy), (cx, eby + 3*s - 1), (ebx, cy)], fill=eyeball_rgb + (255,))
    elif eyeball_style == "pinched_square":
        cx, cy = ebx + 1.5*s, eby + 1.5*s
        draw.rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
        bite = 1.2 * s
        draw.ellipse([ebx - bite, eby - bite, ebx + bite, eby + bite], fill=bg + (255,))
        draw.ellipse([ebx + 3*s - 1 - bite, eby - bite, ebx + 3*s - 1 + bite, eby + bite], fill=bg + (255,))
        draw.ellipse([ebx - bite, eby + 3*s - 1 - bite, ebx + bite, eby + 3*s - 1 + bite], fill=bg + (255,))
        draw.ellipse([ebx + 3*s - 1 - bite, eby + 3*s - 1 - bite, ebx + 3*s - 1 + bite, eby + 3*s - 1 + bite], fill=bg + (255,))
    elif eyeball_style == "circle":
        draw.ellipse([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
    elif eyeball_style == "vertical_pill":
        draw.rounded_rectangle([px + 2.5*s, py + 1.5*s, px + 4.5*s, py + 5.5*s], radius=s, fill=eyeball_rgb + (255,))
    elif eyeball_style == "horizontal_pill":
        draw.rounded_rectangle([px + 1.5*s, py + 2.5*s, px + 5.5*s, py + 4.5*s], radius=s, fill=eyeball_rgb + (255,))
    elif eyeball_style in ("perfect_leaf", "perfect_leaf_tl", "perfect_leaf_br"):
        r_eb = 1.5 * s
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r_eb, fill=eyeball_rgb + (255,))
        draw.rectangle([ebx, eby, ebx + r_eb, eby + r_eb], fill=eyeball_rgb + (255,))
        draw.rectangle([ebx + 3*s - r_eb, eby + 3*s - r_eb, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
    elif eyeball_style in ("perfect_leaf_tr", "perfect_leaf_bl"):
        r_eb = 1.5 * s
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r_eb, fill=eyeball_rgb + (255,))
        draw.rectangle([ebx + 3*s - r_eb, eby, ebx + 3*s - 1, eby + r_eb], fill=eyeball_rgb + (255,))
        draw.rectangle([ebx, eby + 3*s - r_eb, ebx + r_eb, eby + 3*s - 1], fill=eyeball_rgb + (255,))
    elif eyeball_style == "deckled":
        eyeball = generate_deckled_rect(ebx + 0.3*s, eby + 0.3*s, ebx + 2.7*s - 1, eby + 2.7*s - 1, segments=80, 
                                        freq1=2, amp1=0.05*s, 
                                        freq2=10, amp2=0.02*s, seed=hash(f"{ebx}_{eby}_eyeball") % 10000)
        draw.polygon(eyeball, fill=eyeball_rgb + (255,))
    elif eyeball_style == "leaf":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "leaf_opposite":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BL", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "droplet":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "droplet_tl":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "droplet_tr":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "droplet_bl":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BL", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "droplet_br":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "shield":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "shield_opposite":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "left_rounded":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "right_rounded":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BL", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "top_rounded":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "bottom_rounded":
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=r2, fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, r2, eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, r2, eyeball_rgb + (255,))
    elif eyeball_style == "hollow":
        draw.rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], outline=eyeball_rgb + (255,), width=s)
    elif eyeball_style == "sheared":
        offset = s // 2
        p1 = (ebx + offset, eby)
        p2 = (ebx + 3*s - 1, eby)
        p3 = (ebx + 3*s - 1 - offset, eby + 3*s - 1)
        p4 = (ebx, eby + 3*s - 1)
        draw.polygon([p1, p2, p3, p4], fill=eyeball_rgb + (255,))
    elif eyeball_style == "soccer_ball":
        cx, cy = ebx + 1.5 * s, eby + 1.5 * s
        draw.ellipse([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
        # Keep >= 88% solid central core unbroken; etch clean outer hexagonal panel seams around rim
        seam_w = max(1, int(round(0.11 * s)))
        for i in range(5):
            ang = i * (2 * math.pi / 5) - math.pi / 2 + math.pi / 5
            draw.line([
                (cx + 0.95 * s * math.cos(ang), cy + 0.95 * s * math.sin(ang)),
                (cx + 1.46 * s * math.cos(ang), cy + 1.46 * s * math.sin(ang)),
            ], fill=bg + (255,), width=seam_w)
    elif eyeball_style == "compass_rose":
        cx, cy = ebx + 1.5 * s, eby + 1.5 * s
        # Solid circular hub + bold 4-point nautical compass star
        hub_r = 1.05 * s
        draw.ellipse([cx - hub_r, cy - hub_r, cx + hub_r, cy + hub_r], fill=eyeball_rgb + (255,))
        r_out = 1.52 * s
        r_mid = 0.88 * s
        pts = [
            (cx, cy - r_out), (cx + r_mid * 0.65, cy - r_mid * 0.65),
            (cx + r_out, cy), (cx + r_mid * 0.65, cy + r_mid * 0.65),
            (cx, cy + r_out), (cx - r_mid * 0.65, cy + r_mid * 0.65),
            (cx - r_out, cy), (cx - r_mid * 0.65, cy - r_mid * 0.65),
        ]
        draw.polygon(pts, fill=eyeball_rgb + (255,))
        # Crisp cardinal bezel ticks keeping central finder hub solid
        tick_w = max(1, int(round(0.14 * s)))
        for sign_x, sign_y in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            draw.line([
                (cx + sign_x * 0.72 * s, cy + sign_y * 0.72 * s),
                (cx + sign_x * 1.12 * s, cy + sign_y * 1.12 * s),
            ], fill=bg + (255,), width=tick_w)
    elif eyeball_style == "single_round":
        u = s / 10.0
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=int(round(10 * u)), fill=eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TL", s, int(round(10 * u)), eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "TR", s, int(round(10 * u)), eyeball_rgb + (255,))
        make_eyeball_sharp_corner(draw, ebx, eby, "BR", s, int(round(10 * u)), eyeball_rgb + (255,))
    elif eyeball_style == "dots_3x3":
        u = s / 10.0
        r_dot = 4.65 * u
        for cy_u in (5.0, 15.0, 25.0):
            for cx_u in (5.0, 15.0, 25.0):
                cx = ebx + cx_u * u
                cy = eby + cy_u * u
                draw.ellipse([cx - r_dot, cy - r_dot, cx + r_dot, cy + r_dot], fill=eyeball_rgb + (255,))
    elif eyeball_style == "scooped_ticket":
        u = s / 10.0
        draw.rounded_rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], radius=int(round(7 * u)), fill=eyeball_rgb + (255,))
        notch_r = 7.5 * u
        # Concave semicircular notches on TR and BL corners
        draw.ellipse([ebx + 30*u - notch_r, eby - notch_r, ebx + 30*u + notch_r, eby + notch_r], fill=bg + (255,))
        draw.ellipse([ebx - notch_r, eby + 30*u - notch_r, ebx + notch_r, eby + 30*u + notch_r], fill=bg + (255,))
    elif eyeball_style == "postage_stamp":
        u = s / 10.0
        steps = 8
        mn, mx, depth = 1.2, 28.8, 1.3
        step = (mx - mn) / steps
        pts = []
        for i in range(steps):
            x1 = mn + i * step
            xm = x1 + step / 2.0
            pts.append((ebx + x1 * u, eby + mn * u))
            pts.append((ebx + xm * u, eby + (mn - depth) * u))
        pts.append((ebx + mx * u, eby + mn * u))
        for i in range(steps):
            y1 = mn + i * step
            ym = y1 + step / 2.0
            pts.append((ebx + (mx + depth) * u, eby + ym * u))
            pts.append((ebx + mx * u, eby + (y1 + step) * u))
        for i in range(steps):
            x1 = mx - i * step
            xm = x1 - step / 2.0
            pts.append((ebx + xm * u, eby + (mx + depth) * u))
            pts.append((ebx + (x1 - step) * u, eby + mx * u))
        for i in range(steps):
            y1 = mx - i * step
            ym = y1 - step / 2.0
            pts.append((ebx + (mn - depth) * u, eby + ym * u))
            pts.append((ebx + mn * u, eby + (y1 - step) * u))
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "brush_ink":
        u = s / 10.0
        raw_pts = [
            (0.5, 1.2), (5, 0), (9, 1.6), (14, 0.2), (19, 1.5), (24, 0), (29.4, 1),
            (28.6, 6), (30, 11), (28.5, 16), (29.8, 22), (28.8, 29.4),
            (24, 28.6), (19, 30), (13, 28.5), (7, 29.8), (0.6, 29),
            (1.4, 23), (0, 18), (1.5, 12), (0.2, 6),
        ]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in raw_pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "cloud_scallop":
        u = s / 10.0
        draw.rectangle([ebx + 5.6*u, eby + 5.6*u, ebx + 24.4*u, eby + 24.4*u], fill=eyeball_rgb + (255,))
        r_c = 5.5 * u
        for cy_u in (5.6, 15.0, 24.4):
            for cx_u in (5.6, 15.0, 24.4):
                cx = ebx + cx_u * u
                cy = eby + cy_u * u
                draw.ellipse([cx - r_c, cy - r_c, cx + r_c, cy + r_c], fill=eyeball_rgb + (255,))
    elif eyeball_style == "organic_fluid":
        u = s / 10.0
        raw_pts = [
            (9, 1), (16, 0.2), (22, 0.5), (26, 2), (28.8, 4.5), (29.8, 10),
            (30, 16), (29.5, 22), (27.5, 27), (23, 29.3), (20, 29.5),
            (1.5, 29.5), (0.6, 28.8), (1.0, 27), (2.2, 21), (2.0, 15),
            (0.8, 9), (0.5, 5.2), (3.5, 2.2),
        ]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in raw_pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "perspective_skew":
        u = s / 10.0
        raw_pts = [
            (0, 0), (24, 2), (27.5, 2.8), (29.5, 5.2), (30, 9),
            (30, 30), (8, 30), (4.2, 29.4), (2.2, 27.2), (1.6, 23.5),
        ]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in raw_pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "diagonal_cut":
        u = s / 10.0
        raw_pts = [(0, 0), (14, 0), (30, 16), (30, 30), (16, 30), (0, 14)]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in raw_pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "concave_star":
        u = s / 10.0
        pts = []
        steps = 12
        def qbez(p0, p1, p2):
            out = []
            for i in range(steps):
                t = i / steps
                mt = 1.0 - t
                x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0]
                y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
                out.append((ebx + x * u, eby + y * u))
            return out
        pts.extend(qbez((0, 0), (15, 4.2), (30, 0)))
        pts.extend(qbez((30, 0), (25.8, 15), (30, 30)))
        pts.extend(qbez((30, 30), (15, 25.8), (0, 30)))
        pts.extend(qbez((0, 30), (4.2, 15), (0, 0)))
        draw.polygon(pts, fill=eyeball_rgb + (255,))
    elif eyeball_style == "mosaic_tiles":
        u = s / 10.0
        draw.rectangle([ebx + 7*u, eby + 7*u, ebx + 23*u, eby + 23*u], fill=eyeball_rgb + (255,))
        tiles = [
            (1.2, 1.2, -11), (10.8, 0.8, 8), (20.4, 1.4, -7),
            (0.8, 10.8, 10), (10.4, 10.4, 0), (20.2, 10.6, -12),
            (1.4, 20.2, -8), (10.6, 20.6, 7), (20.0, 20.0, 14),
        ]
        for tx, ty, deg in tiles:
            cx = ebx + (tx + 4.3) * u
            cy = eby + (ty + 4.3) * u
            half = 4.3 * u
            rad = math.radians(deg)
            ca, sa = math.cos(rad), math.sin(rad)
            corners = [(-half, -half), (half, -half), (half, half), (-half, half)]
            poly = [(cx + dx * ca - dy * sa, cy + dx * sa + dy * ca) for dx, dy in corners]
            draw.polygon(poly, fill=eyeball_rgb + (255,))
    elif eyeball_style == "emerald_cut":
        u = s / 10.0
        pts = [(7, 0), (23, 0), (30, 7), (30, 23), (23, 30), (7, 30), (0, 23), (0, 7)]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "quatrefoil":
        u = s / 10.0
        r_q = 9.2 * u
        for cx_u, cy_u in ((15.0, 9.2), (20.8, 15.0), (15.0, 20.8), (9.2, 15.0)):
            cx, cy = ebx + cx_u * u, eby + cy_u * u
            draw.ellipse([cx - r_q, cy - r_q, cx + r_q, cy + r_q], fill=eyeball_rgb + (255,))
    elif eyeball_style == "art_deco_step":
        u = s / 10.0
        pts = [
            (5, 0), (25, 0), (25, 5), (30, 5), (30, 25), (25, 25),
            (25, 30), (5, 30), (5, 25), (0, 25), (0, 5), (5, 5),
        ]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "wax_seal":
        u = s / 10.0
        cx, cy = ebx + 15.0 * u, eby + 15.0 * u
        r_core = 12.2 * u
        draw.ellipse([cx - r_core, cy - r_core, cx + r_core, cy + r_core], fill=eyeball_rgb + (255,))
        r_lobe = 3.5 * u
        for i in range(12):
            rad = math.radians(i * 30)
            lx = cx + 11.4 * u * math.cos(rad)
            ly = cy + 11.4 * u * math.sin(rad)
            draw.ellipse([lx - r_lobe, ly - r_lobe, lx + r_lobe, ly + r_lobe], fill=eyeball_rgb + (255,))
    elif eyeball_style == "microchip_cut":
        u = s / 10.0
        draw.rounded_rectangle([ebx, eby, ebx + 30*u, eby + 30*u], radius=max(1, int(round(4 * u))), fill=eyeball_rgb + (255,))
        draw.polygon([(ebx + 19*u, eby), (ebx + 30*u, eby), (ebx + 30*u, eby + 11*u)], fill=bg + (255,))
    elif eyeball_style == "crest_shield":
        u = s / 10.0
        pts = [
            (4, 0), (26, 0), (29, 1), (30, 4), (30, 17),
            (28.5, 23), (23.5, 27.2), (15, 30),
            (6.5, 27.2), (1.5, 23), (0, 17), (0, 4), (1, 1),
        ]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "swiss_plus":
        u = s / 10.0
        rp = max(1, int(round(4 * u)))
        draw.rounded_rectangle([ebx + 8*u, eby, ebx + 22*u, eby + 30*u], radius=rp, fill=eyeball_rgb + (255,))
        draw.rounded_rectangle([ebx, eby + 8*u, ebx + 30*u, eby + 22*u], radius=rp, fill=eyeball_rgb + (255,))
    elif eyeball_style == "precision_hex":
        u = s / 10.0
        pts = [(7.5, 1), (22.5, 1), (30, 15), (22.5, 29), (7.5, 29), (0, 15)]
        draw.polygon([(ebx + x * u, eby + y * u) for x, y in pts], fill=eyeball_rgb + (255,))
    elif eyeball_style == "star_8":
        u = s / 10.0
        draw.rounded_rectangle([ebx + 4.4*u, eby + 4.4*u, ebx + 25.6*u, eby + 25.6*u], radius=max(1, int(round(1.5*u))), fill=eyeball_rgb + (255,))
        cx, cy = ebx + 15.0 * u, eby + 15.0 * u
        half = 10.6 * u
        ca, sa = math.cos(math.pi / 4), math.sin(math.pi / 4)
        poly = [(cx + dx * ca - dy * sa, cy + dx * sa + dy * ca) for dx, dy in ((-half, -half), (half, -half), (half, half), (-half, half))]
        draw.polygon(poly, fill=eyeball_rgb + (255,))
    elif eyeball_style == "arch_dome":
        u = s / 10.0
        draw.ellipse([ebx, eby, ebx + 30*u, eby + 30*u], fill=eyeball_rgb + (255,))
        draw.rounded_rectangle([ebx, eby + 15*u, ebx + 30*u, eby + 30*u], radius=max(1, int(round(3*u))), fill=eyeball_rgb + (255,))
        draw.rectangle([ebx, eby + 15*u, ebx + 30*u, eby + 22*u], fill=eyeball_rgb + (255,))
    elif eyeball_style == "super_squircle":
        u = s / 10.0
        draw.rounded_rectangle([ebx, eby, ebx + 30*u, eby + 30*u], radius=max(1, int(round(10.5 * u))), fill=eyeball_rgb + (255,))
    elif eyeball_style == "none":
        pass
    else:
        # Default square
        draw.rectangle([ebx, eby, ebx + 3*s - 1, eby + 3*s - 1], fill=eyeball_rgb + (255,))
