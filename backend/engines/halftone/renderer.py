"""Core Halftone QR Renderer: Smooth Photo, Pixel Mosaic, Adaptive Luminance & Auto-Tune."""

from __future__ import annotations

import base64
import io
import math
from typing import Any, Optional, Tuple
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

from engines.core.utils import hex_to_rgb
from engines.halftone.matrix_zones import (
    ZONE_ALIGNMENT,
    ZONE_DATA,
    ZONE_FINDER,
    ZONE_TIMING_FORMAT,
    classify_qr_zones,
)
from engines.halftone.masks import render_halftone_mask
from engines.halftone.presets import render_halftone_preset


def _parse_hex_rgb(color: Any, fallback: Tuple[int, int, int] = (0, 0, 0)) -> Tuple[int, int, int]:
    if isinstance(color, (tuple, list)) and len(color) >= 3:
        return (int(color[0]), int(color[1]), int(color[2]))
    clean = str(color or "").strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(c * 2 for c in clean)
    if len(clean) != 6:
        return fallback
    return hex_to_rgb("#" + clean)


def _rel_lum(rgb: Tuple[int, int, int]) -> float:
    def _lin(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    return 0.2126 * _lin(rgb[0]) + 0.7152 * _lin(rgb[1]) + 0.0722 * _lin(rgb[2])


def _contrast_ratio(l1: float, l2: float) -> float:
    hi = max(l1, l2)
    lo = min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def _enforce_pip_contrast(
    target_rgb: Tuple[int, int, int],
    cell_rgb: Tuple[int, int, int],
    min_ratio: float = 4.5,
    prefer_dark: bool = True,
) -> Tuple[int, int, int]:
    """Adjusts pip ink toward black/white only when local contrast drops below min_ratio."""
    l_cell = _rel_lum(cell_rgb)
    if _contrast_ratio(_rel_lum(target_rgb), l_cell) >= min_ratio:
        return target_rgb

    anchor = (0, 0, 0) if prefer_dark else (255, 255, 255)
    lo, hi = 0.0, 1.0
    best = anchor
    for _ in range(8):
        mid = (lo + hi) * 0.5
        cand = (
            int(round(target_rgb[0] + (anchor[0] - target_rgb[0]) * mid)),
            int(round(target_rgb[1] + (anchor[1] - target_rgb[1]) * mid)),
            int(round(target_rgb[2] + (anchor[2] - target_rgb[2]) * mid)),
        )
        if _contrast_ratio(_rel_lum(cand), l_cell) >= min_ratio:
            best = cand
            hi = mid
        else:
            lo = mid
    return best


def _load_artwork_image(
    bg_image: Any,
    halftone_preset: str,
    matrix_px: int,
    opacity_pct: float = 100.0,
    fallback_bg: Tuple[int, int, int] = (255, 255, 255),
    halftone_mask_type: str = "preset",
    halftone_logo_name: str = "",
    halftone_monogram_text: str = "",
    halftone_monogram_font: str = "Outfit (Modern)",
    halftone_mask_style: str = "soft_card",
    halftone_mask_color_mode: str = "brand",
    halftone_mask_color: str = "#6366f1",
    fill_color: str = "#000000",
    back_color: str = "#ffffff",
    halftone_mask_scale: float = 1.0,
) -> Image.Image:
    """Produces a cover-cropped RGBA artwork image sized (matrix_px, matrix_px)."""
    art: Optional[Image.Image] = None
    mask_type = str(halftone_mask_type or "preset").lower()

    if mask_type in ("logo", "monogram"):
        art = render_halftone_mask(
            mask_type=mask_type,
            size=matrix_px,
            logo_name=halftone_logo_name,
            monogram_text=halftone_monogram_text,
            monogram_font=halftone_monogram_font,
            style=halftone_mask_style,
            color_mode=halftone_mask_color_mode,
            custom_color=halftone_mask_color,
            dots_color=fill_color,
            back_color=back_color,
            mask_scale=halftone_mask_scale,
        )

    if art is None and (mask_type == "upload" or mask_type not in ("logo", "monogram")):
        if isinstance(bg_image, Image.Image):
            art = bg_image.convert("RGBA")
        elif isinstance(bg_image, str) and bg_image.strip():
            raw = bg_image.split(",", 1)[1] if "," in bg_image else bg_image
            raw_bytes = base64.b64decode(raw)
            art = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
            if art.width > 2048 or art.height > 2048:
                art.thumbnail((2048, 2048), Image.Resampling.LANCZOS)

    if art is None:
        if mask_type == "logo" and halftone_logo_name and halftone_logo_name.lower() != "none":
            art = render_halftone_mask(
                mask_type="logo",
                size=matrix_px,
                logo_name=halftone_logo_name,
                style=halftone_mask_style,
                color_mode=halftone_mask_color_mode,
                custom_color=halftone_mask_color,
                dots_color=fill_color,
                back_color=back_color,
                mask_scale=halftone_mask_scale,
            )
        elif mask_type == "monogram" and halftone_monogram_text.strip():
            art = render_halftone_mask(
                mask_type="monogram",
                size=matrix_px,
                monogram_text=halftone_monogram_text,
                monogram_font=halftone_monogram_font,
                style=halftone_mask_style,
                color_mode=halftone_mask_color_mode,
                custom_color=halftone_mask_color,
                dots_color=fill_color,
                back_color=back_color,
                mask_scale=halftone_mask_scale,
            )

    if art is None:
        if halftone_preset and halftone_preset != "none":
            art = render_halftone_preset(halftone_preset, matrix_px)
        else:
            art = Image.new("RGBA", (matrix_px, matrix_px), fallback_bg + (255,))
    else:
        bw, bh = art.size
        scale = max(float(matrix_px) / max(1, bw), float(matrix_px) / max(1, bh))
        nw = max(1, int(round(bw * scale)))
        nh = max(1, int(round(bh * scale)))
        resized = art.resize((nw, nh), Image.Resampling.LANCZOS)
        cx = (nw - matrix_px) // 2
        cy = (nh - matrix_px) // 2
        cropped = resized.crop((cx, cy, cx + matrix_px, cy + matrix_px))
        if art is not bg_image:
            art.close()
        resized.close()
        art = cropped

    if opacity_pct < 100.0:
        alpha_factor = max(0.0, min(1.0, opacity_pct / 100.0))
        base = Image.new("RGBA", (matrix_px, matrix_px), fallback_bg + (255,))
        if alpha_factor > 0.0:
            r, g, b, a = art.split()
            a = ImageEnhance.Brightness(a).enhance(alpha_factor)
            faded = Image.merge("RGBA", (r, g, b, a))
            base = Image.alpha_composite(base, faded)
            faded.close()
        art.close()
        art = base
    else:
        # Flatten onto fallback_bg so transparent PNG areas have deterministic cell luminance
        flat = Image.new("RGBA", (matrix_px, matrix_px), fallback_bg + (255,))
        art = Image.alpha_composite(flat, art)

    return art


def _apply_art_adjustments(
    art_img: Image.Image,
    art_blur: float = 0.0,
    art_contrast: float = 100.0,
    vignette: float = 0.0,
    fallback_bg: Tuple[int, int, int] = (255, 255, 255),
) -> Image.Image:
    """Applies non-destructive blur, contrast, and radial edge vignette to the artwork image."""
    out = art_img
    blur_val = max(0.0, min(10.0, float(art_blur or 0.0)))
    if blur_val > 0.0:
        scaled_r = max(0.5, blur_val * (out.width / 370.0))
        blurred = out.filter(ImageFilter.GaussianBlur(radius=scaled_r))
        if out is not art_img:
            out.close()
        out = blurred

    contrast_pct = max(50.0, min(150.0, float(art_contrast if art_contrast is not None else 100.0)))
    if abs(contrast_pct - 100.0) >= 1.0:
        r, g, b, a = out.split()
        rgb_img = Image.merge("RGB", (r, g, b))
        enh = ImageEnhance.Contrast(rgb_img).enhance(contrast_pct / 100.0)
        er, eg, eb = enh.split()
        merged = Image.merge("RGBA", (er, eg, eb, a))
        rgb_img.close()
        enh.close()
        if out is not art_img:
            out.close()
        out = merged

    vig_pct = max(0.0, min(100.0, float(vignette or 0.0)))
    if vig_pct > 0.0:
        w, h = out.size
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        half_w = (w - 1) * 0.5
        half_h = (h - 1) * 0.5
        dim = max(1.0, float(min(w, h)))
        dist = np.sqrt((x - half_w) ** 2 + (y - half_h) ** 2) / dim
        t = np.clip((dist - 0.34) / 0.24, 0.0, 1.0)
        fade = (t * t * (3.0 - 2.0 * t) * (vig_pct / 100.0))[..., None]
        arr = np.asarray(out, dtype=np.float32)
        bg_arr = np.array(fallback_bg, dtype=np.float32).reshape(1, 1, 3)
        arr[:, :, :3] = np.clip(arr[:, :, :3] * (1.0 - fade) + bg_arr * fade, 0, 255)
        vig_img = Image.fromarray(arr.astype(np.uint8), mode="RGBA")
        if out is not art_img:
            out.close()
        out = vig_img

    return out


def _apply_duotone_art(
    art_img: Image.Image,
    tone_hex: str,
    fallback_bg: Tuple[int, int, int],
) -> Image.Image:
    """Remaps artwork luminance into a harmonious 2-tone editorial screenprint."""
    tone_rgb = _parse_hex_rgb(tone_hex, (79, 70, 229))
    shadow_rgb = (
        int(round(tone_rgb[0] * 0.62 + fallback_bg[0] * 0.38)),
        int(round(tone_rgb[1] * 0.62 + fallback_bg[1] * 0.38)),
        int(round(tone_rgb[2] * 0.62 + fallback_bg[2] * 0.38)),
    )
    hi_rgb = (
        int(round(tone_rgb[0] * 0.08 + fallback_bg[0] * 0.92)),
        int(round(tone_rgb[1] * 0.08 + fallback_bg[1] * 0.92)),
        int(round(tone_rgb[2] * 0.08 + fallback_bg[2] * 0.92)),
    )
    arr = np.asarray(art_img, dtype=np.float32)
    lum = (0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]) / 255.0
    t = np.clip(lum, 0.0, 1.0)[..., None]
    s_arr = np.array(shadow_rgb, dtype=np.float32).reshape(1, 1, 3)
    h_arr = np.array(hi_rgb, dtype=np.float32).reshape(1, 1, 3)
    duo_rgb = np.clip(s_arr * (1.0 - t) + h_arr * t, 0, 255).astype(np.uint8)
    out = np.dstack([duo_rgb, arr[:, :, 3].astype(np.uint8)])
    return Image.fromarray(out, mode="RGBA")


def _draw_pip_shape(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    d: float,
    shape: str,
    fill_rgba: Tuple[int, int, int, int],
) -> None:
    half = d * 0.5
    x0, y0, x1, y1 = cx - half, cy - half, cx + half, cy + half
    if shape == "square":
        draw.rectangle([x0, y0, x1, y1], fill=fill_rgba)
    elif shape == "rounded":
        rad = max(1.0, d * 0.28)
        draw.rounded_rectangle([x0, y0, x1, y1], radius=rad, fill=fill_rgba)
    elif shape == "diamond":
        draw.polygon([(cx, y0), (x1, cy), (cx, y1), (x0, cy)], fill=fill_rgba)
    elif shape == "plus":
        arm = max(1.0, half * 0.42)
        draw.rectangle([x0, cy - arm, x1, cy + arm], fill=fill_rgba)
        draw.rectangle([cx - arm, y0, cx + arm, y1], fill=fill_rgba)
    else:
        draw.ellipse([x0, y0, x1, y1], fill=fill_rgba)


def _pad_edge_bleed(art_img: Image.Image, ox: int, oy: int, total_px: int) -> Image.Image:
    """Extends the artwork edge tones smoothly across the outer quiet zone without stretching the center glyph."""
    arr = np.asarray(art_img, dtype=np.uint8)
    padded = np.pad(arr, ((oy, oy), (ox, ox), (0, 0)), mode="edge")
    if padded.shape[0] != total_px or padded.shape[1] != total_px:
        return Image.fromarray(padded, mode="RGBA").resize((total_px, total_px), Image.Resampling.LANCZOS)
    return Image.fromarray(padded, mode="RGBA")


def _finder_cushion_boxes(n: int, s: int, ox: int, oy: int, total_px: int) -> list[list[int]]:
    """Returns clamped 9x9 protective separator cushions around the three 7x7 finder eyes."""
    coords = [
        (ox - s, oy - s, ox + 8 * s - 1, oy + 8 * s - 1),
        (ox + (n - 8) * s, oy - s, ox + (n + 1) * s - 1, oy + 8 * s - 1),
        (ox - s, oy + (n - 8) * s, ox + 8 * s - 1, oy + (n + 1) * s - 1),
    ]
    return [
        [max(0, x0), max(0, y0), min(total_px - 1, x1), min(total_px - 1, y1)]
        for x0, y0, x1, y1 in coords
    ]


def render_halftone_qr(
    modules: list[list[bool]],
    box_size: int = 10,
    quiet_zone: int = 4,
    fill_color: str = "#000000",
    back_color: str = "#ffffff",
    bg_transparent: bool = False,
    bg_image: Any = None,
    bg_image_opacity: float = 100.0,
    halftone_mode: str = "smooth",
    halftone_preset: str = "none",
    core_ratio: float = 0.38,
    pip_shape: str = "circle",
    adaptive: bool = True,
    protect_alignment: bool = True,
    mosaic_gap: float = 0.06,
    has_logo: bool = False,
    logo_size_ratio: float = 0.18,
    logo_clear_size: float = 0.5,
    halftone_mask_type: str = "preset",
    halftone_logo_name: str = "",
    halftone_monogram_text: str = "",
    halftone_monogram_font: str = "Outfit (Modern)",
    halftone_mask_style: str = "soft_card",
    halftone_mask_color_mode: str = "brand",
    halftone_mask_color: str = "#6366f1",
    emblem_clarity: str = "textured",
    bleed_quiet_zone: bool = True,
    art_blur: float = 0.0,
    art_contrast: float = 100.0,
    vignette: float = 0.0,
    halftone_mask_scale: float = 1.0,
) -> Image.Image:
    """
    Renders a Halftone QR base image supporting 6 art rendering styles:
    smooth, mosaic, variable_dots, liquid_fluid, glass_mosaic, duotone_etch.
    """
    n = len(modules)
    s = max(1, int(box_size))
    qz = max(0, int(quiet_zone))
    matrix_px = n * s
    total_px = (n + 2 * qz) * s
    mode = str(halftone_mode or "smooth").lower()

    fg_rgb = _parse_hex_rgb(fill_color, (0, 0, 0))
    bg_rgb = _parse_hex_rgb(back_color, (255, 255, 255))

    fg_lum = _rel_lum(fg_rgb)
    bg_lum = _rel_lum(bg_rgb)
    active_is_dark = fg_lum <= bg_lum
    active_ink = fg_rgb
    inactive_ink = bg_rgb if (bg_lum > 0.65 or not active_is_dark) else (255, 255, 255)
    if not active_is_dark and fg_lum < 0.35:
        active_ink = (255, 255, 255)

    canvas_fill = bg_rgb + (0,) if bg_transparent else bg_rgb + (255,)
    canvas = Image.new("RGBA", (total_px, total_px), canvas_fill)

    art_img = _load_artwork_image(
        bg_image=bg_image,
        halftone_preset=halftone_preset,
        matrix_px=matrix_px,
        opacity_pct=float(bg_image_opacity if bg_image_opacity is not None else 100.0),
        fallback_bg=bg_rgb,
        halftone_mask_type=halftone_mask_type,
        halftone_logo_name=halftone_logo_name,
        halftone_monogram_text=halftone_monogram_text,
        halftone_monogram_font=halftone_monogram_font,
        halftone_mask_style=halftone_mask_style,
        halftone_mask_color_mode=halftone_mask_color_mode,
        halftone_mask_color=halftone_mask_color,
        fill_color=fill_color,
        back_color=back_color,
        halftone_mask_scale=halftone_mask_scale,
    )

    eff_blur = float(art_blur or 0.0)
    if mode == "variable_dots" and eff_blur <= 0.0:
        eff_blur = 0.75
    art_adjusted = _apply_art_adjustments(
        art_img,
        art_blur=eff_blur,
        art_contrast=art_contrast,
        vignette=vignette,
        fallback_bg=bg_rgb,
    )
    if art_adjusted is not art_img:
        art_img.close()
        art_img = art_adjusted

    if mode == "duotone_etch":
        duo_hex = halftone_mask_color if str(halftone_mask_color_mode).lower() == "custom" else fill_color
        duo_img = _apply_duotone_art(art_img, duo_hex, bg_rgb)
        art_img.close()
        art_img = duo_img

    # Sample average RGB per QR cell in a single fast Pillow operation
    cell_grid_img = art_img.convert("RGB").resize((n, n), Image.Resampling.BOX)
    cell_rgb_arr = np.asarray(cell_grid_img, dtype=np.uint8)
    cell_grid_img.close()

    c_f = cell_rgb_arr.astype(np.float32) / 255.0
    c_lin = np.where(c_f <= 0.03928, c_f / 12.92, ((c_f + 0.055) / 1.055) ** 2.4)
    cell_lum = 0.2126 * c_lin[:, :, 0] + 0.7152 * c_lin[:, :, 1] + 0.0722 * c_lin[:, :, 2]

    zones = classify_qr_zones(n)
    ox = qz * s
    oy = qz * s
    effective_bleed = bool(bleed_quiet_zone) and not bg_transparent

    # Extend edge ambient tone across quiet zone when bleed_quiet_zone is enabled
    if effective_bleed and qz > 0:
        bleed_bg = _pad_edge_bleed(art_img, ox, oy, total_px)
        canvas.paste(bleed_bg, (0, 0))
        bleed_bg.close()

    # Paint matrix backdrop
    if mode in ("mosaic", "glass_mosaic"):
        mosaic_layer = Image.new("RGBA", (matrix_px, matrix_px), (0, 0, 0, 0))
        m_draw = ImageDraw.Draw(mosaic_layer, "RGBA")
        eff_gap = max(0.05, float(mosaic_gap)) if mode == "glass_mosaic" else float(mosaic_gap)
        gap_px = max(0.0, s * max(0.0, min(0.25, eff_gap)) * 0.5)
        tile_rad = max(1.0, s * (0.26 if mode == "glass_mosaic" else 0.22)) if gap_px > 0 else 0.0

        for r in range(n):
            for c in range(n):
                if zones[r, c] == ZONE_FINDER:
                    continue
                rgb = tuple(int(v) for v in cell_rgb_arr[r, c])
                bit = bool(modules[r][c])
                x0 = c * s + gap_px
                y0 = r * s + gap_px
                x1 = (c + 1) * s - gap_px - 1
                y1 = (r + 1) * s - gap_px - 1
                if x1 <= x0 or y1 <= y0:
                    x0, y0, x1, y1 = c * s, r * s, (c + 1) * s - 1, (r + 1) * s - 1

                if s == 1:
                    tile_col = rgb
                    if mode == "glass_mosaic":
                        if not bit:
                            tile_col = (
                                min(255, int(rgb[0] * 0.92 + 255 * 0.08)),
                                min(255, int(rgb[1] * 0.92 + 255 * 0.08)),
                                min(255, int(rgb[2] * 0.92 + 255 * 0.08)),
                            )
                        else:
                            tile_col = (
                                max(0, int(rgb[0] * 0.94)),
                                max(0, int(rgb[1] * 0.94)),
                                max(0, int(rgb[2] * 0.94)),
                            )
                    m_draw.rectangle([x0, y0, x1, y1], fill=tile_col + (255,))
                elif mode == "glass_mosaic":
                    # Subtle depth shadow + tinted frosted glass face + top specular highlight
                    shadow_rgb = (max(0, rgb[0] - 28), max(0, rgb[1] - 28), max(0, rgb[2] - 28), 90)
                    m_draw.rounded_rectangle([x0, y0 + max(1.0, s * 0.05), x1, y1 + max(1.0, s * 0.05)], radius=tile_rad, fill=shadow_rgb)
                    if not bit:
                        tile_col = (
                            min(255, int(rgb[0] * 0.92 + 255 * 0.08)),
                            min(255, int(rgb[1] * 0.92 + 255 * 0.08)),
                            min(255, int(rgb[2] * 0.92 + 255 * 0.08)),
                        )
                    else:
                        tile_col = (
                            max(0, int(rgb[0] * 0.94)),
                            max(0, int(rgb[1] * 0.94)),
                            max(0, int(rgb[2] * 0.94)),
                        )
                    m_draw.rounded_rectangle([x0, y0, x1, y1], radius=tile_rad, fill=tile_col + (255,))
                    spec_h = max(1.0, (y1 - y0) * 0.28)
                    m_draw.rounded_rectangle([x0 + 0.5, y0 + 0.5, x1 - 0.5, y0 + spec_h], radius=max(1.0, tile_rad * 0.6), fill=(255, 255, 255, 72))
                else:
                    if tile_rad > 0:
                        m_draw.rounded_rectangle([x0, y0, x1, y1], radius=tile_rad, fill=rgb + (255,))
                    else:
                        m_draw.rectangle([x0, y0, x1, y1], fill=rgb + (255,))

        canvas.paste(mosaic_layer, (ox, oy), mosaic_layer)
        mosaic_layer.close()
    elif not effective_bleed:
        # Standard matrix-bounded smooth photo: mask out the 8x8 finder corners cleanly
        smooth_layer = art_img.copy()
        s_draw = ImageDraw.Draw(smooth_layer)
        finder_fill = bg_rgb + (0,) if bg_transparent else bg_rgb + (255,)
        corner_boxes = [
            [0, 0, 8 * s - 1, 8 * s - 1],
            [(n - 8) * s, 0, matrix_px - 1, 8 * s - 1],
            [0, (n - 8) * s, 8 * s - 1, matrix_px - 1],
        ]
        for box in corner_boxes:
            s_draw.rectangle(box, fill=finder_fill)
        canvas.paste(smooth_layer, (ox, oy), smooth_layer)
        smooth_layer.close()
    else:
        # Smooth + bleed: paste full artwork centered; finder cushions below protect corners cleanly
        canvas.paste(art_img, (ox, oy), art_img)

    # Rounded protective finder cushions when quiet-zone bleed is active
    if effective_bleed:
        c_draw = ImageDraw.Draw(canvas, "RGBA")
        cushion_fill = bg_rgb + (255,)
        for cbox in _finder_cushion_boxes(n, s, ox, oy, total_px):
            c_draw.rounded_rectangle(cbox, radius=max(2.0, s * 1.45), fill=cushion_fill)

    art_img.close()

    # Logo clear mask + Center Emblem Clarity masks
    clear_cx = (n - 1) / 2.0
    clear_cy = (n - 1) / 2.0
    clear_radius_sq = -1.0
    if has_logo and logo_clear_size >= 0:
        logo_mod_w = (n + 2 * qz) * float(logo_size_ratio)
        clear_r = (logo_mod_w / 2.0) + float(logo_clear_size)
        clear_radius_sq = clear_r * clear_r

    clarity = str(emblem_clarity or "textured").lower()
    ghost_r_sq = (0.24 * n) ** 2 if clarity == "soft_ghost" else -1.0
    cutout_r_sq = (0.185 * n) ** 2 if clarity == "clean_cutout" else -1.0

    # Render halftone pips / liquid capsules (2x supersampled when s < 18)
    aa_scale = 2 if s < 18 else 1
    pip_layer = Image.new("RGBA", (matrix_px * aa_scale, matrix_px * aa_scale), (0, 0, 0, 0))
    p_draw = ImageDraw.Draw(pip_layer, "RGBA")
    scaled_s = float(s * aa_scale)
    base_core = max(0.25, min(0.65, float(core_ratio)))

    def _is_in_clear_or_cutout(rr: int, cc: int, z_val: int) -> bool:
        dx = cc - clear_cx
        dy = rr - clear_cy
        dsq = dx * dx + dy * dy
        if clear_radius_sq > 0 and dsq < clear_radius_sq:
            return True
        if cutout_r_sq > 0 and z_val == ZONE_DATA and dsq < cutout_r_sq:
            return True
        return False

    if mode == "liquid_fluid":
        fluid_r_ratio = max(0.42, min(0.66, base_core * 1.26))
        fluid_d = scaled_s * fluid_r_ratio

        def _fluid_active_cell(rr: int, cc: int) -> bool:
            if rr < 0 or rr >= n or cc < 0 or cc >= n:
                return False
            zv = int(zones[rr, cc])
            if zv in (ZONE_FINDER, ZONE_ALIGNMENT):
                return False
            if _is_in_clear_or_cutout(rr, cc, zv):
                return False
            return bool(modules[rr][cc])

        for r in range(n):
            for c in range(n):
                zone = int(zones[r, c])
                if zone == ZONE_FINDER or _is_in_clear_or_cutout(r, c, zone):
                    continue
                bit = bool(modules[r][c])
                cell_rgb = tuple(int(v) for v in cell_rgb_arr[r, c])
                lum = float(cell_lum[r, c])

                if zone == ZONE_ALIGNMENT and protect_alignment:
                    target_rgb = active_ink if bit else inactive_ink
                    prefer_dark = active_is_dark if bit else (not active_is_dark)
                    ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                    x0, y0, x1, y1 = c * scaled_s, r * scaled_s, (c + 1) * scaled_s - 1, (r + 1) * scaled_s - 1
                    p_draw.rounded_rectangle([x0, y0, x1, y1], radius=max(1.0, scaled_s * 0.16), fill=ink + (255,))
                    continue

                if bit:
                    eff_d = scaled_s * max(fluid_r_ratio, 0.56) if zone == ZONE_TIMING_FORMAT else fluid_d
                    in_ghost = ghost_r_sq > 0 and zone == ZONE_DATA and ((c - clear_cx) ** 2 + (r - clear_cy) ** 2 < ghost_r_sq)
                    alpha = 185 if in_ghost else 255
                    if in_ghost:
                        eff_d *= 0.72
                    min_c = 5.5 if zone == ZONE_TIMING_FORMAT else 4.5
                    ink = _enforce_pip_contrast(active_ink, cell_rgb, min_ratio=min_c, prefer_dark=active_is_dark)
                    cx = (c + 0.5) * scaled_s
                    cy = (r + 0.5) * scaled_s
                    half_d = eff_d * 0.5
                    p_draw.ellipse([cx - half_d, cy - half_d, cx + half_d, cy + half_d], fill=ink + (alpha,))
                    if not in_ghost and zone != ZONE_ALIGNMENT:
                        if _fluid_active_cell(r, c + 1):
                            p_draw.rectangle([cx, cy - half_d, cx + scaled_s, cy + half_d], fill=ink + (alpha,))
                        if _fluid_active_cell(r + 1, c):
                            p_draw.rectangle([cx - half_d, cy, cx + half_d, cy + scaled_s], fill=ink + (alpha,))
                elif zone == ZONE_TIMING_FORMAT or (active_is_dark and lum < 0.70) or (not active_is_dark and lum > 0.30):
                    min_c = 5.5 if zone == ZONE_TIMING_FORMAT else 4.5
                    ink = _enforce_pip_contrast(inactive_ink, cell_rgb, min_ratio=min_c, prefer_dark=(not active_is_dark))
                    sub_d = scaled_s * (0.54 if zone == ZONE_TIMING_FORMAT else 0.34)
                    cx = (c + 0.5) * scaled_s
                    cy = (r + 0.5) * scaled_s
                    _draw_pip_shape(p_draw, cx, cy, sub_d, "circle", ink + (235,))
    else:
        for r in range(n):
            for c in range(n):
                zone = int(zones[r, c])
                if zone == ZONE_FINDER or _is_in_clear_or_cutout(r, c, zone):
                    continue

                bit = bool(modules[r][c])
                cell_rgb = tuple(int(v) for v in cell_rgb_arr[r, c])
                lum = float(cell_lum[r, c])

                if zone == ZONE_ALIGNMENT and protect_alignment:
                    target_rgb = active_ink if bit else inactive_ink
                    prefer_dark = active_is_dark if bit else (not active_is_dark)
                    ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                    x0 = c * scaled_s
                    y0 = r * scaled_s
                    x1 = (c + 1) * scaled_s - 1
                    y1 = (r + 1) * scaled_s - 1
                    if pip_shape != "square":
                        p_draw.rounded_rectangle([x0, y0, x1, y1], radius=max(1.0, scaled_s * 0.16), fill=ink + (255,))
                    else:
                        p_draw.rectangle([x0, y0, x1, y1], fill=ink + (255,))
                    continue

                target_rgb = active_ink if bit else inactive_ink
                prefer_dark = active_is_dark if bit else (not active_is_dark)

                if zone == ZONE_TIMING_FORMAT:
                    eff_ratio = max(base_core, 0.58)
                    ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=5.5, prefer_dark=prefer_dark)
                    alpha = 255
                elif mode == "variable_dots":
                    if bit:
                        # True amplitude halftone: bolder over rich/mid artwork, sleek over bright areas
                        scale_boost = base_core / 0.38
                        eff_ratio = max(0.42, min(0.80, (0.46 + 0.30 * (1.0 - lum)) * scale_boost))
                        alpha = 255
                    else:
                        if active_is_dark and lum > 0.74:
                            eff_ratio = 0.18
                            alpha = 90
                        else:
                            eff_ratio = max(0.28, min(0.44, base_core * (1.08 - 0.35 * lum)))
                            alpha = 240
                    ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                else:
                    eff_ratio = base_core if mode != "duotone_etch" else max(0.40, base_core)
                    alpha = 255
                    if adaptive:
                        if prefer_dark:
                            if lum < 0.16:
                                eff_ratio = max(0.24, eff_ratio - 0.08)
                                alpha = 215
                            else:
                                eff_ratio = min(0.58, eff_ratio + 0.09 * max(0.0, lum - 0.35))
                        else:
                            if lum > 0.84:
                                eff_ratio = max(0.22, eff_ratio - 0.12)
                                alpha = 180
                            else:
                                eff_ratio = max(0.28, min(0.38, eff_ratio - 0.03 + 0.03 * max(0.0, 0.50 - lum)))
                                alpha = 225
                    ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)

                if ghost_r_sq > 0 and zone == ZONE_DATA:
                    dx = c - clear_cx
                    dy = r - clear_cy
                    if dx * dx + dy * dy < ghost_r_sq:
                        eff_ratio = max(0.22, eff_ratio * 0.68)
                        alpha = min(alpha, 175)

                pip_d = max(float(aa_scale) * 1.5, scaled_s * eff_ratio)
                cx = (c + 0.5) * scaled_s
                cy = (r + 0.5) * scaled_s
                _draw_pip_shape(p_draw, cx, cy, pip_d, pip_shape, ink + (alpha,))

    if aa_scale > 1:
        pip_layer = pip_layer.resize((matrix_px, matrix_px), Image.Resampling.LANCZOS)

    matrix_region = canvas.crop((ox, oy, ox + matrix_px, oy + matrix_px))
    matrix_region = Image.alpha_composite(matrix_region, pip_layer)
    pip_layer.close()
    canvas.paste(matrix_region, (ox, oy))
    matrix_region.close()
    return canvas


def verify_and_tune_halftone(
    data: str,
    params: dict,
    generate_fn: Any,
) -> dict:
    """
    Tests rendered Halftone QR image with the production decode stack (WeChat CNN + PyZbar).
    If initial core_ratio fails decode (including a subtle blur pass), steps core_ratio up
    in +0.05 increments up to 0.60 and returns diagnostics + recommended settings.
    """
    from services.scan_service import deep_scan_qr, try_decode

    test_params = dict(params)
    start_ratio = float(test_params.get("halftone_core_ratio", 0.38))
    best_ratio = start_ratio
    decoded = False
    warnings: list[str] = []

    if str(test_params.get("error_correction", "H")).upper() not in ("Q", "H"):
        warnings.append("Halftone QR codes require Error Correction Q or H for reliable scanning.")

    candidate_ratios = [round(min(0.60, start_ratio + step * 0.05), 2) for step in range(6)]
    # Deduplicate while preserving order
    seen = set()
    ratios = [r for r in candidate_ratios if not (r in seen or seen.add(r))]

    for ratio in ratios:
        test_params["halftone_core_ratio"] = ratio
        img_io = generate_fn(data, test_params)
        raw_bytes = img_io.getvalue()
        arr = np.frombuffer(raw_bytes, np.uint8)

        # Decode clean render AND slightly blurred mobile-camera simulation
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        blurred_buf = io.BytesIO()
        pil_img.filter(ImageFilter.GaussianBlur(radius=0.6)).save(blurred_buf, format="PNG")
        pil_img.close()

        clean_ok = False
        blur_ok = False
        try:
            clean_ok = deep_scan_qr(raw_bytes) == data
        except Exception:
            clean_ok = False

        if clean_ok:
            import cv2
            b_arr = np.frombuffer(blurred_buf.getvalue(), np.uint8)
            b_mat = cv2.imdecode(b_arr, cv2.IMREAD_COLOR)
            blur_ok = (try_decode(b_mat) == data) or (deep_scan_qr(blurred_buf.getvalue()) == data)

        if clean_ok and blur_ok:
            decoded = True
            best_ratio = ratio
            break
        elif clean_ok and not decoded:
            decoded = True
            best_ratio = ratio

    if not decoded:
        warnings.append("Scanner could not decode at current contrast/detail; try higher Dot Size or Error Correction H.")
    elif best_ratio > start_ratio:
        warnings.append(f"Auto-tuned dot core size from {int(start_ratio * 100)}% to {int(best_ratio * 100)}% for camera reliability.")

    return {
        "decoded": decoded,
        "recommended_core_ratio": best_ratio,
        "contrast_ok": decoded,
        "warnings": warnings,
    }


def _rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"


def _svg_pip(parts: list[str], cx: float, cy: float, pip_d: float, pip_shape: str, ink_hex: str, alpha_attr: str) -> None:
    if pip_shape == "circle":
        rad = round(pip_d * 0.5, 2)
        parts.append(f'  <circle cx="{cx}" cy="{cy}" r="{rad}" fill="{ink_hex}"{alpha_attr}/>')
    elif pip_shape == "diamond":
        h = round(pip_d * 0.5, 2)
        pts = f"{cx},{round(cy - h, 2)} {round(cx + h, 2)},{cy} {cx},{round(cy + h, 2)} {round(cx - h, 2)},{cy}"
        parts.append(f'  <polygon points="{pts}" fill="{ink_hex}"{alpha_attr}/>')
    elif pip_shape == "plus":
        h = round(pip_d * 0.5, 2)
        arm = round(max(1.0, h * 0.42), 2)
        parts.append(f'  <rect x="{round(cx - h, 2)}" y="{round(cy - arm, 2)}" width="{pip_d}" height="{round(arm * 2, 2)}" fill="{ink_hex}"{alpha_attr}/>')
        parts.append(f'  <rect x="{round(cx - arm, 2)}" y="{round(cy - h, 2)}" width="{round(arm * 2, 2)}" height="{pip_d}" fill="{ink_hex}"{alpha_attr}/>')
    else:
        px = round(cx - pip_d * 0.5, 2)
        py = round(cy - pip_d * 0.5, 2)
        rad = round(pip_d * 0.28, 2) if pip_shape == "rounded" else 0
        r_attr = f' rx="{rad}"' if rad > 0 else ""
        parts.append(f'  <rect x="{px}" y="{py}" width="{pip_d}" height="{pip_d}" fill="{ink_hex}"{r_attr}{alpha_attr}/>')


def generate_halftone_mosaic_svg(
    modules: list[list[bool]],
    box_size: int = 10,
    quiet_zone: int = 4,
    fill_color: str = "#000000",
    back_color: str = "#ffffff",
    bg_transparent: bool = False,
    halftone_preset: str = "none",
    core_ratio: float = 0.38,
    pip_shape: str = "circle",
    adaptive: bool = True,
    protect_alignment: bool = True,
    mosaic_gap: float = 0.06,
    eye_color: Optional[str] = None,
    eyeball_color: Optional[str] = None,
    eye_frame_style: str = "square",
    eyeball_style: str = "square",
    canvas_radius: int = 0,
    halftone_mask_type: str = "preset",
    halftone_logo_name: str = "",
    halftone_monogram_text: str = "",
    halftone_monogram_font: str = "Outfit (Modern)",
    halftone_mask_style: str = "soft_card",
    halftone_mask_color_mode: str = "brand",
    halftone_mask_color: str = "#6366f1",
    halftone_mode: str = "mosaic",
    emblem_clarity: str = "textured",
    bleed_quiet_zone: bool = True,
    art_blur: float = 0.0,
    art_contrast: float = 100.0,
    vignette: float = 0.0,
    halftone_mask_scale: float = 1.0,
) -> bytes:
    """Generates a pure scalable vector SVG for mosaic, glass_mosaic, variable_dots, liquid_fluid, or duotone_etch QR codes."""
    n = len(modules)
    s = max(1, int(box_size))
    qz = max(0, int(quiet_zone))
    matrix_px = n * s
    total_px = (n + 2 * qz) * s
    mode = str(halftone_mode or "mosaic").lower()

    fg_rgb = _parse_hex_rgb(fill_color, (0, 0, 0))
    bg_rgb = _parse_hex_rgb(back_color, (255, 255, 255))
    fg_lum = _rel_lum(fg_rgb)
    bg_lum = _rel_lum(bg_rgb)
    active_is_dark = fg_lum <= bg_lum
    active_ink = fg_rgb
    inactive_ink = bg_rgb if (bg_lum > 0.65 or not active_is_dark) else (255, 255, 255)
    if not active_is_dark and fg_lum < 0.35:
        active_ink = (255, 255, 255)

    art_img = _load_artwork_image(
        bg_image=None,
        halftone_preset=halftone_preset,
        matrix_px=matrix_px,
        opacity_pct=100.0,
        fallback_bg=bg_rgb,
        halftone_mask_type=halftone_mask_type,
        halftone_logo_name=halftone_logo_name,
        halftone_monogram_text=halftone_monogram_text,
        halftone_monogram_font=halftone_monogram_font,
        halftone_mask_style=halftone_mask_style,
        halftone_mask_color_mode=halftone_mask_color_mode,
        halftone_mask_color=halftone_mask_color,
        fill_color=fill_color,
        back_color=back_color,
        halftone_mask_scale=halftone_mask_scale,
    )
    eff_blur = 0.75 if (mode == "variable_dots" and not art_blur) else float(art_blur or 0.0)
    adj_img = _apply_art_adjustments(art_img, eff_blur, art_contrast, vignette, bg_rgb)
    if adj_img is not art_img:
        art_img.close()
        art_img = adj_img
    if mode == "duotone_etch":
        duo_hex = halftone_mask_color if str(halftone_mask_color_mode).lower() == "custom" else fill_color
        duo_img = _apply_duotone_art(art_img, duo_hex, bg_rgb)
        art_img.close()
        art_img = duo_img

    cell_grid_img = art_img.convert("RGB").resize((n, n), Image.Resampling.BOX)
    cell_rgb_arr = np.asarray(cell_grid_img, dtype=np.uint8)
    cell_grid_img.close()
    art_img.close()

    c_f = cell_rgb_arr.astype(np.float32) / 255.0
    c_lin = np.where(c_f <= 0.03928, c_f / 12.92, ((c_f + 0.055) / 1.055) ** 2.4)
    cell_lum = 0.2126 * c_lin[:, :, 0] + 0.7152 * c_lin[:, :, 1] + 0.0722 * c_lin[:, :, 2]

    zones = classify_qr_zones(n)
    ox = qz * s
    oy = qz * s
    base_core = max(0.25, min(0.65, float(core_ratio)))
    eff_gap = max(0.05, float(mosaic_gap)) if mode == "glass_mosaic" else float(mosaic_gap)
    gap_px = max(0.0, s * max(0.0, min(0.25, eff_gap)) * 0.5)
    tile_w = max(1.0, s - gap_px * 2.0)
    tile_rad = round(s * (0.26 if mode == "glass_mosaic" else 0.22), 2) if gap_px > 0 else 0.0

    parts: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total_px} {total_px}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">'
    ]
    if not bg_transparent:
        rx = round(total_px * (canvas_radius / 300.0), 2) if canvas_radius > 0 else 0
        rx_attr = f' rx="{rx}" ry="{rx}"' if rx > 0 else ""
        bg_hex = _rgb_to_hex(bg_rgb)
        if bleed_quiet_zone:
            edge_hex = _rgb_to_hex(tuple(int(v) for v in cell_rgb_arr[0, n // 2]))
            parts.append(f'  <rect width="{total_px}" height="{total_px}" fill="{edge_hex}"{rx_attr}/>')
            c_rad = round(max(2.0, s * 1.45), 2)
            for cx0, cy0, cx1, cy1 in _finder_cushion_boxes(n, s, ox, oy, total_px):
                cw = round(cx1 - cx0 + 1, 2)
                ch = round(cy1 - cy0 + 1, 2)
                parts.append(f'  <rect x="{cx0}" y="{cy0}" width="{cw}" height="{ch}" rx="{c_rad}" fill="{bg_hex}"/>')
        else:
            parts.append(f'  <rect width="{total_px}" height="{total_px}" fill="{bg_hex}"{rx_attr}/>')

    clear_cx = (n - 1) / 2.0
    clear_cy = (n - 1) / 2.0
    clarity = str(emblem_clarity or "textured").lower()
    ghost_r_sq = (0.24 * n) ** 2 if clarity == "soft_ghost" else -1.0
    cutout_r_sq = (0.185 * n) ** 2 if clarity == "clean_cutout" else -1.0

    for r in range(n):
        for c in range(n):
            zone = int(zones[r, c])
            if zone == ZONE_FINDER:
                continue

            bit = bool(modules[r][c])
            cell_rgb = tuple(int(v) for v in cell_rgb_arr[r, c])
            lum = float(cell_lum[r, c])
            cell_hex = _rgb_to_hex(cell_rgb)

            if zone == ZONE_ALIGNMENT and protect_alignment:
                target_rgb = active_ink if bit else inactive_ink
                prefer_dark = active_is_dark if bit else (not active_is_dark)
                ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                x = ox + c * s
                y = oy + r * s
                rad = round(s * 0.16, 2) if pip_shape != "square" else 0
                rx_attr = f' rx="{rad}"' if rad > 0 else ""
                parts.append(f'  <rect x="{x}" y="{y}" width="{s}" height="{s}" fill="{_rgb_to_hex(ink)}"{rx_attr}/>')
                continue

            tx = round(ox + c * s + gap_px, 2)
            ty = round(oy + r * s + gap_px, 2)
            tw = round(tile_w, 2)
            rx_attr = f' rx="{tile_rad}"' if tile_rad > 0 else ""
            parts.append(f'  <rect x="{tx}" y="{ty}" width="{tw}" height="{tw}" fill="{cell_hex}"{rx_attr}/>')
            if mode == "glass_mosaic":
                spec_h = round(max(1.0, tw * 0.28), 2)
                spec_r = round(max(0.5, tile_rad * 0.6), 2)
                parts.append(f'  <rect x="{tx}" y="{ty}" width="{tw}" height="{spec_h}" rx="{spec_r}" fill="#ffffff" fill-opacity="0.28"/>')

            if cutout_r_sq > 0 and zone == ZONE_DATA and ((c - clear_cx) ** 2 + (r - clear_cy) ** 2 < cutout_r_sq):
                continue

            target_rgb = active_ink if bit else inactive_ink
            prefer_dark = active_is_dark if bit else (not active_is_dark)

            if zone == ZONE_TIMING_FORMAT:
                eff_ratio = max(base_core, 0.58)
                ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=5.5, prefer_dark=prefer_dark)
                alpha_attr = ""
            elif mode == "variable_dots":
                if bit:
                    scale_boost = base_core / 0.38
                    eff_ratio = max(0.42, min(0.80, (0.46 + 0.30 * (1.0 - lum)) * scale_boost))
                    opacity = 1.0
                else:
                    if active_is_dark and lum > 0.74:
                        eff_ratio = 0.18
                        opacity = 0.35
                    else:
                        eff_ratio = max(0.28, min(0.44, base_core * (1.08 - 0.35 * lum)))
                        opacity = 0.94
                ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                alpha_attr = f' fill-opacity="{opacity:.2f}"' if opacity < 0.99 else ""
            else:
                eff_ratio = base_core if mode != "duotone_etch" else max(0.40, base_core)
                opacity = 1.0
                if adaptive:
                    if prefer_dark:
                        if lum < 0.16:
                            eff_ratio = max(0.24, eff_ratio - 0.08)
                            opacity = 0.86
                        else:
                            eff_ratio = min(0.60, eff_ratio + 0.10 * max(0.0, lum - 0.35))
                    else:
                        if lum > 0.84:
                            eff_ratio = max(0.22, eff_ratio - 0.11)
                            opacity = 0.72
                        else:
                            eff_ratio = min(0.58, eff_ratio + 0.10 * max(0.0, 0.65 - lum))
                ink = _enforce_pip_contrast(target_rgb, cell_rgb, min_ratio=4.5, prefer_dark=prefer_dark)
                alpha_attr = f' fill-opacity="{opacity:.2f}"' if opacity < 0.99 else ""

            if ghost_r_sq > 0 and zone == ZONE_DATA and ((c - clear_cx) ** 2 + (r - clear_cy) ** 2 < ghost_r_sq):
                eff_ratio = max(0.22, eff_ratio * 0.68)
                alpha_attr = ' fill-opacity="0.69"'

            pip_d = round(max(1.5, s * eff_ratio), 2)
            cx = round(ox + (c + 0.5) * s, 2)
            cy = round(oy + (r + 0.5) * s, 2)
            ink_hex = _rgb_to_hex(ink)
            _svg_pip(parts, cx, cy, pip_d, pip_shape, ink_hex, alpha_attr)

    e_hex = _rgb_to_hex(_parse_hex_rgb(eye_color or fill_color, active_ink))
    eb_hex = _rgb_to_hex(_parse_hex_rgb(eyeball_color or eye_color or fill_color, active_ink))
    bg_hex = _rgb_to_hex(bg_rgb)
    eye_coords = [(ox, oy), (ox + (n - 7) * s, oy), (ox, oy + (n - 7) * s)]
    frame_rad = round(s * 1.4, 2) if eye_frame_style == "rounded" else 0
    inner_rad = round(s * 0.8, 2) if eye_frame_style == "rounded" else 0
    ball_rad = round(s * 1.5, 2) if eyeball_style == "circle" else (round(s * 0.7, 2) if eyeball_style == "rounded" else 0)

    if bleed_quiet_zone and not bg_transparent:
        for ex, ey in eye_coords:
            parts.append(f'  <rect x="{max(0, ex - s)}" y="{max(0, ey - s)}" width="{9*s}" height="{9*s}" rx="{round(s * 1.45, 2)}" fill="{bg_hex}"/>')

    for ex, ey in eye_coords:
        f_rx = f' rx="{frame_rad}"' if frame_rad > 0 else ""
        i_rx = f' rx="{inner_rad}"' if inner_rad > 0 else ""
        b_rx = f' rx="{ball_rad}"' if ball_rad > 0 else ""
        parts.append(f'  <rect x="{ex}" y="{ey}" width="{7*s}" height="{7*s}" fill="{e_hex}"{f_rx}/>')
        if not bg_transparent:
            parts.append(f'  <rect x="{ex+s}" y="{ey+s}" width="{5*s}" height="{5*s}" fill="{bg_hex}"{i_rx}/>')
        else:
            parts.pop()
            half_s = s * 0.5
            parts.append(
                f'  <rect x="{ex + half_s}" y="{ey + half_s}" width="{6*s}" height="{6*s}" fill="none" stroke="{e_hex}" stroke-width="{s}"{f_rx}/>'
            )
        parts.append(f'  <rect x="{ex+2*s}" y="{ey+2*s}" width="{3*s}" height="{3*s}" fill="{eb_hex}"{b_rx}/>')

    parts.append("</svg>")
    return "\n".join(parts).encode("utf-8")

