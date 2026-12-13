import qrcode
import qrcode.image.svg
import math
import re
# numpy is imported lazily inside functions that need it to save ~30MB at startup
import random
from typing import Tuple

from engines.core.utils import hex_to_rgb
from engines.core.noise import (
    value_noise_1d,
    fractal_noise_1d,
    generate_deckled_rect,
    draw_crystal_frame_func
)
        

from engines.dots.gradient import CustomStyledPilImage, DiagonalGradiantColorMask
from engines.eyes import draw_eye_frame, draw_eyeball
from engines.logo import (
    PRESET_LOGO_BRAND_COLORS,
    generate_preset_logo,
    make_color_transparent,
    remove_qr_background,
    apply_logo_overlay
)
from qrcode.image.styles.moduledrawers import (
    SquareModuleDrawer, GappedSquareModuleDrawer, CircleModuleDrawer,
    RoundedModuleDrawer, VerticalBarsDrawer, HorizontalBarsDrawer
)
from qrcode.image.styles.colormasks import (
    SolidFillColorMask, VerticalGradiantColorMask, HorizontalGradiantColorMask, 
    RadialGradiantColorMask, QRColorMask
)
from PIL import Image, ImageDraw

import os


from engines.dots import MODULE_DRAWER_REGISTRY
from engines.halftone import (
    build_qr_with_min_version,
    render_halftone_qr,
)

_AUTO_ALIGN_EYE_MAP = {
    "droplet_tl": {"tl": "droplet_tl", "tr": "droplet_tr", "bl": "droplet_bl"},
    "droplet_tr": {"tl": "droplet_tr", "tr": "droplet_tl", "bl": "droplet_br"},
    "droplet_bl": {"tl": "droplet_bl", "tr": "droplet_br", "bl": "droplet_tl"},
    "droplet_br": {"tl": "droplet_br", "tr": "droplet_bl", "bl": "droplet_tr"},
    "perfect_leaf_tl": {"tl": "perfect_leaf_tl", "tr": "perfect_leaf_tr", "bl": "perfect_leaf_tr"},
    "perfect_leaf_tr": {"tl": "perfect_leaf_tr", "tr": "perfect_leaf_tl", "bl": "perfect_leaf_tl"},
    "leaf": {"tl": "leaf", "tr": "leaf_opposite", "bl": "leaf_opposite"},
    "leaf_opposite": {"tl": "leaf_opposite", "tr": "leaf", "bl": "leaf"},
    "left_rounded": {"tl": "left_rounded", "tr": "right_rounded", "bl": "left_rounded"},
    "right_rounded": {"tl": "right_rounded", "tr": "left_rounded", "bl": "right_rounded"},
    "shield": {"tl": "shield", "tr": "shield", "bl": "shield_opposite"},
    "shield_opposite": {"tl": "shield_opposite", "tr": "shield_opposite", "bl": "shield"},
}


def _resolve_auto_aligned_eye_style(style: str, corner: str, auto_align: bool) -> str:
    """Mirrors directional eye styles symmetrically per corner when auto_align is enabled."""
    if not auto_align:
        return style
    mapping = _AUTO_ALIGN_EYE_MAP.get(style)
    if mapping:
        return mapping.get(corner, style)
    return style


def apply_risograph_effect(img: Image.Image, bg: Tuple[int, int, int], box_size: int, bg_transparent: bool = False) -> Image.Image:
    """Renders offset translucent Cyan & Magenta CMYK print misregistration layers under solid QR modules."""
    import numpy as np

    dx = max(2, int(round(box_size * 0.20)))
    dy = max(2, int(round(box_size * 0.14)))
    w, h = img.size
    arr = np.asarray(img.convert("RGBA"))

    if bg_transparent:
        mask = arr[:, :, 3] > 32
    else:
        bg_arr = np.array(bg, dtype=np.int16).reshape((1, 1, 3))
        diff = np.abs(arr[:, :, :3].astype(np.int16) - bg_arr).max(axis=2)
        mask = diff > 24

    mask_u8 = (mask.astype(np.uint8) * 148)
    mask_img = Image.fromarray(mask_u8, mode="L")

    cyan_layer = Image.new("RGBA", (w, h), (0, 229, 255, 0))
    cyan_patch = Image.new("RGBA", (w, h), (0, 229, 255, 255))
    cyan_patch.putalpha(mask_img)
    cyan_layer.paste(cyan_patch, (-dx, -dy), cyan_patch)

    magenta_layer = Image.new("RGBA", (w, h), (255, 42, 133, 0))
    magenta_patch = Image.new("RGBA", (w, h), (255, 42, 133, 255))
    magenta_patch.putalpha(mask_img)
    magenta_layer.paste(magenta_patch, (dx, dy), magenta_patch)

    fg_arr = arr.copy()
    fg_arr[~mask, 3] = 0
    fg_only = Image.fromarray(fg_arr, mode="RGBA")

    out = Image.new("RGBA", (w, h), (0, 0, 0, 0) if bg_transparent else bg + (255,))
    out = Image.alpha_composite(out, cyan_layer)
    out = Image.alpha_composite(out, magenta_layer)
    out = Image.alpha_composite(out, fg_only)
    return out


def generate_styled_qr(data, fill_color="#000000", back_color="#ffffff", dot_style="square", logo_image=None, box_size=30, eye_color=None, eyeball_color=None, eye_frame_style=None, eyeball_style=None, remove_logo_bg=False, logo_bg_color="#ffffff", logo_bg_tolerance=30, logo_clear_size=0.5, gradient_type="Solid Color", fill_color_end="#000000", preset_logo="None", preset_logo_color=None, logo_card_shape="None", logo_card_padding=10, logo_size_ratio=0.18, error_correction="H", quiet_zone=4, bg_transparent=False, params=None):
    if params is None:
        params = {}
    if eye_frame_style is None: eye_frame_style = "square"
    if eyeball_style is None: eyeball_style = "square"
    
    # Generate preset logo if requested and no explicit image was provided
    has_logo = logo_image is not None or preset_logo != "None"
    if logo_image is None and preset_logo != "None":
        brand_color = PRESET_LOGO_BRAND_COLORS.get(preset_logo.lower())
        color_to_use = preset_logo_color if preset_logo_color else (brand_color if brand_color else fill_color)
        logo_image = generate_preset_logo(preset_logo, hex_to_rgb(color_to_use))

    halftone_mode = str(params.get("halftone_mode", "none") or "none").lower()
    halftone_preset = str(params.get("halftone_preset", "none") or "none").lower()
    halftone_mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    halftone_logo_name = str(params.get("halftone_logo_name", "") or "").strip()
    halftone_monogram_text = str(params.get("halftone_monogram_text", "") or "").strip()
    has_mask_art = (
        (halftone_mask_type == "logo" and halftone_logo_name and halftone_logo_name.lower() != "none")
        or (halftone_mask_type == "monogram" and bool(halftone_monogram_text))
    )
    if halftone_mode == "none" and (halftone_preset != "none" or has_mask_art):
        halftone_mode = "smooth"
    active_ht_modes = (
        "smooth",
        "mosaic",
        "variable_dots",
        "liquid_fluid",
        "glass_mosaic",
        "duotone_etch",
    )
    is_halftone = halftone_mode in active_ht_modes
    min_version = int(params.get("halftone_min_version", 0) or 0) if is_halftone else 0

    qr = build_qr_with_min_version(
        data=data,
        error_correction=error_correction,
        box_size=box_size,
        quiet_zone=quiet_zone,
        min_version=min_version,
    )

    fg = hex_to_rgb(fill_color) if str(fill_color).startswith('#') else (0, 0, 0)
    bg = hex_to_rgb(back_color) if str(back_color).startswith('#') else (255, 255, 255)

    if is_halftone:
        img = render_halftone_qr(
            modules=qr.modules,
            box_size=box_size,
            quiet_zone=quiet_zone,
            fill_color=fill_color,
            back_color=back_color,
            bg_transparent=bg_transparent,
            bg_image=params.get("bg_image"),
            bg_image_opacity=params.get("bg_image_opacity", 100),
            halftone_mode=halftone_mode,
            halftone_preset=halftone_preset,
            core_ratio=params.get("halftone_core_ratio", 0.38),
            pip_shape=params.get("halftone_pip_shape", "circle"),
            adaptive=params.get("halftone_adaptive", True),
            protect_alignment=params.get("halftone_protect_alignment", True),
            mosaic_gap=params.get("halftone_mosaic_gap", 0.06),
            has_logo=has_logo,
            logo_size_ratio=logo_size_ratio,
            logo_clear_size=logo_clear_size,
            halftone_mask_type=halftone_mask_type,
            halftone_logo_name=halftone_logo_name,
            halftone_monogram_text=halftone_monogram_text,
            halftone_monogram_font=str(params.get("halftone_monogram_font", "Outfit (Modern)") or "Outfit (Modern)"),
            halftone_mask_style=str(params.get("halftone_mask_style", "soft_card") or "soft_card"),
            halftone_mask_color_mode=str(params.get("halftone_mask_color_mode", "brand") or "brand"),
            halftone_mask_color=str(params.get("halftone_mask_color", "#6366f1") or "#6366f1"),
            emblem_clarity=str(params.get("halftone_emblem_clarity", "textured") or "textured"),
            bleed_quiet_zone=bool(params.get("halftone_bleed_quiet_zone") if params.get("halftone_bleed_quiet_zone") is not None else True),
            art_blur=float(params.get("halftone_art_blur", 0.0) or 0.0),
            art_contrast=float(params.get("halftone_art_contrast", 100.0) if params.get("halftone_art_contrast") is not None else 100.0),
            vignette=float(params.get("halftone_vignette", 0.0) or 0.0),
            halftone_mask_scale=float(params.get("halftone_mask_scale") if params.get("halftone_mask_scale") is not None else 1.0),
        )
    else:
        # Clear modules under the logo to prevent dots showing through
        if has_logo and logo_clear_size >= 0:
            modules_count = len(qr.modules)
            cx = (modules_count - 1) / 2.0
            cy = (modules_count - 1) / 2.0
            
            # The logo is scaled to logo_size_ratio of the total image width (modules + 2 * quiet_zone)
            logo_module_width = (modules_count + 2 * quiet_zone) * logo_size_ratio
            
            # We clear a circular area based on L2 distance squared
            clear_radius = (logo_module_width / 2.0) + logo_clear_size
            clear_radius_sq = clear_radius * clear_radius
            
            for y in range(modules_count):
                dy = y - cy
                dy_sq = dy * dy
                for x in range(modules_count):
                    dx = x - cx
                    
                    if dx*dx + dy_sq < clear_radius_sq:
                        # Do not clear the corner eyes
                        if not (x < 8 and y < 8) and not (x > modules_count - 9 and y < 8) and not (x < 8 and y > modules_count - 9):
                            qr.modules[y][x] = False

        if box_size == 1 or (box_size <= 2 and dot_style in ("sparkle", "sleek_dash", "minimal_dots", "hollow_dots", "crossstitch")):
            drawer_class = SquareModuleDrawer
        else:
            drawer_class = MODULE_DRAWER_REGISTRY.get(dot_style, SquareModuleDrawer)
        drawer = drawer_class()
        
        if gradient_type == "Solid Color" or not fill_color_end or fill_color_end == fill_color:
            fg_end = fg
        elif fill_color_end == "#000000" and fill_color.lower() in ["#ffffff", "#fff"]:
            fg_end = fg
        else:
            fg_end = hex_to_rgb(fill_color_end) if str(fill_color_end).startswith('#') else fg

        if gradient_type in ["Vertical Gradient", "Linear Vertical"]:
            color_mask = VerticalGradiantColorMask(back_color=bg, top_color=fg, bottom_color=fg_end)
        elif gradient_type in ["Horizontal Gradient", "Linear Horizontal"]:
            color_mask = HorizontalGradiantColorMask(back_color=bg, left_color=fg, right_color=fg_end)
        elif gradient_type in ["Radial Gradient", "Radial Center"]:
            color_mask = RadialGradiantColorMask(back_color=bg, center_color=fg, edge_color=fg_end)
        elif gradient_type in ["Diagonal (TL to BR)", "Diagonal Gradient"]:
            color_mask = DiagonalGradiantColorMask(back_color=bg, start_color=fg, end_color=fg_end, direction="TL_BR")
        elif gradient_type in ["Diagonal (TR to BL)"]:
            color_mask = DiagonalGradiantColorMask(back_color=bg, start_color=fg, end_color=fg_end, direction="TR_BL")
        else:
            color_mask = SolidFillColorMask(back_color=bg, front_color=fg)

        needs_supersample = (
            box_size >= 2
            and dot_style != "square"
            and (box_size < 4 or box_size % 2 == 1)
        )
        if needs_supersample:
            render_s = 6 if box_size <= 3 else box_size * 2
            qr.box_size = render_s
            total_mods = len(qr.modules) + 2 * quiet_zone
            img = qr.make_image(
                image_factory=CustomStyledPilImage,
                module_drawer=drawer,
                color_mask=color_mask,
            ).convert("RGBA")
            target_px = total_mods * box_size
            if img.size != (target_px, target_px):
                img = img.resize((target_px, target_px), Image.Resampling.LANCZOS)
            qr.box_size = box_size
        else:
            img = qr.make_image(
                image_factory=CustomStyledPilImage,
                module_drawer=drawer,
                color_mask=color_mask,
            ).convert("RGBA")
    
    # Custom Eyes
    # The eyes are 7x7 modules at top-left, top-right, and bottom-left.
    border_modules = quiet_zone
    s = box_size
    modules_count = len(qr.modules)
    
    eye_positions = [
        (border_modules, border_modules), # Top-Left
        (modules_count + border_modules - 7, border_modules), # Top-Right
        (border_modules, modules_count + border_modules - 7) # Bottom-Left
    ]
    
    draw = ImageDraw.Draw(img)
    eye_rgb = hex_to_rgb(eye_color) if eye_color and str(eye_color).startswith('#') else fg
    eyeball_rgb = hex_to_rgb(eyeball_color) if eyeball_color and str(eyeball_color).startswith('#') else eye_rgb
    
    # Ensure eyes and eyeballs have contrast against background
    bg_lum = bg[0]*0.299 + bg[1]*0.587 + bg[2]*0.114
    if eye_rgb == bg or (eye_color == "#000000" and fg != (0, 0, 0) and bg_lum < 128):
        eye_rgb = fg
    if eyeball_rgb == bg or (eyeball_color == "#000000" and fg != (0, 0, 0) and bg_lum < 128):
        eyeball_rgb = eye_rgb
    
    # Save globals to avoid overwriting across iterations
    global_eye_frame_style = eye_frame_style
    global_eyeball_style = eyeball_style
    global_eye_rgb = eye_rgb
    global_eyeball_rgb = eyeball_rgb

    # We will erase the existing eyes and draw new ones
    for ex, ey in eye_positions:
        px = ex * s
        py = ey * s
        
        # Determine corner position
        corner = "tl"
        if ex > border_modules and ey == border_modules:
            corner = "tr"
        elif ex == border_modules and ey > border_modules:
            corner = "bl"

        # Apply specific styling if eyes are not linked
        link_eyes = params.get("link_eyes", True)
        auto_align_eyes = params.get("auto_align_eyes", True)
        
        # Reset to globals at start of each iteration
        eye_frame_style = global_eye_frame_style
        eyeball_style = global_eyeball_style
        eye_rgb = global_eye_rgb
        eyeball_rgb = global_eyeball_rgb

        if not link_eyes:
            pos_frame = params.get(f"eye_frame_style_{corner}")
            if pos_frame:
                eye_frame_style = pos_frame
            pos_eball = params.get(f"eyeball_style_{corner}")
            if pos_eball:
                eyeball_style = pos_eball
            pos_ecol = params.get(f"eye_color_{corner}")
            if pos_ecol:
                eye_rgb = hex_to_rgb(pos_ecol) if str(pos_ecol).startswith('#') else fg
            pos_ebcol = params.get(f"eyeball_color_{corner}")
            if pos_ebcol:
                eyeball_rgb = hex_to_rgb(pos_ebcol) if str(pos_ebcol).startswith('#') else eye_rgb

        # Restore the aliases used further down the file
        current_eye_frame_style = _resolve_auto_aligned_eye_style(eye_frame_style, corner, auto_align_eyes)
        current_eyeball_style = _resolve_auto_aligned_eye_style(eyeball_style, corner, auto_align_eyes)
        render_corner = corner if auto_align_eyes else "tl"
        current_eye_rgb = eye_rgb
        current_eyeball_rgb = eyeball_rgb

        if is_halftone and bg_transparent:
            eye_patch = Image.new("RGBA", (7 * s, 7 * s), bg + (255,))
            patch_draw = ImageDraw.Draw(eye_patch)
            draw_eye_frame(patch_draw, 0, 0, s, current_eye_frame_style, current_eye_rgb, bg, img=eye_patch, corner=render_corner)
            draw_eyeball(patch_draw, 2 * s, 2 * s, 0, 0, s, current_eyeball_style, current_eyeball_rgb, bg, img=eye_patch)
            eye_patch = remove_qr_background(eye_patch, back_color)
            draw.rectangle([px, py, px + 7 * s - 1, py + 7 * s - 1], fill=bg + (0,))
            img.paste(eye_patch, (px, py), eye_patch)
            eye_patch.close()
        else:
            # Erase existing eye
            draw.rectangle([px, py, px + 7*s - 1, py + 7*s - 1], fill=bg + (255,))
            
            # Draw outer frame
            draw_eye_frame(draw, px, py, s, current_eye_frame_style, current_eye_rgb, bg, img=img, corner=render_corner)

            # Draw inner eyeball
            ebx = px + 2*s
            eby = py + 2*s
            draw_eyeball(draw, ebx, eby, px, py, s, current_eyeball_style, current_eyeball_rgb, bg, img=img)

    if bg_transparent and not is_halftone:
        img = remove_qr_background(img, back_color)

    if params.get("effect_risograph", False) and not is_halftone:
        img = apply_risograph_effect(img, bg=bg, box_size=s, bg_transparent=bg_transparent)

    if logo_image:
        img = apply_logo_overlay(
            img, logo_image,
            remove_logo_bg=remove_logo_bg,
            logo_bg_color=logo_bg_color,
            logo_bg_tolerance=logo_bg_tolerance,
            logo_size_ratio=logo_size_ratio,
            logo_card_shape=logo_card_shape,
            logo_card_padding=logo_card_padding,
            bg=bg
        )

    return img

def sanitize_svg_color(color_str: str, default: str = "#000000") -> str:
    """Sanitizes color strings to prevent XML/SVG injection (XSS)."""
    if not color_str or not isinstance(color_str, str):
        return default
    color_str = color_str.strip()
    # Check if valid hex color (#fff, #ffffff, #ffffffaa)
    if re.match(r"^#[0-9a-fA-F]{3,8}$", color_str):
        return color_str
    # Check if valid rgb / rgba color
    if re.match(r"^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)$", color_str):
        return color_str
    # Check if standard safe CSS color name (alphanumeric only)
    if re.match(r"^[a-zA-Z]{3,20}$", color_str) and color_str.lower() in [
        "black", "white", "red", "green", "blue", "yellow", "orange", "purple", "gray", "grey", "transparent"
    ]:
        return color_str
    return default

def generate_svg_qr(data, fill_color="#000000", back_color="#ffffff", box_size=30, bg_transparent=False, error_correction="H", quiet_zone=4, canvas_radius=0):
    """Generates a raw SVG QR code (without custom styled dots or frames)"""
    _ec_map = {
        "L": qrcode.constants.ERROR_CORRECT_L,
        "M": qrcode.constants.ERROR_CORRECT_M,
        "Q": qrcode.constants.ERROR_CORRECT_Q,
        "H": qrcode.constants.ERROR_CORRECT_H,
    }
    ec_level = _ec_map.get(error_correction, qrcode.constants.ERROR_CORRECT_M)
    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        error_correction=ec_level,
        box_size=box_size,
        border=quiet_zone,
        image_factory=factory
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image()
    svg_str = img.to_string().decode('utf-8')
    
    # 1. Replace width and height to be 100% and responsive with aspect-ratio constraint
    svg_str = re.sub(r'width="[^"]+"', 'width="100%"', svg_str, count=1)
    svg_str = re.sub(r'height="[^"]+"', 'height="100%"', svg_str, count=1)
    if 'style=' not in svg_str:
        svg_str = svg_str.replace('<svg ', '<svg style="max-width: 100%; max-height: 100vh; height: auto;" ', 1)
    
    safe_fill = sanitize_svg_color(fill_color, "#000000")
    safe_back = sanitize_svg_color(back_color, "#ffffff")

    # 2. Add custom fill color to paths (replacing standard black style="fill:#000000;...")
    svg_str = svg_str.replace("fill:#000000", f"fill:{safe_fill}")
    
    # 3. Add background color rect matching back_color if not transparent
    if not bg_transparent:
        match = re.search(r'viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"', svg_str)
        if match:
            v_w = float(match.group(1))
            v_h = float(match.group(2))
            rx = v_w * (canvas_radius / 300.0) if canvas_radius > 0 else 0
            total_svg_mods = max(1, len(qr.modules) + 2 * quiet_zone)
            max_safe_rx = (v_w / total_svg_mods) * max(0, quiet_zone) * 3.4142
            rx = min(rx, max_safe_rx)
            if rx > 0:
                rect_str = f'<rect width="{v_w}" height="{v_h}" fill="{safe_back}" rx="{rx}" ry="{rx}"/>'
            else:
                rect_str = f'<rect width="{v_w}" height="{v_h}" fill="{safe_back}"/>'
            tag_end = svg_str.find('>')
            if tag_end != -1:
                svg_str = svg_str[:tag_end+1] + "\n  " + rect_str + svg_str[tag_end+1:]
            
    return svg_str.encode('utf-8')
