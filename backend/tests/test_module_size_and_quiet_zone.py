import io
import os
import re
import sys

import numpy as np
from PIL import Image
from pyzbar.pyzbar import decode as pyzbar_decode

# Ensure backend directory is importable regardless of pytest cwd
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from qr_engine import MODULE_DRAWER_REGISTRY, generate_styled_qr, generate_svg_qr  # noqa: E402
from services.qr_service import generate_qr_image  # noqa: E402
from services.scan_service import deep_scan_qr  # noqa: E402
from engines.halftone.renderer import generate_halftone_mosaic_svg, render_halftone_qr  # noqa: E402
from engines.frames.silhouette_svg import generate_silhouette_svg  # noqa: E402


def _extract_switch_styles(rel_path: str, var_name: str) -> list[str]:
    full = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", rel_path))
    txt = open(full, encoding="utf-8").read()
    single = re.findall(rf'{var_name}\s*==\s*["\']([^"\']+)["\']', txt)
    tup = re.findall(rf'{var_name}\s*in\s*\(([^)]+)\)', txt)
    items = set(single)
    for t in tup:
        items.update(re.findall(r'["\']([^"\']+)["\']', t))
    return sorted(items)


class TestCanvasRadiusAndQuietZoneSafety:
    """Verify high-res canvas_radius never double-scales or clips finder eyes on tight quiet zones."""

    def test_4k_canvas_radius_not_double_scaled_and_scans(self):
        for qz in (0, 1, 2, 4):
            buf = generate_qr_image(
                "https://example.com",
                {
                    "box_size": 10,
                    "quiet_zone": qz,
                    "canvas_radius": 16,
                    "target_size": 4096,
                },
            )
            raw = buf.getvalue()
            im = Image.open(buf)
            assert im.size == (4096, 4096)

            arr = np.array(im)
            trans_top = int((arr[0, :, 3] == 0).sum())
            # Must stay a moderate corner radius (~8% of 4096), never turning the QR into a circle (>3000px clipped)
            assert trans_top < im.width * 0.25, f"qz={qz} top edge clipped too heavily: {trans_top}"
            if qz == 0:
                assert trans_top == 0

            pb = pyzbar_decode(im.convert("L"))
            assert pb, f"pyzbar failed at 4096px with qz={qz}, cr=16"
            assert pb[0].data.decode("utf-8") == "https://example.com"
            assert deep_scan_qr(raw) == "https://example.com"

    def test_large_unframed_canvas_radius_clamped_at_tight_quiet_zone(self):
        buf = generate_qr_image(
            "https://example.com",
            {
                "box_size": 10,
                "quiet_zone": 1,
                "canvas_radius": 80,
                "target_size": 800,
            },
        )
        raw = buf.getvalue()
        im = Image.open(buf)
        assert pyzbar_decode(im.convert("L"))
        assert deep_scan_qr(raw) == "https://example.com"

    def test_svg_canvas_radius_respects_zero_quiet_zone(self):
        svg_bytes = generate_svg_qr(
            "https://example.com",
            box_size=10,
            quiet_zone=0,
            canvas_radius=40,
        )
        svg_text = svg_bytes.decode("utf-8")
        # At quiet_zone=0, rx must be clamped to 0 so finder pattern corners are intact
        assert 'rx="' not in svg_text or 'rx="0.0"' in svg_text or 'rx="0"' in svg_text


class TestNoStretchingNonClipping:
    """Verify no_stretching=True expands instead of cropping when target_size < QR size."""

    def test_unframed_small_target_size_expands_quiet_zone(self):
        buf = generate_qr_image(
            "https://example.com",
            {
                "box_size": 10,
                "quiet_zone": 4,
                "target_size": 20,
                "no_stretching": True,
            },
        )
        raw = buf.getvalue()
        im = Image.open(buf)
        assert im.width >= 29 and im.height >= 29
        assert deep_scan_qr(raw) == "https://example.com"

    def test_framed_small_target_size_expands_without_clipping(self):
        buf = generate_qr_image(
            "https://example.com",
            {
                "box_size": 10,
                "quiet_zone": 4,
                "frame_style": "border",
                "target_size": 20,
                "no_stretching": True,
            },
        )
        raw = buf.getvalue()
        im = Image.open(buf)
        assert im.width >= 31 and im.height >= 31
        assert deep_scan_qr(raw) == "https://example.com"


class TestFrameProportionInvarianceAcrossBoxSize:
    """Verify framed and stylized QRs maintain uniform geometry across box_size 2..30."""

    def test_framed_bottom_tab_consistent_across_box_sizes(self):
        dims = {}
        for bs in (2, 10, 30):
            buf = generate_qr_image(
                "https://example.com",
                {
                    "box_size": bs,
                    "quiet_zone": 4,
                    "frame_style": "border",
                    "text_style": "bottom_tab",
                    "frame_text": "SCAN ME",
                    "target_size": 800,
                },
            )
            raw = buf.getvalue()
            im = Image.open(buf)
            dims[bs] = im.size
            assert deep_scan_qr(raw) == "https://example.com"

        assert dims[2] == dims[10] == dims[30]

    def test_unscaled_framed_aspect_ratio_consistent_across_box_sizes(self):
        ratios = {}
        for bs in (2, 10, 30):
            buf = generate_qr_image(
                "https://example.com",
                {
                    "box_size": bs,
                    "quiet_zone": 4,
                    "frame_style": "border",
                    "text_style": "bottom_tab",
                    "frame_text": "SCAN ME",
                },
            )
            im = Image.open(buf)
            ratios[bs] = im.width / float(im.height)

        assert abs(ratios[2] - ratios[10]) < 0.08
        assert abs(ratios[30] - ratios[10]) < 0.03


class TestSmallAndOddModuleSizes:
    """Verify dots, eye frames, eyeballs, halftone, and SVG handle small/odd box_size cleanly."""

    def test_all_dot_drawers_no_crash_at_bs_1_and_2(self):
        for bs in (1, 2):
            for dot_style in MODULE_DRAWER_REGISTRY:
                im = generate_styled_qr(
                    "https://example.com",
                    box_size=bs,
                    quiet_zone=4,
                    dot_style=dot_style,
                )
                arr = np.array(im)
                y0, y1 = (4 + 9) * bs, arr.shape[0] - (4 + 1) * bs
                dark = int((arr[y0:y1, y0:y1, :3].mean(axis=2) < 160).sum())
                assert dark > 0, f"{dot_style} at bs={bs} produced no dark modules"

    def test_odd_box_size_corner_drawers_no_gaps_and_scan(self):
        corner_styles = (
            "rounded",
            "bevel",
            "scalloped",
            "stepped",
            "swallowtail",
            "shield_connect",
            "leaf_connect",
            "gapped",
        )
        for bs in (3, 5, 9):
            for dot_style in corner_styles:
                im = generate_styled_qr(
                    "https://example.com",
                    box_size=bs,
                    quiet_zone=4,
                    dot_style=dot_style,
                )
                pb = pyzbar_decode(im.convert("L"))
                assert pb, f"{dot_style} failed pyzbar at odd box_size={bs}"

    def test_all_eye_frames_and_eyeballs_render_at_small_box_size(self):
        eye_frames = sorted(set(["square"] + _extract_switch_styles("engines/eyes/eye_frames.py", "eye_frame_style")))
        eyeballs = sorted(set(["square"] + _extract_switch_styles("engines/eyes/eyeballs.py", "eyeball_style")))
        for bs in (1, 2, 3):
            for ef in eye_frames:
                im = generate_styled_qr(
                    "https://example.com",
                    box_size=bs,
                    quiet_zone=4,
                    eye_frame_style=ef,
                    eyeball_style="square",
                )
                arr = np.array(im)
                assert int((arr[4 * bs : 11 * bs, 4 * bs : 11 * bs, :3].mean(axis=2) < 160).sum()) > 0
            for eb in eyeballs:
                im = generate_styled_qr(
                    "https://example.com",
                    box_size=bs,
                    quiet_zone=4,
                    eye_frame_style="square",
                    eyeball_style=eb,
                )
                if eb != "none":
                    arr = np.array(im)
                    assert int((arr[6 * bs : 9 * bs, 6 * bs : 9 * bs, :3].mean(axis=2) < 160).sum()) > 0

    def test_halftone_and_svg_engines_honor_box_size_1(self):
        modules = [[(r + c) % 2 == 0 for c in range(21)] for r in range(21)]
        for mode in ("smooth", "mosaic", "glass_mosaic"):
            im = render_halftone_qr(modules=modules, box_size=1, quiet_zone=4, halftone_mode=mode)
            assert im.size == (29, 29), f"halftone {mode} at bs=1 gave {im.size}"

        svg_ht = generate_halftone_mosaic_svg(modules=modules, box_size=1, quiet_zone=4).decode("utf-8")
        assert 'viewBox="0 0 29 29"' in svg_ht

        from engines.frames.silhouette import SILHOUETTE_SPECS
        first_sil = next(k for k in SILHOUETTE_SPECS if k != "none")
        svg_sil_bs1 = generate_silhouette_svg(modules=modules, silhouette_style=first_sil, box_size=1, quiet_zone=4).decode("utf-8")
        svg_sil_bs2 = generate_silhouette_svg(modules=modules, silhouette_style=first_sil, box_size=2, quiet_zone=4).decode("utf-8")
        import re as _re
        m1 = _re.search(r'viewBox="0 0 (\d+(?:\.\d+)?)', svg_sil_bs1)
        m2 = _re.search(r'viewBox="0 0 (\d+(?:\.\d+)?)', svg_sil_bs2)
        assert m1 and m2 and float(m2.group(1)) == float(m1.group(1)) * 2

    def test_logo_clear_zone_scales_with_quiet_zone(self):
        # Use a fully transparent logo so overlaid pixels don't mask cleared matrix modules underneath
        logo = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        im_qz0 = generate_styled_qr(
            "https://example.com",
            box_size=10,
            quiet_zone=0,
            logo_image=logo,
            logo_size_ratio=0.25,
            logo_clear_size=0.0,
            logo_card_shape="None",
        )
        im_qz10 = generate_styled_qr(
            "https://example.com",
            box_size=10,
            quiet_zone=10,
            logo_image=logo,
            logo_size_ratio=0.25,
            logo_clear_size=0.0,
            logo_card_shape="None",
        )
        assert im_qz10.width - im_qz0.width == 200
        # Crop strictly to the interior matrix region and compare cleared (white) pixels
        arr0 = np.array(im_qz0)[:, :, :3]
        arr10 = np.array(im_qz10)[100 : im_qz10.height - 100, 100 : im_qz10.width - 100, :3]
        white0 = int(((arr0[:, :, 0] > 230) & (arr0[:, :, 1] > 230) & (arr0[:, :, 2] > 230)).sum())
        white10 = int(((arr10[:, :, 0] > 230) & (arr10[:, :, 1] > 230) & (arr10[:, :, 2] > 230)).sum())
        assert white10 > white0

    def test_logo_clear_size_controls_cleared_area(self):
        logo = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        counts = {}
        for clear_val in (-1.0, 0.0, 2.0):
            im = generate_styled_qr(
                "https://example.com",
                box_size=10,
                quiet_zone=4,
                logo_image=logo,
                logo_size_ratio=0.22,
                logo_clear_size=clear_val,
                logo_card_shape="None",
            )
            arr = np.array(im)[:, :, :3]
            counts[clear_val] = int(((arr[:, :, 0] > 230) & (arr[:, :, 1] > 230) & (arr[:, :, 2] > 230)).sum())
        assert counts[-1.0] < counts[0.0] < counts[2.0]
