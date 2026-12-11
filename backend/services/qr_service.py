import io
import gc
import base64
import logging
import hashlib
import json
import threading
from collections import OrderedDict
from functools import lru_cache

logger = logging.getLogger(__name__)
from PIL import Image, ImageDraw, ImageFilter
# Guard against Decompression Bomb Denial of Service (safely accommodates 8K / 8192px and shadow bounds up to 250M pixels)
Image.MAX_IMAGE_PIXELS = 250_000_000
from qr_engine import generate_styled_qr, generate_svg_qr, hex_to_rgb
from frame_engine import apply_layout_frame, apply_text_frame
from engines.frames.silhouette import apply_silhouette_frame
from engines.frames.silhouette_svg import (
    can_emit_vector_silhouette,
    generate_silhouette_svg,
)
from engines.animation import render_animated_qr_gif, resolve_gif_bg_hex
from engines.halftone import (
    build_qr_with_min_version,
    generate_halftone_mosaic_svg,
    verify_and_tune_halftone,
)


ACTIVE_HALFTONE_MODES = (
    "smooth",
    "mosaic",
    "variable_dots",
    "liquid_fluid",
    "glass_mosaic",
    "duotone_etch",
)


def _invert_hex(h: str) -> str:
    try:
        h_clean = str(h).lstrip("#")
        if len(h_clean) == 3:
            h_clean = "".join(c * 2 for c in h_clean)
        if len(h_clean) == 6:
            r, g, b = int(h_clean[0:2], 16), int(h_clean[2:4], 16), int(h_clean[4:6], 16)
            return f"#{255 - r:02x}{255 - g:02x}{255 - b:02x}"
    except Exception:
        pass
    return h


def _resolve_effective_colors(params: dict) -> tuple[str, str, str, str, str, str]:
    """Resolve (fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_col) with invert_colors."""
    fill_color = params.get("dots_color", "#000000")
    back_color = params.get("bg_color", "#ffffff")
    fill_color_end = params.get("dots_color_end", fill_color)
    eye_col = params.get("eye_color", fill_color)
    eyeball_col = params.get("eyeball_color", eye_col)
    sil_color = str(params.get("silhouette_color", "#2563eb") or "#2563eb")

    if params.get("invert_colors", False):
        orig_fill = fill_color
        fill_color, back_color = back_color, fill_color
        fill_color_end = _invert_hex(fill_color_end)
        if eye_col == orig_fill or not params.get("eye_color"):
            eye_col = fill_color
        else:
            eye_col = _invert_hex(eye_col)
        if eyeball_col == orig_fill or eyeball_col == eye_col or not params.get("eyeball_color"):
            eyeball_col = eye_col
        else:
            eyeball_col = _invert_hex(eyeball_col)
        sil_color = _invert_hex(sil_color)

    if back_color.lower() in ["#000000", "#1e1f22", "#111111", "#000", "#111"] and fill_color.lower() in ["#ffffff", "#fff"]:
        if eye_col == "#000000":
            eye_col = fill_color
        if eyeball_col == "#000000":
            eyeball_col = eye_col

    return fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_color


def _effective_halftone_mode(p: dict) -> str:
    mode = str(p.get("halftone_mode", "none") or "none").lower()
    preset = str(p.get("halftone_preset", "none") or "none").lower()
    mask_type = str(p.get("halftone_mask_type", "preset") or "preset").lower()
    logo_name = str(p.get("halftone_logo_name", "") or "").strip()
    monogram_text = str(p.get("halftone_monogram_text", "") or "").strip()
    has_mask_art = (
        (mask_type == "logo" and bool(logo_name) and logo_name.lower() != "none")
        or (mask_type == "monogram" and bool(monogram_text))
    )
    if mode == "none" and (preset != "none" or has_mask_art):
        return "smooth"
    return mode if mode in ACTIVE_HALFTONE_MODES else "none"

class SimpleLRUCache:
    """Thread-safe in-memory LRU cache for rendered QR binaries."""
    def __init__(self, maxsize: int = 1024):
        self.maxsize = maxsize
        self.cache = OrderedDict()
        self.lock = threading.Lock()

    def get(self, key: str):
        with self.lock:
            if key in self.cache:
                self.cache.move_to_end(key)
                return self.cache[key]
            return None

    def set(self, key: str, value: bytes):
        with self.lock:
            if key in self.cache:
                self.cache.move_to_end(key)
            self.cache[key] = value
            if len(self.cache) > self.maxsize:
                self.cache.popitem(last=False)

    def clear(self):
        with self.lock:
            self.cache.clear()

_qr_image_cache = SimpleLRUCache(maxsize=1024)
_qr_svg_cache = SimpleLRUCache(maxsize=1024)
_qr_gif_cache = SimpleLRUCache(maxsize=256)

def _compute_cache_key(data: str, params: dict, prefix: str = "img") -> str:
    clean_params = {}
    for k, v in params.items():
        if k in ("logo_image", "bg_image"):
            if isinstance(v, Image.Image):
                img_hash = hashlib.md5(v.tobytes()).hexdigest()
                clean_params[k] = f"pil_{v.size}_{v.mode}_{img_hash}"
            elif isinstance(v, str):
                clean_params[k] = hashlib.md5(v.encode('utf-8')).hexdigest() if len(v) > 64 else v
            else:
                clean_params[k] = str(v)
        elif isinstance(v, (str, int, float, bool)) or v is None:
            clean_params[k] = v
        elif isinstance(v, (list, tuple)):
            clean_params[k] = list(v)
        elif isinstance(v, dict):
            clean_params[k] = {str(dk): str(dv) for dk, dv in sorted(v.items())}
    serialized = json.dumps({"d": data, "p": clean_params}, sort_keys=True)
    return f"{prefix}:{hashlib.md5(serialized.encode('utf-8')).hexdigest()}"

def apply_canvas_effects(img: Image.Image, params: dict) -> Image.Image:
    sil_active = str(params.get("silhouette_style", "none") or "none").lower() != "none"
    canvas_radius = params.get("canvas_radius", 0)
    canvas_border_width = params.get("canvas_border_width", 0)
    canvas_border_color = params.get("canvas_border_color", "#000000")
    canvas_border_radius = params.get("canvas_border_radius", 16)
    effect_shadow = params.get("effect_shadow", "none")
    if params.get("bg_transparent", False):
        effect_shadow = "none"
    # When a silhouette is active without an outer rectangular border:
    # 1) Contour-hugging shadow already rendered inside apply_silhouette_frame.
    # 2) Never clip transparent silhouettes with the default rectangular canvas_radius.
    if sil_active and canvas_border_width <= 0:
        effect_shadow = "none"
        if params.get("bg_transparent", False):
            return img
    effect_shadow_color = params.get("effect_shadow_color", "rgba(0,0,0,0.15)")

    if canvas_radius <= 0 and canvas_border_width <= 0 and effect_shadow == "none":
        return img

    w, h = img.size
    b_width = canvas_border_width
    base_img = img.convert("RGBA")
    inner_w = w + b_width * 2
    inner_h = h + b_width * 2

    active_radius = canvas_radius if ("canvas_radius" in params) else canvas_border_radius
    if params.get("_pre_scaled", False):
        border_r = int(round(active_radius)) if b_width > 0 else int(round(canvas_radius))
    elif b_width > 0:
        border_r = int(active_radius * (w / 300.0))
    else:
        border_r = int(canvas_radius * (w / 300.0))

    has_any_frame = (
        sil_active
        or (str(params.get("frame_style", "none") or "none").lower() != "none")
        or (str(params.get("text_style", "none") or "none").lower() != "none")
    )
    if not has_any_frame:
        qz_val = int(params.get("quiet_zone", 4) if params.get("quiet_zone") is not None else 4)
        s_val = max(1, int(params.get("box_size", 10) or 10))
        max_safe_unframed_r = b_width + int(qz_val * s_val * 3.4142)
        border_r = min(border_r, max_safe_unframed_r)

    border_r = max(0, min(border_r, min(inner_w, inner_h) // 2))
    inner_r = max(0, border_r - b_width)
    
    frame_layer = Image.new("RGBA", (inner_w, inner_h), (0, 0, 0, 0))
    f_draw = ImageDraw.Draw(frame_layer)
    
    if b_width > 0:
        border_rgb = hex_to_rgb(canvas_border_color) if str(canvas_border_color).startswith("#") else (0, 0, 0)
        f_draw.rounded_rectangle([0, 0, inner_w - 1, inner_h - 1], radius=border_r, fill=border_rgb + (255,))
        
        # Concentric inner rounded mask for pasting the QR code
        inner_mask = Image.new("L", (w, h), 0)
        im_draw = ImageDraw.Draw(inner_mask)
        im_draw.rounded_rectangle([0, 0, w - 1, h - 1], radius=inner_r, fill=255)
        frame_layer.paste(base_img, (b_width, b_width), inner_mask)
    else:
        frame_layer.paste(base_img, (b_width, b_width))
        
    mask = Image.new("L", (inner_w, inner_h), 0)
    m_draw = ImageDraw.Draw(mask)
    m_draw.rounded_rectangle([0, 0, inner_w - 1, inner_h - 1], radius=border_r, fill=255)
    
    canvas_result = Image.new("RGBA", (inner_w, inner_h), (0, 0, 0, 0))
    canvas_result.paste(frame_layer, (0, 0), mask)

    if effect_shadow == "none":
        return canvas_result
        
    scale = w / 300.0
    # Cap blur radius and offset to prevent runaway allocation on 4K/8K images
    raw_blur = (25 if effect_shadow == "soft" else (35 if effect_shadow == "elevated" else 30)) * scale
    blur_r = max(1, min(160, int(raw_blur)))
    raw_offset = (12 if effect_shadow == "elevated" else (6 if effect_shadow == "soft" else 0)) * scale
    offset_y = max(0, min(80, int(raw_offset)))
    margin = blur_r * 2
    
    full_w = inner_w + margin * 2
    full_h = inner_h + margin * 2 + offset_y
    
    s_color = str(effect_shadow_color).strip()
    if s_color.startswith("#"):
        clean_hex = s_color.lstrip("#")[:6]
        if len(clean_hex) == 6 and all(c in "0123456789abcdefABCDEF" for c in clean_hex):
            shadow_rgb = hex_to_rgb(clean_hex)
        else:
            shadow_rgb = (0, 102, 255) if effect_shadow == "neon" else (0, 0, 0)
    elif s_color.startswith("rgb"):
        try:
            parts = s_color.split("(")[1].split(")")[0].split(",")
            shadow_rgb = tuple(int(float(p.strip())) for p in parts[:3])
        except Exception:
            shadow_rgb = (0, 102, 255) if effect_shadow == "neon" else (0, 0, 0)
    else:
        shadow_rgb = (0, 102, 255) if effect_shadow == "neon" else (0, 0, 0)
        
    s_alpha = 100 if effect_shadow == "soft" else (170 if effect_shadow == "elevated" else 220)
    
    s_mask = Image.new("L", (inner_w, inner_h), 0)
    sm_draw = ImageDraw.Draw(s_mask)
    sm_draw.rounded_rectangle([0, 0, inner_w - 1, inner_h - 1], radius=border_r, fill=s_alpha)
    
    s_block = Image.new("RGBA", (inner_w, inner_h), shadow_rgb + (255,))
    
    # Fast shadow optimization: for large canvases, downscale the shadow block before Gaussian blur
    down_factor = max(1, min(4, int(scale)))
    if down_factor > 1 and blur_r >= 8:
        small_w = max(1, full_w // down_factor)
        small_h = max(1, full_h // down_factor)
        small_inner_w = max(1, inner_w // down_factor)
        small_inner_h = max(1, inner_h // down_factor)
        small_margin = margin // down_factor
        small_offset_y = offset_y // down_factor
        small_blur_r = max(1, blur_r // down_factor)

        small_s_mask = s_mask.resize((small_inner_w, small_inner_h), Image.Resampling.BILINEAR)
        small_s_block = Image.new("RGBA", (small_inner_w, small_inner_h), shadow_rgb + (255,))
        small_shadow_canvas = Image.new("RGBA", (small_w, small_h), (0, 0, 0, 0))
        small_shadow_canvas.paste(small_s_block, (small_margin, small_margin + small_offset_y), small_s_mask)
        small_shadow_canvas = small_shadow_canvas.filter(ImageFilter.GaussianBlur(small_blur_r))
        shadow_canvas = small_shadow_canvas.resize((full_w, full_h), Image.Resampling.BILINEAR)
    else:
        shadow_canvas = Image.new("RGBA", (full_w, full_h), (0, 0, 0, 0))
        shadow_canvas.paste(s_block, (margin, margin + offset_y), s_mask)
        shadow_canvas = shadow_canvas.filter(ImageFilter.GaussianBlur(blur_r))
    
    shadow_canvas.paste(canvas_result, (margin, margin), canvas_result)
    return shadow_canvas

def generate_qr_image(data: str, params: dict) -> io.BytesIO:
    """
    Generates a QR code image based on the provided parameters.
    Utilizes an in-memory LRU cache to return cached byte buffers instantly.
    """
    params = dict(params or {})
    ht_mode = _effective_halftone_mode(params)
    if params.get("halftone_auto_tune", False) and ht_mode != "none":
        tuned = verify_and_tune_halftone(data, {**params, "halftone_auto_tune": False}, generate_qr_image)
        params["halftone_core_ratio"] = tuned["recommended_core_ratio"]
        params["halftone_auto_tune"] = False

    cache_key = _compute_cache_key(data, params, prefix="img")
    cached_bytes = _qr_image_cache.get(cache_key)
    if cached_bytes is not None:
        return io.BytesIO(cached_bytes)

    logo_image = params.get("logo_image")
    logo_pil = None
    if logo_image:
        if isinstance(logo_image, str) and logo_image.startswith("data:image"):
            try:
                header, encoded = logo_image.split(",", 1)
                image_data = base64.b64decode(encoded)
                logo_pil = Image.open(io.BytesIO(image_data))
            except Exception as e:
                logger.warning(f"Error decoding base64 logo: {e}")
        elif isinstance(logo_image, str):
            try:
                image_data = base64.b64decode(logo_image)
                logo_pil = Image.open(io.BytesIO(image_data))
            except Exception as e:
                logger.warning(f"Error decoding raw base64 logo: {e}")
        elif isinstance(logo_image, Image.Image):
            logo_pil = logo_image

    if logo_pil is not None:
        if logo_pil.width > 2048 or logo_pil.height > 2048:
            logo_pil.thumbnail((2048, 2048), Image.Resampling.LANCZOS)

    fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_color_resolved = _resolve_effective_colors(params)

    def _build_image(p: dict) -> Image.Image:
        p_ht_mode = _effective_halftone_mode(p)
        p_is_halftone = p_ht_mode in ACTIVE_HALFTONE_MODES

        # 1. Generate base styled QR
        base_qr = generate_styled_qr(
            data=data,
            fill_color=fill_color,
            back_color=back_color,
            dot_style=p.get("dots_style", "square"),
            logo_image=logo_pil,
            box_size=p.get("box_size", 10),
            eye_color=eye_col,
            eyeball_color=eyeball_col,
            eye_frame_style=p.get("eye_frame_style", "square"),
            eyeball_style=p.get("eyeball_style", "square"),
            remove_logo_bg=p.get("remove_logo_bg", False),
            gradient_type=p.get("gradient_type", "Solid Color"),
            fill_color_end=fill_color_end,
            preset_logo=p.get("preset_logo", "None"),
            preset_logo_color=p.get("preset_logo_color"),
            logo_card_shape=p.get("logo_card_shape", "None"),
            logo_card_padding=p.get("logo_card_padding", 10),
            logo_size_ratio=p.get("logo_size_ratio", 0.18),
            logo_clear_size=0.5 if p.get("logo_clear_size") is None else p.get("logo_clear_size"),
            logo_bg_color=p.get("logo_bg_color", "#ffffff"),
            logo_bg_tolerance=p.get("logo_bg_tolerance", 30),
            error_correction=p.get("error_correction", "H"),
            quiet_zone=p.get("quiet_zone", 4),
            bg_transparent=(p.get("bg_transparent", False) if p_is_halftone else (True if p.get("bg_image") else p.get("bg_transparent", False))),
            params=p,
        )
        
        # 2. Apply Background Image Overlay (Option A - Pillow Blending, skipped when Halftone renders bg_image directly)
        if p.get("bg_image") and not p_is_halftone:
            try:
                from PIL import ImageEnhance, ImageChops
                
                # Load background image
                raw_bg = p["bg_image"]
                bg_data = base64.b64decode(raw_bg.split(",")[1]) if "," in raw_bg else base64.b64decode(raw_bg)
                bg_img = Image.open(io.BytesIO(bg_data)).convert("RGBA")
                if bg_img.width > 2048 or bg_img.height > 2048:
                    bg_img.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
                
                # Cover-crop to match base_qr size with aspect ratio preservation
                qr_w, qr_h = base_qr.size
                bg_w, bg_h = bg_img.size
                scale = max(float(qr_w) / float(bg_w), float(qr_h) / float(bg_h))
                new_w = max(1, int(round(bg_w * scale)))
                new_h = max(1, int(round(bg_h * scale)))
                bg_resized = bg_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
                
                crop_x = (new_w - qr_w) // 2
                crop_y = (new_h - qr_h) // 2
                bg_cropped = bg_resized.crop((crop_x, crop_y, crop_x + qr_w, crop_y + qr_h))
                bg_img.close()
                bg_resized.close()
                bg_img = bg_cropped
                
                # Adjust opacity of background if provided (percentage 0-100)
                opacity_val = p.get("bg_image_opacity", 100)
                opacity = float(opacity_val) / 100.0
                
                if opacity < 1.0:
                    alpha = bg_img.split()[3]
                    alpha = ImageEnhance.Brightness(alpha).enhance(opacity)
                    bg_img.putalpha(alpha)
                
                # Blend mode handling (supports both bg_blend_mode and bg_image_blend_mode)
                blend_mode = p.get("bg_blend_mode") or p.get("bg_image_blend_mode", "normal")
                
                if blend_mode == "multiply":
                    comp_rgb = ImageChops.multiply(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    final_comp = bg_img.copy()
                    final_comp.paste(comp_rgb, (0, 0), mask=base_qr.split()[3])
                    base_qr = final_comp
                elif blend_mode == "screen":
                    comp_rgb = ImageChops.screen(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    final_comp = bg_img.copy()
                    final_comp.paste(comp_rgb, (0, 0), mask=base_qr.split()[3])
                    base_qr = final_comp
                elif blend_mode == "overlay":
                    try:
                        comp_rgb = ImageChops.overlay(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    except AttributeError:
                        comp_rgb = ImageChops.screen(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    final_comp = bg_img.copy()
                    final_comp.paste(comp_rgb, (0, 0), mask=base_qr.split()[3])
                    base_qr = final_comp
                elif blend_mode == "soft_light":
                    try:
                        comp_rgb = ImageChops.soft_light(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    except AttributeError:
                        comp_rgb = ImageChops.screen(bg_img.convert("RGB"), base_qr.convert("RGB"))
                    final_comp = bg_img.copy()
                    final_comp.paste(comp_rgb, (0, 0), mask=base_qr.split()[3])
                    base_qr = final_comp
                else: # normal
                    comp = Image.new("RGBA", base_qr.size)
                    comp.paste(bg_img, (0, 0), bg_img)
                    comp.paste(base_qr, (0, 0), base_qr)
                    base_qr = comp
                    
            except Exception as e:
                logger.warning(f"Error applying background image: {e}")

        # 3. Apply Silhouette Camouflage Frame OR Layout Frame
        sil_style = str(p.get("silhouette_style", "none") or "none").lower()
        if sil_style != "none":
            s_px = max(1, int(p.get("box_size", 10) or 10))
            qz_val = int(p.get("quiet_zone", 4) if p.get("quiet_zone") is not None else 4)
            est_modules = max(21, int(round(base_qr.width / float(s_px))) - 2 * qz_val)
            eff_dot_style = p.get("dots_style", "square")
            if p_is_halftone and eff_dot_style == "square":
                eff_dot_style = str(p.get("halftone_pip_shape", "circle") or "circle")
            base_qr = apply_silhouette_frame(
                base_qr,
                silhouette_style=sil_style,
                modules_count=est_modules,
                box_size=s_px,
                quiet_zone=qz_val,
                dot_style=eff_dot_style,
                dots_color=fill_color,
                dots_color_end=fill_color_end,
                gradient_type=p.get("gradient_type", "Solid Color"),
                bg_color=back_color,
                bg_transparent=p.get("bg_transparent", False),
                frame_color=p.get("frame_color", "#18181b"),
                silhouette_color_mode=p.get("silhouette_color_mode", "match_dots"),
                silhouette_color=sil_color_resolved,
                silhouette_outline=bool(p.get("silhouette_outline", True)),
                silhouette_density=float(p.get("silhouette_density", 0.48)),
                silhouette_surface=str(p.get("silhouette_surface", "clean") or "clean"),
                silhouette_faux_scale=str(p.get("silhouette_faux_scale", "auto") or "auto"),
                silhouette_outline_weight=str(p.get("silhouette_outline_weight", "medium") or "medium"),
                effect_shadow=str(p.get("effect_shadow", "none") or "none"),
                effect_shadow_color=str(p.get("effect_shadow_color", "rgba(0,0,0,0.2)") or "rgba(0,0,0,0.2)"),
                canvas_border_width=int(p.get("canvas_border_width", 0) or 0),
            )
        elif p.get("frame_style") and p.get("frame_style") != "none":
            base_qr = apply_layout_frame(
                base_qr,
                layout_template=p.get("frame_style"),
                frame_color=p.get("frame_color", "#000000"),
                padding=p.get("frame_padding", 20),
                corner_radius=p.get("frame_radius", 15),
                border_thickness=p.get("frame_border", 10),
                scale_factor=p.get("scale_factor", 1.0),
            )
            
        # 3. Apply Text Frame
        if p.get("text_style") and p.get("text_style") != "none":
            base_qr = apply_text_frame(
                base_qr,
                text_template=p.get("text_style"),
                frame_color=p.get("frame_color", "#000000"),
                text=p.get("frame_text", "SCAN ME"),
                text_color=p.get("frame_text_color", "#ffffff"),
                text_size=p.get("frame_text_size", 40),
                padding=p.get("frame_padding", 20),
                corner_radius=p.get("frame_radius", 15),
                border_thickness=p.get("frame_border", 10),
                top_text=p.get("top_text", "SCAN ME"),
                font_name=p.get("font_name", "Outfit-Bold.ttf"),
                scale_factor=p.get("scale_factor", 1.0),
                silhouette_style=sil_style,
                bg_color_canvas=back_color,
                bg_transparent=bool(p.get("bg_transparent", False)),
                effect_shadow=str(p.get("effect_shadow", "none") or "none"),
            )

        # 4. Apply Canvas Effects (Shadow, Corner Radius, Outer Border)
        base_qr = apply_canvas_effects(base_qr, p)
        return base_qr

    # Helper to apply canonical (box_size=10 calibrated) design scale cleanly once without double-scaling
    def _scale_design_params(target_p: dict, d_scale: float, include_frames: bool = True) -> None:
        target_p["scale_factor"] = d_scale
        target_p["_pre_scaled"] = True
        if include_frames:
            base_padding = target_p.get("frame_padding", 20)
            target_p["frame_padding"] = int(round(base_padding * d_scale))
            base_radius = target_p.get("frame_radius", 15)
            target_p["frame_radius"] = max(0, int(round(base_radius * d_scale)))
            base_border = target_p.get("frame_border", 10)
            target_p["frame_border"] = max(1, int(round(base_border * d_scale))) if base_border > 0 else 0
            base_text_size = target_p.get("frame_text_size", 40)
            target_p["frame_text_size"] = max(4, int(round(base_text_size * d_scale)))
        if "logo_card_padding" in target_p and isinstance(target_p["logo_card_padding"], (int, float)):
            target_p["logo_card_padding"] = int(round(target_p["logo_card_padding"] * d_scale))
        if "canvas_border_width" in target_p and isinstance(target_p["canvas_border_width"], (int, float)) and target_p["canvas_border_width"] > 0:
            target_p["canvas_border_width"] = max(1, int(round(target_p["canvas_border_width"] * d_scale)))
        if "canvas_radius" in target_p and isinstance(target_p["canvas_radius"], (int, float)) and target_p["canvas_radius"] > 0:
            target_p["canvas_radius"] = max(1, int(round(target_p["canvas_radius"] * d_scale)))

    # Determine resolution strategy
    target_size = params.get("target_size")
    if target_size and isinstance(target_size, (int, float)) and target_size > 0:
        target_size = int(target_size)
        no_stretching = params.get("no_stretching", False)
        
        has_complex_frames = (
            (str(params.get("silhouette_style", "none") or "none").lower() != "none") or
            (params.get("frame_style") and params.get("frame_style") != "none") or
            (params.get("text_style") and params.get("text_style") != "none") or
            params.get("canvas_border_width", 0) > 0 or
            params.get("canvas_radius", 0) > 0 or
            params.get("effect_shadow", "none") != "none"
        )

        original_box_size = params.get("box_size") or 10
        if not isinstance(original_box_size, (int, float)) or original_box_size <= 0:
            original_box_size = 10
        module_scale = float(original_box_size) / 10.0

        if not has_complex_frames:
            min_ver = int(params.get("halftone_min_version", 0) or 0) if ht_mode != "none" else 0
            q_est = build_qr_with_min_version(
                data=data,
                error_correction=params.get("error_correction", "H"),
                box_size=original_box_size,
                quiet_zone=params.get("quiet_zone", 4),
                min_version=min_ver,
            )
            modules_count = len(q_est.modules) + 2 * params.get("quiet_zone", 4)
            if modules_count > 0:
                if no_stretching:
                    params["box_size"] = max(1, target_size // modules_count)
                    scale_factor = float(params["box_size"]) / float(original_box_size)
                else:
                    base_raw_size = modules_count * original_box_size
                    scale_factor = max(0.1, float(target_size) / float(base_raw_size))
                    params["box_size"] = max(2, int(round(original_box_size * scale_factor)))
                _scale_design_params(params, scale_factor * module_scale, include_frames=False)
            
            base_qr = _build_image(params)
            
            # Place natively rendered plain QR onto target_size square canvas (expanding instead of cropping if larger)
            w, h = base_qr.size
            if w > 0:
                if no_stretching:
                    canvas_w = max(target_size, w)
                    canvas_h = max(target_size, h)
                    if w != canvas_w or h != canvas_h:
                        bg_trans = params.get("bg_transparent", False)
                        has_canvas_effects = (params.get("canvas_radius", 0) > 0 or params.get("canvas_border_width", 0) > 0 or params.get("effect_shadow", "none") != "none")
                        bg_hex = params.get("bg_color", "#ffffff")
                        bg_color = (0, 0, 0, 0) if (bg_trans or has_canvas_effects) else (hex_to_rgb(bg_hex) + (255,) if str(bg_hex).startswith('#') else (255, 255, 255, 255))
                        
                        canvas = Image.new("RGBA", (canvas_w, canvas_h), bg_color)
                        pos_x = (canvas_w - w) // 2
                        pos_y = (canvas_h - h) // 2
                        canvas.paste(base_qr, (pos_x, pos_y), base_qr if base_qr.mode == "RGBA" else None)
                        base_qr.close()
                        base_qr = canvas
                else:
                    if (w, h) != (target_size, target_size):
                        resized = base_qr.resize((target_size, target_size), Image.Resampling.BICUBIC)
                        base_qr.close()
                        base_qr = resized
        else:
            # For framed QR codes or canvas effects:
            # Measure base unscaled card dimensions (calibrated to module_scale) to determine exact aspect ratio & scale_factor
            measure_params = dict(params)
            measure_params["target_size"] = None
            measure_params["box_size"] = original_box_size
            _scale_design_params(measure_params, module_scale, include_frames=True)
            base_measure = _build_image(measure_params)
            base_w, base_h = base_measure.size
            base_measure.close()
            base_max_dim = max(base_w, base_h)

            scale_factor = float(target_size) / float(base_max_dim) if base_max_dim > 0 else 1.0

            if no_stretching:
                min_ver = int(params.get("halftone_min_version", 0) or 0) if ht_mode != "none" else 0
                q_est = build_qr_with_min_version(
                    data=data,
                    error_correction=params.get("error_correction", "H"),
                    box_size=original_box_size,
                    quiet_zone=params.get("quiet_zone", 4),
                    min_version=min_ver,
                )
                modules_count = len(q_est.modules) + 2 * params.get("quiet_zone", 4)
                base_raw_qr_size = modules_count * original_box_size
                available_for_qr = max(modules_count, int(round(base_raw_qr_size * scale_factor)))
                params["box_size"] = max(1, available_for_qr // modules_count)
            else:
                params["box_size"] = max(2, int(round(original_box_size * scale_factor)))

            base_design_scale = scale_factor * module_scale
            scaled_params = dict(params)
            _scale_design_params(scaled_params, base_design_scale, include_frames=True)

            base_qr = _build_image(scaled_params)
            w, h = base_qr.size
            if no_stretching and w > 0 and h > 0 and max(w, h) > target_size and scaled_params.get("box_size", 1) > 1:
                # Tiny overshoot from font metric / integer chrome rounding: step box_size & design scale down slightly from unscaled params so card fits <= target_size without clipping
                overshoot_ratio = float(target_size) / float(max(w, h))
                retry_bs = max(1, min(scaled_params["box_size"] - 1, int(scaled_params["box_size"] * overshoot_ratio)))
                retry_params = dict(params)
                retry_params["box_size"] = retry_bs
                retry_scale = (float(retry_bs) / float(original_box_size)) * module_scale
                _scale_design_params(retry_params, min(base_design_scale * overshoot_ratio * 0.995, retry_scale), include_frames=True)
                retry_qr = _build_image(retry_params)
                if retry_qr.width > 0 and retry_qr.height > 0 and max(retry_qr.size) <= max(w, h):
                    base_qr.close()
                    base_qr = retry_qr
                    scaled_params = retry_params
                    w, h = base_qr.size
                else:
                    retry_qr.close()

            if w > 0 and h > 0:
                max_dim = max(w, h)
                target_w = max(1, int(round(w * (float(target_size) / float(max_dim)))))
                target_h = max(1, int(round(h * (float(target_size) / float(max_dim)))))

                if no_stretching:
                    canvas_w = max(target_w, w)
                    canvas_h = max(target_h, h)
                    if w != canvas_w or h != canvas_h:
                        bg_trans = scaled_params.get("bg_transparent", False)
                        has_canvas_effects = (scaled_params.get("canvas_radius", 0) > 0 or scaled_params.get("canvas_border_width", 0) > 0 or scaled_params.get("effect_shadow", "none") != "none")
                        bg_hex = scaled_params.get("bg_color", "#ffffff")
                        bg_color = (0, 0, 0, 0) if (bg_trans or has_canvas_effects) else (hex_to_rgb(bg_hex) + (255,) if str(bg_hex).startswith('#') else (255, 255, 255, 255))
                        
                        canvas = Image.new("RGBA", (canvas_w, canvas_h), bg_color)
                        pos_x = (canvas_w - w) // 2
                        pos_y = (canvas_h - h) // 2
                        canvas.paste(base_qr, (pos_x, pos_y), base_qr if base_qr.mode == "RGBA" else None)
                        base_qr.close()
                        base_qr = canvas
                else:
                    if (w, h) != (target_w, target_h):
                        resized = base_qr.resize((target_w, target_h), Image.Resampling.BICUBIC)
                        base_qr.close()
                        base_qr = resized
    else:
        raw_box_size = params.get("box_size") or 10
        if not isinstance(raw_box_size, (int, float)) or raw_box_size <= 0:
            raw_box_size = 10
        mod_scale = (float(raw_box_size) / 10.0) * float(params.get("scale_factor", 1.0) or 1.0)
        _scale_design_params(params, mod_scale, include_frames=True)
        base_qr = _build_image(params)

    # Free logo PIL image
    if logo_pil is not None:
        logo_pil.close()
        del logo_pil
        
    img_byte_arr = io.BytesIO()
    base_qr.save(img_byte_arr, format='PNG')
    base_qr.close()
    del base_qr

    raw_bytes = img_byte_arr.getvalue()
    _qr_image_cache.set(cache_key, raw_bytes)

    img_byte_arr.seek(0)
    return img_byte_arr

def generate_qr_svg(data: str, params: dict) -> bytes:
    """
    Generates a raw SVG QR code or embeds a rasterized version if advanced styling is used.
    Utilizes an in-memory LRU cache to return cached SVG byte buffers instantly.
    """
    cache_key = _compute_cache_key(data, params, prefix="svg")
    cached_svg = _qr_svg_cache.get(cache_key)
    if cached_svg is not None:
        return cached_svg

    ht_mode = _effective_halftone_mode(params)
    ht_preset = str(params.get("halftone_preset", "none") or "none").lower()
    ht_mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    ht_logo_name = str(params.get("halftone_logo_name", "") or "").strip()
    ht_monogram_text = str(params.get("halftone_monogram_text", "") or "").strip()
    has_vector_mask_art = (
        (ht_mask_type == "logo" and bool(ht_logo_name) and ht_logo_name.lower() != "none")
        or (ht_mask_type == "monogram" and bool(ht_monogram_text))
        or (ht_preset != "none" and not params.get("bg_image"))
    )

    can_emit_vector_mosaic = (
        ht_mode in ("mosaic", "glass_mosaic")
        and has_vector_mask_art
        and (ht_mask_type in ("logo", "monogram") or not params.get("bg_image"))
        and str(params.get("silhouette_style", "none") or "none").lower() == "none"
        and params.get("frame_style", "none") == "none"
        and params.get("text_style", "none") == "none"
        and params.get("preset_logo", "None") == "None"
        and not params.get("custom_logo")
        and not params.get("logo_image")
        and params.get("effect_glow", "none") == "none"
        and params.get("effect_shadow", "none") == "none"
        and params.get("canvas_border_width", 0) == 0
        and params.get("link_eyes", True)
        and params.get("eye_frame_style", "square") in ("square", "rounded")
        and params.get("eyeball_style", "square") in ("square", "rounded", "circle")
    )

    if can_emit_vector_mosaic:
        fill_color = params.get("dots_color", "#000000")
        back_color = params.get("bg_color", "#ffffff")
        eye_col = params.get("eye_color", fill_color)
        eyeball_col = params.get("eyeball_color", eye_col)
        if params.get("invert_colors", False):
            orig_fill = fill_color
            fill_color, back_color = back_color, fill_color
            eye_col = fill_color if (eye_col == orig_fill or not params.get("eye_color")) else eye_col
            eyeball_col = eye_col if (eyeball_col == orig_fill or eyeball_col == eye_col or not params.get("eyeball_color")) else eyeball_col

        qr_vec = build_qr_with_min_version(
            data=data,
            error_correction=params.get("error_correction", "H"),
            box_size=params.get("box_size", 10),
            quiet_zone=params.get("quiet_zone", 4),
            min_version=int(params.get("halftone_min_version", 0) or 0),
        )
        svg_bytes = generate_halftone_mosaic_svg(
            modules=qr_vec.modules,
            box_size=params.get("box_size", 10),
            quiet_zone=params.get("quiet_zone", 4),
            fill_color=fill_color,
            back_color=back_color,
            bg_transparent=params.get("bg_transparent", False),
            halftone_preset=ht_preset,
            core_ratio=params.get("halftone_core_ratio", 0.38),
            pip_shape=params.get("halftone_pip_shape", "circle"),
            adaptive=params.get("halftone_adaptive", True),
            protect_alignment=params.get("halftone_protect_alignment", True),
            mosaic_gap=params.get("halftone_mosaic_gap", 0.06),
            eye_color=eye_col,
            eyeball_color=eyeball_col,
            eye_frame_style=params.get("eye_frame_style", "square"),
            eyeball_style=params.get("eyeball_style", "square"),
            canvas_radius=params.get("canvas_radius", 0),
            halftone_mask_type=ht_mask_type,
            halftone_logo_name=ht_logo_name,
            halftone_monogram_text=ht_monogram_text,
            halftone_monogram_font=str(params.get("halftone_monogram_font", "Outfit (Modern)") or "Outfit (Modern)"),
            halftone_mask_style=str(params.get("halftone_mask_style", "soft_card") or "soft_card"),
            halftone_mask_color_mode=str(params.get("halftone_mask_color_mode", "brand") or "brand"),
            halftone_mask_color=str(params.get("halftone_mask_color", "#6366f1") or "#6366f1"),
            halftone_mode=ht_mode,
            emblem_clarity=str(params.get("halftone_emblem_clarity", "textured") or "textured"),
            bleed_quiet_zone=bool(params.get("halftone_bleed_quiet_zone") if params.get("halftone_bleed_quiet_zone") is not None else True),
            art_blur=float(params.get("halftone_art_blur", 0.0) or 0.0),
            art_contrast=float(params.get("halftone_art_contrast", 100.0) if params.get("halftone_art_contrast") is not None else 100.0),
            vignette=float(params.get("halftone_vignette", 0.0) or 0.0),
            halftone_mask_scale=float(params.get("halftone_mask_scale") if params.get("halftone_mask_scale") is not None else 1.0),
        )
        _qr_svg_cache.set(cache_key, svg_bytes)
        return svg_bytes

    if can_emit_vector_silhouette(params):
        fill_color, back_color, fill_color_end, eye_col, eyeball_col, sil_color = _resolve_effective_colors(params)
        qr_vec = build_qr_with_min_version(
            data=data,
            error_correction=params.get("error_correction", "H"),
            box_size=params.get("box_size", 10),
            quiet_zone=params.get("quiet_zone", 4),
            min_version=0,
        )
        svg_bytes = generate_silhouette_svg(
            modules=qr_vec.modules,
            silhouette_style=str(params.get("silhouette_style", "none") or "none").lower(),
            box_size=int(params.get("box_size", 10) or 10),
            quiet_zone=int(params.get("quiet_zone", 4) if params.get("quiet_zone") is not None else 4),
            dot_style=str(params.get("dots_style", "square") or "square"),
            dots_color=fill_color,
            dots_color_end=fill_color_end,
            gradient_type=str(params.get("gradient_type", "Solid Color") or "Solid Color"),
            bg_color=back_color,
            bg_transparent=bool(params.get("bg_transparent", False)),
            eye_color=eye_col,
            eyeball_color=eyeball_col,
            eye_frame_style=str(params.get("eye_frame_style", "square") or "square"),
            eyeball_style=str(params.get("eyeball_style", "square") or "square"),
            link_eyes=bool(params.get("link_eyes", True)),
            eye_overrides=params,
            frame_color=str(params.get("frame_color", "#18181b") or "#18181b"),
            silhouette_color_mode=str(params.get("silhouette_color_mode", "match_dots") or "match_dots"),
            silhouette_color=sil_color,
            silhouette_outline=bool(params.get("silhouette_outline", True)),
            silhouette_density=float(params.get("silhouette_density", 0.48)),
            silhouette_surface=str(params.get("silhouette_surface", "clean") or "clean"),
            silhouette_faux_scale=str(params.get("silhouette_faux_scale", "auto") or "auto"),
            silhouette_outline_weight=str(params.get("silhouette_outline_weight", "medium") or "medium"),
        )
        _qr_svg_cache.set(cache_key, svg_bytes)
        return svg_bytes

    has_complex_styling = (
        ht_mode != "none" or
        ht_preset != "none" or
        has_vector_mask_art or
        str(params.get("silhouette_style", "none") or "none").lower() != "none" or
        params.get("frame_style", "none") != "none" or
        params.get("text_style", "none") != "none" or
        params.get("dots_style", "square") != "square" or
        params.get("eye_frame_style", "square") != "square" or
        params.get("eyeball_style", "square") != "square" or
        params.get("gradient_type", "Solid Color") != "Solid Color" or
        params.get("preset_logo", "None") != "None" or
        bool(params.get("custom_logo")) or
        bool(params.get("logo_image")) or
        bool(params.get("bg_image")) or
        bool(params.get("invert_colors", False)) or
        bool(params.get("effect_risograph", False)) or
        params.get("effect_glow", "none") != "none" or
        params.get("effect_shadow", "none") != "none" or
        params.get("canvas_border_width", 0) > 0
    )

    if has_complex_styling:
        # Generate high-fidelity PNG and embed in SVG
        png_io = generate_qr_image(data, params)
        img = Image.open(png_io)
        w, h = img.size
        b64_str = base64.b64encode(png_io.getvalue()).decode('utf-8')
        svg_str = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;"><image href="data:image/png;base64,{b64_str}" width="{w}" height="{h}" /></svg>'
        svg_bytes = svg_str.encode('utf-8')
    else:
        svg_bytes = generate_svg_qr(
            data=data,
            fill_color=params.get("dots_color", "#000000"),
            back_color=params.get("bg_color", "#ffffff"),
            box_size=params.get("box_size", 10),
            bg_transparent=params.get("bg_transparent", False),
            error_correction=params.get("error_correction", "H"),
            quiet_zone=params.get("quiet_zone", 4),
            canvas_radius=params.get("canvas_radius", 0)
        )
        
    _qr_svg_cache.set(cache_key, svg_bytes)
    return svg_bytes

def generate_qr_pdf(data: str, params: dict) -> io.BytesIO:
    """
    Generates a PDF file containing the QR code.
    """
    png_io = generate_qr_image(data, params)
    img = Image.open(png_io)
    if img.mode == 'RGBA':
        white_bg = Image.new("RGB", img.size, (255, 255, 255))
        white_bg.paste(img, mask=img.split()[3])
        img = white_bg
    else:
        img = img.convert("RGB")
    pdf_io = io.BytesIO()
    img.save(pdf_io, format="PDF", resolution=300.0)
    pdf_io.seek(0)
    return pdf_io


def generate_qr_gif(data: str, params: dict) -> io.BytesIO:
    """Generates a cached looping animated GIF89a QR payload (Option D)."""
    gif_params = dict(params)
    raw_target = gif_params.get("target_size")
    norm_size = min(1024, max(280, int(raw_target))) if raw_target else 560
    gif_params["target_size"] = norm_size
    if str(gif_params.get("animation_style", "none") or "none").lower() == "none":
        gif_params["animation_style"] = "liquid_shimmer"
    if gif_params.get("bg_transparent"):
        safe_bg = resolve_gif_bg_hex(
            str(gif_params.get("dots_color", "#000000") or "#000000"),
            str(gif_params.get("bg_color", "#ffffff") or "#ffffff"),
            has_transparent_bg=True,
            invert=bool(gif_params.get("invert_colors", False)),
        )
        if safe_bg.lower() != str(gif_params.get("bg_color", "#ffffff") or "#ffffff").lower():
            if gif_params.get("invert_colors", False):
                gif_params["dots_color"] = str(gif_params.get("bg_color", "#ffffff") or "#ffffff")
                gif_params["invert_colors"] = False
            gif_params["bg_color"] = safe_bg
            gif_params["bg_transparent"] = False

    cache_key = _compute_cache_key(data, gif_params, prefix="gif")
    cached_gif = _qr_gif_cache.get(cache_key)
    if cached_gif is not None:
        return io.BytesIO(cached_gif)

    base_png_io = generate_qr_image(data, gif_params)
    with Image.open(base_png_io) as opened:
        base_rgba = opened.convert("RGBA")
        gif_io = render_animated_qr_gif(base_rgba, gif_params, num_frames=20)
        base_rgba.close()

    raw_bytes = gif_io.getvalue()
    _qr_gif_cache.set(cache_key, raw_bytes)
    gif_io.seek(0)
    return gif_io


@lru_cache(maxsize=128)
def get_frame_preview(frame_style: str) -> bytes:
    """Generates a cached preview image for a frame style."""
    params = {
        "dots_color": "#000000",
        "bg_color": "#ffffff",
        "frame_style": frame_style,
        "frame_color": "#0050cb",
        "frame_padding": 20,
        "frame_radius": 15,
        "frame_border": 10
    }
    png_io = generate_qr_image("PREVIEW", params)
    return png_io.getvalue()

@lru_cache(maxsize=64)
def get_silhouette_preview(silhouette_style: str) -> bytes:
    """Generates a cached preview image for a silhouette camouflage style."""
    params = {
        "dots_color": "#0050cb",
        "dots_style": "rounded",
        "eye_frame_style": "rounded",
        "eyeball_style": "squircle",
        "eye_color": "#0050cb",
        "eyeball_color": "#0050cb",
        "bg_color": "#ffffff",
        "silhouette_style": silhouette_style,
        "silhouette_color_mode": "match_dots",
        "silhouette_outline": True,
        "target_size": 200,
    }
    png_io = generate_qr_image("PREVIEW", params)
    return png_io.getvalue()

@lru_cache(maxsize=128)
def get_text_frame_preview(text_style: str) -> bytes:
    """Generates a cached preview image for a text frame style."""
    params = {
        "dots_color": "#000000",
        "bg_color": "#ffffff",
        "text_style": text_style,
        "frame_color": "#0050cb",
        "frame_text": "PREVIEW",
        "frame_text_color": "#ffffff",
        "frame_text_size": 40,
        "frame_padding": 20,
        "frame_radius": 15,
        "frame_border": 10
    }
    png_io = generate_qr_image("PREVIEW", params)
    return png_io.getvalue()
