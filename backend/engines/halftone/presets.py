"""Procedural halftone artwork preset generators (aligned 1:1 with client Canvas 2D)."""

from __future__ import annotations

import math
from typing import Tuple
from PIL import Image, ImageDraw

HALFTONE_PRESETS = (
    "none",
    "wifi_waves",
    "map_pin",
    "prism_orbit",
    "heart_pulse",
    "star_burst",
    "play_crimson",
    "vinyl_groove",
    "botanical_mist",
)


def _draw_wifi_waves(size: int) -> Image.Image:
    # Warm bright ivory-cream backdrop matching Prism/Starburst clarity so gold arcs pop cleanly
    img = Image.new("RGBA", (size, size), (255, 251, 235, 255))
    draw = ImageDraw.Draw(img)

    # Subtle soft warm halo behind arcs
    cx, cy = size * 0.5, size * 0.76
    halo_r = size * 0.58
    draw.ellipse([cx - halo_r, cy - halo_r, cx + halo_r, cy + halo_r], fill=(254, 243, 199, 255))

    arc_colors = [
        (180, 83, 9, 255),    # rich copper-gold inner arc
        (217, 119, 6, 255),   # vivid amber mid arc
        (245, 158, 11, 255),  # bright gold outer arc
    ]
    radii = [size * 0.25, size * 0.43, size * 0.61]
    stroke_w = max(4, int(round(size * 0.105)))

    for radius, color in zip(radii, arc_colors):
        bbox = [cx - radius, cy - radius, cx + radius, cy + radius]
        draw.arc(bbox, start=224, end=316, fill=color, width=stroke_w)

    # Bold center Wi-Fi dot
    dot_r = max(4, size * 0.088)
    draw.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill=(180, 83, 9, 255))
    return img


def _draw_map_pin(size: int) -> Image.Image:
    # Ultra-clean modern Apple/Google Maps pastel canvas
    img = Image.new("RGBA", (size, size), (241, 245, 249, 255))
    draw = ImageDraw.Draw(img)

    # Soft muted park & water zones (low saturation so red pin dominates)
    draw.rectangle([0, 0, size * 0.42, size * 0.44], fill=(220, 252, 231, 255))          # soft mint park
    draw.rectangle([size * 0.56, size * 0.54, size, size], fill=(219, 234, 254, 255))    # pale river bay

    # Crisp white map avenues
    road_w = max(4, int(round(size * 0.09)))
    draw.line([(0, size * 0.54), (size, size * 0.40)], fill=(255, 255, 255, 255), width=road_w)
    draw.line([(size * 0.46, 0), (size * 0.56, size)], fill=(255, 255, 255, 255), width=road_w)

    # Bold focal coral-red location pin with deep crimson inner dot (high contrast silhouette)
    cx, cy = size * 0.5, size * 0.39
    head_r = size * 0.26
    tip_y = size * 0.85
    pin_red = (239, 68, 68, 255)
    pin_core = (153, 27, 27, 255)

    angle_offset = 0.42
    left_x = cx - head_r * math.cos(angle_offset)
    left_y = cy + head_r * math.sin(angle_offset)
    right_x = cx + head_r * math.cos(angle_offset)
    right_y = cy + head_r * math.sin(angle_offset)
    draw.polygon([(left_x, left_y), (right_x, right_y), (cx, tip_y)], fill=pin_red)
    draw.ellipse([cx - head_r, cy - head_r, cx + head_r, cy + head_r], fill=pin_red)

    inner_r = head_r * 0.44
    draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=pin_core)
    return img


def _draw_prism_orbit(size: int) -> Image.Image:
    ss = max(512, size * 2)
    img = Image.new("RGBA", (ss, ss), (255, 255, 255, 255))
    ring_layer = Image.new("RGBA", (ss, ss), (255, 255, 255, 255))
    r_draw = ImageDraw.Draw(ring_layer)

    cx, cy = ss * 0.5, ss * 0.5
    outer_r = ss * 0.345
    ring_w = max(8, ss * 0.145)
    bbox = [cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r]

    # Four balanced prism arcs with open upper-right cutout (Red top, Yellow left, Green bottom, Blue right)
    r_draw.pieslice(bbox, start=216, end=318, fill=(234, 67, 53, 255))
    r_draw.pieslice(bbox, start=142, end=216, fill=(251, 188, 5, 255))
    r_draw.pieslice(bbox, start=40, end=142, fill=(52, 168, 83, 255))
    r_draw.pieslice(bbox, start=0, end=40, fill=(66, 133, 244, 255))

    # Cut inner hole to create bold prism ring
    inner_r = max(4, outer_r - ring_w)
    r_draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=(255, 255, 255, 255))

    # Integrated horizontal blue crossbar clipped cleanly to outer_r
    bar_h = max(4, ring_w * 0.88)
    r_draw.rounded_rectangle(
        [cx - outer_r * 0.02, cy - bar_h * 0.5, cx + outer_r * 1.05, cy + bar_h * 0.5],
        radius=max(2, int(round(bar_h * 0.14))),
        fill=(66, 133, 244, 255),
    )

    clip_mask = Image.new("L", (ss, ss), 0)
    m_draw = ImageDraw.Draw(clip_mask)
    m_draw.ellipse(bbox, fill=255)
    img.paste(ring_layer, (0, 0), clip_mask)

    if ss != size:
        img = img.resize((size, size), Image.Resampling.LANCZOS)
    return img


def _draw_heart_pulse(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (255, 241, 242, 255))
    draw = ImageDraw.Draw(img)

    # Outer soft rose halo
    cx, cy = size * 0.5, size * 0.52
    for scale, color in [
        (0.42, (254, 205, 211, 255)),
        (0.34, (251, 113, 133, 255)),
        (0.25, (225, 29, 72, 255)),
    ]:
        pts = []
        for i in range(72):
            t = (i / 72.0) * 2.0 * math.pi
            hx = 16.0 * (math.sin(t) ** 3)
            hy = -(13.0 * math.cos(t) - 5.0 * math.cos(2 * t) - 2.0 * math.cos(3 * t) - math.cos(4 * t))
            px = cx + (hx / 17.0) * size * scale
            py = cy + (hy / 17.0) * size * scale
            pts.append((px, py))
        draw.polygon(pts, fill=color)
    return img


def _draw_star_burst(size: int) -> Image.Image:
    # Warm luminous ivory backdrop so golden sunrays & star pop cleanly
    img = Image.new("RGBA", (size, size), (255, 251, 235, 255))
    draw = ImageDraw.Draw(img)
    cx, cy = size * 0.5, size * 0.52

    # Soft golden sunrays
    num_rays = 12
    ray_r = size * 0.78
    for i in range(num_rays):
        a1 = (i * 2 * math.pi) / num_rays
        a2 = a1 + (math.pi / num_rays) * 0.5
        p1 = (cx + ray_r * math.cos(a1), cy + ray_r * math.sin(a1))
        p2 = (cx + ray_r * math.cos(a2), cy + ray_r * math.sin(a2))
        draw.polygon([(cx, cy), p1, p2], fill=(254, 243, 199, 255))

    # Bold outer amber star + warm bright gold core star
    for scale, color in [
        (0.42, (245, 158, 11, 255)),
        (0.28, (251, 191, 36, 255)),
    ]:
        outer_r = size * scale
        inner_r = size * scale * 0.44
        pts = []
        for i in range(10):
            angle = -math.pi / 2 + i * (math.pi / 5)
            r = outer_r if i % 2 == 0 else inner_r
            pts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
        draw.polygon(pts, fill=color)
    return img


def _draw_play_crimson(size: int) -> Image.Image:
    # Clean bright silver-white canvas with soft blush corners & bold crimson play tablet
    img = Image.new("RGBA", (size, size), (248, 250, 252, 255))
    draw = ImageDraw.Draw(img)

    # Diagonal soft rose cinema ribbon
    draw.polygon(
        [(0, size * 0.18), (size * 0.82, size), (size, size), (size, size * 0.82), (size * 0.18, 0), (0, 0)],
        fill=(254, 226, 226, 255),
    )

    # Large bold crimson rounded play frame
    cx, cy = size * 0.5, size * 0.5
    bw, bh = size * 0.68, size * 0.50
    draw.rounded_rectangle(
        [cx - bw * 0.5, cy - bh * 0.5, cx + bw * 0.5, cy + bh * 0.5],
        radius=max(4, int(round(size * 0.11))),
        fill=(225, 29, 72, 255),
    )
    tri_r = size * 0.17
    draw.polygon(
        [(cx - tri_r * 0.52, cy - tri_r * 0.85), (cx - tri_r * 0.52, cy + tri_r * 0.85), (cx + tri_r * 0.98, cy)],
        fill=(255, 255, 255, 255),
    )
    return img


def _draw_vinyl_groove(size: int) -> Image.Image:
    # Cool slate-mint vinyl platter with concentric grooves and emerald studio label
    img = Image.new("RGBA", (size, size), (236, 253, 245, 255))
    draw = ImageDraw.Draw(img)
    cx, cy = size * 0.5, size * 0.5
    for frac, col in (
        (0.46, (209, 250, 229, 255)),
        (0.39, (167, 243, 208, 255)),
        (0.32, (30, 41, 59, 255)),
        (0.28, (51, 65, 85, 255)),
        (0.23, (30, 41, 59, 255)),
        (0.16, (16, 185, 129, 255)),
        (0.06, (248, 250, 252, 255)),
    ):
        r = size * frac
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    return img


def _draw_botanical_mist(size: int) -> Image.Image:
    # Soft warm ivory & sage eucalyptus arch with botanical leaf silhouette
    img = Image.new("RGBA", (size, size), (247, 254, 249, 255))
    draw = ImageDraw.Draw(img)
    cx, cy = size * 0.5, size * 0.52
    arch_w, arch_h = size * 0.68, size * 0.72
    draw.rounded_rectangle(
        [cx - arch_w * 0.5, cy - arch_h * 0.48, cx + arch_w * 0.5, cy + arch_h * 0.52],
        radius=int(round(arch_w * 0.5)),
        fill=(220, 252, 231, 255),
    )
    # Minimalist stylized twin leaves
    draw.pieslice([cx - size * 0.24, cy - size * 0.22, cx + size * 0.06, cy + size * 0.14], start=190, end=370, fill=(22, 163, 74, 255))
    draw.pieslice([cx - size * 0.04, cy - size * 0.10, cx + size * 0.24, cy + size * 0.22], start=10, end=190, fill=(21, 128, 61, 255))
    draw.line([(cx, cy - size * 0.16), (cx, cy + size * 0.26)], fill=(20, 83, 45, 255), width=max(3, int(round(size * 0.025))))
    return img


_PRESET_BUILDERS = {
    "wifi_waves": _draw_wifi_waves,
    "map_pin": _draw_map_pin,
    "prism_orbit": _draw_prism_orbit,
    "heart_pulse": _draw_heart_pulse,
    "star_burst": _draw_star_burst,
    "play_crimson": _draw_play_crimson,
    "vinyl_groove": _draw_vinyl_groove,
    "botanical_mist": _draw_botanical_mist,
}


def render_halftone_preset(preset: str, size: int) -> Image.Image:
    """Renders a procedural RGBA artwork surface of dimensions (size, size) for a named preset."""
    key = str(preset or "none").strip().lower()
    builder = _PRESET_BUILDERS.get(key)
    if builder is None:
        return Image.new("RGBA", (size, size), (255, 255, 255, 255))
    # Render at minimum 256px for crisp geometry then downsample to target size cleanly
    render_dim = max(256, size)
    art = builder(render_dim)
    if art.size != (size, size):
        art = art.resize((size, size), Image.Resampling.LANCZOS)
    return art
