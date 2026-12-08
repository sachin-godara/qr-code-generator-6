from pathlib import Path
import numpy as np
from engines.logo.processor import PRESET_LOGO_BRAND_COLORS, generate_preset_logo


def test_all_70_preset_logo_svgs_exist_and_rasterize():
    backend_dir = Path(__file__).resolve().parents[1] / "assets" / "preset_logos"
    public_dir = Path(__file__).resolve().parents[2] / "frontend" / "public" / "preset_logos"

    assert len(PRESET_LOGO_BRAND_COLORS) == 70
    for new_key in (
        "dining",
        "cocktail",
        "ticket",
        "realestate",
        "gift",
        "podcast",
        "verified",
        "book",
        "download",
        "tipjar",
        "pizza",
        "camera",
        "apple",
        "crypto",
        "slack",
        "videocall",
        "coupon",
        "delivery",
        "receipt",
        "eco",
        "parking",
        "hotel",
        "medical",
        "education",
    ):
        assert new_key in PRESET_LOGO_BRAND_COLORS

    for key in PRESET_LOGO_BRAND_COLORS:
        b_svg = backend_dir / f"{key}.svg"
        p_svg = public_dir / f"{key}.svg"
        assert b_svg.exists(), f"Missing backend SVG: {b_svg}"
        assert p_svg.exists(), f"Missing public SVG: {p_svg}"
        assert 'viewBox="0 0 64 64"' in b_svg.read_text(encoding="utf-8")

        img = generate_preset_logo(key, color=(24, 24, 27), size=128)
        assert img is not None, f"Failed to rasterize {key}"
        arr = np.array(img)
        assert arr.shape == (128, 128, 4)
        assert int(arr[:, :, 3].max()) > 200, f"{key} produced empty alpha"
