import math
from PIL import Image, ImageDraw
from engines.core.noise import (
    generate_deckled_rect,
    draw_crystal_frame_func
)

def find_coeffs(pa, pb):
    import numpy as np
    matrix = []
    for p1, p2 in zip(pa, pb):
        matrix.append([p1[0], p1[1], 1, 0, 0, 0, -p2[0]*p1[0], -p2[0]*p1[1]])
        matrix.append([0, 0, 0, p1[0], p1[1], 1, -p2[1]*p1[0], -p2[1]*p1[1]])
    A = np.array(matrix, dtype=np.float32)
    B = np.array(pb, dtype=np.float32).reshape(8)
    res, _, _, _ = np.linalg.lstsq(A, B, rcond=None)
    return res.reshape(8)

def make_sharp_corner(draw, px, py, corner, s, r, color):
    if corner == "TL":
        draw.rectangle([px, py, px + r - 1, py + s - 1], fill=color)
        draw.rectangle([px, py, px + s - 1, py + r - 1], fill=color)
    elif corner == "TR":
        draw.rectangle([px + 7*s - r, py, px + 7*s - 1, py + s - 1], fill=color)
        draw.rectangle([px + 7*s - s, py, px + 7*s - 1, py + r - 1], fill=color)
    elif corner == "BL":
        draw.rectangle([px, py + 7*s - s, px + r - 1, py + 7*s - 1], fill=color)
        draw.rectangle([px, py + 7*s - r, px + s - 1, py + 7*s - 1], fill=color)
    elif corner == "BR":
        draw.rectangle([px + 7*s - r, py + 7*s - s, px + 7*s - 1, py + 7*s - 1], fill=color)
        draw.rectangle([px + 7*s - s, py + 7*s - r, px + 7*s - 1, py + 7*s - 1], fill=color)

def _inset_quad(pts, t):
    """Inset a convex CW quad by perpendicular distance t on all 4 edges."""
    import numpy as np
    lines = []
    n = len(pts)
    for i in range(n):
        p1 = np.array(pts[i], dtype=float)
        p2 = np.array(pts[(i + 1) % n], dtype=float)
        edge = p2 - p1
        length = math.hypot(edge[0], edge[1])
        normal = np.array([-edge[1], edge[0]]) / length
        p1_in = p1 + normal * t
        p2_in = p2 + normal * t
        lines.append((p1_in, p2_in - p1_in))
    res = []
    for i in range(n):
        p1, d1 = lines[(i - 1) % n]
        p2, d2 = lines[i]
        A = np.column_stack([d1, -d2])
        u, _ = np.linalg.solve(A, p2 - p1)
        inter = p1 + u * d1
        res.append((float(inter[0]), float(inter[1])))
    return res

def _rounded_quad_points(pts, radii, arc_steps=16):
    """Sample a 4-vertex polygon with exact circular tangent arcs at corners with r > 0."""
    import numpy as np
    out = []
    n = len(pts)
    for i in range(n):
        p_prev = np.array(pts[(i - 1) % n], dtype=float)
        p_curr = np.array(pts[i], dtype=float)
        p_next = np.array(pts[(i + 1) % n], dtype=float)
        r = radii[i]
        if r <= 0.01:
            out.append((float(p_curr[0]), float(p_curr[1])))
            continue
        v1 = p_prev - p_curr
        v2 = p_next - p_curr
        l1 = float(np.linalg.norm(v1))
        l2 = float(np.linalg.norm(v2))
        u1 = v1 / l1
        u2 = v2 / l2
        dot = float(np.clip(np.dot(u1, u2), -1.0, 1.0))
        theta = math.acos(dot)
        d = r / math.tan(theta / 2.0)
        d = min(d, l1 * 0.45, l2 * 0.45)
        actual_r = d * math.tan(theta / 2.0)
        t1 = p_curr + u1 * d
        t2 = p_curr + u2 * d
        bis = u1 + u2
        bis = bis / float(np.linalg.norm(bis))
        center_dist = actual_r / math.sin(theta / 2.0)
        center = p_curr + bis * center_dist
        a1 = math.atan2(t1[1] - center[1], t1[0] - center[0])
        a2 = math.atan2(t2[1] - center[1], t2[0] - center[0])
        da = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        for step in range(arc_steps + 1):
            ang = a1 + da * (step / arc_steps)
            out.append((
                float(center[0] + actual_r * math.cos(ang)),
                float(center[1] + actual_r * math.sin(ang)),
            ))
    return out

def draw_eye_frame(draw, px, py, s, eye_frame_style, eye_rgb, bg, img=None, corner="tl"):
    """
    Renders outer eye frame onto draw canvas at (px, py) position with module size s.
    """
    r = int(s * 1.5)
    r2 = int(r / 2)
    s2 = s // 2

    if eye_frame_style == "rounded":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
    elif eye_frame_style == "octagon":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        d = 2 * s
        p_out = [
            (x1 + d, y1), (x2 - d, y1),
            (x2, y1 + d), (x2, y2 - d),
            (x2 - d, y2), (x1 + d, y2),
            (x1, y2 - d), (x1, y1 + d)
        ]
        draw.polygon(p_out, fill=eye_rgb + (255,))
        ix1, iy1, ix2, iy2 = px + s, py + s, px + 6*s - 1, py + 6*s - 1
        d_in = s
        p_in = [
            (ix1 + d_in, iy1), (ix2 - d_in, iy1),
            (ix2, iy1 + d_in), (ix2, iy2 - d_in),
            (ix2 - d_in, iy2), (ix1 + d_in, iy2),
            (ix1, iy2 - d_in), (ix1, iy1 + d_in)
        ]
        draw.polygon(p_in, fill=bg + (255,))
    elif eye_frame_style == "corner_brackets":
        draw.rectangle([px, py, px + 2*s - 1, py + s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px, py, px + s - 1, py + 2*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + 5*s, py, px + 7*s - 1, py + s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + 6*s, py, px + 7*s - 1, py + 2*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 6*s, px + 2*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 5*s, px + s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + 5*s, py + 6*s, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + 6*s, py + 5*s, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
    elif eye_frame_style == "double_ring":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=max(1, s2))
        draw.ellipse([px + s + s2, py + s + s2, px + 6*s - s2 - 1, py + 6*s - s2 - 1], outline=eye_rgb + (255,), width=max(1, s2))
    elif eye_frame_style == "dotted_circle":
        cx = px + 3.5 * s
        cy = py + 3.5 * s
        r_dotted = 3.0 * s
        for i in range(12):
            angle = i * (2 * math.pi / 12)
            dx = cx + r_dotted * math.cos(angle)
            dy = cy + r_dotted * math.sin(angle)
            dot_r = max(2, s // 2)
            draw.ellipse([dx - dot_r, dy - dot_r, dx + dot_r, dy + dot_r], fill=eye_rgb + (255,))
    elif eye_frame_style == "hexagon":
        cx = px + 3.5 * s
        cy = py + 3.5 * s
        r_hex = 3.5 * s
        p_out = []
        for i in range(6):
            angle = i * math.pi / 3 - math.pi / 2
            p_out.append((cx + r_hex * math.cos(angle), cy + r_hex * math.sin(angle)))
        draw.polygon(p_out, fill=eye_rgb + (255,))
        p_in = []
        r_hex_in = 2.5 * s
        for i in range(6):
            angle = i * math.pi / 3 - math.pi / 2
            p_in.append((cx + r_hex_in * math.cos(angle), cy + r_hex_in * math.sin(angle)))
        draw.polygon(p_in, fill=bg + (255,))
    elif eye_frame_style == "diamond":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        cx, cy = px + 3.5*s, py + 3.5*s
        draw.polygon([(cx, y1), (x2, cy), (cx, y2), (x1, cy)], fill=eye_rgb + (255,))
        draw.polygon([(cx, y1 + s), (x2 - s, cy), (cx, y2 - s), (x1 + s, cy)], fill=bg + (255,))
    elif eye_frame_style == "star":
        cx = px + 3.5 * s
        cy = py + 3.5 * s
        R_val = 3.5 * s
        r_val = 1.8 * s
        p_out = []
        for i in range(8):
            angle = i * math.pi / 4 - math.pi / 2
            curr_r = R_val if i % 2 == 0 else r_val
            p_out.append((cx + curr_r * math.cos(angle), cy + curr_r * math.sin(angle)))
        draw.polygon(p_out, fill=eye_rgb + (255,))
        R_in = 2.5 * s
        r_in = 1.2 * s
        p_in = []
        for i in range(8):
            angle = i * math.pi / 4 - math.pi / 2
            curr_r = R_in if i % 2 == 0 else r_in
            p_in.append((cx + curr_r * math.cos(angle), cy + curr_r * math.sin(angle)))
        draw.polygon(p_in, fill=bg + (255,))
    elif eye_frame_style == "gear":
        cx = px + 3.5 * s
        cy = py + 3.5 * s
        draw.ellipse([cx - 3*s, cy - 3*s, cx + 3*s, cy + 3*s], fill=eye_rgb + (255,))
        for i in range(8):
            angle = i * math.pi / 4
            gx = cx + 3.2 * s * math.cos(angle)
            gy = cy + 3.2 * s * math.sin(angle)
            draw.rectangle([gx - s2, gy - s2, gx + s2, gy + s2], fill=eye_rgb + (255,))
        draw.ellipse([cx - 2*s, cy - 2*s, cx + 2*s, cy + 2*s], fill=bg + (255,))
    elif eye_frame_style == "circle":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=s)
    elif eye_frame_style in ("perfect_leaf", "perfect_leaf_tl", "perfect_leaf_br"):
        r_out = 3.0 * s
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r_out, fill=eye_rgb + (255,))
        draw.rectangle([px, py, px + r_out, py + r_out], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - r_out, py + 7*s - r_out, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        
        r_in = 2.0 * s
        draw.rounded_rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], radius=r_in, fill=bg + (255,))
        draw.rectangle([px + s, py + s, px + s + r_in, py + s + r_in], fill=bg + (255,))
        draw.rectangle([px + 6*s - r_in, py + 6*s - r_in, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style in ("perfect_leaf_tr", "perfect_leaf_bl"):
        r_out = 3.0 * s
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r_out, fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - r_out, py, px + 7*s - 1, py + r_out], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 7*s - r_out, px + r_out, py + 7*s - 1], fill=eye_rgb + (255,))
        
        r_in = 2.0 * s
        draw.rounded_rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], radius=r_in, fill=bg + (255,))
        draw.rectangle([px + 6*s - r_in, py + s, px + 6*s - 1, py + s + r_in], fill=bg + (255,))
        draw.rectangle([px + s, py + 6*s - r_in, px + s + r_in, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style == "deckled":
        outer = generate_deckled_rect(px + 0.3*s, py + 0.3*s, px + 6.7*s - 1, py + 6.7*s - 1, segments=120, 
                                      freq1=4, amp1=0.25*s, 
                                      freq2=20, amp2=0.08*s, seed=hash(f"{px}_{py}_outer") % 10000)
        draw.polygon(outer, fill=eye_rgb + (255,))
        inner = generate_deckled_rect(px + 1.2*s, py + 1.2*s, px + 5.8*s - 1, py + 5.8*s - 1, segments=120, 
                                      freq1=3, amp1=0.1*s, 
                                      freq2=15, amp2=0.03*s, seed=hash(f"{px}_{py}_inner") % 10000)
        draw.polygon(inner, fill=bg + (255,))
    elif eye_frame_style == "leaf":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TL", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "BR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "leaf_opposite":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TR", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "BL", s, r, eye_rgb + (255,))
    elif eye_frame_style == "droplet" or eye_frame_style == "droplet_br":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "BR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "droplet_tl":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TL", s, r, eye_rgb + (255,))
    elif eye_frame_style == "droplet_tr":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "droplet_bl":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "BL", s, r, eye_rgb + (255,))
    elif eye_frame_style == "shield":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TL", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "TR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "shield_opposite":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "BL", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "BR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "ticket":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=0, outline=eye_rgb + (255,), width=s)
        cut_r = int(s * 1.5)
        draw.ellipse([px - cut_r, py - cut_r, px + cut_r, py + cut_r], fill=(255,255,255,0), outline=eye_rgb+(255,), width=s)
        draw.ellipse([px + 7*s - 1 - cut_r, py - cut_r, px + 7*s - 1 + cut_r, py + cut_r], fill=(255,255,255,0), outline=eye_rgb+(255,), width=s)
        draw.ellipse([px - cut_r, py + 7*s - 1 - cut_r, px + cut_r, py + 7*s - 1 + cut_r], fill=(255,255,255,0), outline=eye_rgb+(255,), width=s)
        draw.ellipse([px + 7*s - 1 - cut_r, py + 7*s - 1 - cut_r, px + 7*s - 1 + cut_r, py + 7*s - 1 + cut_r], fill=(255,255,255,0), outline=eye_rgb+(255,), width=s)
    elif eye_frame_style == "left_rounded":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TR", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "BR", s, r, eye_rgb + (255,))
    elif eye_frame_style == "right_rounded":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=r, outline=eye_rgb + (255,), width=s)
        make_sharp_corner(draw, px, py, "TL", s, r, eye_rgb + (255,))
        make_sharp_corner(draw, px, py, "BL", s, r, eye_rgb + (255,))
    elif eye_frame_style == "solid_square_circle_cut":
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.ellipse([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style == "sheared":
        offset = s
        p1 = (px + offset, py)
        p2 = (px + 7*s - 1, py)
        p3 = (px + 7*s - 1 - offset, py + 7*s - 1)
        p4 = (px, py + 7*s - 1)
        
        draw.line([p1, p2], fill=eye_rgb + (255,), width=s)
        draw.line([p2, p3], fill=eye_rgb + (255,), width=s)
        draw.line([p3, p4], fill=eye_rgb + (255,), width=s)
        draw.line([p4, p1], fill=eye_rgb + (255,), width=s)
        
        draw.ellipse([p1[0]-s//2, p1[1]-s//2, p1[0]+s//2, p1[1]+s//2], fill=eye_rgb + (255,))
        draw.ellipse([p2[0]-s//2, p2[1]-s//2, p2[0]+s//2, p2[1]+s//2], fill=eye_rgb + (255,))
        draw.ellipse([p3[0]-s//2, p3[1]-s//2, p3[0]+s//2, p3[1]+s//2], fill=eye_rgb + (255,))
        draw.ellipse([p4[0]-s//2, p4[1]-s//2, p4[0]+s//2, p4[1]+s//2], fill=eye_rgb + (255,))
    elif eye_frame_style == "crystal_frame":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        bv = s
        p_out = [(x1+bv, y1), (x2-bv, y1), (x2, y1+bv), (x2, y2-bv), (x2-bv, y2), (x1+bv, y2), (x1, y2-bv), (x1, y1+bv)]
        draw.polygon(p_out, fill=eye_rgb + (255,))
        ix1, iy1, ix2, iy2 = px+s, py+s, px+6*s-1, py+6*s-1
        p_in = [(ix1+bv, iy1), (ix2-bv, iy1), (ix2, iy1+bv), (ix2, iy2-bv), (ix2-bv, iy2), (ix1+bv, iy2), (ix1, iy2-bv), (ix1, iy1+bv)]
        draw.polygon(p_in, fill=bg + (255,))
    elif eye_frame_style == "arch_frame":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        arch_h = 3 * s
        draw.rectangle([x1, y1 + arch_h//2, x2, y2], outline=eye_rgb + (255,), width=s)
        draw.ellipse([x1, y1, x2, y1 + arch_h], outline=eye_rgb + (255,), width=s)
        draw.rectangle([x1+s, y1 + arch_h//2, x2-s, y2-s], fill=bg + (255,))
    elif eye_frame_style == "pill_frame":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        rad = (y2 - y1) // 2
        draw.rounded_rectangle([x1, y1, x2, y2], radius=rad, outline=eye_rgb + (255,), width=s)
    elif eye_frame_style == "tv_frame":
        x1, y1, x2, y2 = px, py, px + 7*s - 1, py + 7*s - 1
        rad_tv = int(1.5 * s)
        draw.rounded_rectangle([x1, y1 + s, x2, y2 - s], radius=rad_tv, outline=eye_rgb + (255,), width=s)
    elif eye_frame_style == "house_frame":
        draw.polygon([(px, py + 3.5*s), (px + 3.5*s, py), (px + 7*s - 1, py + 3.5*s), (px + 7*s - 1, py + 7*s - 1), (px, py + 7*s - 1)], fill=eye_rgb + (255,))
        draw.polygon([(px + s, py + 4*s), (px + 3.5*s, py + 1.5*s), (px + 6*s - 1, py + 4*s), (px + 6*s - 1, py + 6*s - 1), (px + s, py + 6*s - 1)], fill=bg + (255,))
        draw.rectangle([px + 5*s, py + s, px + 6*s, py + 3*s], fill=eye_rgb + (255,))
    elif eye_frame_style == "crystal":
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
        draw_crystal_frame_func(draw, px, py, s, eye_rgb + (255,))
    elif eye_frame_style == "squircle":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=int(2.5*s), fill=eye_rgb + (255,))
        draw.rounded_rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], radius=int(1.5*s), fill=bg + (255,))
    elif eye_frame_style == "circuit_trace":
        out_pts = [
            (px, py), (px + 5.5*s, py), (px + 7*s, py + 1.5*s), (px + 7*s, py + 7*s),
            (px + 1.5*s, py + 7*s), (px, py + 5.5*s)
        ]
        draw.polygon(out_pts, fill=eye_rgb + (255,))
        draw.rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
        draw.rectangle([px + 2*s, py, px + 3.5*s, py + 0.8*s], fill=bg + (255,))
    elif eye_frame_style == "fluted_bezel":
        pts = []
        cx, cy = px + 3.5*s, py + 3.5*s
        r_base = 3.5 * s
        amp = 0.2 * s
        for i in range(360):
            rad = math.radians(i)
            r = r_base + amp * math.sin(12 * rad)
            x = cx + r * math.cos(rad)
            y = cy + r * math.sin(rad)
            pts.append((x, y))
        draw.polygon(pts, fill=eye_rgb + (255,))
        draw.ellipse([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style == "cushion_cut":
        pts = []
        steps = 20
        def curve_edge(p1, p2, bow_out_vec):
            edge_pts = []
            for i in range(steps):
                t = i / steps
                x = px + (p1[0] + t * (p2[0] - p1[0])) * s
                y = py + (p1[1] + t * (p2[1] - p1[1])) * s
                bow = math.sin(t * math.pi) * 0.4 * s
                x += bow * bow_out_vec[0]
                y += bow * bow_out_vec[1]
                edge_pts.append((x, y))
            return edge_pts
        pts.extend(curve_edge((0, 0), (7, 0), (0, -1)))
        pts.extend(curve_edge((7, 0), (7, 7), (1, 0)))
        pts.extend(curve_edge((7, 7), (0, 7), (0, 1)))
        pts.extend(curve_edge((0, 7), (0, 0), (-1, 0)))
        draw.polygon(pts, fill=eye_rgb + (255,))
        draw.rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style == "hex_nut":
        pts = []
        cx, cy = px + 3.5*s, py + 3.5*s
        for i in range(6):
            rad = math.radians(i * 60 - 30)
            x = cx + 3.5 * s * math.cos(rad)
            y = cy + 3.5 * s * math.sin(rad)
            pts.append((x, y))
        draw.polygon(pts, fill=eye_rgb + (255,))
        draw.ellipse([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
    elif eye_frame_style == "split_crosshairs":
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
        cx, cy = px + 3.5*s, py + 3.5*s
        gap = 0.3 * s
        draw.rectangle([cx - gap, py, cx + gap, py + 1.2*s], fill=bg + (255,))
        draw.rectangle([cx - gap, py + 5.8*s, cx + gap, py + 7*s], fill=bg + (255,))
        draw.rectangle([px, cy - gap, px + 1.2*s, cy + gap], fill=bg + (255,))
        draw.rectangle([px + 5.8*s, cy - gap, px + 7*s, cy + gap], fill=bg + (255,))
    elif eye_frame_style == "camera_lens":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.ellipse([px + s, py + s, px + 6*s - 1, py + 6*s - 1], fill=bg + (255,))
        cx, cy = px + 3.5*s, py + 3.5*s
        for angle in [0, 60, 120, 180, 240, 300]:
            rad = math.radians(angle)
            rad2 = math.radians(angle + 20)
            x1, y1 = cx + math.cos(rad)*3.5*s, cy + math.sin(rad)*3.5*s
            x2, y2 = cx + math.cos(rad2)*s, cy + math.sin(rad2)*s
            draw.line([(x1,y1), (x2,y2)], fill=bg + (255,), width=max(1, int(s*0.4)))
    elif eye_frame_style == "steering_wheel":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
        draw.ellipse([px + 1.2*s, py + 1.2*s, px + 5.8*s - 1, py + 5.8*s - 1], fill=bg + (255,))
        cx, cy = px + 3.5*s, py + 3.5*s
        spoke_w = max(1, int(s * 0.8))
        draw.rectangle([cx - spoke_w//2, cy, cx + spoke_w//2, py + 6*s], fill=eye_rgb + (255,))
        draw.polygon([(cx, cy - spoke_w//2), (cx, cy + spoke_w//2), (px + s, cy + spoke_w//2 + s), (px + s, cy - spoke_w//2 + s)], fill=eye_rgb + (255,))
        draw.polygon([(cx, cy - spoke_w//2), (cx, cy + spoke_w//2), (px + 6*s, cy + spoke_w//2 + s), (px + 6*s, cy - spoke_w//2 + s)], fill=eye_rgb + (255,))
    elif eye_frame_style == "square":
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=s)
    elif eye_frame_style == "minimal_ring":
        draw.ellipse([px + s//2, py + s//2, px + 7*s - s//2 - 1, py + 7*s - s//2 - 1], outline=eye_rgb + (255,), width=max(1, s // 2))
    elif eye_frame_style == "ultra_thin_square":
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=max(1, s // 6))
    elif eye_frame_style == "ultra_thin_circle":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=max(1, s // 6))
    elif eye_frame_style == "dashed_square":
        w = max(1, s // 3)
        for i in range(7):
            if i % 2 == 0:
                draw.rectangle([px + i*s, py, px + (i+1)*s - 1, py + w], fill=eye_rgb + (255,))
                draw.rectangle([px + i*s, py + 7*s - w - 1, px + (i+1)*s - 1, py + 7*s - 1], fill=eye_rgb + (255,))
                draw.rectangle([px, py + i*s, px + w, py + (i+1)*s - 1], fill=eye_rgb + (255,))
                draw.rectangle([px + 7*s - w - 1, py + i*s, px + 7*s - 1, py + (i+1)*s - 1], fill=eye_rgb + (255,))
    elif eye_frame_style == "corner_dots":
        dot_s = s
        draw.ellipse([px, py, px + dot_s, py + dot_s], fill=eye_rgb + (255,))
        draw.ellipse([px + 7*s - dot_s, py, px + 7*s, py + dot_s], fill=eye_rgb + (255,))
        draw.ellipse([px, py + 7*s - dot_s, px + dot_s, py + 7*s], fill=eye_rgb + (255,))
        draw.ellipse([px + 7*s - dot_s, py + 7*s - dot_s, px + 7*s, py + 7*s], fill=eye_rgb + (255,))
    elif eye_frame_style == "minimal_corners":
        w = max(1, s // 3)
        c = int(1.5 * s)
        draw.rectangle([px, py, px + c, py + w], fill=eye_rgb + (255,))
        draw.rectangle([px, py, px + w, py + c], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - c, py, px + 7*s, py + w], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - w, py, px + 7*s, py + c], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 7*s - w, px + c, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 7*s - c, px + w, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - c, py + 7*s - w, px + 7*s, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - w, py + 7*s - c, px + 7*s, py + 7*s], fill=eye_rgb + (255,))
    elif eye_frame_style == "target_minimal":
        draw.ellipse([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=max(1, s // 4))
        draw.ellipse([px + 1.2*s, py + 1.2*s, px + 5.8*s, py + 5.8*s], outline=eye_rgb + (255,), width=max(1, s // 4))
    elif eye_frame_style == "hollow_diamond":
        cx, cy = px + 3.5*s, py + 3.5*s
        pts = [(cx, py), (px + 7*s, cy), (cx, py + 7*s), (px, cy)]
        draw.polygon(pts, outline=eye_rgb + (255,), width=max(1, s // 2))
    elif eye_frame_style == "brackets_square":
        w = max(1, s // 2)
        c = s
        draw.rectangle([px, py, px + c, py + w], fill=eye_rgb + (255,))
        draw.rectangle([px, py, px + w, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px, py + 7*s - w, px + c, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - c, py, px + 7*s, py + w], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - w, py, px + 7*s, py + 7*s], fill=eye_rgb + (255,))
        draw.rectangle([px + 7*s - c, py + 7*s - w, px + 7*s, py + 7*s], fill=eye_rgb + (255,))
    elif eye_frame_style == "brackets_curly":
        w = max(1, s // 2)
        cx, cy = px + 3.5*s, py + 3.5*s
        draw.arc([px, py, px + 2*s, cy], start=90, end=270, fill=eye_rgb + (255,), width=w)
        draw.arc([px, cy, px + 2*s, py + 7*s], start=90, end=270, fill=eye_rgb + (255,), width=w)
        draw.arc([px + 5*s, py, px + 7*s, cy], start=270, end=90, fill=eye_rgb + (255,), width=w)
        draw.arc([px + 5*s, cy, px + 7*s, py + 7*s], start=270, end=90, fill=eye_rgb + (255,), width=w)
    elif eye_frame_style == "capsule_horizontal":
        draw.rounded_rectangle([px, py + 1.5*s, px + 7*s - 1, py + 5.5*s - 1], radius=2*s, outline=eye_rgb + (255,), width=s)
    elif eye_frame_style == "geometric_deco":
        x0, y0 = px, py
        x1, y1 = px + 7*s - 1, py + 7*s - 1
        pts = [
            (x0, y0+s), (x0+s, y0), (x1-s, y0), (x1, y0+s),
            (x1, y1-s), (x1-s, y1), (x0+s, y1), (x0, y1-s)
        ]
        draw.polygon(pts, fill=eye_rgb + (255,))
        draw.rectangle([x0 + 1*s, y0 + 1*s, x1 - 1*s, y1 - 1*s], fill=bg + (255,))
        for i in range(3):
            d = i * s * 0.3
            draw.line([x0+d, y0+s+d, x0+s+d, y0+d], fill=bg + (255,), width=max(1, s//8))
    elif eye_frame_style == "superellipse_square":
        cx, cy = px + 3.5*s, py + 3.5*s
        pts = []
        a, b = 3.5*s, 3.5*s
        n = 5.0
        for theta in range(0, 360, 2):
            t = math.radians(theta)
            cos_t = math.cos(t)
            sin_t = math.sin(t)
            x = cx + a * (abs(cos_t) ** (2/n)) * math.copysign(1, cos_t)
            y = cy + b * (abs(sin_t) ** (2/n)) * math.copysign(1, sin_t)
            mod = 1 + 0.05 * math.sin(16*t)
            x = cx + (x - cx) * mod
            y = cy + (y - cy) * mod
            pts.append((x, y))
        draw.polygon(pts, fill=eye_rgb + (255,))
        draw.rectangle([px + 1.2*s, py + 1.2*s, px + 5.8*s - 1, py + 5.8*s - 1], fill=bg + (255,))
    elif eye_frame_style == "fibonacci_flower":
        cx, cy = px + 3.5*s, py + 3.5*s
        R = 3.5*s
        draw.ellipse([cx - R, cy - R, cx + R, cy + R], fill=eye_rgb + (255,))
        golden_angle = 137.508
        num_seeds = 100
        for i in range(num_seeds):
            r = R * 0.9 * math.sqrt(i) / math.sqrt(num_seeds)
            theta = math.radians(i * golden_angle)
            x = cx + r * math.cos(theta)
            y = cy + r * math.sin(theta)
            dot_size = max(1, s//6)
            draw.ellipse([x - dot_size, y - dot_size, x + dot_size, y + dot_size], fill=bg + (255,))
        draw.ellipse([px + 1.2*s, py + 1.2*s, px + 5.8*s - 1, py + 5.8*s - 1], fill=bg + (255,))
    elif eye_frame_style == "clean_teardrop":
        r = 3.5 * s
        cx, cy = px + r, py + r
        draw.pieslice([px, py, px + 7*s - 1, py + 7*s - 1], 0, 360, fill=eye_rgb + (255,))
        draw.rectangle([px, py, cx, cy], fill=eye_rgb + (255,))
        
        in_x0, in_y0 = px + s, py + s
        in_x1, in_y1 = px + 6*s - 1, py + 6*s - 1
        draw.pieslice([in_x0, in_y0, in_x1, in_y1], 0, 360, fill=bg + (255,))
        draw.rectangle([in_x0, in_y0, cx, cy], fill=bg + (255,))
    elif eye_frame_style == "crescent_drop":
        r = 3.5 * s
        cx, cy = px + r, py + r
        draw.pieslice([px, py, px + 7*s - 1, py + 7*s - 1], 0, 360, fill=eye_rgb + (255,))
        draw.rectangle([px, py, cx, cy], fill=eye_rgb + (255,))
        
        offset = int(0.5 * s)
        in_x0, in_y0 = px + s + offset, py + s + offset
        in_x1, in_y1 = px + 6*s - 1 + offset, py + 6*s - 1 + offset
        in_cx, in_cy = cx + offset, cy + offset
        
        draw.pieslice([in_x0, in_y0, in_x1, in_y1], 0, 360, fill=bg + (255,))
        draw.rectangle([in_x0, in_y0, in_cx, in_cy], fill=bg + (255,))
    elif eye_frame_style == "reverse_crescent_drop":
        r = 3.5 * s
        cx, cy = px + r, py + r
        draw.pieslice([px, py, px + 7*s - 1, py + 7*s - 1], 0, 360, fill=eye_rgb + (255,))
        draw.rectangle([cx, py, px + 7*s - 1, cy], fill=eye_rgb + (255,)) # TR sharp
        
        offset = int(-0.5 * s)
        in_x0, in_y0 = px + s - offset, py + s + offset
        in_x1, in_y1 = px + 6*s - 1 - offset, py + 6*s - 1 + offset
        in_cx, in_cy = cx - offset, cy + offset
        
        draw.pieslice([in_x0, in_y0, in_x1, in_y1], 0, 360, fill=bg + (255,))
        draw.rectangle([in_cx, in_y0, in_x1, in_cy], fill=bg + (255,))
    elif eye_frame_style == "cellular_automata" and img is not None:
        import random
        import numpy as np
        W = int(7 * s)
        grid = np.zeros((W, W), dtype=np.uint8)
        
        inner = int(1.5 * s)
        outer = int(5.5 * s)
        thick = max(1, int(s))
        
        grid[inner:outer, inner:outer] = 1
        grid[inner+thick:outer-thick, inner+thick:outer-thick] = 0
        
        # Deterministic seed based on eye position so it doesn't flicker on re-render
        random.seed(hash(f"cell_{px}_{py}"))
        for _ in range(int(10 * s)):
            rx = random.randint(inner-int(s), outer+int(s)-1)
            ry = random.randint(inner-int(s), outer+int(s)-1)
            if 0 <= rx < W and 0 <= ry < W and grid[ry, rx] == 0:
                grid[ry, rx] = random.choice([0, 1])
                
        for _ in range(5):
            neighbors = sum(np.roll(np.roll(grid, i, 0), j, 1)
                         for i in (-1, 0, 1) for j in (-1, 0, 1)
                         if (i != 0 or j != 0))
            grid = (neighbors == 3) | (grid & ((neighbors == 2) | (neighbors == 3) | (neighbors == 4)))
            
        center_start = int(2 * s)
        center_end = int(5 * s)
        grid[center_start:center_end, center_start:center_end] = 0
        
        mask_arr = (grid * 255).astype(np.uint8)
        mask = Image.fromarray(mask_arr, mode='L')
        
        color_patch = Image.new("RGBA", (W, W), eye_rgb + (255,))
        color_patch.putalpha(mask)
        img.paste(color_patch, (int(px), int(py)), color_patch)
    elif eye_frame_style == "perspective_warped" and img is not None:
        W = 7 * s
        mask = Image.new("L", (int(W), int(W)), 0)
        mdraw = ImageDraw.Draw(mask)
        
        mdraw.rounded_rectangle([0, 0, int(W)-1, int(W)-1], radius=int(1.5*s), fill=255)
        mdraw.rounded_rectangle([s, s, int(W)-1-s, int(W)-1-s], radius=max(0, int(1.5*s-s)), fill=0)
        
        k = 1.0 * s
        pa = [(0, 0), (W, k), (W, W), (k, W)]
        pb = [(0, 0), (W, 0), (W, W), (0, W)]
        
        coeffs = find_coeffs(pa, pb)
        warped = mask.transform((int(W), int(W)), Image.PERSPECTIVE, coeffs, Image.BICUBIC)
        
        color_patch = Image.new("RGBA", (int(W), int(W)), eye_rgb + (255,))
        color_patch.putalpha(warped)
        img.paste(color_patch, (px, py), color_patch)
    elif eye_frame_style == "none":
        pass
    elif eye_frame_style == "cyberpunk_glitch":
        import random
        random.seed(px + py)
        W = int(7 * s)
        t = int(s)
        slice_height = max(1, W // 7)
        shift = 0
        
        for curr_y in range(int(py), int(py + W)):
            if (curr_y - int(py)) % slice_height == 0:
                shift = random.choice([-t, -t//2, 0, 0, 0, 0, t//2, t])
                
            curr_x = px + shift
            
            if curr_y < py + t or curr_y >= py + W - t:
                draw.line([(curr_x, curr_y), (curr_x + W - 1, curr_y)], fill=eye_rgb + (255,), width=1)
            else:
                draw.line([(curr_x, curr_y), (curr_x + t - 1, curr_y)], fill=eye_rgb + (255,), width=1)
                draw.line([(curr_x + W - t, curr_y), (curr_x + W - 1, curr_y)], fill=eye_rgb + (255,), width=1)
    elif eye_frame_style == "target_crosshair":
        cx, cy = px + 3.5 * s, py + 3.5 * s
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=int(1.6 * s), outline=eye_rgb + (255,), width=max(1, int(round(s))))
        # Subtle exterior crosshair notches preserving continuous inner perimeter ring
        notch = max(1, int(round(0.13 * s)))
        draw.line([(cx, py + 0.08*s), (cx, py + 0.45*s)], fill=bg + (255,), width=notch)
        draw.line([(cx, py + 6.55*s), (cx, py + 6.92*s)], fill=bg + (255,), width=notch)
        draw.line([(px + 0.08*s, cy), (px + 0.45*s, cy)], fill=bg + (255,), width=notch)
        draw.line([(px + 6.55*s, cy), (px + 6.92*s, cy)], fill=bg + (255,), width=notch)
    elif eye_frame_style == "coffee_bean_eye":
        draw.rounded_rectangle([px, py, px + 7*s - 1, py + 7*s - 1], radius=int(2.4 * s), fill=eye_rgb + (255,))
        draw.rounded_rectangle([px + s, py + s, px + 6*s - 1, py + 6*s - 1], radius=int(1.6 * s), fill=bg + (255,))
        rim_w = max(1, int(round(0.10 * s)))
        draw.arc([px + 0.34*s, py + 0.34*s, px + 6.66*s - 1, py + 6.66*s - 1], start=210, end=330, fill=bg + (255,), width=rim_w)
    elif eye_frame_style == "angled_leaf":
        W = 7.0 * s
        k = 0.40 * s
        r_out = 1.45 * s
        t = 1.0 * s
        r_in = max(0.25 * s, r_out - t)
        outer_quad = [(0.0, 0.0), (W, k), (W, W), (k, W)]
        inner_quad = _inset_quad(outer_quad, t)
        radii_out = [0.0, r_out, 0.0, r_out]
        radii_in = [0.0, r_in, 0.0, r_in]

        def _xform(pts):
            if corner == "tr":
                return [(W - x, y) for (x, y) in pts]
            elif corner == "bl":
                return [(x, W - y) for (x, y) in pts]
            return pts

        oq = _xform(outer_quad)
        iq = _xform(inner_quad)
        op_local = _rounded_quad_points(oq, radii_out)
        ip_local = _rounded_quad_points(iq, radii_in)

        if img is not None:
            scale = 4
            Wi = max(1, int(round(W)))
            mask = Image.new("L", (Wi * scale, Wi * scale), 0)
            mdraw = ImageDraw.Draw(mask)
            mdraw.polygon([(x * scale, y * scale) for (x, y) in op_local], fill=255)
            mdraw.polygon([(x * scale, y * scale) for (x, y) in ip_local], fill=0)
            mask_aa = mask.resize((Wi, Wi), Image.Resampling.LANCZOS)
            patch = Image.new("RGBA", (Wi, Wi), eye_rgb + (255,))
            patch.putalpha(mask_aa)
            img.paste(patch, (int(px), int(py)), patch)
        else:
            draw.polygon([(px + x, py + y) for (x, y) in op_local], fill=eye_rgb + (255,))
            draw.polygon([(px + x, py + y) for (x, y) in ip_local], fill=bg + (255,))
    elif eye_frame_style == "pinched_leaf":
        _draw_svg_eye_frame(
            draw, px, py, s,
            "M 19.5 0 L 49.6 0 C 62.1 0 70 6.4 70 18.2 C 70 26.4 64.1 30.1 69.7 70 L 20.1 70 C 7.9 70 0 62.1 0 49.9 L 0 19.5 C 0 7 7 0 19.5 0 Z M 25.1 10.1 L 45.3 10.1 C 54.2 10.1 59.9 14.8 59.9 23.1 C 59.9 29.2 55.7 35.3 59.7 59.9 L 25.2 59.9 C 15.9 59.9 10.4 54.3 10.4 45.1 L 10.4 24.9 C 10.4 15.6 15.8 10.1 25.1 10.1 Z",
            eye_rgb, bg, img=img, corner=corner,
        )
    elif eye_frame_style in _SVG_EYE_FRAME_PATHS:
        _draw_svg_eye_frame(draw, px, py, s, _SVG_EYE_FRAME_PATHS[eye_frame_style], eye_rgb, bg, img=img, corner=corner)
    else:
        # Default square
        draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], outline=eye_rgb + (255,), width=s)


_SVG_EYE_FRAME_PATHS = {
    "brush_seal": "M 14 0 H 56 Q 70 0 70 14 V 54 Q 70 64 68 70 H 14 Q 0 70 0 56 V 14 Q 0 0 14 0 Z M 18 11.5 H 52 Q 62 11.5 62 20 V 53 Q 62 58.5 55 58.5 H 18 Q 8 58.5 8 50 V 20 Q 8 11.5 18 11.5 Z",
    "hud_bracket": "M 8 0 H 22 L 26 2.5 H 44 L 48 0 H 62 L 70 8 V 22 L 67.5 26 V 44 L 70 48 V 62 L 62 70 H 48 L 44 67.5 H 26 L 22 70 H 8 L 0 62 V 48 L 2.5 44 V 26 L 0 22 V 8 Z M 14 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 14 Z",
    "royal_crest": "M 0 0 H 54 L 70 16 Q 66 43 70 70 Q 43 66 16 70 L 0 54 Z M 10 10 H 49 L 60 21 Q 57 41 60 60 Q 41 57 21 60 L 10 49 Z",
    "cushion_bezel": "M 18 1.5 Q 35 -0.8 52 1.5 C 63 3 67 7 68.5 18 Q 70.8 35 68.5 52 C 67 63 63 67 52 68.5 Q 35 70.8 18 68.5 C 7 67 3 63 1.5 52 Q -0.8 35 1.5 18 C 3 7 7 3 18 1.5 Z M 19 10.5 H 51 A 8.5 8.5 0 0 1 59.5 19 V 51 A 8.5 8.5 0 0 1 51 59.5 H 19 A 8.5 8.5 0 0 1 10.5 51 V 19 A 8.5 8.5 0 0 1 19 10.5 Z",
    "cyber_notch": "M 6 0 H 46 L 52 5 H 64 L 70 11 V 64 L 64 70 H 11 L 5 64 V 52 L 0 46 V 6 Z M 12 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 12 Z",
    "nouveau_frame": "M 12 0 Q 35 3.5 58 0 A 12 12 0 0 1 70 12 Q 66.5 35 70 58 A 12 12 0 0 1 58 70 Q 35 66.5 12 70 A 12 12 0 0 1 0 58 Q 3.5 35 0 12 A 12 12 0 0 1 12 0 Z M 17 10.5 Q 35 12.5 53 10.5 A 6.5 6.5 0 0 1 59.5 17 Q 57.5 35 59.5 53 A 6.5 6.5 0 0 1 53 59.5 Q 35 57.5 17 59.5 A 6.5 6.5 0 0 1 10.5 53 Q 12.5 35 10.5 17 A 6.5 6.5 0 0 1 17 10.5 Z",
    "ribbon_bezel": "M 5 0 H 65 L 70 5 V 12 H 66.5 V 58 H 70 V 65 L 65 70 H 5 L 0 65 V 58 H 3.5 V 12 H 0 V 5 Z M 12.5 10 H 57.5 V 60 H 12.5 Z",
    "kintsugi_frame": "M 0 0 H 44 L 48 3.5 H 70 V 44 L 66.5 48 V 70 H 26 L 22 66.5 H 0 V 26 L 3.5 22 Z M 10 10 H 42 L 45 12.5 H 60 V 42 L 57.5 45 V 60 H 28 L 25 57.5 H 10 V 28 L 12.5 25 Z",
    "fluted_frame": "M 10 0 H 20 L 22 2.5 H 28 L 30 0 H 40 L 42 2.5 H 48 L 50 0 H 60 A 10 10 0 0 1 70 10 V 20 L 67.5 22 V 28 L 70 30 V 40 L 67.5 42 V 48 L 70 50 V 60 A 10 10 0 0 1 60 70 H 50 L 48 67.5 H 42 L 40 70 H 30 L 28 67.5 H 22 L 20 70 H 10 A 10 10 0 0 1 0 60 V 50 L 2.5 48 V 42 L 0 40 V 30 L 2.5 28 V 22 L 0 20 V 10 A 10 10 0 0 1 10 0 Z M 16 10 H 54 A 6 6 0 0 1 60 16 V 54 A 6 6 0 0 1 54 60 H 16 A 6 6 0 0 1 10 54 V 16 A 6 6 0 0 1 16 10 Z",
    "star_bezel": "M 0 0 Q 35 5 70 0 Q 65 35 70 70 Q 35 65 0 70 Q 5 35 0 0 Z M 25 11 H 45 A 14 14 0 0 1 59 25 V 45 A 14 14 0 0 1 45 59 H 25 A 14 14 0 0 1 11 45 V 25 A 14 14 0 0 1 25 11 Z",
    "compass_drop": "M 35 0 A 35 35 0 0 1 70 35 V 70 H 35 A 35 35 0 0 1 0 35 A 35 35 0 0 1 35 0 Z M 35 10 A 25 25 0 0 1 60 35 V 60 H 35 A 25 25 0 0 1 10 35 A 25 25 0 0 1 35 10 Z",
    "dry_brush_eye": "M 0.0 0.6 L 1.2 3.5 L 0.6 4.6 L 0.6 6.9 L 1.2 7.5 L 0.6 8.1 L 1.2 9.8 L 1.2 12.1 L 0.6 12.7 L 1.2 20.8 L 0.6 22.0 L 1.2 20.8 L 1.8 21.4 L 1.2 24.9 L 2.3 25.5 L 2.3 27.2 L 1.8 27.8 L 0.6 27.2 L 1.2 28.3 L 1.2 34.1 L 1.8 34.7 L 1.2 39.9 L 0.6 40.5 L 0.6 43.4 L 1.2 44.0 L 0.6 45.7 L 1.2 45.1 L 2.3 47.4 L 0.6 50.9 L 0.6 52.6 L 1.2 52.6 L 0.6 52.1 L 1.8 50.9 L 2.3 51.5 L 2.3 53.2 L 0.6 54.4 L 0.6 57.9 L 2.9 59.0 L 0.6 60.7 L 1.8 64.8 L 0.6 65.4 L 0.6 68.3 L 1.2 68.8 L 0.0 69.4 L 0.6 70.0 L 5.2 70.0 L 8.8 68.3 L 11.1 68.3 L 12.8 67.1 L 14.0 67.1 L 14.6 67.7 L 14.0 68.3 L 15.2 68.3 L 17.5 70.0 L 26.2 69.4 L 26.8 68.8 L 30.3 69.4 L 30.9 68.8 L 34.4 68.8 L 35.6 67.7 L 37.3 68.8 L 42.0 68.8 L 42.6 68.3 L 44.9 69.4 L 50.2 68.8 L 50.8 68.3 L 53.1 68.3 L 53.7 68.8 L 58.9 68.3 L 62.4 69.4 L 63.0 68.8 L 63.6 69.4 L 69.4 68.8 L 70.0 69.4 L 69.4 68.3 L 70.0 67.1 L 69.4 64.8 L 70.0 60.7 L 67.7 59.0 L 70.0 57.9 L 70.0 54.4 L 68.2 53.2 L 68.2 52.1 L 69.4 50.9 L 70.0 52.6 L 70.0 50.3 L 68.8 48.6 L 69.4 46.9 L 68.8 45.7 L 69.4 45.1 L 70.0 45.7 L 70.0 39.9 L 69.4 39.3 L 69.4 28.9 L 70.0 27.8 L 68.2 26.6 L 68.2 25.5 L 69.4 24.9 L 68.8 20.8 L 70.0 18.5 L 70.0 15.6 L 69.4 15.0 L 70.0 14.5 L 69.4 12.1 L 70.0 4.0 L 68.8 1.2 L 63.6 0.6 L 59.5 1.7 L 57.2 1.2 L 50.8 1.7 L 46.1 0.6 L 43.2 1.7 L 42.0 1.2 L 37.9 1.2 L 35.6 2.3 L 34.4 1.2 L 29.2 1.2 L 28.6 0.6 L 26.8 1.2 L 26.2 0.6 L 17.5 0.0 L 15.8 1.7 L 14.0 1.7 L 14.6 2.3 L 14.0 2.9 L 12.8 2.9 L 10.5 1.7 L 8.8 1.7 L 8.2 0.6 Z M 10.5 7.5 L 12.8 8.7 L 12.2 9.3 L 15.8 9.3 L 16.9 7.5 L 18.1 7.5 L 19.2 8.7 L 17.5 9.3 L 19.8 9.3 L 22.2 8.1 L 23.9 8.7 L 24.5 8.1 L 25.1 9.3 L 27.4 9.3 L 28.0 9.8 L 31.5 8.7 L 42.0 8.7 L 43.2 9.8 L 42.6 8.7 L 43.2 8.1 L 45.5 8.1 L 46.1 8.7 L 46.7 8.1 L 50.2 8.1 L 51.3 9.3 L 54.2 9.3 L 54.8 9.8 L 56.0 8.7 L 56.6 9.8 L 58.9 8.7 L 60.7 8.7 L 61.8 9.8 L 62.4 11.6 L 61.8 13.9 L 62.4 19.7 L 61.8 20.2 L 61.3 26.0 L 62.4 28.3 L 61.8 28.9 L 62.4 35.3 L 61.3 39.3 L 60.7 52.6 L 62.4 55.0 L 62.4 56.1 L 63.0 55.5 L 63.6 56.1 L 63.6 57.3 L 61.3 61.3 L 58.9 61.3 L 58.3 60.7 L 56.0 61.3 L 54.8 60.2 L 54.2 60.7 L 51.3 60.7 L 49.6 61.9 L 46.7 61.9 L 46.1 61.3 L 44.3 62.5 L 42.6 61.3 L 43.2 60.7 L 42.0 61.3 L 24.5 60.7 L 25.1 61.3 L 24.5 61.9 L 23.3 61.3 L 21.6 61.9 L 19.8 60.7 L 17.5 60.7 L 17.5 61.3 L 18.1 60.7 L 19.2 61.3 L 18.1 62.5 L 16.9 62.5 L 15.8 60.7 L 12.2 60.7 L 12.8 61.3 L 10.5 62.5 L 8.2 60.2 L 7.6 56.1 L 9.9 53.2 L 9.3 38.8 L 8.2 35.3 L 8.8 33.6 L 8.8 28.9 L 8.2 28.3 L 9.3 26.6 L 9.3 24.3 L 8.8 23.7 L 9.3 23.1 L 9.3 20.8 L 8.2 19.7 L 8.8 17.4 L 8.8 13.3 L 8.2 12.1 L 8.8 9.8 Z",
    "deckle_edge": "M 0.8 1.0 L 3.7 0.9 L 6.5 1.0 L 9.4 1.3 L 12.2 0.7 L 15.1 0.3 L 17.9 -0.2 L 20.8 0.1 L 23.6 1.0 L 26.5 0.7 L 29.3 0.9 L 32.1 1.2 L 35.0 1.1 L 37.9 1.1 L 40.7 0.5 L 43.5 0.9 L 46.4 1.6 L 49.2 1.0 L 52.1 0.7 L 54.9 0.2 L 57.8 0.2 L 60.6 0.5 L 63.5 0.2 L 66.3 0.7 L 69.0 0.8 L 68.9 3.7 L 68.9 6.5 L 69.3 9.4 L 69.0 12.2 L 68.8 15.1 L 69.4 17.9 L 69.2 20.8 L 69.1 23.6 L 69.2 26.5 L 69.5 29.3 L 70.3 32.1 L 69.7 35.0 L 69.0 37.9 L 69.0 40.7 L 68.7 43.5 L 68.8 46.4 L 68.5 49.2 L 68.8 52.1 L 69.8 54.9 L 69.4 57.8 L 69.1 60.6 L 69.1 63.5 L 69.2 66.3 L 69.2 69.4 L 66.4 69.3 L 63.5 69.4 L 60.7 69.7 L 57.8 69.1 L 55.0 68.7 L 52.1 68.2 L 49.2 68.5 L 46.4 69.4 L 43.5 69.1 L 40.7 69.3 L 37.9 69.6 L 35.0 69.5 L 32.1 69.5 L 29.3 68.9 L 26.5 69.3 L 23.6 70.0 L 20.8 69.4 L 17.9 69.1 L 15.1 68.6 L 12.2 68.6 L 9.4 68.9 L 6.5 68.6 L 3.7 69.1 L 0.6 69.2 L 0.5 66.4 L 0.5 63.5 L 0.9 60.7 L 0.6 57.8 L 0.4 55.0 L 1.0 52.1 L 0.8 49.2 L 0.7 46.4 L 0.8 43.5 L 1.1 40.7 L 1.9 37.9 L 1.3 35.0 L 0.6 32.1 L 0.6 29.3 L 0.3 26.5 L 0.4 23.6 L 0.1 20.8 L 0.4 17.9 L 1.4 15.1 L 1.0 12.2 L 0.7 9.4 L 0.7 6.5 L 0.8 3.7 Z M 10.2 10.3 L 12.7 9.7 L 15.2 9.7 L 17.6 10.1 L 20.1 10.4 L 22.6 10.3 L 25.1 10.4 L 27.6 10.5 L 30.0 10.1 L 32.5 11.1 L 35.0 10.6 L 37.5 9.8 L 40.0 9.5 L 42.4 9.8 L 44.9 9.9 L 47.4 10.1 L 49.9 10.7 L 52.4 9.9 L 54.8 10.3 L 57.3 10.6 L 59.6 10.2 L 59.7 12.7 L 59.9 15.2 L 60.1 17.6 L 60.7 20.1 L 59.6 22.6 L 59.8 25.1 L 60.1 27.6 L 60.0 30.0 L 59.5 32.5 L 59.3 35.0 L 59.3 37.5 L 59.1 40.0 L 60.3 42.4 L 60.3 44.9 L 59.9 47.4 L 59.9 49.9 L 60.2 52.4 L 60.0 54.8 L 59.9 57.3 L 59.8 59.9 L 57.3 59.3 L 54.8 59.3 L 52.4 59.7 L 49.9 60.0 L 47.4 59.9 L 44.9 60.0 L 42.4 60.1 L 40.0 59.7 L 37.5 60.7 L 35.0 60.2 L 32.5 59.4 L 30.0 59.1 L 27.6 59.4 L 25.1 59.5 L 22.6 59.7 L 20.1 60.3 L 17.6 59.5 L 15.2 59.9 L 12.7 60.2 L 10.0 59.8 L 10.1 57.3 L 10.3 54.8 L 10.5 52.4 L 11.1 49.9 L 10.0 47.4 L 10.2 44.9 L 10.5 42.4 L 10.4 40.0 L 9.9 37.5 L 9.7 35.0 L 9.7 32.5 L 9.5 30.0 L 10.7 27.6 L 10.7 25.1 L 10.3 22.6 L 10.3 20.1 L 10.6 17.6 L 10.4 15.2 L 10.3 12.7 Z",
    "keystone_tilt": "M 0 0 L 62 3 Q 70 3.5 70 11.5 L 66 63 Q 65.5 70 58.5 70 L 8 67 Q 2 66.5 1.5 60.5 Z M 10.5 10.5 L 53.5 12.8 Q 59.5 13.2 59.5 19.2 L 56.5 54 Q 56 59.5 50.5 59.5 L 15.5 57.5 Q 11 57.2 10.7 52.5 Z",
    "liquid_pinch": "M 20 0 H 50 C 63 0 70 7 70 20 C 70 31 65 44 70 70 C 44 65 31 70 20 70 C 7 70 0 63 0 50 V 20 C 0 7 7 0 20 0 Z M 24 10 H 46 C 55 10 60 15 60 24 C 60 33 56.5 43 60 60 C 43 56.5 33 60 24 60 C 15 60 10 55 10 46 V 24 C 10 15 15 10 24 10 Z",
    "carved_seal": "M 1.0 0.7 L 5.9 0.7 L 10.7 1.1 L 15.6 1.2 L 20.4 0.9 L 25.3 0.6 L 30.1 0.5 L 35.0 0.7 L 39.9 1.1 L 44.7 1.2 L 49.6 1.2 L 54.4 1.1 L 59.3 1.3 L 64.1 1.6 L 68.5 1.0 L 68.2 5.9 L 68.5 10.7 L 69.3 15.6 L 70.0 20.4 L 70.2 25.3 L 70.0 30.1 L 69.8 35.0 L 69.7 39.9 L 69.7 44.7 L 69.4 49.6 L 68.9 54.4 L 68.3 59.3 L 68.3 64.1 L 69.0 68.7 L 64.1 68.7 L 59.3 69.1 L 54.4 69.2 L 49.6 68.9 L 44.7 68.6 L 39.9 68.5 L 35.0 68.7 L 30.1 69.1 L 25.3 69.2 L 20.4 69.2 L 15.6 69.1 L 10.7 69.3 L 5.9 69.6 L 0.5 69.0 L 0.2 64.1 L 0.5 59.3 L 1.3 54.4 L 2.0 49.6 L 2.2 44.7 L 2.0 39.9 L 1.8 35.0 L 1.7 30.1 L 1.7 25.3 L 1.4 20.4 L 0.9 15.6 L 0.3 10.7 L 0.3 5.9 Z M 10.5 10.8 L 14.6 10.7 L 18.7 10.3 L 22.8 10.1 L 26.8 10.0 L 30.9 9.7 L 35.0 9.6 L 39.1 10.1 L 43.2 10.8 L 47.2 11.0 L 51.3 10.7 L 55.4 10.6 L 59.4 10.5 L 59.3 14.6 L 59.3 18.7 L 59.3 22.8 L 59.0 26.8 L 58.9 30.9 L 59.3 35.0 L 60.1 39.1 L 60.4 43.2 L 60.2 47.2 L 60.0 51.3 L 59.8 55.4 L 59.5 59.6 L 55.4 59.2 L 51.3 58.9 L 47.2 59.2 L 43.2 59.6 L 39.1 59.4 L 35.0 59.0 L 30.9 59.0 L 26.8 59.2 L 22.8 59.3 L 18.7 59.3 L 14.6 59.6 L 10.2 59.5 L 9.8 55.4 L 9.8 51.3 L 10.4 47.2 L 10.6 43.2 L 10.6 39.1 L 10.8 35.0 L 11.0 30.9 L 10.8 26.8 L 10.4 22.8 L 10.6 18.7 L 10.9 14.6 Z",
    "ink_pool": "M 7 0.5 Q 35 2.4 63 0.5 C 68.2 0.1 69.9 1.8 69.5 7 Q 67.6 35 69.5 63 C 69.9 68.2 68.2 69.9 63 69.5 Q 35 67.6 7 69.5 C 1.8 69.9 0.1 68.2 0.5 63 Q 2.4 35 0.5 7 C 0.1 1.8 1.8 0.1 7 0.5 Z M 14 10.5 Q 35 11.8 56 10.5 C 58.8 10.3 59.7 11.2 59.5 14 Q 58.2 35 59.5 56 C 59.7 58.8 58.8 59.7 56 59.5 Q 35 58.2 14 59.5 C 11.2 59.7 10.3 58.8 10.5 56 Q 11.8 35 10.5 14 C 10.3 11.2 11.2 10.3 14 10.5 Z",
    "atelier_miter": "M 2.8 0 H 70 V 70 H 0 V 2.8 L 10.5 13.3 V 59.5 H 59.5 V 10.5 H 13.3 Z",
    "optical_twist": "M 4 0 H 66 A 4 4 0 0 1 70 4 V 66 A 4 4 0 0 1 66 70 H 4 A 4 4 0 0 1 0 66 V 4 A 4 4 0 0 1 4 0 Z M 12.8 9.3 L 60.7 12.8 L 57.2 60.7 L 9.3 57.2 Z",
    "drafting_cross": "M 3 0 H 12.5 V 3 H 57.5 V 0 H 67 V 3 H 70 V 12.5 H 67 V 57.5 H 70 V 67 H 67 V 70 H 57.5 V 67 H 12.5 V 70 H 3 V 67 H 0 V 57.5 H 3 V 12.5 H 0 V 3 H 3 Z M 12.5 12.5 H 57.5 V 57.5 H 12.5 Z",
    "didot_frame": "M 0 0 H 62 A 8 8 0 0 1 70 8 V 70 H 8 A 8 8 0 0 1 0 62 Z M 7.4 12.2 H 58.6 A 4 4 0 0 1 62.6 16.2 V 57.8 H 11.4 A 4 4 0 0 1 7.4 53.8 Z",
    "ceramic_tile": "M 11 0.8 Q 35 -0.4 49 0.8 C 61 1.6 68.8 9 69.4 21 Q 70.4 35 69.2 57 C 68.8 64.8 64.5 69 57 69.4 Q 35 70.4 18 69.4 C 7 68.8 1.2 62 0.6 52 Q -0.4 35 0.6 11 C 1 4.5 4.5 1 11 0.8 Z M 18 10.6 Q 35 9.8 45 10.6 C 53.5 11.2 59.2 16.5 59.6 25 Q 60.2 35 59.5 51 C 59.2 56.5 56.2 59.4 51 59.6 Q 35 60.2 22 59.6 C 14.5 59.2 10.8 54.5 10.4 47 Q 9.8 35 10.4 18 C 10.7 13.2 13.2 10.8 18 10.6 Z",
    "molten_wax": "M 12 1 H 56 C 64.5 1 69 5.5 69 14 V 48 C 69 57 70.5 63.5 68 68 C 65 71.5 56 70.2 46 68.8 C 36 67.5 24 68.5 13 68.5 C 5 68.5 1 64 1 56 V 12 C 1 5.5 5.5 1 12 1 Z M 17 10.5 H 52 C 56.8 10.5 59.5 13.2 59.5 18 V 48 C 59.5 54 58.2 58.5 52 58.5 C 44 58.5 34 57.6 18 58.2 C 13.2 58.4 10.5 55.5 10.5 51 V 17 C 10.5 13.2 13.2 10.5 17 10.5 Z",
    "speed_shear": "M 8 0 H 56 C 65 0 70 5.5 68.8 14.5 L 62 70 H 14 C 5 70 0 64.5 1.2 55.5 Z M 16.5 10 H 50.5 C 56.5 10 59.5 13.5 58.7 19.5 L 53.5 60 H 19.5 C 13.5 60 10.5 56.5 11.3 50.5 Z",
    "stealth_delta": "M 0 0 L 54 4 L 70 20 V 70 H 20 L 4 54 Z M 10.5 10.5 L 49.5 13.5 L 59.8 23.8 V 59.8 H 23.8 L 13.5 49.5 Z",
    "slash_leaf": "M 0 0 L 70 5 V 48 A 22 22 0 0 1 48 70 H 24 A 22 22 0 0 1 2 48 Z M 10.2 10.6 L 59.8 14.2 V 46 A 14 14 0 0 1 45.8 60 H 26 A 14 14 0 0 1 12 46 Z",
    "sweep_hook": "M 0 0 L 54 4.5 Q 70 5.8 70 22 V 70 H 19 C 7 70 2.5 58 1.2 38 Z M 10.5 10.5 L 48.5 13.8 Q 59.8 14.8 59.8 26 V 59.8 H 23.5 C 15.2 59.8 12.2 51.5 11.2 37 Z",
    "diamond_kite": "M 0 0 L 51 2.2 C 63 2.8 68 8 67.5 20 L 65.5 57 Q 65 66 57 65.5 L 20 67.5 C 8 68 2.8 63 2.2 51 Z M 10.5 10.5 L 46.5 12 C 54.8 12.4 58 16 57.6 24 L 56.2 51.5 Q 55.8 56.2 51.5 55.8 L 24 57.6 C 16 58 12.4 54.8 12 46.5 Z",
    "crescent_shield": "M 18 0 H 52 C 64 0 70 7 69 19 L 64.5 70 H 16 C 5.5 70 0 64.5 0 54 V 18 C 0 7 7 0 18 0 Z M 21 10 H 49 C 56.5 10 59.8 14 59.2 21.5 L 55.5 60 H 19 C 13 60 10 57 10 51 V 21 C 10 14 14 10 21 10 Z",
    "diagonal_blade": "M 0 0 L 49 3.8 Q 66.2 5 67.2 21.3 L 70 70 L 21.3 67.2 Q 5 66.2 3.8 49 Z M 10.5 10.5 L 44.5 13.2 Q 56.8 14 57.5 25.8 L 59.5 59.5 L 25.8 57.5 Q 14 56.8 13.2 44.5 Z",
    "aero_wedge": "M 0 0 Q 32 0.4 55 4.2 C 65 5.8 70 11 70 21 V 70 H 21 C 11 70 5.8 65 4.2 55 Q 0.4 32 0 0 Z M 10.2 10.2 Q 34 10.6 49 13.2 C 56 14.5 59.8 18.2 59.8 25 V 59.8 H 25 C 18.2 59.8 14.5 56 13.2 49 Q 10.6 34 10.2 10.2 Z",
    "tapered_shield": "M 10 0 H 60 Q 70 0 69.2 10 L 65.8 59 Q 65 70 54 70 H 16 Q 5 70 4.2 59 L 0.8 10 Q 0 0 10 0 Z M 16 10 H 54 Q 60 10 59.5 16 L 56.8 53 Q 56.2 60 49.5 60 H 20.5 Q 13.8 60 13.2 53 L 10.5 16 Q 10 10 16 10 Z",
    "asym_wing": "M 0 0 L 44 2.8 C 60 3.8 70 14 70 30 V 70 H 11 Q 5.5 70 5 64.5 Z M 10.2 10.2 L 42 12.2 C 53 12.9 59.8 19.8 59.8 31 V 59.8 H 18 Q 14.2 59.8 13.8 56 Z",
    "curved_talon": "M 0 0 Q 28 5.2 56 5.2 C 65 5.2 70 10.2 70 19.5 V 70 H 19.5 C 10.2 70 5.2 65 5.2 56 Q 5.2 28 0 0 Z M 10.8 10.8 Q 31 14.6 50.5 14.6 C 56.5 14.6 59.8 18 59.8 24 V 59.8 H 24 C 18 59.8 14.6 56.5 14.6 50.5 Q 14.6 31 10.8 10.8 Z",
    "reverse_flare": "M 22 2.5 L 55 0.6 C 63 0.2 67 4.2 67.5 12 L 70 70 L 12 67.5 C 4.2 67 0.2 63 0.6 55 L 2.5 22 C 3.2 10 10 3.2 22 2.5 Z M 25 12.2 L 50.5 10.8 C 55.8 10.5 58 13 58.3 18 L 60 60 L 18 58.3 C 13 58 10.5 55.8 10.8 50.5 L 12.2 25 C 12.8 17 17 12.8 25 12.2 Z",
}


def _parse_svg_subpaths(d, steps=20):
    """Parse absolute SVG path commands (M, L, H, V, Q, C, A, Z) into a list of point lists."""
    import re
    tokens = re.findall(r"[A-Za-z]|[-+]?\d*\.?\d+", d)
    subpaths = []
    curr_pts = []
    cx, cy = 0.0, 0.0
    i = 0
    cmd = None

    def _arc_to(x0, y0, rx, ry, x_rot_deg, large_arc, sweep, x1, y1):
        if rx == 0 or ry == 0:
            return [(x1, y1)]
        phi = math.radians(x_rot_deg)
        dx2 = (x0 - x1) / 2.0
        dy2 = (y0 - y1) / 2.0
        x1p = math.cos(phi) * dx2 + math.sin(phi) * dy2
        y1p = -math.sin(phi) * dx2 + math.cos(phi) * dy2
        rx, ry = abs(rx), abs(ry)
        lam = (x1p / rx) ** 2 + (y1p / ry) ** 2
        if lam > 1.0:
            rx *= math.sqrt(lam)
            ry *= math.sqrt(lam)
        num = max(0.0, rx**2 * ry**2 - rx**2 * y1p**2 - ry**2 * x1p**2)
        den = rx**2 * y1p**2 + ry**2 * x1p**2
        coef = math.sqrt(num / den) if den > 1e-12 else 0.0
        if large_arc == sweep:
            coef = -coef
        cxp = coef * (rx * y1p / ry)
        cyp = coef * (-ry * x1p / rx)
        acx = math.cos(phi) * cxp - math.sin(phi) * cyp + (x0 + x1) / 2.0
        acy = math.sin(phi) * cxp + math.cos(phi) * cyp + (y0 + y1) / 2.0

        def _vec_ang(ux, uy, vx, vy):
            dot = ux * vx + uy * vy
            n = math.hypot(ux, uy) * math.hypot(vx, vy)
            ang = math.acos(max(-1.0, min(1.0, dot / n))) if n > 1e-12 else 0.0
            return -ang if (ux * vy - uy * vx) < 0 else ang

        theta1 = _vec_ang(1.0, 0.0, (x1p - cxp) / rx, (y1p - cyp) / ry)
        dtheta = _vec_ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
        if not sweep and dtheta > 0:
            dtheta -= 2 * math.pi
        elif sweep and dtheta < 0:
            dtheta += 2 * math.pi

        pts = []
        for k in range(1, steps + 1):
            t = theta1 + dtheta * (k / steps)
            px_p = rx * math.cos(t)
            py_p = ry * math.sin(t)
            pts.append((
                math.cos(phi) * px_p - math.sin(phi) * py_p + acx,
                math.sin(phi) * px_p + math.cos(phi) * py_p + acy,
            ))
        return pts

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in ("Z", "z"):
                if curr_pts:
                    subpaths.append(curr_pts)
                    curr_pts = []
                continue
        if cmd == "M":
            if curr_pts:
                subpaths.append(curr_pts)
            cx, cy = float(tokens[i]), float(tokens[i + 1])
            curr_pts = [(cx, cy)]
            i += 2
            cmd = "L"
        elif cmd == "L":
            cx, cy = float(tokens[i]), float(tokens[i + 1])
            curr_pts.append((cx, cy))
            i += 2
        elif cmd == "H":
            cx = float(tokens[i])
            curr_pts.append((cx, cy))
            i += 1
        elif cmd == "V":
            cy = float(tokens[i])
            curr_pts.append((cx, cy))
            i += 1
        elif cmd == "Q":
            qx, qy, x1, y1 = float(tokens[i]), float(tokens[i + 1]), float(tokens[i + 2]), float(tokens[i + 3])
            for k in range(1, steps + 1):
                t = k / steps
                u = 1.0 - t
                curr_pts.append((u*u*cx + 2*u*t*qx + t*t*x1, u*u*cy + 2*u*t*qy + t*t*y1))
            cx, cy = x1, y1
            i += 4
        elif cmd == "C":
            c1x, c1y, c2x, c2y, x1, y1 = (
                float(tokens[i]), float(tokens[i + 1]), float(tokens[i + 2]),
                float(tokens[i + 3]), float(tokens[i + 4]), float(tokens[i + 5]),
            )
            for k in range(1, steps + 1):
                t = k / steps
                u = 1.0 - t
                curr_pts.append((
                    u**3 * cx + 3*u**2*t * c1x + 3*u*t**2 * c2x + t**3 * x1,
                    u**3 * cy + 3*u**2*t * c1y + 3*u*t**2 * c2y + t**3 * y1,
                ))
            cx, cy = x1, y1
            i += 6
        elif cmd == "A":
            rx, ry, rot, large, sweep, x1, y1 = (
                float(tokens[i]), float(tokens[i + 1]), float(tokens[i + 2]),
                int(float(tokens[i + 3])), int(float(tokens[i + 4])),
                float(tokens[i + 5]), float(tokens[i + 6]),
            )
            curr_pts.extend(_arc_to(cx, cy, rx, ry, rot, large, sweep, x1, y1))
            cx, cy = x1, y1
            i += 7
        else:
            i += 1
    if curr_pts:
        subpaths.append(curr_pts)
    return subpaths


def _draw_svg_eye_frame(draw, px, py, s, path_d, eye_rgb, bg, img=None, corner="tl"):
    """Render a 70x70 evenodd SVG eye frame path with 4x supersampled anti-aliasing."""
    W = 7.0 * s
    sc = W / 70.0
    subpaths = _parse_svg_subpaths(path_d)
    if not subpaths:
        return

    def _xform(pts):
        if corner == "tr":
            return [((70.0 - x) * sc, y * sc) for (x, y) in pts]
        elif corner == "bl":
            return [(x * sc, (70.0 - y) * sc) for (x, y) in pts]
        return [(x * sc, y * sc) for (x, y) in pts]

    op_local = _xform(subpaths[0])
    ip_local = _xform(subpaths[1]) if len(subpaths) > 1 else None

    if img is not None:
        scale = 4
        Wi = max(1, int(round(W)))
        mask = Image.new("L", (Wi * scale, Wi * scale), 0)
        mdraw = ImageDraw.Draw(mask)
        mdraw.polygon([(x * scale, y * scale) for (x, y) in op_local], fill=255)
        if ip_local is not None:
            mdraw.polygon([(x * scale, y * scale) for (x, y) in ip_local], fill=0)
        mask_aa = mask.resize((Wi, Wi), Image.Resampling.LANCZOS)
        patch = Image.new("RGBA", (Wi, Wi), eye_rgb + (255,))
        patch.putalpha(mask_aa)
        img.paste(patch, (int(px), int(py)), patch)
    else:
        draw.polygon([(px + x, py + y) for (x, y) in op_local], fill=eye_rgb + (255,))
        if ip_local is not None:
            draw.polygon([(px + x, py + y) for (x, y) in ip_local], fill=bg + (255,))
