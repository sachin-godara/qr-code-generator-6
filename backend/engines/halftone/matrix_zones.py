"""QR Matrix helpers: minimum version padding and ISO 18004 zone classification."""

from __future__ import annotations

from typing import Tuple
import numpy as np
import qrcode

# Zone constants
ZONE_DATA = 0
ZONE_FINDER = 1       # 7x7 finder + 1-module separator (8x8 corners)
ZONE_ALIGNMENT = 2    # 5x5 alignment patterns (version >= 2)
ZONE_TIMING_FORMAT = 3  # Row/col 6 timing strips + format/version info bits

# Official ISO/IEC 18004 alignment pattern center coordinates for Versions 1..40
ALIGNMENT_CENTERS: Tuple[Tuple[int, ...], ...] = (
    (),
    (6, 18),
    (6, 22),
    (6, 26),
    (6, 30),
    (6, 34),
    (6, 22, 38),
    (6, 24, 42),
    (6, 26, 46),
    (6, 28, 50),
    (6, 30, 54),
    (6, 32, 58),
    (6, 34, 62),
    (6, 26, 46, 66),
    (6, 26, 48, 70),
    (6, 26, 50, 74),
    (6, 30, 54, 78),
    (6, 30, 56, 82),
    (6, 30, 58, 86),
    (6, 34, 62, 90),
    (6, 28, 50, 72, 94),
    (6, 26, 50, 74, 98),
    (6, 30, 54, 78, 102),
    (6, 28, 54, 80, 106),
    (6, 32, 58, 84, 110),
    (6, 30, 58, 86, 114),
    (6, 34, 62, 90, 118),
    (6, 26, 50, 74, 98, 122),
    (6, 30, 54, 78, 102, 126),
    (6, 26, 52, 78, 104, 130),
    (6, 30, 56, 82, 108, 134),
    (6, 34, 60, 86, 112, 138),
    (6, 30, 58, 86, 114, 142),
    (6, 34, 62, 90, 118, 146),
    (6, 30, 54, 78, 102, 126, 150),
    (6, 24, 50, 76, 102, 128, 154),
    (6, 28, 54, 80, 106, 132, 158),
    (6, 32, 58, 84, 110, 136, 162),
    (6, 26, 54, 82, 110, 138, 166),
    (6, 30, 58, 86, 114, 142, 170),
)

EC_LEVEL_MAP = {
    "L": qrcode.constants.ERROR_CORRECT_L,
    "M": qrcode.constants.ERROR_CORRECT_M,
    "Q": qrcode.constants.ERROR_CORRECT_Q,
    "H": qrcode.constants.ERROR_CORRECT_H,
}

EC_FALLBACK_CHAIN = ("H", "Q", "M", "L")


def resolve_effective_error_correction(params: dict) -> str:
    """Resolve explicit EC level, or default to 'H' when logo/halftone is active and 'M' otherwise."""
    raw = params.get("error_correction")
    if raw is not None and str(raw).strip() != "":
        upper = str(raw).strip().upper()
        if upper in EC_LEVEL_MAP:
            return upper

    has_logo = bool(params.get("logo_image")) or (
        str(params.get("preset_logo", "None") or "None") != "None"
    )
    ht_mode = str(params.get("halftone_mode", "none") or "none").lower()
    ht_preset = str(params.get("halftone_preset", "none") or "none").lower()
    ht_mask_type = str(params.get("halftone_mask_type", "preset") or "preset").lower()
    ht_logo_name = str(params.get("halftone_logo_name", "") or "").strip()
    ht_monogram = str(params.get("halftone_monogram_text", "") or "").strip()
    is_halftone = (
        ht_mode != "none"
        or ht_preset != "none"
        or (ht_mask_type == "logo" and bool(ht_logo_name) and ht_logo_name.lower() != "none")
        or (ht_mask_type == "monogram" and bool(ht_monogram))
    )
    return "H" if (has_logo or is_halftone) else "M"


def build_qr_with_min_version(
    data: str,
    error_correction: str = "M",
    box_size: int = 10,
    quiet_zone: int = 4,
    min_version: int = 0,
) -> qrcode.QRCode:
    """Builds a QRCode matrix with min_version padding and automatic EC step-down on V40 overflow."""
    requested = str(error_correction or "M").upper()
    if requested not in EC_LEVEL_MAP:
        requested = "M"

    start_idx = EC_FALLBACK_CHAIN.index(requested)
    candidates = EC_FALLBACK_CHAIN[start_idx:]
    last_err: Exception | None = None

    for ec_key in candidates:
        ec_level = EC_LEVEL_MAP[ec_key]
        try:
            qr_auto = qrcode.QRCode(
                version=None,
                error_correction=ec_level,
                box_size=box_size,
                border=quiet_zone,
            )
            qr_auto.add_data(data)
            qr_auto.make(fit=True)

            target_min = max(0, min(40, int(min_version or 0)))
            if target_min > qr_auto.version:
                qr_padded = qrcode.QRCode(
                    version=target_min,
                    error_correction=ec_level,
                    box_size=box_size,
                    border=quiet_zone,
                )
                qr_padded.add_data(data)
                qr_padded.make(fit=False)
                return qr_padded
            return qr_auto
        except (qrcode.exceptions.DataOverflowError, ValueError) as exc:
            if isinstance(exc, ValueError) and "Invalid version" not in str(exc):
                raise
            last_err = exc
            continue

    raise last_err if last_err is not None else ValueError("Payload exceeds QR Version 40 capacity")


def get_alignment_centers(modules_count: int) -> list[tuple[int, int]]:
    """Returns valid (row, col) alignment pattern centers for a matrix of size modules_count."""
    version = max(1, min(40, (modules_count - 17) // 4))
    coords = ALIGNMENT_CENTERS[version - 1]
    if not coords:
        return []
    centers: list[tuple[int, int]] = []
    for ar in coords:
        for ac in coords:
            # Skip positions overlapping the 3 finder patterns
            if (ar < 9 and ac < 9) or (ar < 9 and ac >= modules_count - 9) or (ar >= modules_count - 9 and ac < 9):
                continue
            centers.append((ar, ac))
    return centers


def classify_qr_zones(modules_count: int) -> np.ndarray:
    """
    Classifies each (r, c) QR module into ISO structural zones:
      - ZONE_FINDER (8x8 corners)
      - ZONE_ALIGNMENT (5x5 alignment markers)
      - ZONE_TIMING_FORMAT (timing lines + format/version metadata)
      - ZONE_DATA (payload & ECC modules)
    """
    n = modules_count
    zones = np.full((n, n), ZONE_DATA, dtype=np.uint8)
    version = max(1, min(40, (n - 17) // 4))

    # Timing strips (row 6, col 6)
    zones[6, :] = ZONE_TIMING_FORMAT
    zones[:, 6] = ZONE_TIMING_FORMAT

    # Format info strips around the 3 finders
    zones[8, :9] = ZONE_TIMING_FORMAT
    zones[8, n - 8 :] = ZONE_TIMING_FORMAT
    zones[:9, 8] = ZONE_TIMING_FORMAT
    zones[n - 7 :, 8] = ZONE_TIMING_FORMAT

    # Version info blocks (Version 7+)
    if version >= 7:
        zones[:6, n - 11 : n - 8] = ZONE_TIMING_FORMAT
        zones[n - 11 : n - 8, :6] = ZONE_TIMING_FORMAT

    # Alignment patterns (5x5)
    for ar, ac in get_alignment_centers(n):
        zones[max(0, ar - 2) : min(n, ar + 3), max(0, ac - 2) : min(n, ac + 3)] = ZONE_ALIGNMENT

    # 3 Finder + 1-module separator zones (8x8) override everything in corners
    zones[:8, :8] = ZONE_FINDER
    zones[:8, n - 8 :] = ZONE_FINDER
    zones[n - 8 :, :8] = ZONE_FINDER

    return zones
