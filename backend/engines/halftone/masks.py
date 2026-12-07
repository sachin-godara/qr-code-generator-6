"""Preset Logo SVG and Monogram/Initials Halftone Artwork Mask Generators."""

from __future__ import annotations

from typing import Any, Optional, Tuple
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engines.core.utils import hex_to_rgb
from engines.frames.text_frames import resolve_font_path
from engines.logo.processor import PRESET_LOGO_BRAND_COLORS, generate_preset_logo

VALID_MASK_STYLES = (
    "soft_card",
    "bold_badge",
    "clean_glyph",
    "contour_echo",
    "sticker_pop",
    "silhouette_glow",
    "etched_aura",
)

SILHOUETTE_MASK_STYLES = (
    "contour_echo",
    "sticker_pop",
    "silhouette_glow",
    "etched_aura",
)


def _parse_rgb(color: Any, fallback: Tuple[int, int, int] = (99, 102, 241)) -> Tuple[int, int, int]:
    if isinstance(color, (tuple, list)) and len(color) >= 3:
        return (int(color[0]), int(color[1]), int(color[2]))
    clean = str(color or "").strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(c * 2 for c in clean)
    if len(clean) != 6:
        return fallback
    try:
        return hex_to_rgb("#" + clean)
    except Exception:
        return fallback


def _rel_lum(rgb: Tuple[int, int, int]) -> float:
    def _lin(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    return 0.2126 * _lin(rgb[0]) + 0.7152 * _lin(rgb[1]) + 0.0722 * _lin(rgb[2])


def _blend_rgb(c1: Tuple[int, int, int], c2: Tuple[int, int, int], t: float) -> Tuple[int, int, int]:
    t = max(0.0, min(1.0, float(t)))
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * t)),
        int(round(c1[1] + (c2[1] - c1[1]) * t)),
        int(round(c1[2] + (c2[2] - c1[2]) * t)),
    )


def resolve_halftone_mask_palette(
    mask_type: str,
    logo_name: str = "",
    style: str = "soft_card",
    color_mode: str = "brand",
    custom_color: str = "#6366f1",
    dots_color: str = "#000000",
    back_color: str = "#ffffff",
    mask_scale: float = 1.0,
) -> dict[str, Any]:
    """Computes aligned foreground and radial backdrop palette for logo and monogram masks."""
    m_mode = str(color_mode or "brand").lower()
    m_style = str(style or "soft_card").lower()
    if m_style not in VALID_MASK_STYLES:
        m_style = "soft_card"

    key_lower = str(logo_name or "").strip().lower()
    if m_mode == "match_dots":
        accent_rgb = _parse_rgb(dots_color, (24, 24, 27))
    elif m_mode == "custom":
        accent_rgb = _parse_rgb(custom_color, (99, 102, 241))
    else:
        if mask_type == "logo" and key_lower in PRESET_LOGO_BRAND_COLORS:
            accent_rgb = _parse_rgb(PRESET_LOGO_BRAND_COLORS[key_lower], (99, 102, 241))
        else:
            accent_rgb = _parse_rgb(custom_color, (99, 102, 241))

    is_amazon = mask_type == "logo" and key_lower == "amazon"
    is_snapchat = mask_type == "logo" and key_lower == "snapchat"

    back_rgb = _parse_rgb(back_color, (255, 255, 255))
    base_light = back_rgb if _rel_lum(back_rgb) > 0.65 else (255, 255, 255)

    if m_style == "bold_badge":
        center_rgb = _blend_rgb(accent_rgb, base_light, 0.72)
        edge_rgb = base_light
        if _rel_lum(accent_rgb) > 0.68 and not is_snapchat:
            fg_rgb = _blend_rgb(accent_rgb, (24, 24, 27), 0.48)
        elif is_amazon and m_mode == "brand":
            fg_rgb = (17, 24, 39)
        else:
            fg_rgb = _blend_rgb(accent_rgb, (0, 0, 0), 0.14)
        glyph_ratio = 0.62
    elif m_style == "clean_glyph":
        center_rgb = base_light
        edge_rgb = base_light
        if _rel_lum(accent_rgb) > 0.78 and not is_snapchat:
            fg_rgb = _blend_rgb(accent_rgb, (30, 41, 59), 0.45)
        elif is_amazon and m_mode == "brand":
            fg_rgb = (17, 24, 39)
        else:
            fg_rgb = accent_rgb
        glyph_ratio = 0.68
    elif m_style in SILHOUETTE_MASK_STYLES:
        center_rgb = _blend_rgb(accent_rgb, base_light, 0.70)
        edge_rgb = base_light
        if _rel_lum(accent_rgb) > 0.72 and not is_snapchat:
            fg_rgb = _blend_rgb(accent_rgb, (24, 24, 27), 0.48)
        elif is_amazon and m_mode == "brand":
            fg_rgb = (17, 24, 39)
        else:
            fg_rgb = _blend_rgb(accent_rgb, (15, 23, 42), 0.08)
        glyph_ratio = {
            "sticker_pop": 0.56,
            "silhouette_glow": 0.58,
            "etched_aura": 0.55,
        }.get(m_style, 0.54)
    else:
        # soft_card (default): ultra-subtle watercolor center mist fading 100% into white before finder eyes
        if is_snapchat and m_mode == "brand":
            center_rgb = (254, 249, 195)
            edge_rgb = base_light
            fg_rgb = accent_rgb
        else:
            center_rgb = _blend_rgb(accent_rgb, base_light, 0.85)
            edge_rgb = base_light
            if _rel_lum(accent_rgb) > 0.78:
                fg_rgb = _blend_rgb(accent_rgb, (30, 41, 59), 0.45)
            elif is_amazon and m_mode == "brand":
                fg_rgb = (17, 24, 39)
            else:
                fg_rgb = accent_rgb
        glyph_ratio = 0.62

    secondary_rgb = (255, 153, 0) if (is_amazon and m_mode == "brand") else fg_rgb
    scale_val = max(0.40, min(1.40, float(mask_scale if mask_scale is not None else 1.0)))
    scaled_ratio = max(0.24, min(0.84, glyph_ratio * scale_val))

    return {
        "style": m_style,
        "accent_rgb": accent_rgb,
        "fg_rgb": fg_rgb,
        "secondary_rgb": secondary_rgb,
        "center_rgb": center_rgb,
        "edge_rgb": edge_rgb,
        "base_light": base_light,
        "ring_rgba": None,
        "glyph_ratio": scaled_ratio,
        "mask_scale": scale_val,
    }


def _render_silhouette_backdrop_from_alpha(
    alpha_arr: np.ndarray,
    palette: dict[str, Any],
    brand_instagram: bool = False,
) -> Image.Image:
    """Renders silhouette-reactive backdrops (contour_echo, sticker_pop, silhouette_glow, etched_aura)."""
    h, w = alpha_arr.shape[:2]
    s = max(32, max(h, w))
    m_style = palette["style"]
    base_light = palette["base_light"]
    accent = palette["accent_rgb"]

    # Outside foreground = 255, foreground glyph = 0 so cv2.distanceTransform measures outward distance
    outside_u8 = np.where(alpha_arr >= 48, 0, 255).astype(np.uint8)
    dist_norm = cv2.distanceTransform(outside_u8, cv2.DIST_L2, 5).astype(np.float32) / float(s)

    base_arr = np.array(base_light, dtype=np.float32).reshape(1, 1, 3)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    if brand_instagram:
        gt = np.clip((xx / max(1, w - 1) + yy / max(1, h - 1)) * 0.5, 0.0, 1.0)
        c0 = np.array([131, 58, 180], dtype=np.float32).reshape(1, 1, 3)
        c1 = np.array([225, 48, 108], dtype=np.float32).reshape(1, 1, 3)
        c2 = np.array([245, 96, 64], dtype=np.float32).reshape(1, 1, 3)
        t_lo = np.clip(gt * 2.0, 0.0, 1.0)[..., None]
        t_hi = np.clip((gt - 0.5) * 2.0, 0.0, 1.0)[..., None]
        accent_map = np.where(gt[..., None] <= 0.5, c0 * (1.0 - t_lo) + c1 * t_lo, c1 * (1.0 - t_hi) + c2 * t_hi)
    else:
        accent_map = np.broadcast_to(
            np.array(accent, dtype=np.float32).reshape(1, 1, 3),
            (h, w, 3),
        )

    half = (s - 1) * 0.5
    rad_norm = np.sqrt((xx - half) ** 2 + (yy - half) ** 2) / float(s)
    safe_mask = np.clip((0.44 - rad_norm) / 0.06, 0.0, 1.0)[..., None]
    edge_aa = max(0.0035, 1.5 / float(s))

    if m_style == "sticker_pop":
        dx = max(2, int(round(w * 0.038)))
        dy = max(2, int(round(h * 0.044)))
        shifted_alpha = np.zeros((h, w), dtype=np.uint8)
        shifted_alpha[dy:, dx:] = alpha_arr[: h - dy, : w - dx]
        outside_shift = np.where(shifted_alpha >= 48, 0, 255).astype(np.uint8)
        dist_shift = cv2.distanceTransform(outside_shift, cv2.DIST_L2, 5).astype(np.float32) / float(s)

        shadow_mask = np.clip((0.028 - dist_shift) / edge_aa, 0.0, 1.0)[..., None] * safe_mask
        skirt_mask = np.clip((0.032 - dist_norm) / edge_aa, 0.0, 1.0)[..., None] * safe_mask
        rim_band = (
            np.clip((dist_norm - 0.026) / edge_aa, 0.0, 1.0)
            * np.clip((0.034 - dist_norm) / edge_aa, 0.0, 1.0)
        )[..., None] * safe_mask

        ambient_col = accent_map * 0.04 + base_arr * 0.96
        shadow_col = accent_map * 0.36 + base_arr * 0.64
        rim_col = accent_map * 0.45 + base_arr * 0.55

        out = base_arr * (1.0 - 0.50 * safe_mask) + ambient_col * (0.50 * safe_mask)
        out = out * (1.0 - shadow_mask) + shadow_col * shadow_mask
        out = out * (1.0 - skirt_mask) + base_arr * skirt_mask
        out = out * (1.0 - rim_band) + rim_col * rim_band
    elif m_style == "silhouette_glow":
        w_inner = np.exp(-((dist_norm / 0.036) ** 2)) * 0.52
        w_outer = np.exp(-((dist_norm / 0.115) ** 2)) * 0.24
        glow_w = np.clip(w_inner + w_outer, 0.0, 0.72)[..., None] * safe_mask
        glow_col = accent_map * 0.62 + base_arr * 0.38
        out = base_arr * (1.0 - glow_w) + glow_col * glow_w
    elif m_style == "etched_aura":
        moat = np.clip((dist_norm - 0.016) / edge_aa, 0.0, 1.0)
        env_t = np.clip((dist_norm - 0.020) / 0.120, 0.0, 1.0)
        fade_out = 1.0 - (env_t * env_t * (3.0 - 2.0 * env_t))
        env = (moat * fade_out)[..., None] * safe_mask

        period = max(5.0, float(s) / 42.0)
        wave = 0.5 + 0.5 * np.cos((2.0 * np.pi / period) * (xx + yy))
        hatch = np.clip((wave - 0.60) / 0.18, 0.0, 1.0)[..., None]

        wash_col = accent_map * 0.07 + base_arr * 0.93
        ink_col = accent_map * 0.36 + base_arr * 0.64
        line_w = env * hatch
        out = base_arr * (1.0 - 0.65 * env) + wash_col * (0.65 * env)
        out = out * (1.0 - line_w) + ink_col * line_w
    else:
        # contour_echo: stepped topographic contour waves around glyph silhouette
        ribbon1_col = accent_map * 0.34 + base_arr * 0.66
        ribbon2_col = accent_map * 0.18 + base_arr * 0.82
        ambient_col = accent_map * 0.05 + base_arr * 0.95

        band1 = np.clip((dist_norm - 0.018) / edge_aa, 0.0, 1.0) * np.clip((0.056 - dist_norm) / edge_aa, 0.0, 1.0)
        band2 = np.clip((dist_norm - 0.072) / edge_aa, 0.0, 1.0) * np.clip((0.106 - dist_norm) / edge_aa, 0.0, 1.0)

        out = base_arr * (1.0 - 0.55 * safe_mask) + ambient_col * (0.55 * safe_mask)
        b2_w = (band2[..., None]) * safe_mask
        b1_w = (band1[..., None]) * safe_mask
        out = out * (1.0 - b2_w) + ribbon2_col * b2_w
        out = out * (1.0 - b1_w) + ribbon1_col * b1_w

    rgb_u8 = np.clip(out, 0, 255).astype(np.uint8)
    alpha_u8 = np.full((h, w, 1), 255, dtype=np.uint8)
    return Image.fromarray(np.concatenate([rgb_u8, alpha_u8], axis=2), mode="RGBA")


def _render_mask_backdrop(size: int, palette: dict[str, Any]) -> Image.Image:
    s = max(32, int(size))
    m_style = palette["style"]
    c_rgb = palette["center_rgb"]
    e_rgb = palette["edge_rgb"]
    base_light = palette["base_light"]

    if m_style == "clean_glyph":
        return Image.new("RGBA", (s, s), base_light + (255,))

    y, x = np.mgrid[0:s, 0:s].astype(np.float32)
    half = (s - 1) * 0.5
    dist = np.sqrt(((x - half) / max(1.0, s)) ** 2 + ((y - half) / max(1.0, s)) ** 2)

    # Ring-free seamless radial bloom that reaches base_light completely before finder eyes (r=0.40..0.43)
    outer_r = 0.43 if m_style == "bold_badge" else 0.40
    t = np.clip(dist / outer_r, 0.0, 1.0)
    smooth_t = (t * t * (3.0 - 2.0 * t))[..., None]
    c_arr = np.array(c_rgb, dtype=np.float32).reshape(1, 1, 3)
    e_arr = np.array(e_rgb, dtype=np.float32).reshape(1, 1, 3)
    rgb = np.clip(c_arr * (1.0 - smooth_t) + e_arr * smooth_t, 0, 255).astype(np.uint8)
    alpha = np.full((s, s, 1), 255, dtype=np.uint8)
    return Image.fromarray(np.concatenate([rgb, alpha], axis=2), mode="RGBA")


def render_logo_halftone_mask(
    logo_name: str,
    size: int,
    style: str = "soft_card",
    color_mode: str = "brand",
    custom_color: str = "#6366f1",
    dots_color: str = "#000000",
    back_color: str = "#ffffff",
    mask_scale: float = 1.0,
) -> Optional[Image.Image]:
    """Renders any preset SVG logo onto a styled halftone backdrop."""
    clean_name = str(logo_name or "").strip()
    if not clean_name or clean_name.lower() == "none":
        return None

    s = max(64, int(size))
    palette = resolve_halftone_mask_palette(
        mask_type="logo",
        logo_name=clean_name,
        style=style,
        color_mode=color_mode,
        custom_color=custom_color,
        dots_color=dots_color,
        back_color=back_color,
        mask_scale=mask_scale,
    )
    glyph_px = max(32, int(round(s * palette["glyph_ratio"])))
    glyph = generate_preset_logo(
        clean_name,
        color=palette["fg_rgb"],
        size=glyph_px,
        secondary_color=palette["secondary_rgb"],
    )
    if glyph is None:
        return None

    is_brand_ig = clean_name.lower() == "instagram" and str(color_mode or "brand").lower() == "brand"
    # Render Instagram brand mode with its iconic multi-stop sunset gradient (#833ab4 -> #e1306c -> #f56040)
    if is_brand_ig:
        gh, gw = glyph.height, glyph.width
        gy, gx = np.mgrid[0:gh, 0:gw].astype(np.float32)
        gt = np.clip((gx / max(1, gw - 1) + gy / max(1, gh - 1)) * 0.5, 0.0, 1.0)
        c0 = np.array([131, 58, 180], dtype=np.float32)
        c1 = np.array([225, 48, 108], dtype=np.float32)
        c2 = np.array([245, 96, 64], dtype=np.float32)
        t_lo = np.clip(gt * 2.0, 0.0, 1.0)[..., None]
        t_hi = np.clip((gt - 0.5) * 2.0, 0.0, 1.0)[..., None]
        grad_rgb = np.where(gt[..., None] <= 0.5, c0 * (1.0 - t_lo) + c1 * t_lo, c1 * (1.0 - t_hi) + c2 * t_hi)
        g_arr = np.asarray(glyph, dtype=np.uint8).copy()
        g_arr[:, :, :3] = np.clip(grad_rgb, 0, 255).astype(np.uint8)
        glyph.close()
        glyph = Image.fromarray(g_arr, mode="RGBA")

    ox = (s - glyph.width) // 2
    oy = (s - glyph.height) // 2
    if palette["style"] in SILHOUETTE_MASK_STYLES:
        full_alpha = np.zeros((s, s), dtype=np.uint8)
        g_alpha = np.asarray(glyph.split()[3], dtype=np.uint8)
        full_alpha[oy : oy + glyph.height, ox : ox + glyph.width] = g_alpha
        backdrop = _render_silhouette_backdrop_from_alpha(full_alpha, palette, brand_instagram=is_brand_ig)
    else:
        backdrop = _render_mask_backdrop(s, palette)
    backdrop.paste(glyph, (ox, oy), glyph)
    glyph.close()
    return backdrop


def render_monogram_halftone_mask(
    text: str,
    size: int,
    font_name: str = "Outfit (Modern)",
    style: str = "soft_card",
    color_mode: str = "brand",
    custom_color: str = "#6366f1",
    dots_color: str = "#000000",
    back_color: str = "#ffffff",
    mask_scale: float = 1.0,
) -> Optional[Image.Image]:
    """Renders 1-4 character initials/monogram in the selected studio font onto a styled backdrop."""
    clean_text = str(text or "").strip()[:4]
    if not clean_text:
        return None

    s = max(64, int(size))
    palette = resolve_halftone_mask_palette(
        mask_type="monogram",
        logo_name="",
        style=style,
        color_mode=color_mode,
        custom_color=custom_color,
        dots_color=dots_color,
        back_color=back_color,
        mask_scale=mask_scale,
    )
    backdrop = _render_mask_backdrop(s, palette)

    fg_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(fg_layer)
    font_path = resolve_font_path(font_name)

    ratio = palette["glyph_ratio"]
    scale_val = palette["mask_scale"]
    max_w = s * min(0.86, ratio + 0.04 * scale_val)
    max_h = s * min(0.82, ratio * 0.88)

    font_size = max(14, int(round(s * min(0.84, 0.68 * max(1.0, scale_val)))))
    font = None
    bbox = (0, 0, 0, 0)
    while font_size >= 12:
        try:
            font = ImageFont.truetype(font_path, font_size)
        except Exception:
            font = ImageFont.load_default()
            bbox = draw.textbbox((0, 0), clean_text, font=font, anchor="lt")
            break
        bbox = draw.textbbox((0, 0), clean_text, font=font, anchor="lt")
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        if tw <= max_w and th <= max_h:
            break
        step = max(2, int(round(font_size * 0.06)))
        font_size -= step

    tw = max(1, bbox[2] - bbox[0])
    th = max(1, bbox[3] - bbox[1])
    tx = (s - tw) * 0.5 - bbox[0]
    ty = (s - th) * 0.5 - bbox[1]

    draw.text((tx, ty), clean_text, font=font, fill=palette["fg_rgb"] + (255,), anchor="lt")
    if palette["style"] in SILHOUETTE_MASK_STYLES:
        backdrop.close()
        full_alpha = np.asarray(fg_layer.split()[3], dtype=np.uint8)
        backdrop = _render_silhouette_backdrop_from_alpha(full_alpha, palette, brand_instagram=False)
    result = Image.alpha_composite(backdrop, fg_layer)
    backdrop.close()
    fg_layer.close()
    return result


def render_halftone_mask(
    mask_type: str,
    size: int,
    logo_name: str = "",
    monogram_text: str = "",
    monogram_font: str = "Outfit (Modern)",
    style: str = "soft_card",
    color_mode: str = "brand",
    custom_color: str = "#6366f1",
    dots_color: str = "#000000",
    back_color: str = "#ffffff",
    mask_scale: float = 1.0,
) -> Optional[Image.Image]:
    """Dispatches halftone mask generation by mask_type ('logo' or 'monogram')."""
    m_type = str(mask_type or "preset").lower()
    if m_type == "logo":
        return render_logo_halftone_mask(
            logo_name=logo_name,
            size=size,
            style=style,
            color_mode=color_mode,
            custom_color=custom_color,
            dots_color=dots_color,
            back_color=back_color,
            mask_scale=mask_scale,
        )
    if m_type == "monogram":
        return render_monogram_halftone_mask(
            text=monogram_text,
            size=size,
            font_name=monogram_font,
            style=style,
            color_mode=color_mode,
            custom_color=custom_color,
            dots_color=dots_color,
            back_color=back_color,
            mask_scale=mask_scale,
        )
    return None
