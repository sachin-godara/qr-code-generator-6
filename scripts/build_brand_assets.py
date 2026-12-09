"""
Generate and verify the GenerateCustomQR brand favicon and PWA icon suite (B1.B Unified Leaf-Triad).

- Browser favicons (favicon.svg, favicon.ico, favicon-16/32/48/96.png) are transparent & full-bleed
  for maximum clarity and size in browser tabs (light and dark mode).
- OS/PWA icons (apple-touch-icon, mstile, android-chrome, web-app-manifest) use an opaque
  #18181b Dark Ink container with #ffffff + #3b82f6 B1.B mark for iOS/Android/Windows compliance.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "frontend" / "public"

TILE_BG_RGB = (24, 24, 27)       # #18181b Crisp Ink tile (PWA / iOS / Windows)
TILE_RIM_RGB = (63, 63, 70)      # #3f3f46 Subtle dark-tab rim
MARK_FG_RGB = (255, 255, 255)    # #ffffff Pure White mark on dark tile
ACCENT_RGB = (59, 130, 246)      # #3b82f6 Studio Cobalt on dark tile

TRANS_FG_RGB = (59, 130, 246)    # #3b82f6 Vibrant Cobalt for transparent PNG/ICO favicons
TRANS_ACCENT_RGB = (147, 197, 253)  # #93c5fd Crisp light-cobalt accent for transparent PNG/ICO


def rrect_svg_path(x: float, y: float, w: float, h: float, radii: tuple[float, float, float, float] | float) -> str:
    if isinstance(radii, (int, float)):
        tl = tr = br = bl = float(radii)
    else:
        tl, tr, br, bl = [float(v) for v in radii]
    parts = [f"M {x + tl:g} {y:g}", f"H {x + w - tr:g}"]
    if tr:
        parts.append(f"A {tr:g} {tr} 0 0 1 {x + w:g} {y + tr:g}")
    parts.append(f"V {y + h - br:g}")
    if br:
        parts.append(f"A {br:g} {br} 0 0 1 {x + w - br:g} {y + h:g}")
    parts.append(f"H {x + bl:g}")
    if bl:
        parts.append(f"A {bl:g} {bl} 0 0 1 {x:g} {y + h - bl:g}")
    parts.append(f"V {y + tl:g}")
    if tl:
        parts.append(f"A {tl:g} {tl} 0 0 1 {x + tl:g} {y:g}")
    parts.append("Z")
    return " ".join(parts)


def build_favicon_svg() -> str:
    """Transparent, full-bleed 32x32 B1.B SVG with light/dark tab adaptive colors."""
    # Map 100x100 mark (8..92) -> 2.0..30.0 on 32x32 viewBox (full-bleed, 2px margin)
    s = 28.0 / 84.0
    o = 2.0 - 8.0 * s

    def sx(v: float) -> float:
        return round(o + v * s, 2)

    def sr(v: float) -> float:
        return round(v * s, 2)

    def scaled_rrect(x: float, y: float, w: float, h: float, radii: tuple[float, float, float, float]) -> str:
        return rrect_svg_path(sx(x), sx(y), sr(w), sr(h), tuple(sr(r) for r in radii))  # type: ignore[arg-type]

    tl = f"{scaled_rrect(8, 8, 40, 40, (13, 13, 3.5, 13))} {scaled_rrect(21, 21, 14, 14, (4.5, 4.5, 1.5, 4.5))}"
    tr = f"{scaled_rrect(52, 8, 40, 40, (13, 13, 13, 3.5))} {scaled_rrect(65, 21, 14, 14, (4.5, 4.5, 4.5, 1.5))}"
    bl = f"{scaled_rrect(8, 52, 40, 40, (13, 3.5, 13, 13))} {scaled_rrect(21, 65, 14, 14, (4.5, 1.5, 4.5, 4.5))}"
    br_lead = scaled_rrect(52, 52, 19, 19, (3.5, 6.5, 6.5, 6.5))
    br_accent = scaled_rrect(52, 75, 17, 17, (6, 3.5, 6, 6))
    br_corner = scaled_rrect(74, 74, 18, 18, (4, 6.5, 12, 6.5))

    return "\n".join([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
        "  <style>",
        "    .b1b-main { fill: #2563eb; }",
        "    .b1b-acc { fill: #18181b; }",
        "    @media (prefers-color-scheme: dark) {",
        "      .b1b-main { fill: #3b82f6; }",
        "      .b1b-acc { fill: #ffffff; }",
        "    }",
        "  </style>",
        f'  <path class="b1b-main" fill-rule="evenodd" d="{tl}"/>',
        f'  <path class="b1b-main" fill-rule="evenodd" d="{tr}"/>',
        f'  <path class="b1b-main" fill-rule="evenodd" d="{bl}"/>',
        f'  <path class="b1b-main" d="{br_lead}"/>',
        f'  <path class="b1b-acc" d="{br_accent}"/>',
        f'  <path class="b1b-main" d="{br_corner}"/>',
        "</svg>",
        "",
    ])


def sdf_rounded_rect(
    xx: np.ndarray,
    yy: np.ndarray,
    x: float,
    y: float,
    w: float,
    h: float,
    radii: tuple[float, float, float, float],
) -> np.ndarray:
    """Exact analytical signed distance field for an axis-aligned box with per-corner radii."""
    tl, tr, br, bl = radii
    cx = x + w * 0.5
    cy = y + h * 0.5
    px = xx - cx
    py = yy - cy

    r = np.where(px >= 0.0, np.where(py >= 0.0, br, tr), np.where(py >= 0.0, bl, tl))
    bx = w * 0.5
    by = h * 0.5
    qx = np.abs(px) - bx + r
    qy = np.abs(py) - by + r
    outside = np.hypot(np.maximum(qx, 0.0), np.maximum(qy, 0.0))
    inside = np.minimum(np.maximum(qx, qy), 0.0)
    return outside + inside - r


def composite_layer(buf: np.ndarray, cov_layer: np.ndarray, rgb: tuple[int, int, int]) -> None:
    a_src = cov_layer
    a_dst = buf[..., 3] / 255.0
    a_out = a_src + a_dst * (1.0 - a_src)
    safe_out = np.where(a_out > 1e-6, a_out, 1.0)
    for c in range(3):
        c_dst = buf[..., c]
        c_out = (rgb[c] * a_src + c_dst * a_dst * (1.0 - a_src)) / safe_out
        buf[..., c] = np.where(a_out > 1e-6, c_out, 0.0)
    buf[..., 3] = a_out * 255.0


def render_b1b_tile(
    size: int,
    *,
    pixel_grid_16: bool = False,
    rounded_tile: bool = True,
    transparent: bool = False,
    content_scale: float = 0.74,
) -> Image.Image:
    """
    Render B1.B either as a transparent full-bleed mark (browser favicons) or inside
    a #18181b Dark Ink container (OS/PWA icons) using supersampled SDF coverage.
    """
    ss = 8 if size <= 96 else 2
    hi = size * ss
    vb = 16.0 if pixel_grid_16 else 100.0
    base_coords = ((np.arange(hi, dtype=np.float32) + 0.5) / hi) * vb
    tx, ty = np.meshgrid(base_coords, base_coords)
    aa = vb / hi * 0.5

    def cov(dist: np.ndarray) -> np.ndarray:
        return np.clip(0.5 - dist / aa, 0.0, 1.0)

    buf = np.zeros((hi, hi, 4), dtype=np.float32)

    if not transparent:
        if rounded_tile:
            rim_pad = 0.25 if pixel_grid_16 else 1.0
            tile_r = 3.6 if pixel_grid_16 else 23.0
            rim_sdf = sdf_rounded_rect(tx, ty, 0.0, 0.0, vb, vb, (tile_r, tile_r, tile_r, tile_r))
            bg_sdf = sdf_rounded_rect(
                tx, ty, rim_pad, rim_pad, vb - 2 * rim_pad, vb - 2 * rim_pad,
                (tile_r - rim_pad, tile_r - rim_pad, tile_r - rim_pad, tile_r - rim_pad),
            )
            composite_layer(buf, cov(rim_sdf), TILE_RIM_RGB)
            composite_layer(buf, cov(bg_sdf), TILE_BG_RGB)
        else:
            buf[..., 0] = TILE_BG_RGB[0]
            buf[..., 1] = TILE_BG_RGB[1]
            buf[..., 2] = TILE_BG_RGB[2]
            buf[..., 3] = 255.0

    # Scaled inner coordinates for mark
    if pixel_grid_16:
        if transparent:
            # Full-bleed 16x16 grid: active mark spans 1..15 (14x14 -> 6+2+6) with exact 2x2 integer holes (3..5, 11..13)
            xx, yy = tx, ty
            tl_o = sdf_rounded_rect(xx, yy, 1.0, 1.0, 6.0, 6.0, (2.0, 2.0, 0.5, 2.0))
            tl_i = sdf_rounded_rect(xx, yy, 3.0, 3.0, 2.0, 2.0, (0.0, 0.0, 0.0, 0.0))
            tr_o = sdf_rounded_rect(xx, yy, 9.0, 1.0, 6.0, 6.0, (2.0, 2.0, 2.0, 0.5))
            tr_i = sdf_rounded_rect(xx, yy, 11.0, 3.0, 2.0, 2.0, (0.0, 0.0, 0.0, 0.0))
            bl_o = sdf_rounded_rect(xx, yy, 1.0, 9.0, 6.0, 6.0, (2.0, 0.5, 2.0, 2.0))
            bl_i = sdf_rounded_rect(xx, yy, 3.0, 11.0, 2.0, 2.0, (0.0, 0.0, 0.0, 0.0))

            br_lead = sdf_rounded_rect(xx, yy, 9.0, 9.0, 2.8, 2.8, (0.5, 1.0, 1.0, 1.0))
            br_acc = sdf_rounded_rect(xx, yy, 9.0, 12.4, 2.5, 2.5, (0.9, 0.5, 0.9, 0.9))
            br_cor = sdf_rounded_rect(xx, yy, 12.2, 12.2, 2.8, 2.8, (0.6, 1.0, 1.8, 1.0))
        else:
            # Crisp 16x16 squircle-contained grid: active mark spans 2..14 (12x12 -> 5+2+5) with pure 0-haze 1.6px holes
            xx, yy = tx, ty
            tl_o = sdf_rounded_rect(xx, yy, 2.0, 2.0, 5.0, 5.0, (1.6, 1.6, 0.4, 1.6))
            tl_i = sdf_rounded_rect(xx, yy, 3.6, 3.6, 1.8, 1.8, (0.0, 0.0, 0.0, 0.0))
            tr_o = sdf_rounded_rect(xx, yy, 9.0, 2.0, 5.0, 5.0, (1.6, 1.6, 1.6, 0.4))
            tr_i = sdf_rounded_rect(xx, yy, 10.6, 3.6, 1.8, 1.8, (0.0, 0.0, 0.0, 0.0))
            bl_o = sdf_rounded_rect(xx, yy, 2.0, 9.0, 5.0, 5.0, (1.6, 0.4, 1.6, 1.6))
            bl_i = sdf_rounded_rect(xx, yy, 3.6, 10.6, 1.8, 1.8, (0.0, 0.0, 0.0, 0.0))

            br_lead = sdf_rounded_rect(xx, yy, 9.0, 9.0, 2.4, 2.4, (0.4, 0.8, 0.8, 0.8))
            br_acc = sdf_rounded_rect(xx, yy, 9.0, 11.9, 2.1, 2.1, (0.6, 0.4, 0.6, 0.6))
            br_cor = sdf_rounded_rect(xx, yy, 11.8, 11.8, 2.2, 2.2, (0.4, 0.7, 1.3, 0.7))
    else:
        half = vb * 0.5
        sc = (base_coords - half) / np.float32(content_scale) + half
        xx, yy = np.meshgrid(sc, sc)
        tl_o = sdf_rounded_rect(xx, yy, 8.0, 8.0, 40.0, 40.0, (13.0, 13.0, 3.5, 13.0))
        tl_i = sdf_rounded_rect(xx, yy, 21.0, 21.0, 14.0, 14.0, (4.5, 4.5, 1.5, 4.5))
        tr_o = sdf_rounded_rect(xx, yy, 52.0, 8.0, 40.0, 40.0, (13.0, 13.0, 13.0, 3.5))
        tr_i = sdf_rounded_rect(xx, yy, 65.0, 21.0, 14.0, 14.0, (4.5, 4.5, 4.5, 1.5))
        bl_o = sdf_rounded_rect(xx, yy, 8.0, 52.0, 40.0, 40.0, (13.0, 3.5, 13.0, 13.0))
        bl_i = sdf_rounded_rect(xx, yy, 21.0, 65.0, 14.0, 14.0, (4.5, 1.5, 4.5, 4.5))

        br_lead = sdf_rounded_rect(xx, yy, 52.0, 52.0, 19.0, 19.0, (3.5, 6.5, 6.5, 6.5))
        br_acc = sdf_rounded_rect(xx, yy, 52.0, 75.0, 17.0, 17.0, (6.0, 3.5, 6.0, 6.0))
        br_cor = sdf_rounded_rect(xx, yy, 74.0, 74.0, 18.0, 18.0, (4.0, 6.5, 12.0, 6.5))

    fg_sdf = np.minimum.reduce([
        np.maximum(tl_o, -tl_i),
        np.maximum(tr_o, -tr_i),
        np.maximum(bl_o, -bl_i),
        br_lead,
        br_cor,
    ])
    fg_rgb = TRANS_FG_RGB if transparent else MARK_FG_RGB
    acc_rgb = TRANS_ACCENT_RGB if transparent else ACCENT_RGB
    composite_layer(buf, cov(br_acc), acc_rgb)
    composite_layer(buf, cov(fg_sdf), fg_rgb)

    hi_img = Image.fromarray(np.clip(np.rint(buf), 0, 255).astype(np.uint8), mode="RGBA")
    resample = Image.Resampling.BOX if pixel_grid_16 else Image.Resampling.LANCZOS
    return hi_img.resize((size, size), resample=resample)


def generate_all() -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Transparent full-bleed vector favicon.svg (light/dark adaptive colors, zero CSS transforms)
    (PUBLIC_DIR / "favicon.svg").write_text(build_favicon_svg(), encoding="utf-8")

    # 2. Browser Favicons (Transparent full-bleed Vibrant Cobalt -> large & crisp on light and dark tabs)
    f16 = render_b1b_tile(16, pixel_grid_16=True, transparent=True)
    f32 = render_b1b_tile(32, pixel_grid_16=False, transparent=True, content_scale=1.04)
    f48 = render_b1b_tile(48, pixel_grid_16=False, transparent=True, content_scale=1.04)
    f96 = render_b1b_tile(96, pixel_grid_16=False, transparent=True, content_scale=1.04)
    ms150 = render_b1b_tile(150, pixel_grid_16=False, rounded_tile=False, content_scale=0.74)

    f16.save(PUBLIC_DIR / "favicon-16x16.png", optimize=True)
    f32.save(PUBLIC_DIR / "favicon-32x32.png", optimize=True)
    f48.save(PUBLIC_DIR / "favicon-48x48.png", optimize=True)
    f96.save(PUBLIC_DIR / "favicon-96x96.png", optimize=True)
    ms150.save(PUBLIC_DIR / "mstile-150x150.png", optimize=True)

    # 3. Multi-resolution favicon.ico (16x16 + 32x32 + 48x48)
    f48.save(
        PUBLIC_DIR / "favicon.ico",
        format="ICO",
        append_images=[f32, f16],
        sizes=[(48, 48), (32, 32), (16, 16)],
    )

    # 4. Opaque iOS & PWA Icons (full-bleed Dark Ink background for OS-applied squircle/mask cutouts)
    apple = render_b1b_tile(180, pixel_grid_16=False, rounded_tile=False, content_scale=0.74)
    apple.save(PUBLIC_DIR / "apple-touch-icon.png", optimize=True)

    any_192 = render_b1b_tile(192, pixel_grid_16=False, rounded_tile=True, content_scale=0.74)
    any_512 = render_b1b_tile(512, pixel_grid_16=False, rounded_tile=True, content_scale=0.74)
    any_192.save(PUBLIC_DIR / "android-chrome-192x192.png", optimize=True)
    any_512.save(PUBLIC_DIR / "android-chrome-512x512.png", optimize=True)
    any_192.save(PUBLIC_DIR / "web-app-manifest-192x192.png", optimize=True)
    any_512.save(PUBLIC_DIR / "web-app-manifest-512x512.png", optimize=True)

    mask_192 = render_b1b_tile(192, pixel_grid_16=False, rounded_tile=False, content_scale=0.66)
    mask_512 = render_b1b_tile(512, pixel_grid_16=False, rounded_tile=False, content_scale=0.66)
    mask_192.save(PUBLIC_DIR / "web-app-manifest-maskable-192x192.png", optimize=True)
    mask_512.save(PUBLIC_DIR / "web-app-manifest-maskable-512x512.png", optimize=True)


def verify_assets() -> int:
    failures: list[str] = []

    expected_sizes = {
        "favicon-16x16.png": (16, 16),
        "favicon-32x32.png": (32, 32),
        "favicon-48x48.png": (48, 48),
        "favicon-96x96.png": (96, 96),
        "mstile-150x150.png": (150, 150),
        "apple-touch-icon.png": (180, 180),
        "android-chrome-192x192.png": (192, 192),
        "android-chrome-512x512.png": (512, 512),
        "web-app-manifest-192x192.png": (192, 192),
        "web-app-manifest-512x512.png": (512, 512),
        "web-app-manifest-maskable-192x192.png": (192, 192),
        "web-app-manifest-maskable-512x512.png": (512, 512),
    }

    for name, size in expected_sizes.items():
        path = PUBLIC_DIR / name
        if not path.exists():
            failures.append(f"Missing generated file: {name}")
            continue
        with Image.open(path) as im:
            if im.size != size:
                failures.append(f"{name}: expected {size}, got {im.size}")
            if name in ("favicon-16x16.png", "favicon-32x32.png", "favicon-48x48.png", "favicon-96x96.png"):
                arr = np.array(im.convert("RGBA"))
                unique_alphas = len(np.unique(arr[..., 3]))
                if unique_alphas <= 5:
                    failures.append(f"{name}: insufficient anti-aliasing (only {unique_alphas} unique alpha levels)")

    # Verify transparent corners and zero-haze eye holes (3,3), (11,3), (3,11) on 16x16
    with Image.open(PUBLIC_DIR / "favicon-16x16.png") as im16:
        arr16 = np.array(im16.convert("RGBA"))
        for cx, cy in ((0, 0), (15, 0), (0, 15), (15, 15), (3, 3), (4, 4), (11, 3), (12, 4), (3, 11), (4, 12)):
            a = int(arr16[cy, cx, 3])
            if a != 0:
                failures.append(f"favicon-16x16.png pixel ({cx},{cy}) expected transparent (alpha=0), got alpha={a}")

    # Verify multi-resolution favicon.ico
    ico_path = PUBLIC_DIR / "favicon.ico"
    if not ico_path.exists():
        failures.append("Missing favicon.ico")
    else:
        with Image.open(ico_path) as ico:
            sizes = ico.info.get("sizes") or set()
            for req in ((16, 16), (32, 32), (48, 48)):
                if req not in sizes:
                    failures.append(f"favicon.ico missing size {req}; has {sizes}")

    svg_text = (PUBLIC_DIR / "favicon.svg").read_text(encoding="utf-8")
    for forbidden in ("#7316f5", "#a471ff", "<mask", "transform:", "<rect"):
        if forbidden in svg_text.lower():
            failures.append(f"favicon.svg contains forbidden token: {forbidden}")

    if failures:
        for f in failures:
            print(f"FAIL: {f}", file=sys.stderr)
        return 1

    print("PASS: Transparent full-bleed B1.B favicons, zero-haze 16x16 holes, anti-aliased PNGs, and multi-size ICO verified.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build GenerateCustomQR brand favicon & PWA assets")
    parser.add_argument("--verify", action="store_true", help="Run verification checks after generating assets")
    args = parser.parse_args()

    generate_all()
    if args.verify:
        return verify_assets()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
