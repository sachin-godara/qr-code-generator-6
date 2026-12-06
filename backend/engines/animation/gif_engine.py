"""
gif_engine.py — Scannability-first looping GIF engine for QR Studio (Option D).

Generates crisp, quantized, infinite-loop GIF89a binaries across 5 animation presets:
  - equalizer_pulse
  - orbiting_seal
  - liquid_shimmer
  - heartbeat_pulse
  - cyber_glitch
"""
import io
import math
from typing import List, Optional, Tuple
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engines.core.utils import hex_to_rgb
from engines.frames.silhouette import SILHOUETTE_SPECS, _flatten_contour_cmds
from frame_engine import resolve_font_path

ANIMATION_STYLES = (
    "none",
    "equalizer_pulse",
    "orbiting_seal",
    "liquid_shimmer",
    "heartbeat_pulse",
    "cyber_glitch",
)

ANIMATION_SPEED_MS = {
    "slow": 80,
    "normal": 50,
    "fast": 30,
}


def _relative_luminance(rgb: Tuple[int, int, int]) -> float:
    def _lin(c: float) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def _contrast_ratio(c1: Tuple[int, int, int], c2: Tuple[int, int, int]) -> float:
    l1 = _relative_luminance(c1)
    l2 = _relative_luminance(c2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def _ensure_scannable_tint(
    candidate: Tuple[int, int, int],
    bg: Tuple[int, int, int],
    min_ratio: float = 4.6,
) -> Tuple[int, int, int]:
    """Pulls candidate toward dark or white until contrast >= min_ratio against bg."""
    if _contrast_ratio(candidate, bg) >= min_ratio:
        return candidate
    bg_lum = _relative_luminance(bg)
    target = (0, 0, 0) if bg_lum >= 0.4 else (255, 255, 255)
    for step in range(1, 21):
        t = step / 20.0
        blended = (
            int(round(candidate[0] * (1 - t) + target[0] * t)),
            int(round(candidate[1] * (1 - t) + target[1] * t)),
            int(round(candidate[2] * (1 - t) + target[2] * t)),
        )
        if _contrast_ratio(blended, bg) >= min_ratio:
            return blended
    return target


def _safe_rgb(hex_str: str, fallback: Tuple[int, int, int]) -> Tuple[int, int, int]:
    try:
        if hex_str and str(hex_str).startswith("#"):
            rgb = hex_to_rgb(str(hex_str))
            return (int(rgb[0]), int(rgb[1]), int(rgb[2]))
    except Exception:
        pass
    return fallback


def _invert_rgb(rgb: Tuple[int, int, int]) -> Tuple[int, int, int]:
    return (255 - rgb[0], 255 - rgb[1], 255 - rgb[2])


def _flatten_on_bg(img: Image.Image, bg_rgb: Tuple[int, int, int]) -> Image.Image:
    if img.mode != "RGBA":
        return img.convert("RGB")
    bg = Image.new("RGBA", img.size, bg_rgb + (255,))
    bg.paste(img, (0, 0), img)
    return bg.convert("RGB")


def resolve_gif_bg_hex(
    dots_hex: str,
    bg_hex: str,
    has_transparent_bg: bool = False,
    invert: bool = False,
) -> str:
    """Returns a contrasting background hex when transparent bg collides with foreground dots."""
    fg_rgb = _safe_rgb(dots_hex, (0, 0, 0))
    bg_rgb = _safe_rgb(bg_hex, (255, 255, 255))
    if invert:
        fg_rgb, bg_rgb = bg_rgb, fg_rgb
    if has_transparent_bg and _contrast_ratio(fg_rgb, bg_rgb) < 2.5:
        dark_target = "#0f172a"
        light_target = "#ffffff"
        chosen = dark_target if _relative_luminance(fg_rgb) >= 0.4 else light_target
        if invert:
            return chosen
        return chosen
    return bg_hex


def _extract_foreground_mask(
    base_rgba: Image.Image,
    bg_rgb: Tuple[int, int, int],
    has_transparent_bg: bool,
    has_logo: bool = False,
    logo_ratio: float = 0.18,
    diff_thresh: int = 24,
) -> np.ndarray:
    arr = np.asarray(base_rgba)
    if has_transparent_bg:
        mask = arr[:, :, 3] > max(16, min(40, diff_thresh))
    else:
        bg_arr = np.array(bg_rgb, dtype=np.int16).reshape((1, 1, 3))
        diff = np.abs(arr[:, :, :3].astype(np.int16) - bg_arr).max(axis=2)
        mask = diff > diff_thresh

    if has_logo:
        h, w = mask.shape
        clear_r = max(12.0, min(w, h) * max(0.10, min(0.32, float(logo_ratio))) * 0.72)
        yy, xx = np.ogrid[:h, :w]
        dist_sq = (xx - w / 2.0) ** 2 + (yy - h / 2.0) ** 2
        mask = mask & (dist_sq > (clear_r * clear_r))
    return mask


def _extract_ink_weights(
    flat_rgb: Image.Image,
    bg_rgb: Tuple[int, int, int],
    fg_refs: List[Tuple[int, int, int]],
    has_logo: bool = False,
    logo_ratio: float = 0.18,
) -> np.ndarray:
    """Computes smooth [0..1] weights for pixels belonging to primary QR foreground ink."""
    arr = np.asarray(flat_rgb, dtype=np.float32)
    h, w = arr.shape[:2]
    bg_vec = np.array(bg_rgb, dtype=np.float32).reshape((1, 1, 3))
    pr = arr - bg_vec
    diff = np.abs(pr).max(axis=2)
    candidate = diff > 16.0

    best_weights = np.zeros((h, w), dtype=np.float32)
    max_dist_sq = 58.0 * 58.0

    for ref in fg_refs:
        d = np.array(ref, dtype=np.float32) - bg_vec[0, 0]
        len_sq = float(np.dot(d, d))
        if len_sq < 100.0:
            continue
        t_raw = np.sum(pr * d.reshape((1, 1, 3)), axis=2) / len_sq
        t = np.clip(t_raw, 0.0, 1.0)
        proj = bg_vec + t[:, :, None] * d.reshape((1, 1, 3))
        dist_sq = np.sum((arr - proj) ** 2, axis=2)
        match = candidate & (t_raw >= 0.30) & (dist_sq <= max_dist_sq)
        w_map = np.clip((t - 0.25) / 0.65, 0.0, 1.0)
        best_weights = np.where(match & (w_map > best_weights), w_map, best_weights)

    if has_logo:
        clear_r = max(12.0, min(w, h) * max(0.10, min(0.32, float(logo_ratio))) * 0.72)
        yy, xx = np.ogrid[:h, :w]
        dist_sq = (xx - w / 2.0) ** 2 + (yy - h / 2.0) ** 2
        best_weights = np.where(dist_sq <= (clear_r * clear_r), 0.0, best_weights)

    return best_weights


def _build_orbit_ring_overlay(
    canvas_size: int,
    ring_radius: float,
    label_text: str,
    fg_rgb: Tuple[int, int, int],
    accent_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    font_name: str,
) -> Image.Image:
    """Renders supersampled 2x circular rotating seal typography ring."""
    ss = 2
    S = canvas_size * ss
    cx = cy = S / 2.0
    r_mid = ring_radius * ss
    ring_thick = max(6, int(round(canvas_size * 0.106 * ss)))

    ring_img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ring_img)

    r_out = r_mid + ring_thick * 0.54
    r_in = r_mid - ring_thick * 0.54
    draw.ellipse(
        [cx - r_out, cy - r_out, cx + r_out, cy + r_out],
        fill=fg_rgb + (255,),
    )
    draw.ellipse(
        [cx - r_in, cy - r_in, cx + r_in, cy + r_in],
        fill=(0, 0, 0, 0),
    )

    # Outer accent rim hairline
    r_accent = r_out + max(3, int(round(canvas_size * 0.014 * ss)))
    draw.arc(
        [cx - r_accent, cy - r_accent, cx + r_accent, cy + r_accent],
        start=20,
        end=160,
        fill=accent_rgb + (215,),
        width=max(2, int(round(canvas_size * 0.01 * ss))),
    )
    draw.arc(
        [cx - r_accent, cy - r_accent, cx + r_accent, cy + r_accent],
        start=200,
        end=340,
        fill=accent_rgb + (215,),
        width=max(2, int(round(canvas_size * 0.01 * ss))),
    )

    clean_text = (label_text or "SCAN ME").strip().upper() or "SCAN ME"
    circumference = 2.0 * math.pi * r_mid
    font_size = max(16, int(round(ring_thick * 0.52)))
    unit = f"{clean_text} • "
    char_pitch = font_size * 0.66

    repeat_count = 1
    for rep in (4, 3, 2, 1):
        if len(unit) * rep * char_pitch <= circumference * 0.88:
            repeat_count = rep
            break
    if len(unit) * repeat_count * char_pitch > circumference * 0.88:
        repeat_count = 1
        min_fs = max(12, int(round(ring_thick * 0.32)))
        fitted_fs = int((circumference * 0.88) / max(1.0, len(unit) * 0.66))
        font_size = max(min_fs, min(font_size, fitted_fs))
        char_pitch = font_size * 0.66
        max_chars = max(6, int((circumference * 0.88) / max(1.0, char_pitch)) - 3)
        if len(clean_text) > max_chars:
            unit = f"{clean_text[:max_chars].rstrip()}… • "

    repeat_str = unit * repeat_count
    try:
        fpath = resolve_font_path(font_name)
        font = ImageFont.truetype(fpath, font_size) if fpath else ImageFont.load_default()
    except Exception:
        font = ImageFont.load_default()

    # Render each glyph upright tangential to the ring circle
    n_chars = len(repeat_str)
    for idx, ch in enumerate(repeat_str):
        if ch == " ":
            continue
        ang_deg = (360.0 / max(1, n_chars)) * idx - 90.0
        ang_rad = math.radians(ang_deg)
        gx = cx + r_mid * math.cos(ang_rad)
        gy = cy + r_mid * math.sin(ang_rad)

        g_size = int(font_size * 1.9)
        glyph_canvas = Image.new("RGBA", (g_size, g_size), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glyph_canvas)
        gd.text((g_size / 2.0, g_size / 2.0), ch, fill=bg_rgb + (255,), font=font, anchor="mm")
        rot_glyph = glyph_canvas.rotate(-(ang_deg + 90.0), resample=Image.Resampling.BICUBIC, expand=True)
        rw, rh = rot_glyph.size
        ring_img.alpha_composite(rot_glyph, (int(round(gx - rw / 2.0)), int(round(gy - rh / 2.0))))

    return ring_img.resize((canvas_size, canvas_size), Image.Resampling.LANCZOS)


def _render_equalizer_frames(
    base_rgba: Image.Image,
    fg_rgb: Tuple[int, int, int],
    accent_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    num_frames: int,
) -> List[Image.Image]:
    W, H = base_rgba.size
    bar_band_h = max(44, int(round(H * 0.18)))
    top_pad = max(12, int(round(W * 0.03)))
    side_pad = max(12, int(round(W * 0.03)))
    total_w = W + 2 * side_pad
    total_h = H + top_pad + bar_band_h

    num_bars = 18
    eq_w = W - 2 * int(round(W * 0.06))
    eq_x0 = side_pad + int(round(W * 0.06))
    bar_slot = eq_w / float(num_bars)
    bar_w = max(3, int(round(bar_slot * 0.62)))
    bar_base_y = total_h - max(10, int(round(bar_band_h * 0.16)))
    bar_max_h = max(18, bar_band_h - max(16, int(round(bar_band_h * 0.28))))

    base_flat = _flatten_on_bg(base_rgba, bg_rgb)
    frames: List[Image.Image] = []

    for k in range(num_frames):
        phase = float(k) / float(num_frames)
        canvas = Image.new("RGB", (total_w, total_h), bg_rgb)
        draw = ImageDraw.Draw(canvas)

        # Subtle pulsing LED accent strip above the QR card (strictly outside quiet zone)
        glow_pulse = 0.5 + 0.5 * math.sin(2.0 * math.pi * phase)
        pill_rgb = (
            int(round(fg_rgb[0] * (1.0 - glow_pulse) + accent_rgb[0] * glow_pulse)),
            int(round(fg_rgb[1] * (1.0 - glow_pulse) + accent_rgb[1] * glow_pulse)),
            int(round(fg_rgb[2] * (1.0 - glow_pulse) + accent_rgb[2] * glow_pulse)),
        )
        canvas.paste(base_flat, (side_pad, top_pad))

        # Top slim progress wave dots cleanly in top outer strip
        led_r = max(2, int(round(top_pad * 0.22)))
        led_y = top_pad // 2
        for d in range(5):
            dx = total_w // 2 + (d - 2) * max(10, led_r * 4)
            pulse_d = 0.4 + 0.6 * (0.5 + 0.5 * math.sin(2.0 * math.pi * phase - d * 0.7))
            c_led = (
                int(round(bg_rgb[0] * (1.0 - pulse_d) + accent_rgb[0] * pulse_d)),
                int(round(bg_rgb[1] * (1.0 - pulse_d) + accent_rgb[1] * pulse_d)),
                int(round(bg_rgb[2] * (1.0 - pulse_d) + accent_rgb[2] * pulse_d)),
            )
            draw.ellipse([dx - led_r, led_y - led_r, dx + led_r, led_y + led_r], fill=c_led)

        # Spectrum equalizer bars cleanly below base QR card
        for i in range(num_bars):
            t_wave = 0.5 + 0.5 * math.sin(2.0 * math.pi * phase + i * 0.52)
            t_harm = 0.5 + 0.5 * math.cos(4.0 * math.pi * phase - i * 0.85)
            lvl = 0.22 + 0.78 * (0.65 * t_wave + 0.35 * t_harm)
            bh = max(4, int(round(bar_max_h * lvl)))
            bx0 = int(round(eq_x0 + i * bar_slot + (bar_slot - bar_w) / 2.0))
            bx1 = bx0 + bar_w
            mix = i / float(max(1, num_bars - 1))
            bar_col = (
                int(round(fg_rgb[0] * (1.0 - mix) + accent_rgb[0] * mix)),
                int(round(fg_rgb[1] * (1.0 - mix) + accent_rgb[1] * mix)),
                int(round(fg_rgb[2] * (1.0 - mix) + accent_rgb[2] * mix)),
            )
            draw.rounded_rectangle(
                [bx0, bar_base_y - bh, bx1, bar_base_y],
                radius=max(1, bar_w // 2),
                fill=bar_col,
            )

        frames.append(canvas)

    return frames


def _render_orbit_seal_frames(
    base_rgba: Image.Image,
    fg_rgb: Tuple[int, int, int],
    accent_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    frame_text: str,
    font_name: str,
    num_frames: int,
) -> List[Image.Image]:
    W, H = base_rgba.size
    base_dim = max(W, H)
    canvas_size = int(round(base_dim * 1.48))
    qr_target = int(round(base_dim * 0.72))
    scaled_w = max(1, int(round(W * (qr_target / float(base_dim)))))
    scaled_h = max(1, int(round(H * (qr_target / float(base_dim)))))
    qr_core = base_rgba.resize((scaled_w, scaled_h), Image.Resampling.LANCZOS)

    ring_radius = canvas_size * 0.415
    ring_master = _build_orbit_ring_overlay(
        canvas_size=canvas_size,
        ring_radius=ring_radius,
        label_text=frame_text,
        fg_rgb=fg_rgb,
        accent_rgb=accent_rgb,
        bg_rgb=bg_rgb,
        font_name=font_name,
    )

    qr_x = (canvas_size - scaled_w) // 2
    qr_y = (canvas_size - scaled_h) // 2
    frames: List[Image.Image] = []

    for k in range(num_frames):
        phase = float(k) / float(num_frames)
        angle = -360.0 * phase
        rot_ring = ring_master.rotate(angle, resample=Image.Resampling.BICUBIC)
        comp = Image.new("RGBA", (canvas_size, canvas_size), bg_rgb + (255,))
        # Inner clean circular badge disk protecting full QR + quiet zone + corners
        pad_r = canvas_size * 0.356
        cx = cy = canvas_size / 2.0
        d = ImageDraw.Draw(comp)
        d.ellipse([cx - pad_r, cy - pad_r, cx + pad_r, cy + pad_r], fill=bg_rgb + (255,))
        comp.paste(qr_core, (qr_x, qr_y), qr_core if qr_core.mode == "RGBA" else None)
        comp.alpha_composite(rot_ring)
        frames.append(comp.convert("RGB"))

    ring_master.close()
    qr_core.close()
    return frames


def _resolve_silhouette_gif_rgb(
    params: dict,
    fg_rgb: Tuple[int, int, int],
    invert: bool,
) -> Optional[Tuple[int, int, int]]:
    sil_style = str(params.get("silhouette_style", "none") or "none").strip().lower()
    if not sil_style or sil_style == "none" or sil_style not in SILHOUETTE_SPECS:
        return None
    c_mode = str(params.get("silhouette_color_mode", "match_dots") or "match_dots").strip().lower()
    if c_mode == "custom":
        raw_hex = str(params.get("silhouette_color") or SILHOUETTE_SPECS[sil_style].get("default_color", "#2563eb"))
        rgb = _safe_rgb(raw_hex, fg_rgb)
        return _invert_rgb(rgb) if invert else rgb
    if c_mode == "match_frame":
        raw_hex = str(params.get("frame_color") or "#18181b")
        return _safe_rgb(raw_hex, fg_rgb)
    return None


def _render_liquid_shimmer_frames(
    base_rgba: Image.Image,
    fg_rgb: Tuple[int, int, int],
    accent_rgb: Tuple[int, int, int],
    raw_end_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    has_transparent_bg: bool,
    has_logo: bool,
    logo_ratio: float,
    num_frames: int,
    extra_fg_rgb: Optional[Tuple[int, int, int]] = None,
) -> List[Image.Image]:
    c1 = _ensure_scannable_tint(fg_rgb, bg_rgb, min_ratio=4.6)
    c2_seed = accent_rgb if accent_rgb != fg_rgb else (14, 165, 233)
    c2 = _ensure_scannable_tint(c2_seed, bg_rgb, min_ratio=4.6)

    flat = _flatten_on_bg(base_rgba, bg_rgb)
    base_arr = np.asarray(flat, dtype=np.float32)

    fg_refs: List[Tuple[int, int, int]] = [fg_rgb]
    if raw_end_rgb != fg_rgb and _contrast_ratio(raw_end_rgb, bg_rgb) >= 1.8:
        fg_refs.append(raw_end_rgb)
        fg_refs.append(
            (
                (fg_rgb[0] + raw_end_rgb[0]) // 2,
                (fg_rgb[1] + raw_end_rgb[1]) // 2,
                (fg_rgb[2] + raw_end_rgb[2]) // 2,
            )
        )
    if (
        extra_fg_rgb is not None
        and _contrast_ratio(extra_fg_rgb, bg_rgb) >= 1.8
        and extra_fg_rgb not in fg_refs
    ):
        fg_refs.append(extra_fg_rgb)
        fg_refs.append(
            (
                (fg_rgb[0] + extra_fg_rgb[0]) // 2,
                (fg_rgb[1] + extra_fg_rgb[1]) // 2,
                (fg_rgb[2] + extra_fg_rgb[2]) // 2,
            )
        )

    weights = _extract_ink_weights(
        flat,
        bg_rgb=bg_rgb,
        fg_refs=fg_refs,
        has_logo=has_logo,
        logo_ratio=logo_ratio,
    )
    w3 = weights[:, :, None]
    H, W = weights.shape
    yy, xx = np.mgrid[0:H, 0:W]
    diag = (xx.astype(np.float32) / max(1, W) + yy.astype(np.float32) / max(1, H)) * 0.5

    c1_arr = np.array(c1, dtype=np.float32)
    c2_arr = np.array(c2, dtype=np.float32)

    frames: List[Image.Image] = []
    for k in range(num_frames):
        phase = float(k) / float(num_frames)
        wave = 0.5 + 0.5 * np.sin(2.0 * np.pi * (phase - diag))
        wave_3 = wave[:, :, None]
        shimmer_rgb = c1_arr * (1.0 - wave_3) + c2_arr * wave_3
        frame_arr = base_arr * (1.0 - w3) + shimmer_rgb * w3
        frames.append(Image.fromarray(np.clip(frame_arr, 0, 255).astype(np.uint8), mode="RGB"))
    return frames


def _render_heartbeat_frames(
    base_rgba: Image.Image,
    fg_rgb: Tuple[int, int, int],
    accent_rgb: Tuple[int, int, int],
    bg_rgb: Tuple[int, int, int],
    num_frames: int,
    silhouette_style: str = "none",
    use_contour_echo: bool = False,
) -> List[Image.Image]:
    W, H = base_rgba.size
    pad = max(20, int(round(max(W, H) * 0.10)))
    cw, ch = W + 2 * pad, H + 2 * pad
    base_flat = _flatten_on_bg(base_rgba, bg_rgb)

    base_polys: List[List[Tuple[float, float]]] = []
    if use_contour_echo and silhouette_style in SILHOUETTE_SPECS:
        contour_paths = SILHOUETTE_SPECS[silhouette_style].get("contour_paths", [])
        base_polys = [
            _flatten_contour_cmds(cmds, W, H, curve_steps=20)
            for cmds in contour_paths
        ]
        base_polys = [poly for poly in base_polys if len(poly) >= 3]

    frames: List[Image.Image] = []
    for k in range(num_frames):
        phase = float(k) / float(num_frames)
        # Double cardiac pulse curve seamless over [0, 1)
        b1 = math.exp(-((phase - 0.18) / 0.08) ** 2) + math.exp(-((phase - 1.18) / 0.08) ** 2)
        b2 = 0.65 * (math.exp(-((phase - 0.36) / 0.08) ** 2) + math.exp(-((phase - 1.36) / 0.08) ** 2))
        beat = min(1.0, b1 + b2)

        scale = 0.945 + 0.055 * beat
        sw = max(1, int(round(W * scale)))
        sh = max(1, int(round(H * scale)))
        scaled_qr = base_flat.resize((sw, sh), Image.Resampling.LANCZOS)

        canvas = Image.new("RGBA", (cw, ch), bg_rgb + (255,))
        # Concentric expanding outer sonar ring cleanly inside outer margin band
        sonar_t = phase
        ring_alpha = int(round(145 * math.sin(math.pi * sonar_t)))
        inset = int(round((1.0 - sonar_t) * (pad * 0.85)))
        rx0, ry0 = inset, inset
        rx1, ry1 = cw - 1 - inset, ch - 1 - inset
        rad = max(8, int(round(max(W, H) * 0.06)))
        ring_w = max(2, int(round(max(W, H) * 0.012)))
        if ring_alpha > 4:
            overlay = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            ov_draw = ImageDraw.Draw(overlay)
            if base_polys:
                echo_scale = 1.02 + 0.14 * sonar_t
                for poly in base_polys:
                    scaled_pts = [
                        (cw * 0.5 + (px - W * 0.5) * echo_scale, ch * 0.5 + (py - H * 0.5) * echo_scale)
                        for px, py in poly
                    ]
                    if len(scaled_pts) > 2:
                        scaled_pts.append(scaled_pts[0])
                        ov_draw.line(scaled_pts, fill=accent_rgb + (ring_alpha,), width=ring_w, joint="curve")
            else:
                ov_draw.rounded_rectangle(
                    [rx0, ry0, rx1, ry1],
                    radius=rad,
                    outline=accent_rgb + (ring_alpha,),
                    width=ring_w,
                )
            canvas = Image.alpha_composite(canvas, overlay)
            overlay.close()

        canvas.paste(scaled_qr, ((cw - sw) // 2, (ch - sh) // 2))
        scaled_qr.close()
        frames.append(canvas.convert("RGB"))
    return frames


def _render_cyber_glitch_frames(
    base_rgba: Image.Image,
    bg_rgb: Tuple[int, int, int],
    has_transparent_bg: bool,
    num_frames: int,
) -> List[Image.Image]:
    W, H = base_rgba.size
    pad = max(12, int(round(max(W, H) * 0.04)))
    cw, ch = W + 2 * pad, H + 2 * pad

    echo_alpha = 118 if _relative_luminance(bg_rgb) < 0.25 else 105
    mask = _extract_foreground_mask(
        base_rgba,
        bg_rgb=bg_rgb,
        has_transparent_bg=has_transparent_bg,
        has_logo=False,
        diff_thresh=24,
    )
    cyan_arr = np.zeros((H, W, 4), dtype=np.uint8)
    cyan_arr[mask] = (0, 229, 255, echo_alpha)
    cyan_sprite = Image.fromarray(cyan_arr, mode="RGBA")

    magenta_arr = np.zeros((H, W, 4), dtype=np.uint8)
    magenta_arr[mask] = (255, 42, 133, echo_alpha)
    magenta_sprite = Image.fromarray(magenta_arr, mode="RGBA")

    base_flat = _flatten_on_bg(base_rgba, bg_rgb)
    fg_only = np.asarray(base_flat, dtype=np.uint8)
    bg_arr = np.array(bg_rgb, dtype=np.int16).reshape((1, 1, 3))
    fg_diff = np.abs(fg_only.astype(np.int16) - bg_arr).max(axis=2)
    fg_alpha = np.clip((fg_diff - 10) * 20, 0, 255).astype(np.uint8)
    if has_transparent_bg:
        raw_alpha = np.asarray(base_rgba)[:, :, 3]
        fg_alpha = np.where(raw_alpha > 20, np.maximum(fg_alpha, raw_alpha), 0).astype(np.uint8)
    fg_rgba_arr = np.zeros((H, W, 4), dtype=np.uint8)
    fg_rgba_arr[:, :, :3] = fg_only
    fg_rgba_arr[:, :, 3] = fg_alpha
    qr_fg_rgba = Image.fromarray(fg_rgba_arr, mode="RGBA")

    max_shift = max(2, min(7, int(round(W * 0.011))))
    scan_h = max(4, int(round(ch * 0.032)))
    sy_min = max(4, pad // 2)
    frames: List[Image.Image] = []

    for k in range(num_frames):
        phase = float(k) / float(num_frames)
        # Periodic glitch pulse + smooth harmonic tremor
        env = (0.5 - 0.5 * math.cos(2.0 * math.pi * phase)) ** 2
        osc = math.sin(6.0 * math.pi * phase)
        shift_x = int(round((0.38 + 0.62 * env) * osc * max_shift))
        shift_y = int(round(math.cos(4.0 * math.pi * phase) * max(1, max_shift // 3)))

        canvas = Image.new("RGBA", (cw, ch), bg_rgb + (255,))
        # Offset cyan & magenta chromatic echo layers cleanly under solid modules
        canvas.alpha_composite(cyan_sprite, (pad - abs(shift_x) - 1, pad - shift_y))
        canvas.alpha_composite(magenta_sprite, (pad + abs(shift_x) + 1, pad + shift_y))
        # Always lock crisp 100%-opacity primary QR directly on top without erasing echoes
        canvas.alpha_composite(qr_fg_rgba, (pad, pad))

        # Cyber laser scanline sweeping cleanly across canvas via proper alpha composite
        sy = int(round(sy_min + phase * max(1, ch - scan_h - 2 * sy_min)))
        fx_overlay = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        draw = ImageDraw.Draw(fx_overlay)
        draw.rectangle([0, sy, cw, sy + scan_h], fill=(0, 229, 255, 36))
        draw.rectangle([0, sy + max(1, scan_h // 3), cw, sy + max(1, scan_h // 3) + 1], fill=(255, 255, 255, 65))

        # Corner telemetry blink ticks in outer padding
        tick_len = max(10, int(round(cw * 0.06)))
        tick_w = max(2, int(round(cw * 0.008)))
        tick_col = (0, 229, 255, 220) if (k % 2 == 0 or env > 0.35) else (255, 42, 133, 210)
        m = max(3, pad // 4)
        draw.line([(m, m + tick_len), (m, m), (m + tick_len, m)], fill=tick_col, width=tick_w)
        draw.line([(cw - m - tick_len, m), (cw - m, m), (cw - m, m + tick_len)], fill=tick_col, width=tick_w)
        draw.line([(m, ch - m - tick_len), (m, ch - m), (m + tick_len, ch - m)], fill=tick_col, width=tick_w)
        draw.line([(cw - m - tick_len, ch - m), (cw - m, ch - m), (cw - m, ch - m - tick_len)], fill=tick_col, width=tick_w)
        canvas = Image.alpha_composite(canvas, fx_overlay)
        fx_overlay.close()

        frames.append(canvas.convert("RGB"))

    cyan_sprite.close()
    magenta_sprite.close()
    qr_fg_rgba.close()
    return frames


def generate_animation_frames(
    base_rgba: Image.Image,
    params: dict,
    num_frames: int = 20,
) -> List[Image.Image]:
    """Produces RGB frames for an animated QR preset without degrading scannability."""
    style = str(params.get("animation_style", "liquid_shimmer") or "liquid_shimmer").lower()
    if style == "none" or style not in ANIMATION_STYLES:
        style = "liquid_shimmer"

    invert = bool(params.get("invert_colors", False))
    bg_hex = str(params.get("bg_color", "#ffffff") or "#ffffff")
    fg_hex = str(params.get("dots_color", "#000000") or "#000000")
    end_hex = str(params.get("dots_color_end", "#06b6d4") or "#06b6d4")
    has_transparent_bg = bool(params.get("bg_transparent", False))

    bg_rgb = _safe_rgb(bg_hex, (255, 255, 255))
    fg_rgb = _safe_rgb(fg_hex, (0, 0, 0))
    raw_end_rgb = _safe_rgb(end_hex, fg_rgb)
    if invert:
        bg_rgb, fg_rgb = fg_rgb, bg_rgb
        raw_end_rgb = _invert_rgb(raw_end_rgb)
    if has_transparent_bg and _contrast_ratio(fg_rgb, bg_rgb) < 2.5:
        bg_rgb = (15, 23, 42) if _relative_luminance(fg_rgb) >= 0.4 else (255, 255, 255)

    sil_style = str(params.get("silhouette_style", "none") or "none").strip().lower()
    sil_extra_rgb = _resolve_silhouette_gif_rgb(params, fg_rgb, invert)
    effect_shadow = str(params.get("effect_shadow", "none") or "none").strip().lower()
    text_style = str(params.get("text_style", "none") or "none").strip().lower()
    use_contour_echo = bool(
        sil_style != "none"
        and sil_style in SILHOUETTE_SPECS
        and effect_shadow == "none"
        and text_style == "none"
    )

    default_accent = (16, 185, 129) if style == "equalizer_pulse" else (6, 182, 212)
    accent_rgb = raw_end_rgb
    if (
        raw_end_rgb == fg_rgb
        or end_hex.lower() == "#000000"
        or _contrast_ratio(accent_rgb, bg_rgb) < 2.8
    ):
        if (
            sil_extra_rgb is not None
            and sil_extra_rgb != fg_rgb
            and _contrast_ratio(sil_extra_rgb, bg_rgb) >= 2.8
        ):
            accent_rgb = sil_extra_rgb
        else:
            accent_rgb = _ensure_scannable_tint(default_accent, bg_rgb, min_ratio=3.0)

    has_logo = bool(
        (params.get("preset_logo", "None") != "None")
        or params.get("logo_image")
        or params.get("custom_logo")
    )
    logo_ratio = float(params.get("logo_size_ratio", 0.18) or 0.18)

    if style == "equalizer_pulse":
        return _render_equalizer_frames(base_rgba, fg_rgb, accent_rgb, bg_rgb, num_frames)
    if style == "orbiting_seal":
        return _render_orbit_seal_frames(
            base_rgba,
            fg_rgb,
            accent_rgb,
            bg_rgb,
            str(params.get("frame_text", "SCAN ME") or "SCAN ME"),
            str(params.get("font_name", "Outfit (Modern)") or "Outfit (Modern)"),
            num_frames,
        )
    if style == "liquid_shimmer":
        return _render_liquid_shimmer_frames(
            base_rgba,
            fg_rgb,
            accent_rgb,
            raw_end_rgb,
            bg_rgb,
            has_transparent_bg,
            has_logo,
            logo_ratio,
            num_frames,
            extra_fg_rgb=sil_extra_rgb,
        )
    if style == "heartbeat_pulse":
        return _render_heartbeat_frames(
            base_rgba,
            fg_rgb,
            accent_rgb,
            bg_rgb,
            num_frames,
            silhouette_style=sil_style,
            use_contour_echo=use_contour_echo,
        )
    if style == "cyber_glitch":
        return _render_cyber_glitch_frames(base_rgba, bg_rgb, has_transparent_bg, num_frames)
    return [_flatten_on_bg(base_rgba, bg_rgb)]


def render_animated_qr_gif(
    base_rgba: Image.Image,
    params: dict,
    num_frames: int = 20,
) -> io.BytesIO:
    """Encodes a seamless looping GIF89a binary with non-dithered sharp QR palettes."""
    speed = str(params.get("animation_speed", "normal") or "normal").lower()
    duration_ms = ANIMATION_SPEED_MS.get(speed, 50)

    rgb_frames = generate_animation_frames(base_rgba, params, num_frames=num_frames)
    pal_frames = [
        f.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        for f in rgb_frames
    ]

    gif_io = io.BytesIO()
    pal_frames[0].save(
        gif_io,
        format="GIF",
        save_all=True,
        append_images=pal_frames[1:],
        duration=duration_ms,
        loop=0,
        disposal=2,
        optimize=False,
    )
    for pf in pal_frames:
        pf.close()
    for rf in rgb_frames:
        rf.close()

    gif_io.seek(0)
    return gif_io


def extract_gif_frames(gif_bytes: bytes) -> List[Image.Image]:
    """Extracts every RGB frame from an animated GIF payload for automated validation."""
    frames: List[Image.Image] = []
    with Image.open(io.BytesIO(gif_bytes)) as gif:
        n_frames = getattr(gif, "n_frames", 1)
        for idx in range(n_frames):
            gif.seek(idx)
            frames.append(gif.convert("RGB").copy())
    return frames
