"""Generate 200x200 RGBA preview thumbnails for all 50 Iconic Silhouette frames."""

import io
import os
import sys

from PIL import Image

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
OUT_DIR = os.path.join(ROOT_DIR, "frontend", "public", "previews", "text_styles")

sys.path.insert(0, BACKEND_DIR)

from engines.frames.iconic_silhouette_frames import ICONIC_50_STYLES, ICONIC_DEFAULT_CTAS  # noqa: E402
from services.qr_service import generate_qr_image  # noqa: E402


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    canvas_size = 200
    inner_max = 184

    for style in sorted(ICONIC_50_STYLES):
        params = {
            "dots_style": "rounded",
            "dots_color": "#111827",
            "bg_color": "#ffffff",
            "eye_frame_style": "rounded",
            "eyeball_style": "rounded",
            "eye_color": "#111827",
            "eyeball_color": "#111827",
            "text_style": style,
            "frame_color": "#0050cb",
            "frame_text": ICONIC_DEFAULT_CTAS.get(style, "SCAN ME"),
            "frame_text_color": "#ffffff",
            "frame_text_size": 44,
            "frame_padding": 20,
            "frame_radius": 16,
            "frame_border": 10,
            "error_correction": "M",
            "target_size": 480,
        }
        buf = generate_qr_image("https://example.com", params)
        rendered = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")

        scale = min(inner_max / rendered.width, inner_max / rendered.height)
        tw = max(1, int(round(rendered.width * scale)))
        th = max(1, int(round(rendered.height * scale)))
        resized = rendered.resize((tw, th), Image.Resampling.LANCZOS)

        thumb = Image.new("RGBA", (canvas_size, canvas_size), (255, 255, 255, 0))
        thumb.paste(resized, ((canvas_size - tw) // 2, (canvas_size - th) // 2), resized)
        out_path = os.path.join(OUT_DIR, f"{style}.png")
        thumb.save(out_path, format="PNG", optimize=True)

    print(f"Generated {len(ICONIC_50_STYLES)} previews in {OUT_DIR}")


if __name__ == "__main__":
    main()
