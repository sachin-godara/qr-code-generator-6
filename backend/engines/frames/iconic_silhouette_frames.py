"""
Iconic 50 Silhouette QR Frames Engine (7 Categories).

Renders bold 2-tone physical-object silhouette frames scaled proportionally to
max(qr_w, qr_h) / 300.0 with protected quiet zones, contrast-guarded CTA
typography, unique mask clipping, and 100% parity with `pil_svg_recorder.py`.
"""

from __future__ import annotations

import math
from typing import Callable, Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageDraw

from engines.core.utils import hex_to_rgb

ICONIC_50_CATEGORIES: Dict[str, Tuple[str, ...]] = {
    "culinary": (
        "lifted_cloche",
        "iced_drink_straw",
        "takeout_noodle_carton",
        "cinema_popcorn_tub",
        "boba_dome_cup",
        "wine_bottle_label",
        "martini_cocktail_glass",
        "charcuterie_paddle",
    ),
    "travel": (
        "carryon_suitcase",
        "passport_booklet",
        "airplane_window",
        "compass_medallion",
        "rearview_hang_tag",
        "highway_route_shield",
        "resort_sun_umbrella",
    ),
    "fashion": (
        "perfume_flacon",
        "sneaker_drop_box",
        "apparel_hanger_card",
        "watch_case_cushion",
        "apothecary_jar",
        "satin_ribbon_wrap",
        "beauty_compact_mirror",
    ),
    "media": (
        "broadcast_studio_mic",
        "handheld_game_console",
        "rangefinder_camera",
        "cinema_film_strip",
        "over_ear_headphones",
        "video_player_frame",
        "announcement_megaphone",
    ),
    "tech": (
        "open_laptop_screen",
        "smartwatch_bezel",
        "cloud_sync_card",
        "hardware_security_key",
        "developer_terminal",
        "pinned_note_card",
        "architect_desk_lamp",
    ),
    "wellness": (
        "gym_kettlebell",
        "spa_sun_arch",
        "salon_vanity_arch",
        "botanical_planter",
        "insulated_tumbler_flask",
        "luxury_candle_jar",
        "clinic_pulse_card",
    ),
    "editorial": (
        "museum_wall_plinth",
        "classical_gallery_arch",
        "award_trophy_cup",
        "ribbon_tied_invite",
        "hardcover_book",
        "rolled_blueprint",
        "scalloped_ribbon_seal",
    ),
}

ICONIC_50_STYLES = {
    style for group in ICONIC_50_CATEGORIES.values() for style in group
}

# Backward-compatible aliases for replaced duplicate frames
ICONIC_LEGACY_ALIASES: Dict[str, str] = {
    "food_dome": "lifted_cloche",
    "drink_cup": "iced_drink_straw",
    "game_console": "handheld_game_console",
    "video_play_pill": "video_player_frame",
    "laptop_mockup": "open_laptop_screen",
    "magic_mirror": "salon_vanity_arch",
    "award_badge": "scalloped_ribbon_seal",
    "ribbon_banner": "satin_ribbon_wrap",
}

ICONIC_DEFAULT_CTAS: Dict[str, str] = {
    "lifted_cloche": "VIEW MENU",
    "iced_drink_straw": "ORDER DRINK",
    "takeout_noodle_carton": "ORDER NOW",
    "cinema_popcorn_tub": "ORDER SNACKS",
    "boba_dome_cup": "BOBA MENU",
    "wine_bottle_label": "WINE LIST",
    "martini_cocktail_glass": "COCKTAILS",
    "charcuterie_paddle": "CHEF SPECIALS",
    "carryon_suitcase": "TRIP GUIDE",
    "passport_booklet": "TRAVEL INFO",
    "airplane_window": "FLIGHT INFO",
    "compass_medallion": "EXPLORE",
    "rearview_hang_tag": "PARKING PASS",
    "highway_route_shield": "GET DIRECTIONS",
    "resort_sun_umbrella": "POOL MENU",
    "perfume_flacon": "DISCOVER SCENT",
    "sneaker_drop_box": "DROP INFO",
    "apparel_hanger_card": "SIZE GUIDE",
    "watch_case_cushion": "AUTHENTICATE",
    "apothecary_jar": "INGREDIENTS",
    "satin_ribbon_wrap": "UNWRAP GIFT",
    "beauty_compact_mirror": "TRY SHADE",
    "broadcast_studio_mic": "LISTEN NOW",
    "handheld_game_console": "PLAY NOW",
    "rangefinder_camera": "PHOTO GALLERY",
    "cinema_film_strip": "WATCH TRAILER",
    "over_ear_headphones": "PLAY PLAYLIST",
    "video_player_frame": "WATCH NOW",
    "announcement_megaphone": "BIG NEWS",
    "open_laptop_screen": "OPEN WEB APP",
    "smartwatch_bezel": "SYNC WATCH",
    "cloud_sync_card": "CLOUD FILES",
    "hardware_security_key": "CONNECT KEY",
    "developer_terminal": "READ DOCS",
    "pinned_note_card": "PINNED INFO",
    "architect_desk_lamp": "EXPLORE MORE",
    "gym_kettlebell": "WORKOUT PLAN",
    "spa_sun_arch": "BOOK CLASS",
    "salon_vanity_arch": "BOOK NOW",
    "botanical_planter": "CARE TIPS",
    "insulated_tumbler_flask": "SHOP FLASK",
    "luxury_candle_jar": "SCENT NOTES",
    "clinic_pulse_card": "BOOK VISIT",
    "museum_wall_plinth": "AUDIO GUIDE",
    "classical_gallery_arch": "EXHIBITION",
    "award_trophy_cup": "VOTE NOW",
    "ribbon_tied_invite": "YOU ARE INVITED",
    "hardcover_book": "READ CHAPTER",
    "rolled_blueprint": "VIEW PLANS",
    "scalloped_ribbon_seal": "FEATURED",
}

Point = Tuple[float, float]


def resolve_iconic_style(style: Optional[str]) -> str:
    """Resolve raw style name or replaced legacy alias to canonical iconic style."""
    key = (style or "").strip().lower()
    return ICONIC_LEGACY_ALIASES.get(key, key)


def is_iconic_style(style: Optional[str]) -> bool:
    return resolve_iconic_style(style) in ICONIC_50_STYLES


def _luminance(rgb: Tuple[int, int, int]) -> float:
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def _contrast_ratio(rgb_a: Tuple[int, int, int], rgb_b: Tuple[int, int, int]) -> float:
    def _rel(rgb: Tuple[int, int, int]) -> float:
        vals = []
        for c in rgb:
            s = c / 255.0
            vals.append(s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4)
        return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]

    l1, l2 = _rel(rgb_a), _rel(rgb_b)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def _ensure_readable_ink(
    text_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    dark_fallback: Tuple[int, int, int] = (17, 24, 39),
    light_fallback: Tuple[int, int, int] = (255, 255, 255),
) -> Tuple[int, int, int]:
    if _contrast_ratio(text_rgb, bg_rgb) >= 4.5:
        return text_rgb
    return (
        dark_fallback
        if _contrast_ratio(dark_fallback, bg_rgb) >= _contrast_ratio(light_fallback, bg_rgb)
        else light_fallback
    )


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
    """Derive harmonious (frame_ink_rgb, accent_rgb) from user frame_color."""
    chroma = max(fg_rgb) - min(fg_rgb)
    lum = _luminance(fg_rgb)
    if chroma < 18 and lum < 120:
        return fg_rgb, fg_rgb
    if lum > 205:
        return (17, 24, 39), _mix_rgb(fg_rgb, (37, 99, 235), 0.2)
    return (17, 24, 39), fg_rgb


def _sample_quad(p0: Point, p1: Point, p2: Point, steps: int = 12) -> List[Point]:
    pts: List[Point] = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        pts.append((
            mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
            mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
        ))
    return pts


def _sample_cubic(
    p0: Point, p1: Point, p2: Point, p3: Point, steps: int = 16
) -> List[Point]:
    pts: List[Point] = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        pts.append((
            mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0],
            mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1],
        ))
    return pts


def _arc_pts(
    cx: float, cy: float, rx: float, ry: float, deg_start: float, deg_end: float, steps: int = 16
) -> List[Point]:
    pts: List[Point] = []
    for i in range(steps + 1):
        a = math.radians(deg_start + (deg_end - deg_start) * (i / steps))
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    return pts


def _arch_polygon(
    x0: float, y0: float, x1: float, y1: float, arch_h: float, bot_r: float = 0.0, steps: int = 24
) -> List[Point]:
    cx = (x0 + x1) * 0.5
    rx = (x1 - x0) * 0.5
    top_cy = y0 + arch_h
    pts = _arc_pts(cx, top_cy, rx, arch_h, 180.0, 360.0, steps=steps)
    if bot_r > 0:
        r = min(bot_r, rx, (y1 - top_cy) * 0.5)
        pts.extend(_arc_pts(x1 - r, y1 - r, r, r, 0.0, 90.0, steps=6))
        pts.extend(_arc_pts(x0 + r, y1 - r, r, r, 90.0, 180.0, steps=6))
    else:
        pts.extend([(x1, y1), (x0, y1)])
    return pts


def _tapered_vessel_pts(
    top_x0: float, top_x1: float, top_y: float, bot_x0: float, bot_x1: float, bot_y: float, bot_r: float
) -> List[Point]:
    r = min(bot_r, (bot_x1 - bot_x0) * 0.45, (bot_y - top_y) * 0.25)
    pts: List[Point] = [(top_x0, top_y), (top_x1, top_y)]
    if r > 1.0:
        pts.extend(_arc_pts(bot_x1 - r, bot_y - r, r, r, 0.0, 90.0, steps=6))
        pts.extend(_arc_pts(bot_x0 + r, bot_y - r, r, r, 90.0, 180.0, steps=6))
    else:
        pts.extend([(bot_x1, bot_y), (bot_x0, bot_y)])
    return pts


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


def _draw_qr_window(
    out: Image.Image,
    draw: ImageDraw.ImageDraw,
    qr_img: Image.Image,
    qr_x: int,
    qr_y: int,
    mat_pad: int,
    radius: int,
    card_rgb: Tuple[int, int, int],
    outline_rgb: Optional[Tuple[int, int, int]] = None,
    outline_w: int = 0,
) -> None:
    qr_w, qr_h = qr_img.size
    box = [qr_x - mat_pad, qr_y - mat_pad, qr_x + qr_w + mat_pad, qr_y + qr_h + mat_pad]
    draw.rounded_rectangle(
        box,
        radius=radius,
        fill=card_rgb + (255,),
        outline=(outline_rgb + (255,)) if outline_rgb and outline_w > 0 else None,
        width=max(0, outline_w),
    )
    out.paste(qr_img, (qr_x, qr_y), qr_img)


def _draw_cta_pill(
    draw: ImageDraw.ImageDraw,
    box: Tuple[int, int, int, int],
    label: str,
    fit_fn: Callable[[str, int, int], Tuple[object, int, int]],
    target_sz: int,
    bg_rgb: Tuple[int, int, int],
    req_txt_rgb: Tuple[int, int, int],
    radius: int,
    outline_rgb: Optional[Tuple[int, int, int]] = None,
    outline_w: int = 0,
    pad_x: Optional[int] = None,
) -> None:
    x0, y0, x1, y1 = box
    px = pad_x if pad_x is not None else max(4, int(round((y1 - y0) * 0.24)))
    safe_r = max(0, min(radius, (x1 - x0 - 2) // 2, (y1 - y0 - 2) // 2))
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=safe_r,
        fill=bg_rgb + (255,),
        outline=(outline_rgb + (255,)) if outline_rgb and outline_w > 0 else None,
        width=max(0, outline_w),
    )
    if label:
        f_cta, _, _ = fit_fn(label, max(24, (x1 - x0) - px * 2), target_sz)
        ink = _ensure_readable_ink(req_txt_rgb, bg_rgb)
        _draw_centered_text(draw, (x0 + px, y0, x1 - px, y1), label, f_cta, ink + (255,))


def _apply_masked_layer(
    out: Image.Image,
    draw_mask_fn: Callable[[ImageDraw.ImageDraw], None],
    draw_layer_fn: Callable[[ImageDraw.ImageDraw], None],
    base_fill: Tuple[int, int, int, int] = (255, 255, 255, 255),
) -> None:
    w, h = out.size
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    draw_mask_fn(md)
    layer = Image.new("RGBA", (w, h), base_fill)
    ld = ImageDraw.Draw(layer)
    draw_layer_fn(ld)
    layer.putalpha(mask)
    out.alpha_composite(layer)


def _apply_alpha_cutout(
    out: Image.Image,
    cut_fn: Callable[[ImageDraw.ImageDraw], None],
) -> None:
    _, _, _, a = out.split()
    ad = ImageDraw.Draw(a)
    cut_fn(ad)
    out.putalpha(a)


def apply_iconic_frame(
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
    top_text: str = "",
) -> Image.Image:
    """Render one of the 50 Iconic Silhouette frames around qr_img."""
    style = resolve_iconic_style(text_template)
    if style not in ICONIC_50_STYLES:
        return qr_img

    if qr_img.mode != "RGBA":
        qr_img = qr_img.convert("RGBA")

    qr_w, qr_h = qr_img.size
    unit = max(0.35, float(max(qr_w, qr_h)) / 300.0)
    u = lambda val: max(1, int(round(val * unit)))
    uf = lambda val: float(val) * unit

    # Normalize pre-scaled parameters back to unscaled slider units, then scale uniformly by `unit`
    # so proportions stay invariant across resolutions, module quantization, and QR versions.
    safe_sf = max(0.05, float(scale_factor or 1.0))
    raw_text_size = float(text_size) / safe_sf
    raw_padding = float(padding) / safe_sf
    raw_border = float(border_thickness) / safe_sf
    eff_text_size = max(u(24), int(round(raw_text_size * unit)))
    fg_rgb = hex_to_rgb(frame_color) if str(frame_color).startswith("#") else (0, 80, 203)
    txt_rgb = hex_to_rgb(text_color) if str(text_color).startswith("#") else (255, 255, 255)
    ink_rgb, accent_rgb = _resolve_palette(fg_rgb)

    canvas_rgb = (
        hex_to_rgb(bg_color_canvas)
        if str(bg_color_canvas).startswith("#")
        else (255, 255, 255)
    )
    card_rgb = canvas_rgb if _luminance(canvas_rgb) > 220 else (255, 255, 255)

    raw_cta = (text if text is not None else "").strip()
    cta = raw_cta.upper() if raw_cta else ICONIC_DEFAULT_CTAS.get(style, "SCAN ME")
    raw_top = (top_text or "").strip().upper()
    sub_top = "" if raw_top in ("", "SCAN ME") else raw_top

    def fit_font(label: str, max_w: int, target_sz: int) -> Tuple[object, int, int]:
        if get_fitted_font is not None:
            return get_fitted_font(label, max(24, max_w), max(10, target_sz))
        from PIL import ImageFont

        return ImageFont.load_default(), len(label) * 8, 12

    # Guaranteed safe quiet-zone padding around QR inside every window
    mat_pad = max(u(16), int(round(raw_padding * 0.72 * unit)))
    win_w = qr_w + mat_pad * 2
    win_h = qr_h + mat_pad * 2
    stroke_w = max(2, u(4))
    cta_h = max(u(48), int(round(eff_text_size * 1.12)))
    cta_target_sz = int(round(eff_text_size * 0.54))

    # =========================================================================
    # 1. FOOD, CAFÉ & CULINARY SILHOUETTES (8)
    # =========================================================================

    if style == "lifted_cloche":
        dome_w = win_w + u(104)
        new_w = dome_w + u(44)
        cx = new_w // 2
        knob_r = u(15)
        dome_h = u(122)
        knob_cy = u(18) + knob_r
        dome_top = knob_cy + knob_r - u(3)
        dome_bot = dome_top + dome_h
        rim_h = u(16)
        win_y = dome_bot - u(36)
        tray_top = win_y + win_h + u(10)
        tray_h = cta_h + u(22)
        new_h = tray_top + tray_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.ellipse([cx - knob_r, knob_cy - knob_r, cx + knob_r, knob_cy + knob_r], fill=accent_rgb + (255,))
        dx0, dx1 = cx - dome_w // 2, cx + dome_w // 2
        dome_pts = (
            _sample_cubic((dx0, dome_bot), (dx0, dome_top + u(14)), (cx - dome_w * 0.26, dome_top), (cx, dome_top))
            + _sample_cubic((cx, dome_top), (cx + dome_w * 0.26, dome_top), (dx1, dome_top + u(14)), (dx1, dome_bot))
        )
        draw.polygon(dome_pts, fill=ink_rgb + (255,))
        # Soft dome highlight arc
        draw.arc([dx0 + u(44), dome_top + u(20), dx1 - u(44), dome_bot + u(50)], start=198, end=260, fill=(255, 255, 255, 72), width=max(2, u(5)))
        # Dome rim
        draw.rounded_rectangle([dx0 - u(10), dome_bot - rim_h // 2, dx1 + u(10), dome_bot + rim_h // 2], radius=rim_h // 2, fill=accent_rgb + (255,))

        # Crisp white QR window revealed underneath
        qr_x = cx - qr_w // 2
        qr_y = win_y + mat_pad
        _draw_qr_window(out, draw, qr_img, qr_x, qr_y, mat_pad, u(16), card_rgb, ink_rgb, max(2, u(3)))

        # Serving platter base + CTA
        pl_x0, pl_x1 = u(14), new_w - u(14)
        pl_pts = _tapered_vessel_pts(pl_x0 + u(10), pl_x1 - u(10), tray_top, pl_x0 + u(28), pl_x1 - u(28), tray_top + tray_h, u(16))
        draw.polygon(pl_pts, fill=ink_rgb + (255,))
        draw.rounded_rectangle([pl_x0, tray_top - u(6), pl_x1, tray_top + u(8)], radius=u(7), fill=accent_rgb + (255,))
        if cta:
            f_cta, _, _ = fit_font(cta, (pl_x1 - pl_x0) - u(80), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (pl_x0 + u(34), tray_top + u(10), pl_x1 - u(34), tray_top + tray_h), cta, f_cta, ink + (255,))
        return out

    if style == "iced_drink_straw":
        cup_top_w = win_w + u(92)
        cup_bot_w = win_w + u(36)
        new_w = cup_top_w + u(48)
        cx = new_w // 2
        straw_h = u(62)
        rim_y = u(14) + straw_h
        rim_h = u(14)
        win_y = rim_y + rim_h + u(28)
        cup_bot_y = win_y + win_h + u(20) + cta_h + u(22)
        new_h = cup_bot_y + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Bent drinking straw
        straw_pts = [(cx - u(72), u(22)), (cx - u(32), u(36)), (cx - u(14), rim_y + u(32))]
        draw.line(straw_pts, fill=ink_rgb + (255,), width=max(4, u(13)))

        tx0, tx1 = cx - cup_top_w // 2, cx + cup_top_w // 2
        bx0, bx1 = cx - cup_bot_w // 2, cx + cup_bot_w // 2
        cup_pts = _tapered_vessel_pts(tx0, tx1, rim_y + rim_h // 2, bx0, bx1, cup_bot_y, u(20))

        # Clipped wavy liquid fill inside cup (unique mask via putalpha)
        wave_y = rim_y + rim_h + u(20)
        wave_pts = (
            _sample_quad((tx0 - u(10), wave_y), ((tx0 + cx) * 0.5, wave_y - u(18)), (cx, wave_y))
            + _sample_quad((cx, wave_y), ((cx + tx1) * 0.5, wave_y + u(18)), (tx1 + u(10), wave_y))
            + [(tx1 + u(10), cup_bot_y + u(10)), (tx0 - u(10), cup_bot_y + u(10))]
        )
        draw.polygon(cup_pts, fill=card_rgb + (255,))
        _apply_masked_layer(
            out,
            lambda md: md.polygon(cup_pts, fill=255),
            lambda ld: ld.polygon(wave_pts, fill=accent_rgb + (255,)),
            base_fill=card_rgb + (255,),
        )
        draw.polygon(cup_pts, outline=accent_rgb + (255,), width=max(2, u(5)))
        draw.rounded_rectangle([tx0 - u(10), rim_y, tx1 + u(10), rim_y + rim_h], radius=rim_h // 2, fill=accent_rgb + (255,))

        qr_x = cx - qr_w // 2
        qr_y = win_y + mat_pad
        _draw_qr_window(out, draw, qr_img, qr_x, qr_y, mat_pad, u(16), card_rgb)

        if cta:
            cta_y0 = win_y + win_h + u(14)
            f_cta, _, _ = fit_font(cta, cup_bot_w - u(32), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, accent_rgb)
            _draw_centered_text(draw, (bx0 + u(12), cta_y0, bx1 - u(12), cup_bot_y - u(10)), cta, f_cta, ink + (255,))
        return out

    if style == "takeout_noodle_carton":
        top_w = win_w + u(96)
        bot_w = win_w + u(38)
        new_w = top_w + u(44)
        cx = new_w // 2
        handle_h = u(76)
        flap_h = u(30)
        body_y = u(16) + handle_h
        win_y = body_y + u(16)
        cta_y = win_y + win_h + u(18)
        body_bot = cta_y + cta_h + u(20)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Wire bail handle
        draw.arc([cx - u(106), u(16), cx + u(106), body_y + u(54)], start=180, end=360, fill=ink_rgb + (255,), width=max(2, u(6)))
        # Folded top flaps
        tx0, tx1 = cx - top_w // 2, cx + top_w // 2
        bx0, bx1 = cx - bot_w // 2, cx + bot_w // 2
        draw.polygon(
            [(tx0 + u(16), body_y), (tx1 - u(16), body_y), (tx1 - u(36), body_y - flap_h), (tx0 + u(36), body_y - flap_h)],
            fill=accent_rgb + (255,),
            outline=ink_rgb + (255,),
            width=max(2, u(3)),
        )
        draw.polygon(_tapered_vessel_pts(tx0, tx1, body_y, bx0, bx1, body_bot, u(16)), fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(18), cta_y, bx1 - u(18), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))
        return out

    if style == "cinema_popcorn_tub":
        top_w = win_w + u(92)
        bot_w = win_w + u(36)
        new_w = top_w + u(44)
        cx = new_w // 2
        crown_h = u(78)
        body_y = u(16) + crown_h
        win_y = body_y + u(18)
        cta_y = win_y + win_h + u(18)
        body_bot = cta_y + cta_h + u(20)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Popcorn puffs along top rim
        puffs = [
            (cx - u(92), body_y - u(10), u(26)),
            (cx - u(46), body_y - u(28), u(30)),
            (cx, body_y - u(36), u(34)),
            (cx + u(46), body_y - u(26), u(28)),
            (cx + u(92), body_y - u(10), u(24)),
        ]
        for px, py, pr in puffs:
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))

        tx0, tx1 = cx - top_w // 2, cx + top_w // 2
        bx0, bx1 = cx - bot_w // 2, cx + bot_w // 2
        tub_pts = _tapered_vessel_pts(tx0, tx1, body_y, bx0, bx1, body_bot, u(16))
        draw.polygon(tub_pts, fill=accent_rgb + (255,))
        stripe_col = _mix_rgb(accent_rgb, (255, 255, 255), 0.24) + (255,)
        stripe_w = max(u(24), top_w // 9)
        _apply_masked_layer(
            out,
            lambda md: md.polygon(tub_pts, fill=255),
            lambda ld: [
                ld.rectangle([cx - stripe_w * 2 - stripe_w // 2, body_y, cx - stripe_w * 2 + stripe_w // 2, body_bot], fill=stripe_col),
                ld.rectangle([cx - stripe_w // 2, body_y, cx + stripe_w // 2, body_bot], fill=stripe_col),
                ld.rectangle([cx + stripe_w * 2 - stripe_w // 2, body_y, cx + stripe_w * 2 + stripe_w // 2, body_bot], fill=stripe_col),
            ],
            base_fill=accent_rgb + (255,),
        )
        draw.polygon(tub_pts, outline=ink_rgb + (255,), width=max(2, u(4)))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb, ink_rgb, max(2, u(3)))
        _draw_cta_pill(draw, (bx0 + u(16), cta_y, bx1 - u(16), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, u(10))
        return out

    if style == "boba_dome_cup":
        top_w = win_w + u(76)
        bot_w = win_w + u(32)
        new_w = top_w + u(48)
        cx = new_w // 2
        straw_h = u(58)
        dome_h = u(62)
        lid_y = u(16) + straw_h + dome_h
        rim_h = u(16)
        win_y = lid_y + rim_h + u(14)
        cta_y = win_y + win_h + u(18)
        body_bot = cta_y + cta_h + u(26)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Wide boba straw
        sw = u(26)
        draw.rounded_rectangle([cx - sw // 2, u(14), cx + sw // 2, lid_y], radius=u(4), fill=ink_rgb + (255,))
        # Dome lid
        tx0, tx1 = cx - top_w // 2, cx + top_w // 2
        bx0, bx1 = cx - bot_w // 2, cx + bot_w // 2
        dome_tint = _mix_rgb(accent_rgb, (255, 255, 255), 0.72)
        dome_pts = _arch_polygon(tx0 + u(8), lid_y - dome_h, tx1 - u(8), lid_y, dome_h)
        draw.polygon(dome_pts, fill=dome_tint + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        # Cup body + subtle tapioca pearls
        draw.polygon(_tapered_vessel_pts(tx0, tx1, lid_y + rim_h // 2, bx0, bx1, body_bot, u(22)), fill=accent_rgb + (255,))
        pearl_col = _mix_rgb(accent_rgb, ink_rgb, 0.38) + (255,)
        pr = u(9)
        for px in range(bx0 + u(24), bx1 - u(18), u(28)):
            py = body_bot - u(14) - (u(4) if (px // u(28)) % 2 else 0)
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=pearl_col)
        # Collar rim
        draw.rounded_rectangle([tx0 - u(10), lid_y, tx1 + u(10), lid_y + rim_h], radius=rim_h // 2, fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(16), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(20), cta_y, bx1 - u(20), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "wine_bottle_label":
        body_w = win_w + u(56)
        new_w = body_w + u(44)
        cx = new_w // 2
        neck_w = max(u(62), body_w // 4)
        cap_y = u(16)
        cap_h = u(52)
        shoulder_h = u(78)
        body_top = cap_y + cap_h + shoulder_h
        win_y = body_top + u(14)
        cta_y = win_y + win_h + u(14)
        body_bot = cta_y + cta_h + u(20)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx0, bx1 = cx - body_w // 2, cx + body_w // 2
        nx0, nx1 = cx - neck_w // 2, cx + neck_w // 2
        # Foil capsule + lip
        draw.rounded_rectangle([nx0, cap_y, nx1, cap_y + cap_h + u(12)], radius=u(6), fill=accent_rgb + (255,))
        draw.rounded_rectangle([nx0 - u(5), cap_y, nx1 + u(5), cap_y + u(14)], radius=u(4), fill=ink_rgb + (255,))
        # Bottle silhouette
        neck_base = cap_y + cap_h + u(12)
        bottle_pts = (
            [(nx0, neck_base)]
            + _sample_cubic((nx0, neck_base), (nx0, neck_base + u(34)), (bx0, body_top - u(42)), (bx0, body_top))
            + _arc_pts(bx0 + u(20), body_bot - u(20), u(20), u(20), 180.0, 90.0, steps=6)
            + [(bx0 + u(20), body_bot), (bx1 - u(20), body_bot)]
            + _arc_pts(bx1 - u(20), body_bot - u(20), u(20), u(20), 90.0, 0.0, steps=6)
            + _sample_cubic((bx1, body_top), (bx1, body_top - u(42)), (nx1, neck_base + u(34)), (nx1, neck_base))
        )
        draw.polygon(bottle_pts, fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb, accent_rgb, max(1, u(2)))
        if cta:
            f_cta, _, _ = fit_font(cta, body_w - u(32), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (bx0 + u(16), cta_y, bx1 - u(16), body_bot - u(12)), cta, f_cta, ink + (255,))
        return out

    if style == "martini_cocktail_glass":
        bowl_top_w = win_w + u(120)
        bowl_bot_w = win_w + u(54)
        new_w = bowl_top_w + u(48)
        cx = new_w // 2
        skewer_h = u(42)
        bowl_y = u(16) + skewer_h
        win_y = bowl_y + u(16)
        bowl_bot = win_y + win_h + u(44)
        stem_h = u(50)
        foot_y = bowl_bot + stem_h - u(4)
        foot_w = max(win_w + u(16), int(round(bowl_top_w * 0.72)))
        new_h = foot_y + cta_h + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        tx0, tx1 = cx - bowl_top_w // 2, cx + bowl_top_w // 2
        bx0, bx1 = cx - bowl_bot_w // 2, cx + bowl_bot_w // 2
        # Olive garnish + skewer
        draw.line([(tx1 - u(62), u(18)), (tx1 - u(16), bowl_y + u(18))], fill=ink_rgb + (255,), width=max(2, u(4)))
        ol_r = u(12)
        draw.ellipse([tx1 - u(44) - ol_r, u(36) - ol_r, tx1 - u(44) + ol_r, u(36) + ol_r], fill=accent_rgb + (255,))

        # Chalice bowl
        chalice_pts = (
            [(tx0, bowl_y), (tx1, bowl_y), (bx1, bowl_bot - u(26))]
            + _sample_quad((bx1, bowl_bot - u(26)), (bx1 - u(6), bowl_bot), (cx, bowl_bot))
            + _sample_quad((cx, bowl_bot), (bx0 + u(6), bowl_bot), (bx0, bowl_bot - u(26)))
        )
        draw.polygon(chalice_pts, fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)

        # Stem + pill foot CTA
        sw = u(18)
        draw.rectangle([cx - sw // 2, bowl_bot - u(4), cx + sw // 2, foot_y + u(4)], fill=ink_rgb + (255,))
        _draw_cta_pill(draw, (cx - foot_w // 2, foot_y, cx + foot_w // 2, foot_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "charcuterie_paddle":
        board_w = win_w + u(64)
        new_w = board_w + u(40)
        cx = new_w // 2
        handle_h = u(78)
        handle_w = u(72)
        board_y = u(14) + handle_h
        win_y = board_y + u(26)
        cta_y = win_y + win_h + u(20)
        board_bot = cta_y + cta_h + u(24)
        new_h = board_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Paddle handle + hanging hole cutout
        draw.rounded_rectangle([cx - handle_w // 2, u(14), cx + handle_w // 2, board_y + u(18)], radius=handle_w // 2, fill=ink_rgb + (255,))
        bx0, bx1 = cx - board_w // 2, cx + board_w // 2
        draw.rounded_rectangle([bx0, board_y, bx1, board_bot], radius=u(28), fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx0 + u(14), board_y + u(14), bx1 - u(14), board_bot - u(14)], radius=u(20), outline=(255, 255, 255, 52), width=max(1, u(2)))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(34), cta_y, bx1 - u(34), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)

        hole_r = u(11)
        hole_cy = u(14) + u(30)
        _apply_alpha_cutout(out, lambda ad: ad.ellipse([cx - hole_r, hole_cy - hole_r, cx + hole_r, hole_cy + hole_r], fill=0))
        return out

    # =========================================================================
    # 2. TRAVEL, MOBILITY & HOSPITALITY SILHOUETTES (7)
    # =========================================================================

    if style == "carryon_suitcase":
        case_w = win_w + u(64)
        new_w = case_w + u(40)
        cx = new_w // 2
        handle_h = u(66)
        case_y = u(16) + handle_h
        win_y = case_y + u(24)
        cta_y = win_y + win_h + u(20)
        case_bot = cta_y + cta_h + u(22)
        wheel_h = u(24)
        new_h = case_bot + wheel_h + u(12)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        hw = u(104)
        draw.rounded_rectangle([cx - hw // 2, u(22), cx + hw // 2, case_y + u(16)], radius=u(14), outline=ink_rgb + (255,), width=max(3, u(10)))
        draw.rounded_rectangle([cx - hw // 2 + u(10), u(16), cx + hw // 2 - u(10), u(32)], radius=u(8), fill=accent_rgb + (255,))
        # Wheels
        bx0, bx1 = cx - case_w // 2, cx + case_w // 2
        ww = u(32)
        draw.rounded_rectangle([bx0 + u(38), case_bot - u(8), bx0 + u(38) + ww, case_bot + wheel_h], radius=u(8), fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx1 - u(38) - ww, case_bot - u(8), bx1 - u(38), case_bot + wheel_h], radius=u(8), fill=ink_rgb + (255,))
        # Case body + hardshell ribs
        draw.rounded_rectangle([bx0, case_y, bx1, case_bot], radius=u(28), fill=ink_rgb + (255,))
        draw.line([(bx0 + u(18), case_y + u(26)), (bx0 + u(18), case_bot - u(26))], fill=(255, 255, 255, 44), width=max(1, u(2)))
        draw.line([(bx1 - u(18), case_y + u(26)), (bx1 - u(18), case_bot - u(26))], fill=(255, 255, 255, 44), width=max(1, u(2)))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(36), cta_y, bx1 - u(36), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))
        return out

    if style == "passport_booklet":
        book_w = win_w + u(68)
        new_w = book_w + u(36)
        cx = new_w // 2
        book_y = u(16)
        globe_h = u(62)
        win_y = book_y + globe_h + u(18)
        cta_y = win_y + win_h + u(16)
        book_bot = cta_y + cta_h + u(22)
        new_h = book_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx0, bx1 = cx - book_w // 2, cx + book_w // 2
        draw.rounded_rectangle([bx0, book_y, bx1, book_bot], radius=u(26), corners=(False, True, True, False), fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx0, book_y, bx0 + u(16), book_bot], radius=u(8), corners=(True, False, False, True), fill=ink_rgb + (255,))
        draw.line([(bx0 + u(18), book_y), (bx0 + u(18), book_bot)], fill=(255, 255, 255, 58), width=max(1, u(2)))

        # Minimalist passport globe icon
        gr = u(22)
        gy = book_y + u(40)
        draw.ellipse([cx - gr, gy - gr, cx + gr, gy + gr], outline=accent_rgb + (255,), width=max(2, u(3)))
        draw.ellipse([cx - gr // 2, gy - gr, cx + gr // 2, gy + gr], outline=accent_rgb + (255,), width=max(1, u(2)))
        draw.line([(cx - gr, gy), (cx + gr, gy)], fill=accent_rgb + (255,), width=max(1, u(2)))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2 + u(4), win_y + mat_pad, mat_pad, u(10), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, book_w - u(44), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (bx0 + u(22), cta_y, bx1 - u(18), cta_y + cta_h - u(8)), cta, f_cta, ink + (255,))
            draw.rounded_rectangle([cx - u(52), book_bot - u(18), cx + u(52), book_bot - u(13)], radius=u(2), fill=accent_rgb + (255,))
        return out

    if style == "airplane_window":
        outer_w = win_w + u(76)
        new_w = outer_w + u(36)
        cx = new_w // 2
        bezel_pad = u(18)
        shade_h = u(62)
        win_y = u(16) + bezel_pad + shade_h + u(14)
        cta_y = win_y + win_h + u(16)
        inner_bot = cta_y + cta_h + u(24)
        outer_bot = inner_bot + bezel_pad
        new_h = outer_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        ox0, ox1 = cx - outer_w // 2, cx + outer_w // 2
        ix0, ix1 = ox0 + bezel_pad, ox1 - bezel_pad
        iy0, iy1 = u(16) + bezel_pad, inner_bot
        outer_r = min(u(94), outer_w // 3)
        inner_r = max(u(24), outer_r - bezel_pad)

        draw.rounded_rectangle([ox0, u(16), ox1, outer_bot], radius=outer_r, fill=ink_rgb + (255,))
        draw.rounded_rectangle([ix0, iy0, ix1, iy1], radius=inner_r, fill=card_rgb + (255,))

        # Clipped pulled-up window shade
        _apply_masked_layer(
            out,
            lambda md: md.rounded_rectangle([ix0, iy0, ix1, iy1], radius=inner_r, fill=255),
            lambda ld: [
                ld.rectangle([ix0 - u(4), iy0 - u(4), ix1 + u(4), iy0 + shade_h], fill=accent_rgb + (255,)),
                ld.rounded_rectangle([cx - u(28), iy0 + shade_h - u(16), cx + u(28), iy0 + shade_h - u(8)], radius=u(4), fill=(255, 255, 255, 255)),
            ],
            base_fill=card_rgb + (255,),
        )

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (ix0 + u(34), cta_y, ix1 - u(34), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "compass_medallion":
        diag = math.hypot(win_w, win_h)
        inner_r = int(math.ceil(diag * 0.5 + u(28)))
        ring_w = max(u(14), int(round(raw_border * 1.1 * unit)))
        outer_r = inner_r + ring_w
        new_w = outer_r * 2 + u(44)
        cx = new_w // 2
        cy = outer_r + u(20)
        pill_y = cy + outer_r - cta_h // 2 - u(8)
        new_h = pill_y + cta_h + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.ellipse([cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r], fill=ink_rgb + (255,))
        draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=card_rgb + (255,))

        # Cardinal pointer triangles (N, E, W)
        tri = u(16)
        draw.polygon([(cx, cy - outer_r - u(12)), (cx + tri, cy - inner_r + u(10)), (cx - tri, cy - inner_r + u(10))], fill=accent_rgb + (255,))
        draw.polygon([(cx + outer_r + u(12), cy), (cx + inner_r - u(10), cy + tri), (cx + inner_r - u(10), cy - tri)], fill=ink_rgb + (255,))
        draw.polygon([(cx - outer_r - u(12), cy), (cx - inner_r + u(10), cy + tri), (cx - inner_r + u(10), cy - tri)], fill=ink_rgb + (255,))

        # Cardinal letters in clear perimeter zone
        f_card, _, _ = fit_font("N", u(28), u(18))
        _draw_centered_text(draw, (cx - u(16), cy - inner_r + u(12), cx + u(16), cy - win_h // 2 - u(2)), "N", f_card, accent_rgb + (255,))
        _draw_centered_text(draw, (cx - inner_r + u(10), cy - u(16), cx - win_w // 2 - u(4), cy + u(16)), "W", f_card, ink_rgb + (150,))
        _draw_centered_text(draw, (cx + win_w // 2 + u(4), cy - u(16), cx + inner_r - u(10), cy + u(16)), "E", f_card, ink_rgb + (150,))

        out.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)
        pw = max(win_w + u(16), int(round(outer_r * 1.15)))
        _draw_cta_pill(draw, (cx - pw // 2, pill_y, cx + pw // 2, pill_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2, outline_rgb=card_rgb, outline_w=max(2, u(4)))
        return out

    if style == "rearview_hang_tag":
        tag_w = win_w + u(56)
        new_w = tag_w + u(36)
        cx = new_w // 2
        hook_h = u(92)
        tag_y = u(16) + hook_h
        win_y = tag_y + u(26)
        cta_y = win_y + win_h + u(18)
        tag_bot = cta_y + cta_h + u(22)
        new_h = tag_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        tx0, tx1 = cx - tag_w // 2, cx + tag_w // 2
        draw.rounded_rectangle([tx0, tag_y, tx1, tag_bot], radius=u(20), fill=ink_rgb + (255,))
        # Hooked neck cutout
        hook_r = u(46)
        hole_r = u(20)
        hx0, hx1 = cx - hook_r, cx + hook_r
        hook_cy = u(16) + hook_r
        draw.pieslice([hx0, u(16), hx1, u(16) + hook_r * 2], start=180, end=360, fill=ink_rgb + (255,))
        draw.rectangle([hx0, hook_cy, hx1, tag_y + u(8)], fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        _draw_cta_pill(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))

        # Cutout clean mirror hook aperture
        _apply_alpha_cutout(
            out,
            lambda ad: [
                ad.ellipse([cx - hole_r, hook_cy - hole_r, cx + hole_r, hook_cy + hole_r], fill=0),
                ad.rectangle([cx + hole_r - u(2), hook_cy, hx1 + u(2), hook_cy + u(20)], fill=0),
            ],
        )
        return out

    if style == "highway_route_shield":
        shield_w = win_w + u(128)
        new_w = shield_w + u(36)
        cx = new_w // 2
        top_y = u(18)
        crown_h = u(74)
        win_y = top_y + crown_h + u(16)
        cta_y = win_y + win_h + u(16)
        bot_y = cta_y + cta_h + u(70)
        new_h = bot_y + u(16)

        sx0, sx1 = cx - shield_w // 2, cx + shield_w // 2
        sh_y = top_y + u(24)
        mid_y = win_y + win_h + u(8)
        shield_pts = (
            _sample_quad((sx0 + u(10), sh_y), ((sx0 + cx) * 0.5, sh_y + u(16)), (cx, top_y))
            + _sample_quad((cx, top_y), ((cx + sx1) * 0.5, sh_y + u(16)), (sx1 - u(10), sh_y))
            + [(sx1, mid_y)]
            + _sample_cubic((sx1, mid_y), (sx1, mid_y + u(74)), (cx + u(58), bot_y - u(24)), (cx, bot_y))
            + _sample_cubic((cx, bot_y), (cx - u(58), bot_y - u(24)), (sx0, mid_y + u(74)), (sx0, mid_y))
        )

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.polygon(shield_pts, fill=ink_rgb + (255,))
        _apply_masked_layer(
            out,
            lambda md: md.polygon(shield_pts, fill=255),
            lambda ld: ld.rectangle([sx0 - u(10), top_y - u(8), sx1 + u(10), top_y + crown_h], fill=accent_rgb + (255,)),
            base_fill=ink_rgb + (255,),
        )
        draw.polygon(shield_pts, outline=ink_rgb + (255,), width=max(2, u(5)))

        # Crisp route crown rule or optional localized top text (no hardcoded English)
        if sub_top:
            f_top, _, _ = fit_font(sub_top, shield_w - u(80), u(14))
            _draw_centered_text(draw, (sx0 + u(32), top_y + u(24), sx1 - u(32), top_y + crown_h), sub_top, f_top, _ensure_readable_ink((255, 255, 255), accent_rgb) + (255,))
        else:
            draw.rounded_rectangle([cx - u(44), top_y + u(42), cx + u(44), top_y + u(48)], radius=u(3), fill=(255, 255, 255, 210))

        # Protected QR window (widened quiet zones)
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, win_w - u(12), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, f_cta, ink + (255,))
        return out

    if style == "resort_sun_umbrella":
        canopy_w = win_w + u(108)
        card_w = win_w + u(40)
        new_w = canopy_w + u(32)
        cx = new_w // 2
        canopy_h = u(92)
        canopy_y = u(22)
        canopy_bot = canopy_y + canopy_h
        card_y = canopy_bot + u(6)
        win_y = card_y + u(16)
        cta_y = win_y + win_h + u(14)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.rounded_rectangle([cx - u(5), u(12), cx + u(5), card_y + u(12)], radius=u(4), fill=ink_rgb + (255,))
        ux0, ux1 = cx - canopy_w // 2, cx + canopy_w // 2
        seg = canopy_w / 4.0
        scallops = (
            _sample_quad((ux1, canopy_bot), (ux1 - seg * 0.5, canopy_bot - u(14)), (ux1 - seg, canopy_bot))
            + _sample_quad((ux1 - seg, canopy_bot), (cx + seg * 0.5, canopy_bot - u(14)), (cx, canopy_bot))
            + _sample_quad((cx, canopy_bot), (cx - seg * 0.5, canopy_bot - u(14)), (ux0 + seg, canopy_bot))
            + _sample_quad((ux0 + seg, canopy_bot), (ux0 + seg * 0.5, canopy_bot - u(14)), (ux0, canopy_bot))
        )
        canopy_pts = (
            _sample_cubic((ux0, canopy_bot), (ux0 + u(12), canopy_y + u(22)), (cx - canopy_w * 0.28, canopy_y), (cx, canopy_y))
            + _sample_cubic((cx, canopy_y), (cx + canopy_w * 0.28, canopy_y), (ux1 - u(12), canopy_y + u(22)), (ux1, canopy_bot))
            + scallops
        )
        draw.polygon(canopy_pts, fill=accent_rgb + (255,))
        # Center stripe highlight
        stripe_pts = (
            _sample_cubic((ux0 + seg, canopy_bot - u(4)), (ux0 + seg + u(10), canopy_y + u(24)), (cx - u(24), canopy_y + u(2)), (cx, canopy_y))
            + _sample_cubic((cx, canopy_y), (cx + u(24), canopy_y + u(2)), (ux1 - seg - u(10), canopy_y + u(24)), (ux1 - seg, canopy_bot - u(4)))
            + _sample_quad((ux1 - seg, canopy_bot), (cx + seg * 0.5, canopy_bot - u(14)), (cx, canopy_bot))
            + _sample_quad((cx, canopy_bot), (cx - seg * 0.5, canopy_bot - u(14)), (ux0 + seg, canopy_bot))
        )
        draw.polygon(stripe_pts, fill=_mix_rgb(accent_rgb, ink_rgb, 0.24) + (255,))

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(20), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(20), cta_y, cx1 - u(20), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    # =========================================================================
    # 3. RETAIL, FASHION & LUXURY GOODS SILHOUETTES (7)
    # =========================================================================

    if style == "perfume_flacon":
        body_w = win_w + u(68)
        new_w = body_w + u(36)
        cx = new_w // 2
        cap_h = u(50)
        collar_h = u(20)
        body_y = u(16) + cap_h + collar_h
        win_y = body_y + u(26)
        cta_y = win_y + win_h + u(18)
        body_bot = cta_y + cta_h + u(22)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.rounded_rectangle([cx - u(42), u(16), cx + u(42), u(16) + cap_h + u(6)], radius=u(9), fill=ink_rgb + (255,))
        draw.rectangle([cx - u(26), u(16) + cap_h, cx + u(26), body_y + u(4)], fill=accent_rgb + (255,))
        bx0, bx1 = cx - body_w // 2, cx + body_w // 2
        draw.rounded_rectangle([bx0, body_y, bx1, body_bot], radius=u(30), fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx0 + u(11), body_y + u(11), bx1 - u(11), body_bot - u(11)], radius=u(22), outline=(255, 255, 255, 58), width=max(1, u(2)))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb)
        _draw_cta_pill(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(8))
        return out

    if style == "sneaker_drop_box":
        lid_w = win_w + u(98)
        box_w = win_w + u(76)
        new_w = lid_w + u(32)
        cx = new_w // 2
        lid_h = u(60)
        box_y = u(16) + lid_h
        win_y = box_y + u(14)
        cta_y = win_y + win_h + u(18)
        box_bot = cta_y + cta_h + u(20)
        new_h = box_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        lx0, lx1 = cx - lid_w // 2, cx + lid_w // 2
        bx0, bx1 = cx - box_w // 2, cx + box_w // 2
        draw.rounded_rectangle([bx0, box_y - u(6), bx1, box_bot], radius=u(14), corners=(False, False, True, True), fill=ink_rgb + (255,))
        draw.rounded_rectangle([lx0, u(16), lx1, box_y], radius=u(9), fill=accent_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        hr = u(10)
        draw.ellipse([cx - hr, u(16) + lid_h // 2 - hr, cx + hr, u(16) + lid_h // 2 + hr], fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb)
        _draw_cta_pill(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(8))
        return out

    if style == "apparel_hanger_card":
        card_w = win_w + u(52)
        new_w = card_w + u(48)
        cx = new_w // 2
        hook_h = u(88)
        card_y = u(16) + hook_h
        win_y = card_y + u(18)
        cta_y = win_y + win_h + u(16)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Hanger hook + angled shoulders
        hw = max(u(130), card_w // 2 + u(14))
        draw.arc([cx - u(18), u(16), cx + u(18), u(52)], start=165, end=380, fill=ink_rgb + (255,), width=max(3, u(6)))
        draw.line([(cx, u(50)), (cx, u(62))], fill=ink_rgb + (255,), width=max(3, u(6)))
        draw.line([(cx - hw, card_y + u(4)), (cx, u(60)), (cx + hw, card_y + u(4))], fill=ink_rgb + (255,), width=max(3, u(7)))

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(18), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(20), cta_y, cx1 - u(20), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))
        return out

    if style == "watch_case_cushion":
        box_w = win_w + u(92)
        new_w = box_w + u(36)
        cx = new_w // 2
        box_y = u(16)
        win_y = box_y + u(42)
        clasp_y = win_y + win_h + u(20)
        cta_y = clasp_y + u(16)
        box_bot = cta_y + cta_h + u(16)
        new_h = box_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx0, bx1 = cx - box_w // 2, cx + box_w // 2
        draw.rounded_rectangle([bx0, box_y, bx1, box_bot], radius=u(36), fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx0 + u(14), box_y + u(14), bx1 - u(14), clasp_y - u(10)], radius=u(26), outline=(255, 255, 255, 54), width=max(1, u(2)))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(18), card_rgb)
        draw.rounded_rectangle([cx - u(38), clasp_y, cx + u(38), clasp_y + u(10)], radius=u(5), fill=accent_rgb + (255,))
        if cta:
            f_cta, _, _ = fit_font(cta, box_w - u(44), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (bx0 + u(22), cta_y, bx1 - u(22), box_bot - u(10)), cta, f_cta, ink + (255,))
        return out

    if style == "apothecary_jar":
        jar_w = win_w + u(58)
        new_w = jar_w + u(40)
        cx = new_w // 2
        cap_w = max(u(130), int(round(jar_w * 0.6)))
        cap_h = u(46)
        cap_y = u(16)
        shoulder_y = cap_y + cap_h
        win_y = shoulder_y + u(46)
        cta_y = win_y + win_h + u(18)
        jar_bot = cta_y + cta_h + u(22)
        new_h = jar_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Ribbed screw cap
        cx0, cx1 = cx - cap_w // 2, cx + cap_w // 2
        draw.rounded_rectangle([cx0, cap_y, cx1, shoulder_y + u(4)], radius=u(9), fill=accent_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        rib_col = _mix_rgb(accent_rgb, ink_rgb, 0.35) + (255,)
        for rx in range(cx0 + u(22), cx1 - u(16), u(26)):
            draw.line([(rx, cap_y + u(5)), (rx, shoulder_y - u(3))], fill=rib_col, width=max(1, u(2)))

        # Jar silhouette
        jx0, jx1 = cx - jar_w // 2, cx + jar_w // 2
        nx0, nx1 = cx0 + u(12), cx1 - u(12)
        jar_top_y = shoulder_y + u(68)
        jar_pts = (
            [(nx0, shoulder_y)]
            + _sample_cubic((nx0, shoulder_y), (jx0 + u(10), shoulder_y + u(26)), (jx0, jar_top_y - u(28)), (jx0, jar_top_y))
            + _arc_pts(jx0 + u(32), jar_bot - u(32), u(32), u(32), 180.0, 90.0, steps=6)
            + [(jx0 + u(32), jar_bot), (jx1 - u(32), jar_bot)]
            + _arc_pts(jx1 - u(32), jar_bot - u(32), u(32), u(32), 90.0, 0.0, steps=6)
            + _sample_cubic((jx1, jar_top_y), (jx1, jar_top_y - u(28)), (jx1 - u(10), shoulder_y + u(26)), (nx1, shoulder_y))
        )
        draw.polygon(jar_pts, fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(12), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, jar_w - u(44), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (jx0 + u(20), cta_y, jx1 - u(20), jar_bot - u(14)), cta, f_cta, ink + (255,))
        return out

    if style == "satin_ribbon_wrap":
        card_w = win_w + u(42)
        tail_out = u(42)
        new_w = card_w + tail_out * 2 + u(24)
        cx = new_w // 2
        card_y = u(16)
        win_y = card_y + u(20)
        rib_h = cta_h + u(12)
        rib_y = win_y + win_h + u(14)
        card_bot = rib_y + u(36)
        new_h = rib_y + rib_h + u(26)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(18), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(4)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)

        # Left & right notched ribbon tails
        ty0, ty1 = rib_y + u(14), rib_y + u(14) + rib_h
        tx_l = cx0 - tail_out
        tx_r = cx1 + tail_out
        notch = u(18)
        draw.polygon([(tx_l, ty0), (cx0 + u(18), ty0), (cx0 + u(18), ty1), (tx_l, ty1), (tx_l + notch, (ty0 + ty1) * 0.5)], fill=ink_rgb + (255,))
        draw.polygon([(tx_r, ty0), (cx1 - u(18), ty0), (cx1 - u(18), ty1), (tx_r, ty1), (tx_r - notch, (ty0 + ty1) * 0.5)], fill=ink_rgb + (255,))
        # Fold triangles
        fold_col = _mix_rgb(ink_rgb, (0, 0, 0), 0.3) + (255,)
        draw.polygon([(cx0, ty0), (cx0 + u(18), rib_y), (cx0 + u(18), ty0)], fill=fold_col)
        draw.polygon([(cx1, ty0), (cx1 - u(18), rib_y), (cx1 - u(18), ty0)], fill=fold_col)

        _draw_cta_pill(draw, (cx0, rib_y, cx1, rib_y + rib_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))
        return out

    if style == "beauty_compact_mirror":
        base_w = win_w + u(80)
        new_w = base_w + u(36)
        cx = new_w // 2
        lid_h = u(46)
        base_y = u(16) + lid_h
        win_y = base_y + u(24)
        cta_y = win_y + win_h + u(18)
        base_bot = cta_y + cta_h + u(24)
        new_h = base_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        lid_w = int(round(base_w * 0.72))
        lx0, lx1 = cx - lid_w // 2, cx + lid_w // 2
        draw.pieslice([lx0, u(16), lx1, base_y + lid_h], start=180, end=360, fill=accent_rgb + (255,))
        draw.arc([lx0 + u(42), u(30), lx1 - u(42), base_y + u(12)], start=205, end=335, fill=(255, 255, 255, 130), width=max(2, u(3)))

        bx0, bx1 = cx - base_w // 2, cx + base_w // 2
        draw.rounded_rectangle([bx0, base_y, bx1, base_bot], radius=u(48), fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(26), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(54), cta_y, bx1 - u(54), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    # =========================================================================
    # 4. MEDIA, MUSIC, GAMING & CREATOR SILHOUETTES (7)
    # =========================================================================

    if style == "broadcast_studio_mic":
        mic_w = win_w + u(44)
        new_w = mic_w + u(48)
        cx = new_w // 2
        mic_y = u(16)
        grille_h = u(78)
        win_y = mic_y + grille_h + u(14)
        mic_bot = win_y + win_h + u(38)
        stem_h = u(20)
        foot_y = mic_bot + stem_h - u(4)
        new_h = foot_y + cta_h + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        mx0, mx1 = cx - mic_w // 2, cx + mic_w // 2
        draw.rounded_rectangle([mx0, mic_y, mx1, mic_bot], radius=min(u(72), mic_w // 3), fill=ink_rgb + (255,))
        # Grille slots
        gw = max(2, u(5))
        draw.line([(cx - u(48), mic_y + u(30)), (cx + u(48), mic_y + u(30))], fill=accent_rgb + (255,), width=gw)
        draw.line([(cx - u(66), mic_y + u(48)), (cx + u(66), mic_y + u(48))], fill=accent_rgb + (255,), width=gw)
        draw.line([(cx - u(48), mic_y + u(66)), (cx + u(48), mic_y + u(66))], fill=accent_rgb + (255,), width=gw)

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(16), card_rgb)
        sw = u(18)
        draw.rectangle([cx - sw // 2, mic_bot - u(4), cx + sw // 2, foot_y + u(4)], fill=ink_rgb + (255,))
        foot_w = win_w - u(8)
        _draw_cta_pill(draw, (cx - foot_w // 2, foot_y, cx + foot_w // 2, foot_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "handheld_game_console":
        shell_w = win_w + u(92)
        new_w = shell_w + u(32)
        cx = new_w // 2
        shell_y = u(16)
        bez_pad = u(18)
        win_y = shell_y + u(28) + bez_pad
        bez_bot = win_y + win_h + bez_pad
        pill_w = max(u(188), win_w - u(12))
        pill_h = max(u(38), cta_h - u(6))
        ctrl_top = bez_bot + u(14)
        d_cy = ctrl_top + u(22)
        py0 = d_cy + u(32)
        shell_bot = py0 + pill_h + u(20)
        new_h = shell_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sx0, sx1 = cx - shell_w // 2, cx + shell_w // 2
        draw.rounded_rectangle([sx0, shell_y, sx1, shell_bot], radius=u(26), fill=ink_rgb + (255,))
        # Recessed screen bezel
        draw.rounded_rectangle([sx0 + u(24), shell_y + u(24), sx1 - u(24), bez_bot], radius=u(16), fill=(255, 255, 255, 34))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(12), card_rgb)

        # D-pad (left)
        d_cx = sx0 + u(54)
        arm = u(14)
        half = u(6)
        draw.rectangle([d_cx - half, d_cy - arm, d_cx + half, d_cy + arm], fill=(255, 255, 255, 220))
        draw.rectangle([d_cx - arm, d_cy - half, d_cx + arm, d_cy + half], fill=(255, 255, 255, 220))
        # A/B buttons (right)
        br = u(11)
        draw.ellipse([sx1 - u(42) - br, d_cy - u(8) - br, sx1 - u(42) + br, d_cy - u(8) + br], fill=accent_rgb + (255,))
        draw.ellipse([sx1 - u(72) - br, d_cy + u(10) - br, sx1 - u(72) + br, d_cy + u(10) + br], fill=accent_rgb + (210,))

        # Bottom PLAY pill safely below controls
        _draw_cta_pill(draw, (cx - pill_w // 2, py0, cx + pill_w // 2, py0 + pill_h), cta, fit_font, int(round(cta_target_sz * 0.92)), accent_rgb, txt_rgb, pill_h // 2)
        return out

    if style == "rangefinder_camera":
        body_w = win_w + u(104)
        new_w = body_w + u(36)
        cx = new_w // 2
        prism_h = u(32)
        body_y = u(16) + prism_h
        win_y = body_y + u(38)
        cta_y = win_y + win_h + u(18)
        body_bot = cta_y + cta_h + u(22)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        bx0, bx1 = cx - body_w // 2, cx + body_w // 2
        # Shutter button + prism bump
        draw.rounded_rectangle([bx0 + u(42), body_y - u(14), bx0 + u(80), body_y + u(6)], radius=u(6), fill=accent_rgb + (255,))
        draw.polygon([(cx - u(52), body_y + u(4)), (cx - u(34), u(16)), (cx + u(34), u(16)), (cx + u(52), body_y + u(4))], fill=ink_rgb + (255,))
        draw.rounded_rectangle([bx0, body_y, bx1, body_bot], radius=u(30), fill=ink_rgb + (255,))
        fr = u(8)
        draw.ellipse([bx1 - u(42) - fr, body_y + u(28) - fr, bx1 - u(42) + fr, body_y + u(28) + fr], fill=accent_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(18), card_rgb)
        _draw_cta_pill(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "cinema_film_strip":
        strip_w = win_w + u(96)
        new_w = strip_w + u(32)
        cx = new_w // 2
        strip_y = u(16)
        win_y = strip_y + u(28)
        cta_y = win_y + win_h + u(22)
        strip_bot = cta_y + cta_h + u(28)
        new_h = strip_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sx0, sx1 = cx - strip_w // 2, cx + strip_w // 2
        draw.rounded_rectangle([sx0, strip_y, sx1, strip_bot], radius=u(12), fill=ink_rgb + (255,))
        # Left & right sprocket perforations
        sp_w, sp_h = u(18), u(20)
        for sy in range(strip_y + u(18), strip_bot - sp_h - u(10), u(36)):
            draw.rounded_rectangle([sx0 + u(12), sy, sx0 + u(12) + sp_w, sy + sp_h], radius=u(3), fill=card_rgb + (255,))
            draw.rounded_rectangle([sx1 - u(12) - sp_w, sy, sx1 - u(12), sy + sp_h], radius=u(3), fill=card_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb)
        _draw_cta_pill(draw, (cx - win_w // 2, cta_y, cx + win_w // 2, cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(10))
        return out

    if style == "over_ear_headphones":
        card_w = win_w + u(34)
        ear_w = u(34)
        new_w = card_w + ear_w * 2 + u(56)
        cx = new_w // 2
        arch_top = u(22)
        card_y = arch_top + u(68)
        win_y = card_y + u(20)
        cta_y = win_y + win_h + u(16)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(18)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        hx0, hx1 = u(38), new_w - u(38)
        draw.arc([hx0, arch_top, hx1, card_y + u(150)], start=180, end=360, fill=ink_rgb + (255,), width=max(4, u(18)))
        draw.arc([hx0 + u(20), arch_top + u(4), hx1 - u(20), card_y + u(140)], start=232, end=308, fill=accent_rgb + (255,), width=max(2, u(8)))
        # Earcup cushions
        ear_y0 = card_y + u(68)
        ear_h = u(116)
        draw.rounded_rectangle([u(16), ear_y0, u(16) + ear_w, ear_y0 + ear_h], radius=ear_w // 2, fill=accent_rgb + (255,))
        draw.rounded_rectangle([new_w - u(16) - ear_w, ear_y0, new_w - u(16), ear_y0 + ear_h], radius=ear_w // 2, fill=accent_rgb + (255,))

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(22), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(18), cta_y, cx1 - u(18), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "video_player_frame":
        shell_w = win_w + u(56)
        new_w = shell_w + u(36)
        cx = new_w // 2
        shell_y = u(16)
        win_y = shell_y + u(20)
        scrub_y = win_y + win_h + u(22)
        cta_y = scrub_y + u(26)
        shell_bot = cta_y + cta_h + u(24)
        new_h = shell_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sx0, sx1 = cx - shell_w // 2, cx + shell_w // 2
        draw.rounded_rectangle([sx0, shell_y, sx1, shell_bot], radius=u(20), fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(12), card_rgb)

        # Timeline scrubber bar + knob
        bar_x0, bar_x1 = sx0 + u(26), sx1 - u(26)
        bar_h = u(7)
        draw.rounded_rectangle([bar_x0, scrub_y, bar_x1, scrub_y + bar_h], radius=bar_h // 2, fill=(255, 255, 255, 58))
        prog_x = bar_x0 + int(round((bar_x1 - bar_x0) * 0.44))
        draw.rounded_rectangle([bar_x0, scrub_y, prog_x, scrub_y + bar_h], radius=bar_h // 2, fill=accent_rgb + (255,))
        kr = u(8)
        kcy = scrub_y + bar_h // 2
        draw.ellipse([prog_x - kr, kcy - kr, prog_x + kr, kcy + kr], fill=(255, 255, 255, 255))

        _draw_cta_pill(draw, (sx0 + u(46), cta_y, sx1 - u(46), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "announcement_megaphone":
        card_w = win_w + u(80)
        new_w = card_w + u(36)
        cx = new_w // 2
        badge_r = u(28)
        card_y = u(16) + badge_r
        win_y = card_y + u(46)
        cta_y = win_y + win_h + u(18)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(22), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(26), cta_y, cx1 - u(26), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, u(12))

        # Floating top megaphone badge
        by = card_y
        draw.ellipse([cx - badge_r, by - badge_r, cx + badge_r, by + badge_r], fill=accent_rgb + (255,), outline=card_rgb + (255,), width=max(2, u(4)))
        mega_ink = _ensure_readable_ink((255, 255, 255), accent_rgb) + (255,)
        draw.polygon([(cx - u(15), by - u(4)), (cx - u(6), by - u(4)), (cx + u(9), by - u(13)), (cx + u(9), by + u(13)), (cx - u(6), by + u(4)), (cx - u(15), by + u(4))], fill=mega_ink)
        draw.line([(cx + u(13), by - u(6)), (cx + u(19), by - u(9))], fill=mega_ink, width=max(1, u(2)))
        draw.line([(cx + u(14), by), (cx + u(20), by)], fill=mega_ink, width=max(1, u(2)))
        draw.line([(cx + u(13), by + u(6)), (cx + u(19), by + u(9))], fill=mega_ink, width=max(1, u(2)))
        return out

    # =========================================================================
    # 5. TECH, SAAS & MODERN OFFICE SILHOUETTES (7)
    # =========================================================================

    if style == "open_laptop_screen":
        lid_w = win_w + u(56)
        deck_w = lid_w + u(76)
        new_w = deck_w + u(28)
        cx = new_w // 2
        lid_y = u(16)
        win_y = lid_y + u(26)
        lid_bot = win_y + win_h + u(18)
        deck_h = cta_h + u(34)
        deck_bot = lid_bot + deck_h
        new_h = deck_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        lx0, lx1 = cx - lid_w // 2, cx + lid_w // 2
        dx0, dx1 = cx - deck_w // 2, cx + deck_w // 2
        draw.rounded_rectangle([lx0, lid_y, lx1, lid_bot + u(6)], radius=u(18), fill=ink_rgb + (255,))
        draw.ellipse([cx - u(3), lid_y + u(9), cx + u(3), lid_y + u(15)], fill=accent_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb)

        # Tapered aluminum keyboard deck
        draw.polygon(_tapered_vessel_pts(dx0 + u(14), dx1 - u(14), lid_bot, dx0, dx1, deck_bot, u(12)), fill=ink_rgb + (255,))
        draw.rounded_rectangle([cx - u(34), lid_bot, cx + u(34), lid_bot + u(8)], radius=u(4), fill=(255, 255, 255, 64))
        cta_y = lid_bot + u(18)
        _draw_cta_pill(draw, (lx0 + u(26), cta_y, lx1 - u(26), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "smartwatch_bezel":
        case_w = win_w + u(56)
        crown_w = u(20)
        new_w = case_w + crown_w * 2 + u(36)
        cx = new_w // 2
        strap_h = u(50)
        case_y = u(16) + strap_h
        win_y = case_y + u(22)
        cta_y = win_y + win_h + u(14)
        case_bot = cta_y + cta_h + u(16)
        new_h = case_bot + strap_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sw_top, sw_bot = u(104), u(126)
        draw.polygon([(cx - sw_bot // 2, case_y + u(10)), (cx - sw_top // 2, u(16)), (cx + sw_top // 2, u(16)), (cx + sw_bot // 2, case_y + u(10))], fill=accent_rgb + (255,))
        draw.polygon([(cx - sw_bot // 2, case_bot - u(10)), (cx - sw_top // 2, case_bot + strap_h), (cx + sw_top // 2, case_bot + strap_h), (cx + sw_bot // 2, case_bot - u(10))], fill=accent_rgb + (255,))

        cx0, cx1 = cx - case_w // 2, cx + case_w // 2
        draw.rounded_rectangle([cx1 - u(6), case_y + u(68), cx1 + u(14), case_y + u(118)], radius=u(7), fill=accent_rgb + (255,))
        draw.rounded_rectangle([cx1 - u(6), case_y + u(136), cx1 + u(10), case_y + u(170)], radius=u(5), fill=ink_rgb + (255,))

        draw.rounded_rectangle([cx0, case_y, cx1, case_bot], radius=u(52), fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(28), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, case_w - u(64), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (cx0 + u(32), cta_y, cx1 - u(32), case_bot - u(10)), cta, f_cta, ink + (255,))
        return out

    if style == "cloud_sync_card":
        card_w = win_w + u(56)
        new_w = card_w + u(40)
        cx = new_w // 2
        cloud_h = u(76)
        card_y = u(16) + cloud_h
        win_y = card_y + u(18)
        cta_y = win_y + win_h + u(16)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Geometric cloud crown
        draw.ellipse([cx - u(94), card_y - u(62), cx - u(24), card_y + u(8)], fill=accent_rgb + (255,))
        draw.ellipse([cx - u(46), u(14), cx + u(48), u(108)], fill=accent_rgb + (255,))
        draw.ellipse([cx + u(20), card_y - u(68), cx + u(94), card_y + u(6)], fill=accent_rgb + (255,))
        draw.rectangle([cx - u(62), card_y - u(32), cx + u(62), card_y + u(14)], fill=accent_rgb + (255,))

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(22), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(24), cta_y, cx1 - u(24), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "hardware_security_key":
        body_w = win_w + u(44)
        new_w = body_w + u(40)
        cx = new_w // 2
        usb_h = u(44)
        body_y = u(16) + usb_h
        win_y = body_y + u(28)
        cta_y = win_y + win_h + u(12)
        hole_cy = cta_y + cta_h + u(22)
        body_bot = hole_cy + u(30)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        uw = u(94)
        draw.rounded_rectangle([cx - uw // 2, u(16), cx + uw // 2, body_y + u(8)], radius=u(6), fill=accent_rgb + (255,))
        draw.rounded_rectangle([cx - u(28), u(26), cx - u(12), u(40)], radius=u(2), fill=(255, 255, 255, 190))
        draw.rounded_rectangle([cx + u(12), u(26), cx + u(28), u(40)], radius=u(2), fill=(255, 255, 255, 190))

        bx0, bx1 = cx - body_w // 2, cx + body_w // 2
        draw.rounded_rectangle([bx0, body_y, bx1, body_bot], radius=u(28), fill=ink_rgb + (255,))
        lr = u(5)
        draw.ellipse([cx - lr, body_y + u(14) - lr, cx + lr, body_y + u(14) + lr], fill=accent_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, body_w - u(32), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (bx0 + u(16), cta_y, bx1 - u(16), cta_y + cta_h), cta, f_cta, ink + (255,))

        kr = u(15)
        _apply_alpha_cutout(out, lambda ad: ad.ellipse([cx - kr, hole_cy - kr, cx + kr, hole_cy + kr], fill=0))
        return out

    if style == "developer_terminal":
        shell_w = win_w + u(76)
        new_w = shell_w + u(36)
        cx = new_w // 2
        shell_y = u(16)
        bar_h = u(48)
        win_y = shell_y + bar_h + u(16)
        cta_y = win_y + win_h + u(18)
        shell_bot = cta_y + cta_h + u(22)
        new_h = shell_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sx0, sx1 = cx - shell_w // 2, cx + shell_w // 2
        draw.rounded_rectangle([sx0, shell_y, sx1, shell_bot], radius=u(16), fill=ink_rgb + (255,))
        draw.line([(sx0, shell_y + bar_h), (sx1, shell_y + bar_h)], fill=(255, 255, 255, 42), width=max(1, u(2)))
        # Geometric >_ prompt glyph
        py = shell_y + bar_h // 2
        draw.line([(sx0 + u(20), py - u(7)), (sx0 + u(29), py), (sx0 + u(20), py + u(7))], fill=accent_rgb + (255,), width=max(2, u(3)))
        draw.line([(sx0 + u(33), py + u(7)), (sx0 + u(43), py + u(7))], fill=accent_rgb + (255,), width=max(2, u(3)))
        if sub_top:
            f_top, _, _ = fit_font(sub_top, shell_w - u(80), u(14))
            _draw_centered_text(draw, (sx0 + u(54), shell_y, sx1 - u(20), shell_y + bar_h), sub_top, f_top, (255, 255, 255, 210))
        else:
            # Minimal window dots on right
            for i, alpha in enumerate((200, 140, 90)):
                dx = sx1 - u(24) - i * u(16)
                draw.ellipse([dx - u(4), py - u(4), dx + u(4), py + u(4)], fill=(255, 255, 255, alpha))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(12), card_rgb)
        _draw_cta_pill(draw, (sx0 + u(26), cta_y, sx1 - u(26), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(8))
        return out

    if style == "pinned_note_card":
        card_w = win_w + u(58)
        new_w = card_w + u(44)
        cx = new_w // 2 - u(4)
        pin_r = u(22)
        card_y = u(16) + pin_r
        win_y = card_y + u(34)
        cta_y = win_y + win_h + u(16)
        card_bot = cta_y + cta_h + u(24)
        new_h = card_bot + u(24)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0 + u(8), card_y + u(8), cx1 + u(8), card_bot + u(8)], radius=u(16), fill=ink_rgb + (38,))
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(16), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(26), cta_y, cx1 - u(26), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, u(10))

        draw.ellipse([cx - pin_r, card_y - pin_r, cx + pin_r, card_y + pin_r], fill=accent_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        hr = u(6)
        draw.ellipse([cx - u(7) - hr, card_y - u(7) - hr, cx - u(7) + hr, card_y - u(7) + hr], fill=(255, 255, 255, 160))
        return out

    if style == "architect_desk_lamp":
        card_w = win_w + u(46)
        new_w = card_w + u(64)
        cx = new_w // 2
        cord_h = u(24)
        shade_h = u(50)
        shade_y = u(12) + cord_h
        shade_bot = shade_y + shade_h
        card_y = shade_bot + u(22)
        win_y = card_y + u(16)
        cta_y = win_y + win_h + u(14)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.rectangle([cx - u(3), u(10), cx + u(3), shade_y + u(6)], fill=ink_rgb + (255,))
        shade_w = u(116)
        draw.polygon(_arch_polygon(cx - shade_w // 2, shade_y, cx + shade_w // 2, shade_bot, shade_h), fill=ink_rgb + (255,))
        # Soft spotlight cone glow
        draw.polygon([(cx - shade_w // 2 + u(6), shade_bot), (cx + shade_w // 2 - u(6), shade_bot), (new_w - u(18), card_y + u(108)), (u(18), card_y + u(108))], fill=accent_rgb + (32,))

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(20), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(20), cta_y, cx1 - u(20), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    # =========================================================================
    # 6. WELLNESS, FITNESS, BEAUTY & LIFESTYLE SILHOUETTES (7)
    # =========================================================================

    if style == "gym_kettlebell":
        bell_w = win_w + u(76)
        new_w = bell_w + u(36)
        cx = new_w // 2
        handle_h = u(76)
        bell_y = u(18) + handle_h
        win_y = bell_y + u(22)
        cta_y = win_y + win_h + u(18)
        bell_bot = cta_y + cta_h + u(22)
        new_h = bell_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        hw = u(150)
        draw.rounded_rectangle([cx - hw // 2, u(18), cx + hw // 2, bell_y + u(24)], radius=u(44), outline=ink_rgb + (255,), width=max(4, u(20)))
        bx0, bx1 = cx - bell_w // 2, cx + bell_w // 2
        draw.rounded_rectangle([bx0, bell_y, bx1, bell_bot], radius=u(64), fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(18), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(46), cta_y, bx1 - u(46), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "spa_sun_arch":
        arch_w = win_w + u(72)
        new_w = arch_w + u(36)
        cx = new_w // 2
        arch_y = u(16)
        arch_h = u(142)
        sun_r = u(36)
        horizon_y = arch_y + u(68)
        win_y = horizon_y + u(20)
        cta_y = win_y + win_h + u(16)
        arch_bot = cta_y + cta_h + u(24)
        new_h = arch_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        ax0, ax1 = cx - arch_w // 2, cx + arch_w // 2
        draw.polygon(_arch_polygon(ax0, arch_y, ax1, arch_bot, arch_h, bot_r=u(20)), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.pieslice([cx - sun_r, horizon_y - sun_r, cx + sun_r, horizon_y + sun_r], start=180, end=360, fill=accent_rgb + (255,))
        draw.line([(cx - u(66), horizon_y), (cx + u(66), horizon_y)], fill=ink_rgb + (255,), width=max(1, u(2)))

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (ax0 + u(28), cta_y, ax1 - u(28), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "salon_vanity_arch":
        arch_w = win_w + u(76)
        new_w = arch_w + u(36)
        cx = new_w // 2
        arch_y = u(16)
        arch_h = u(138)
        bezel = u(16)
        win_y = arch_y + u(76)
        glass_bot = win_y + win_h + u(14)
        cta_y = glass_bot + u(12)
        arch_bot = cta_y + cta_h + u(16)
        new_h = arch_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        ax0, ax1 = cx - arch_w // 2, cx + arch_w // 2
        draw.polygon(_arch_polygon(ax0, arch_y, ax1, arch_bot, arch_h, bot_r=u(18)), fill=ink_rgb + (255,))
        draw.polygon(_arch_polygon(ax0 + bezel, arch_y + bezel, ax1 - bezel, glass_bot, arch_h - bezel), fill=card_rgb + (255,))
        # 4-point vanity sparkle glint
        sy = arch_y + u(46)
        draw.polygon([(cx, sy - u(16)), (cx + u(4), sy - u(4)), (cx + u(16), sy), (cx + u(4), sy + u(4)), (cx, sy + u(16)), (cx - u(4), sy + u(4)), (cx - u(16), sy), (cx - u(4), sy - u(4))], fill=accent_rgb + (255,))

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        if cta:
            f_cta, _, _ = fit_font(cta, arch_w - u(48), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (ax0 + u(24), cta_y, ax1 - u(24), arch_bot - u(10)), cta, f_cta, ink + (255,))
        return out

    if style == "botanical_planter":
        pot_top_w = win_w + u(92)
        pot_bot_w = win_w + u(38)
        new_w = pot_top_w + u(44)
        cx = new_w // 2
        leaf_h = u(72)
        rim_y = u(16) + leaf_h
        rim_h = u(22)
        win_y = rim_y + rim_h + u(10)
        cta_y = win_y + win_h + u(18)
        pot_bot = cta_y + cta_h + u(20)
        new_h = pot_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Botanical leaves above rim
        draw.polygon(_sample_cubic((cx, rim_y + u(6)), (cx - u(16), rim_y - u(36)), (cx - u(60), rim_y - u(62)), (cx - u(84), rim_y - u(46))) + _sample_cubic((cx - u(84), rim_y - u(46)), (cx - u(72), rim_y - u(18)), (cx - u(38), rim_y + u(4)), (cx, rim_y + u(6))), fill=accent_rgb + (255,))
        draw.polygon(_sample_cubic((cx, rim_y + u(6)), (cx + u(16), rim_y - u(36)), (cx + u(60), rim_y - u(62)), (cx + u(84), rim_y - u(46))) + _sample_cubic((cx + u(84), rim_y - u(46)), (cx + u(72), rim_y - u(18)), (cx + u(38), rim_y + u(4)), (cx, rim_y + u(6))), fill=_mix_rgb(accent_rgb, (255, 255, 255), 0.18) + (255,))
        draw.polygon(_sample_cubic((cx, rim_y + u(6)), (cx - u(18), rim_y - u(38)), (cx - u(14), u(16)), (cx, u(14))) + _sample_cubic((cx, u(14)), (cx + u(14), u(16)), (cx + u(18), rim_y - u(38)), (cx, rim_y + u(6))), fill=ink_rgb + (255,))

        tx0, tx1 = cx - pot_top_w // 2, cx + pot_top_w // 2
        bx0, bx1 = cx - pot_bot_w // 2, cx + pot_bot_w // 2
        draw.polygon(_tapered_vessel_pts(tx0, tx1, rim_y + rim_h // 2, bx0, bx1, pot_bot, u(18)), fill=ink_rgb + (255,))
        draw.rounded_rectangle([tx0 - u(10), rim_y, tx1 + u(10), rim_y + rim_h], radius=u(10), fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        _draw_cta_pill(draw, (bx0 + u(16), cta_y, bx1 - u(16), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "insulated_tumbler_flask":
        body_w = win_w + u(56)
        new_w = body_w + u(44)
        cx = new_w // 2
        loop_h = u(34)
        cap_h = u(32)
        shoulder_h = u(34)
        body_y = u(16) + loop_h + cap_h + shoulder_h
        win_y = body_y + u(10)
        cta_y = win_y + win_h + u(16)
        body_bot = cta_y + cta_h + u(22)
        new_h = body_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cap_w = u(96)
        draw.rounded_rectangle([cx - u(30), u(16), cx + u(30), u(16) + loop_h + u(14)], radius=u(16), outline=ink_rgb + (255,), width=max(2, u(8)))
        cap_y = u(16) + loop_h
        draw.rounded_rectangle([cx - cap_w // 2, cap_y, cx + cap_w // 2, cap_y + cap_h + u(6)], radius=u(8), fill=accent_rgb + (255,))

        bx0, bx1 = cx - body_w // 2, cx + body_w // 2
        sh_pts = (
            [(cx - cap_w // 2, cap_y + cap_h), (cx + cap_w // 2, cap_y + cap_h), (bx1, body_y + u(12))]
            + _arc_pts(bx1 - u(24), body_bot - u(24), u(24), u(24), 0.0, 90.0, steps=6)
            + _arc_pts(bx0 + u(24), body_bot - u(24), u(24), u(24), 90.0, 180.0, steps=6)
            + [(bx0, body_y + u(12))]
        )
        draw.polygon(sh_pts, fill=ink_rgb + (255,))

        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)
        if cta:
            f_cta, _, _ = fit_font(cta, body_w - u(32), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (bx0 + u(16), cta_y, bx1 - u(16), body_bot - u(12)), cta, f_cta, ink + (255,))
        return out

    if style == "luxury_candle_jar":
        jar_w = win_w + u(56)
        new_w = jar_w + u(40)
        cx = new_w // 2
        flame_h = u(72)
        jar_y = u(16) + flame_h
        win_y = jar_y + u(20)
        cta_y = win_y + win_h + u(16)
        jar_bot = cta_y + cta_h + u(22)
        new_h = jar_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Wick + flame
        draw.rectangle([cx - u(3), jar_y - u(22), cx + u(3), jar_y + u(4)], fill=ink_rgb + (255,))
        flame_top = u(16)
        flame_bot = jar_y - u(16)
        draw.polygon(_sample_cubic((cx, flame_top), (cx + u(20), flame_top + u(22)), (cx + u(22), flame_bot - u(10)), (cx, flame_bot)) + _sample_cubic((cx, flame_bot), (cx - u(22), flame_bot - u(10)), (cx - u(20), flame_top + u(22)), (cx, flame_top)), fill=accent_rgb + (255,))
        draw.polygon(_sample_cubic((cx, flame_top + u(26)), (cx + u(8), flame_top + u(36)), (cx + u(8), flame_bot - u(8)), (cx, flame_bot - u(3))) + _sample_cubic((cx, flame_bot - u(3)), (cx - u(8), flame_bot - u(8)), (cx - u(8), flame_top + u(36)), (cx, flame_top + u(26))), fill=(255, 255, 255, 255))

        jx0, jx1 = cx - jar_w // 2, cx + jar_w // 2
        draw.rounded_rectangle([jx0, jar_y, jx1, jar_bot], radius=u(22), fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(10), card_rgb)
        _draw_cta_pill(draw, (jx0 + u(26), cta_y, jx1 - u(26), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    if style == "clinic_pulse_card":
        card_w = win_w + u(64)
        new_w = card_w + u(36)
        cx = new_w // 2
        card_y = u(16)
        bar_h = u(58)
        win_y = card_y + bar_h + u(16)
        cta_y = win_y + win_h + u(16)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cx0, cx1 = cx - card_w // 2, cx + card_w // 2
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(20), fill=card_rgb + (255,))
        draw.rounded_rectangle([cx0, card_y, cx1, card_y + bar_h], radius=u(20), corners=(True, True, False, False), fill=ink_rgb + (255,))
        draw.rounded_rectangle([cx0, card_y, cx1, card_bot], radius=u(20), outline=ink_rgb + (255,), width=max(2, u(3)))

        # Crisp ECG waveform
        ey = card_y + bar_h // 2 + u(2)
        ecg = [(cx0 + u(26), ey), (cx - u(44), ey), (cx - u(30), ey - u(16)), (cx - u(14), ey + u(16)), (cx + u(2), ey - u(22)), (cx + u(16), ey + u(8)), (cx + u(28), ey), (cx1 - u(26), ey)]
        draw.line(ecg, fill=accent_rgb + (255,), width=max(2, u(4)))

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (cx0 + u(28), cta_y, cx1 - u(28), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, cta_h // 2)
        return out

    # =========================================================================
    # 7. ARCHITECTURE, ART & EDITORIAL PREMIUM SILHOUETTES (7)
    # =========================================================================

    if style == "museum_wall_plinth":
        frame_w = win_w + u(76)
        new_w = frame_w + u(40)
        cx = new_w // 2
        frame_y = u(16)
        molding = u(20)
        win_y = frame_y + molding + u(14)
        frame_bot = win_y + win_h + u(14) + molding
        placard_y = frame_bot + u(22)
        placard_h = cta_h + u(26)
        new_h = placard_y + placard_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        fx0, fx1 = cx - frame_w // 2, cx + frame_w // 2
        draw.rounded_rectangle([fx0, frame_y, fx1, frame_bot], radius=u(4), fill=ink_rgb + (255,))
        draw.rectangle([fx0 + molding, frame_y + molding, fx1 - molding, frame_bot - molding], fill=card_rgb + (255,))
        draw.rectangle([fx0 + molding + u(14), frame_y + molding + u(14), fx1 - molding - u(14), frame_bot - molding - u(14)], outline=ink_rgb + (64,), width=max(1, u(2)))
        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)

        # Gallery wall placard mounted below
        px0, px1 = fx0 + u(26), fx1 - u(26)
        draw.rounded_rectangle([px0, placard_y, px1, placard_y + placard_h], radius=u(4), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.rectangle([px0, placard_y, px0 + u(9), placard_y + placard_h], fill=accent_rgb + (255,))
        if sub_top:
            f_sub, _, _ = fit_font(sub_top, (px1 - px0) - u(32), u(12))
            _draw_centered_text(draw, (px0 + u(18), placard_y + u(6), px1 - u(14), placard_y + u(24)), sub_top, f_sub, accent_rgb + (255,))
            cta_box = (px0 + u(18), placard_y + u(24), px1 - u(14), placard_y + placard_h - u(4))
        else:
            draw.rounded_rectangle([px0 + u(22), placard_y + u(12), px0 + u(74), placard_y + u(16)], radius=u(2), fill=accent_rgb + (255,))
            cta_box = (px0 + u(18), placard_y + u(18), px1 - u(14), placard_y + placard_h - u(6))
        if cta:
            f_cta, _, _ = fit_font(cta, (px1 - px0) - u(36), cta_target_sz)
            _draw_centered_text(draw, cta_box, cta, f_cta, ink_rgb + (255,))
        return out

    if style == "classical_gallery_arch":
        arch_w = win_w + u(68)
        plinth_w = arch_w + u(38)
        new_w = plinth_w + u(32)
        cx = new_w // 2
        arch_y = u(16)
        arch_h = u(140)
        win_y = arch_y + u(92)
        plinth_y = win_y + win_h + u(14)
        plinth_h = cta_h + u(22)
        new_h = plinth_y + plinth_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        ax0, ax1 = cx - arch_w // 2, cx + arch_w // 2
        px0, px1 = cx - plinth_w // 2, cx + plinth_w // 2
        draw.polygon(_arch_polygon(ax0, arch_y, ax1, plinth_y + u(4), arch_h), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.arc([ax0 + u(18), arch_y + u(18), ax1 - u(18), arch_y + u(18) + (arch_h - u(18)) * 2], start=180, end=360, fill=accent_rgb + (255,), width=max(2, u(3)))
        draw.polygon([(cx - u(9), arch_y), (cx + u(9), arch_y), (cx + u(5), arch_y + u(26)), (cx - u(5), arch_y + u(26))], fill=accent_rgb + (255,))

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        draw.rounded_rectangle([px0, plinth_y, px1, plinth_y + plinth_h], radius=u(8), fill=ink_rgb + (255,))
        if cta:
            f_cta, _, _ = fit_font(cta, plinth_w - u(44), cta_target_sz)
            ink = _ensure_readable_ink(txt_rgb, ink_rgb)
            _draw_centered_text(draw, (px0 + u(22), plinth_y, px1 - u(22), plinth_y + plinth_h), cta, f_cta, ink + (255,))
        return out

    if style == "award_trophy_cup":
        cup_w = win_w + u(44)
        handle_span = u(46)
        new_w = cup_w + handle_span * 2 + u(36)
        cx = new_w // 2
        cup_y = u(16)
        win_y = cup_y + u(18)
        cup_bot = win_y + win_h + u(54)
        stem_h = u(34)
        base_y = cup_bot + stem_h - u(4)
        base_h = cta_h + u(20)
        new_h = base_y + base_h + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        cx0, cx1 = cx - cup_w // 2, cx + cup_w // 2
        # Trophy handles
        draw.rounded_rectangle([cx0 - handle_span, cup_y + u(48), cx0 + u(18), cup_y + u(156)], radius=u(26), outline=accent_rgb + (255,), width=max(3, u(10)))
        draw.rounded_rectangle([cx1 - u(18), cup_y + u(48), cx1 + handle_span, cup_y + u(156)], radius=u(26), outline=accent_rgb + (255,), width=max(3, u(10)))

        cup_pts = (
            [(cx0, cup_y), (cx1, cup_y), (cx1, cup_bot - u(52))]
            + _sample_cubic((cx1, cup_bot - u(52)), (cx1, cup_bot - u(14)), (cx + u(56), cup_bot), (cx, cup_bot))
            + _sample_cubic((cx, cup_bot), (cx - u(56), cup_bot), (cx0, cup_bot - u(14)), (cx0, cup_bot - u(52)))
        )
        draw.polygon(cup_pts, fill=ink_rgb + (255,))
        _draw_qr_window(out, draw, qr_img, cx - qr_w // 2, win_y + mat_pad, mat_pad, u(14), card_rgb)

        # Stem + podium base CTA
        draw.rectangle([cx - u(16), cup_bot - u(4), cx + u(16), base_y + u(4)], fill=accent_rgb + (255,))
        bw = win_w + u(16)
        _draw_cta_pill(draw, (cx - bw // 2, base_y, cx + bw // 2, base_y + base_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, u(12))
        return out

    if style == "ribbon_tied_invite":
        rib_left = u(56)
        card_w = rib_left + win_w + u(38)
        new_w = card_w + u(36)
        cx = new_w // 2
        card_x0, card_x1 = cx - card_w // 2, cx + card_w // 2
        card_y = u(16)
        win_y = card_y + u(32)
        cta_y = win_y + win_h + u(18)
        card_bot = cta_y + cta_h + u(22)
        new_h = card_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        draw.rounded_rectangle([card_x0, card_y, card_x1, card_bot], radius=u(14), fill=card_rgb + (255,))
        rib_x = card_x0 + u(26)
        rib_w = u(26)
        draw.rectangle([rib_x, card_y, rib_x + rib_w, card_bot], fill=accent_rgb + (255,))
        draw.rounded_rectangle([card_x0, card_y, card_x1, card_bot], radius=u(14), outline=ink_rgb + (255,), width=max(2, u(3)))

        # Wax seal medallion on ribbon
        scx = rib_x + rib_w // 2
        scy = win_y + win_h // 2
        sr = u(22)
        draw.ellipse([scx - sr, scy - sr, scx + sr, scy + sr], fill=ink_rgb + (255,), outline=card_rgb + (255,), width=max(2, u(3)))
        draw.polygon([(scx, scy - u(10)), (scx + u(3), scy - u(3)), (scx + u(10), scy), (scx + u(3), scy + u(3)), (scx, scy + u(10)), (scx - u(3), scy + u(3)), (scx - u(10), scy), (scx - u(3), scy - u(3))], fill=accent_rgb + (255,))

        qr_x = rib_x + rib_w + u(18) + mat_pad
        out.paste(qr_img, (qr_x, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (rib_x + rib_w + u(18), cta_y, card_x1 - u(18), cta_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, u(8))
        return out

    if style == "hardcover_book":
        spine_pad = u(28)
        book_w = spine_pad + win_w + u(42)
        new_w = book_w + u(40)
        cx = new_w // 2
        bx0, bx1 = cx - book_w // 2, cx + book_w // 2
        book_y = u(16)
        win_y = book_y + u(34)
        cta_y = win_y + win_h + u(18)
        cover_bot = cta_y + cta_h + u(20)
        pages_h = u(30)
        pages_bot = cover_bot + pages_h
        rib_drop = u(26)
        new_h = pages_bot + rib_drop + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        # Peeking bookmark ribbon
        rx0 = bx1 - u(88)
        rx1 = rx0 + u(32)
        draw.polygon([(rx0, pages_bot - u(4)), (rx1, pages_bot - u(4)), (rx1, pages_bot + rib_drop), ((rx0 + rx1) * 0.5, pages_bot + rib_drop - u(14)), (rx0, pages_bot + rib_drop)], fill=accent_rgb + (255,))

        # Front cover & spine
        draw.rounded_rectangle([bx0, book_y, bx1, pages_bot], radius=u(16), fill=ink_rgb + (255,))
        # Curved white page edges at bottom
        pages_r = max(2, pages_h // 2 - u(2))
        draw.rounded_rectangle([bx0, cover_bot, bx1 - u(8), pages_bot], radius=pages_r, corners=(True, False, False, True), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.line([(bx0 + u(22), cover_bot + pages_h // 2), (bx1 - u(16), cover_bot + pages_h // 2)], fill=ink_rgb + (70,), width=max(1, u(2)))
        draw.line([(bx0 + spine_pad, book_y), (bx0 + spine_pad, cover_bot)], fill=(255, 255, 255, 62), width=max(1, u(2)))

        qr_x = bx0 + spine_pad + u(12) + mat_pad
        _draw_qr_window(out, draw, qr_img, qr_x, win_y + mat_pad, mat_pad, u(10), card_rgb)
        _draw_cta_pill(draw, (bx0 + spine_pad + u(12), cta_y, bx1 - u(20), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(8))
        return out

    if style == "rolled_blueprint":
        sheet_w = win_w + u(56)
        roll_w = sheet_w + u(36)
        new_w = roll_w + u(32)
        cx = new_w // 2
        roll_h = u(54)
        roll_y = u(16)
        win_y = roll_y + roll_h + u(18)
        cta_y = win_y + win_h + u(16)
        sheet_bot = cta_y + cta_h + u(22)
        new_h = sheet_bot + u(16)

        out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
        draw = ImageDraw.Draw(out)

        sx0, sx1 = cx - sheet_w // 2, cx + sheet_w // 2
        rx0, rx1 = cx - roll_w // 2, cx + roll_w // 2
        draw.rounded_rectangle([sx0, roll_y + roll_h // 2, sx1, sheet_bot], radius=u(14), corners=(False, False, True, True), fill=card_rgb + (255,), outline=ink_rgb + (255,), width=max(2, u(3)))
        draw.rounded_rectangle([rx0, roll_y, rx1, roll_y + roll_h], radius=roll_h // 2, fill=ink_rgb + (255,))

        rcy = roll_y + roll_h // 2
        rcx = rx0 + roll_h // 2
        draw.ellipse([rcx - u(14), rcy - u(14), rcx + u(14), rcy + u(14)], fill=accent_rgb + (255,))
        draw.ellipse([rcx - u(5), rcy - u(5), rcx + u(5), rcy + u(5)], fill=card_rgb + (255,))
        if sub_top:
            f_sub, _, _ = fit_font(sub_top, roll_w - u(80), u(13))
            _draw_centered_text(draw, (rx0 + roll_h + u(6), roll_y, rx1 - u(16), roll_y + roll_h), sub_top, f_sub, (255, 255, 255, 225))
        else:
            # Subtle blueprint scale tick marks on roller
            for tx in range(rx0 + roll_h + u(16), rx1 - u(20), u(22)):
                draw.line([(tx, roll_y + roll_h - u(10)), (tx, roll_y + roll_h - u(4))], fill=(255, 255, 255, 110), width=max(1, u(2)))

        out.paste(qr_img, (cx - qr_w // 2, win_y + mat_pad), qr_img)
        _draw_cta_pill(draw, (sx0 + u(22), cta_y, sx1 - u(22), cta_y + cta_h), cta, fit_font, cta_target_sz, accent_rgb, txt_rgb, u(8))
        return out

    # 50. scalloped_ribbon_seal
    diag = math.hypot(win_w, win_h)
    inner_r = int(math.ceil(diag * 0.5 + u(22)))
    outer_r = inner_r + u(28)
    scallop_in = inner_r + u(12)
    new_w = outer_r * 2 + u(40)
    cx = new_w // 2
    cy = outer_r + u(16)
    pill_y = cy + outer_r - cta_h // 2 - u(10)
    tail_bot = max(cy + outer_r + u(86), pill_y + cta_h + u(46))
    new_h = max(tail_bot, pill_y + cta_h) + u(16)

    out = Image.new("RGBA", (new_w, new_h), (255, 255, 255, 0))
    draw = ImageDraw.Draw(out)

    # Twin notched award ribbon tails
    draw.polygon([(cx - u(78), cy + outer_r * 0.62), (cx - u(22), cy + outer_r * 0.62), (cx - u(38), tail_bot), (cx - u(66), tail_bot - u(22)), (cx - u(96), tail_bot)], fill=accent_rgb + (255,))
    draw.polygon([(cx + u(22), cy + outer_r * 0.62), (cx + u(78), cy + outer_r * 0.62), (cx + u(96), tail_bot), (cx + u(66), tail_bot - u(22)), (cx + u(38), tail_bot)], fill=accent_rgb + (255,))

    # 16-point scalloped starburst seal
    pts: List[Point] = []
    for i in range(32):
        a = (i * math.pi) / 16.0 - math.pi * 0.5
        r = outer_r if i % 2 == 0 else scallop_in
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    draw.polygon(pts, fill=ink_rgb + (255,))
    draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=card_rgb + (255,))
    out.paste(qr_img, (cx - qr_w // 2, cy - qr_h // 2), qr_img)

    pw = max(win_w + u(12), int(round(outer_r * 1.16)))
    _draw_cta_pill(draw, (cx - pw // 2, pill_y, cx + pw // 2, pill_y + cta_h), cta, fit_font, cta_target_sz, ink_rgb, txt_rgb, cta_h // 2, outline_rgb=card_rgb, outline_w=max(2, u(4)))
    return out
