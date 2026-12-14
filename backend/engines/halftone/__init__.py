"""Halftone QR Engine exports."""

from engines.halftone.matrix_zones import (
    ALIGNMENT_CENTERS,
    ZONE_ALIGNMENT,
    ZONE_DATA,
    ZONE_FINDER,
    ZONE_TIMING_FORMAT,
    build_qr_with_min_version,
    classify_qr_zones,
    get_alignment_centers,
    resolve_effective_error_correction,
)
from engines.halftone.masks import (
    render_halftone_mask,
    render_logo_halftone_mask,
    render_monogram_halftone_mask,
)
from engines.halftone.presets import HALFTONE_PRESETS, render_halftone_preset
from engines.halftone.renderer import (
    generate_halftone_mosaic_svg,
    render_halftone_qr,
    verify_and_tune_halftone,
)

__all__ = [
    "ALIGNMENT_CENTERS",
    "HALFTONE_PRESETS",
    "ZONE_ALIGNMENT",
    "ZONE_DATA",
    "ZONE_FINDER",
    "ZONE_TIMING_FORMAT",
    "build_qr_with_min_version",
    "classify_qr_zones",
    "generate_halftone_mosaic_svg",
    "get_alignment_centers",
    "resolve_effective_error_correction",
    "render_halftone_mask",
    "render_logo_halftone_mask",
    "render_monogram_halftone_mask",
    "render_halftone_preset",
    "render_halftone_qr",
    "verify_and_tune_halftone",
]
