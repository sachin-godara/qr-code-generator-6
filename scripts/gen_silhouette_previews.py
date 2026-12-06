"""Generate clean 200x200 RGBA preview thumbnails for all silhouettes (`none` + 24 shapes)
and optionally template previews for newly added silhouette templates."""
import argparse
import io
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from engines.frames.silhouette import SILHOUETTE_SPECS  # noqa: E402
from services.qr_service import generate_qr_image  # noqa: E402

SILHOUETTE_PREVIEW_DIR = ROOT / "frontend" / "public" / "previews" / "silhouettes"
TEMPLATE_PREVIEW_DIR = ROOT / "frontend" / "public" / "previews" / "templates"


def _make_none_preview(size: int = 200) -> Image.Image:
    """Create a clean minimalist 'No Silhouette' icon preview."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    pad = int(size * 0.22)
    r = int(size * 0.08)
    stroke_w = max(4, int(size * 0.035))
    slate = (148, 163, 184, 210)
    draw.rounded_rectangle([pad, pad, size - pad, size - pad], radius=r, outline=slate, width=stroke_w)
    draw.line(
        [(pad + stroke_w * 2, size - pad - stroke_w * 2), (size - pad - stroke_w * 2, pad + stroke_w * 2)],
        fill=slate,
        width=stroke_w,
    )
    return img


def generate_all_silhouette_previews(out_dir: Path = SILHOUETTE_PREVIEW_DIR, size: int = 200) -> int:
    out_dir.mkdir(parents=True, exist_ok=True)
    none_img = _make_none_preview(size=size)
    none_img.save(out_dir / "none.png", format="PNG")
    none_img.close()
    count = 1

    for sid, spec in SILHOUETTE_SPECS.items():
        accent = spec.get("default_color", "#2563eb")
        png_io = generate_qr_image(
            "https://generatecustomqr.com",
            {
                "silhouette_style": sid,
                "silhouette_color_mode": "match_dots",
                "silhouette_outline": spec.get("outline_by_default", True),
                "silhouette_density": 0.56,
                "silhouette_surface": "tinted" if spec.get("outline_by_default", True) else "clean",
                "silhouette_faux_scale": "bold",
                "dots_style": "rounded",
                "dots_color": accent,
                "bg_color": "#ffffff",
                "bg_transparent": True,
                "eye_frame_style": "rounded",
                "eyeball_style": "rounded",
                "error_correction": "M",
                "quiet_zone": 3,
                "box_size": 8,
                "target_size": 360,
            },
        )
        with Image.open(io.BytesIO(png_io.getvalue())) as raw:
            rgba = raw.convert("RGBA")
            inner = size - 16
            contained = ImageOps.contain(rgba, (inner, inner), Image.Resampling.LANCZOS)
            canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            ox = (size - contained.width) // 2
            oy = (size - contained.height) // 2
            canvas.paste(contained, (ox, oy), contained)
            canvas.save(out_dir / f"{sid}.png", format="PNG")
            contained.close()
            canvas.close()
            rgba.close()
        count += 1
        print(f"  [silhouette preview] {sid}.png")

    return count


def generate_template_previews_by_names(template_names: list[str], out_dir: Path = TEMPLATE_PREVIEW_DIR) -> int:
    """Render 300px RGBA template thumbnails directly from templates.ts via Node JSON export."""
    import subprocess

    out_dir.mkdir(parents=True, exist_ok=True)
    node_code = (
        "import fs from 'fs';"
        "const ts = fs.readFileSync('frontend/src/data/templates.ts', 'utf8');"
        "const body = ts.slice(ts.indexOf('export const PRESET_TEMPLATES'));"
        "const arrStr = body.slice(body.indexOf('['), body.lastIndexOf(']') + 1);"
        "const arr = new Function('return ' + arrStr)();"
        "console.log(JSON.stringify(arr));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", node_code],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    templates = json.loads(proc.stdout)
    target_set = set(template_names)
    rendered = 0

    for tpl in templates:
        name = tpl.get("name", "")
        if target_set and name not in target_set:
            continue
        clean = name.lower().replace(" ", "_")
        cfg = dict(tpl.get("settings") or {})
        cfg["target_size"] = 300
        png_io = generate_qr_image("https://generatecustomqr.com", cfg)
        with Image.open(io.BytesIO(png_io.getvalue())) as raw:
            raw.convert("RGBA").save(out_dir / f"{clean}.png", format="PNG")
        rendered += 1
        print(f"  [template preview] {clean}.png")

    return rendered


def main():
    parser = argparse.ArgumentParser(description="Generate silhouette & template previews")
    parser.add_argument("--templates", nargs="*", default=[], help="Optional template names to re-render previews for")
    args = parser.parse_args()

    s_count = generate_all_silhouette_previews()
    print(f"Generated {s_count} silhouette previews in {SILHOUETTE_PREVIEW_DIR}")
    if args.templates:
        t_count = generate_template_previews_by_names(args.templates)
        print(f"Generated {t_count} template previews in {TEMPLATE_PREVIEW_DIR}")


if __name__ == "__main__":
    main()
