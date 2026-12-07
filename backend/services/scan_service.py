import cv2
import numpy as np
from pyzbar.pyzbar import decode, ZBarSymbol
import io
import logging
import os
from typing import Any

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None

logger = logging.getLogger(__name__)

# Global Detector Singletons
wechat_detector = None
_wechat_initialized = False
aruco_detector = None
standard_detector = None

def get_wechat_detector():
    global wechat_detector, _wechat_initialized
    if not _wechat_initialized and wechat_detector is None:
        _wechat_initialized = True
        try:
            models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "wechat_qr"))
            detect_prototxt = os.path.join(models_dir, "detect.prototxt")
            detect_caffe = os.path.join(models_dir, "detect.caffemodel")
            sr_prototxt = os.path.join(models_dir, "sr.prototxt")
            sr_caffe = os.path.join(models_dir, "sr.caffemodel")
            
            if os.path.exists(detect_prototxt) and os.path.exists(detect_caffe):
                wechat_detector = cv2.wechat_qrcode_WeChatQRCode(
                    detect_prototxt, detect_caffe, sr_prototxt, sr_caffe
                )
        except Exception as e:
            logger.debug(f"WeChat QR Detector unavailable or skipped: {e}")
    return wechat_detector

def get_aruco_detector():
    global aruco_detector
    if aruco_detector is None:
        try:
            if hasattr(cv2, "QRCodeDetectorAruco"):
                params = cv2.QRCodeDetectorAruco_Params()
                aruco_detector = cv2.QRCodeDetectorAruco(params)
        except Exception as e:
            logger.debug(f"Failed to initialize OpenCV ArUco Detector: {e}")
    return aruco_detector

def get_standard_detector():
    global standard_detector
    if standard_detector is None:
        try:
            if hasattr(cv2, "QRCodeDetector"):
                standard_detector = cv2.QRCodeDetector()
        except Exception as e:
            logger.debug(f"Failed to initialize OpenCV Standard Detector: {e}")
    return standard_detector

def pad_quiet_zone(img: np.ndarray, pad: int = 32) -> np.ndarray:
    """
    Adds synthetic white border margin (quiet zone) around the image.
    Essential for tightly cropped user uploads where finder patterns touch the edge.
    """
    if img is None:
        return img
    if len(img.shape) == 2:
        return cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=255)
    return cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=[255, 255, 255])

_PYZBAR_FORMAT_MAP = {
    "QRCODE": "QR_CODE",
    "EAN13": "EAN_13",
    "EAN8": "EAN_8",
    "UPCA": "UPC_A",
    "UPCE": "UPC_E",
    "CODE128": "CODE_128",
    "CODE39": "CODE_39",
    "CODE93": "CODE_93",
    "I25": "ITF",
    "CODABAR": "CODABAR",
    "DATAMATRIX": "DATA_MATRIX",
    "PDF417": "PDF_417",
}


def _dedupe_matches(matches: list[dict[str, str]]) -> list[dict[str, str]]:
    seen: set[tuple[str, str]] = set()
    unique: list[dict[str, str]] = []
    for m in matches:
        text = (m.get("text") or "").strip()
        fmt = m.get("format") or "QR_CODE"
        if not text:
            continue
        key = (text, fmt)
        if key not in seen:
            seen.add(key)
            unique.append({"text": text, "format": fmt})
    return unique


def _decode_wechat_matches(matrix: np.ndarray) -> list[dict[str, str]]:
    wc = get_wechat_detector()
    if wc is None:
        return []
    try:
        res, _ = wc.detectAndDecode(matrix)
        if res:
            return [{"text": val, "format": "QR_CODE"} for val in res if val]
    except Exception:
        pass
    return []


def _decode_pyzbar_matches(matrix: np.ndarray, try_barcodes: bool = False) -> list[dict[str, str]]:
    try:
        symbols = None if try_barcodes else [ZBarSymbol.QRCODE]
        decoded_objects = decode(matrix, symbols=symbols)
        matches: list[dict[str, str]] = []
        for obj in decoded_objects or []:
            text = obj.data.decode("utf-8", errors="replace")
            if text:
                raw_type = str(getattr(obj, "type", "QRCODE")).upper()
                fmt = _PYZBAR_FORMAT_MAP.get(raw_type, raw_type)
                matches.append({"text": text, "format": fmt})
        return matches
    except Exception:
        return []


def try_decode_detailed(
    matrix: np.ndarray,
    allow_standard_opencv: bool = True,
    try_barcodes: bool = False,
) -> list[dict[str, str]]:
    """
    Attempts decoding using available engines in order of resilience and returns
    all unique matches with normalized symbology format metadata.
    """
    if matrix is None:
        return []

    collected: list[dict[str, str]] = []

    # 1. WeChat CNN QR Detector (detects single or multiple styled QRs)
    collected.extend(_decode_wechat_matches(matrix))
    if collected and not try_barcodes:
        return _dedupe_matches(collected)

    # 2. PyZbar Scanner (fast raster decoder supporting QR and 1D barcodes)
    collected.extend(_decode_pyzbar_matches(matrix, try_barcodes=try_barcodes))
    if collected:
        return _dedupe_matches(collected)

    # 3. OpenCV ArUco Detector
    aruco = get_aruco_detector()
    if aruco is not None:
        try:
            res, _, _ = aruco.detectAndDecode(matrix)
            if res:
                return [{"text": res, "format": "QR_CODE"}]
        except Exception:
            pass

    # 4. OpenCV Standard Detector
    if allow_standard_opencv:
        std = get_standard_detector()
        if std is not None:
            try:
                res, _, _ = std.detectAndDecode(matrix)
                if res:
                    return [{"text": res, "format": "QR_CODE"}]
            except Exception:
                pass

    return []


def try_decode(matrix: np.ndarray, allow_standard_opencv: bool = True, try_barcodes: bool = False) -> str | None:
    """
    Attempts decoding using available engines in order of resilience:
    1. WeChat Neural CNN (detects highly styled / decorated QRs)
    2. PyZbar (extremely fast raster line decoder)
    3. OpenCV ArUco Detector (specialized for occluded / damaged fiducials)
    4. OpenCV Standard Detector (gated by allow_standard_opencv to prevent latency stalls)
    """
    matches = try_decode_detailed(
        matrix,
        allow_standard_opencv=allow_standard_opencv,
        try_barcodes=try_barcodes,
    )
    return matches[0]["text"] if matches else None

# Backward compatibility alias
def attempt_decode(image_matrix) -> str | None:
    return try_decode(image_matrix)

def _deep_scan_matrix_detailed(raw_img: np.ndarray, max_dim: int = 1000) -> list[dict[str, str]]:
    """
    Applies the multi-pass computer vision waterfall onto a decoded BGR/BGRA/Gray matrix.
    Returns deduplicated matches or an empty list if no code is decoded.
    """
    if raw_img is None:
        return []

    if len(raw_img.shape) == 3 and raw_img.shape[2] == 4:
        alpha = (raw_img[:, :, 3:4].astype(np.float32)) / 255.0
        bgr = raw_img[:, :, :3].astype(np.float32)
        raw_img = np.clip(bgr * alpha + 255.0 * (1.0 - alpha), 0, 255).astype(np.uint8)
    elif len(raw_img.shape) == 2:
        raw_img = cv2.cvtColor(raw_img, cv2.COLOR_GRAY2BGR)

    # Prevent memory exhaustion & CPU latency stalls by bounding working resolution
    h_img, w_img = raw_img.shape[:2]
    if max(h_img, w_img) > max_dim:
        scale = float(max_dim) / float(max(h_img, w_img))
        raw_img = cv2.resize(raw_img, (int(w_img * scale), int(h_img * scale)), interpolation=cv2.INTER_AREA)

    # Quiet-Zone Auto-Padding (rescues tightly cropped screenshots)
    img = pad_quiet_zone(raw_img, 36)

    # PASS 0: Pristine RGB & Grayscale (Allow OpenCV standard detector + multi-code scan)
    matches = try_decode_detailed(img, allow_standard_opencv=True)
    if matches:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        extra = _decode_pyzbar_matches(gray, try_barcodes=True)
        return _dedupe_matches(matches + extra)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    matches = try_decode_detailed(gray, allow_standard_opencv=True)
    if matches:
        return matches

    # PASS 1: WeChat Multi-Scale for tiny QR in large image
    wc = get_wechat_detector()
    if wc:
        h_pad, w_pad = img.shape[:2]
        if max(h_pad, w_pad) > 800:
            for scale in [0.75, 0.5, 0.33, 0.25]:
                small_img = cv2.resize(img, (int(w_pad * scale), int(h_pad * scale)), interpolation=cv2.INTER_AREA)
                wc_matches = _decode_wechat_matches(small_img)
                if wc_matches:
                    return _dedupe_matches(wc_matches)

    # PASS 2: CLAHE (Contrast-Limited Adaptive Histogram Equalization - Allow OpenCV detector)
    clahe = cv2.createCLAHE(clipLimit=3.5, tileGridSize=(8, 8))
    clahe_gray = clahe.apply(gray)
    matches = try_decode_detailed(clahe_gray, allow_standard_opencv=True)
    if matches:
        return matches

    # PASS 3: Unsharp Masking (Sharpening for out-of-focus or motion-blurred camera frames)
    gaussian = cv2.GaussianBlur(gray, (0, 0), sigmaX=3.0)
    sharpened = cv2.addWeighted(gray, 1.8, gaussian, -0.8, 0)
    matches = try_decode_detailed(sharpened, allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 4: Bilateral Filtering (Edge-preserving noise and paper-texture suppression)
    bilateral = cv2.bilateralFilter(gray, 9, 75, 75)
    matches = try_decode_detailed(bilateral, allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 5: Adaptive & Multi-Threshold Passes
    _, otsu = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    matches = try_decode_detailed(otsu, allow_standard_opencv=True)
    if matches:
        return matches

    adaptive11 = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    matches = try_decode_detailed(adaptive11, allow_standard_opencv=False)
    if matches:
        return matches

    adaptive25 = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 25, 3)
    matches = try_decode_detailed(adaptive25, allow_standard_opencv=False)
    if matches:
        return matches

    _, thresh127 = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)
    matches = try_decode_detailed(thresh127, allow_standard_opencv=False)
    if matches:
        return matches

    kernel3 = np.ones((3, 3), np.uint8)
    closed = cv2.morphologyEx(thresh127, cv2.MORPH_CLOSE, kernel3)
    matches = try_decode_detailed(closed, allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 6: Morphological Thinning / Thickening
    thinned = cv2.dilate(gray, kernel3)
    matches = try_decode_detailed(thinned, allow_standard_opencv=False)
    if matches:
        return matches

    thickened = cv2.erode(gray, kernel3)
    matches = try_decode_detailed(thickened, allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 7: Inverted Passes (Dark Mode / White-on-Black QR codes)
    gray_inv = cv2.bitwise_not(gray)
    matches = try_decode_detailed(gray_inv, allow_standard_opencv=False)
    if matches:
        return matches

    clahe_inv = clahe.apply(gray_inv)
    matches = try_decode_detailed(clahe_inv, allow_standard_opencv=False)
    if matches:
        return matches

    _, thresh_inv = cv2.threshold(gray_inv, 127, 255, cv2.THRESH_BINARY)
    matches = try_decode_detailed(thresh_inv, allow_standard_opencv=False)
    if matches:
        return matches

    adaptive_inv = cv2.adaptiveThreshold(gray_inv, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    matches = try_decode_detailed(adaptive_inv, allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 8: Multi-Angle Step Rotation Sweep
    h_g, w_g = gray.shape[:2]
    center = (w_g / 2, h_g / 2)
    for angle in [45, 90, 135, 180, 225, 270, 315]:
        M_rot = cv2.getRotationMatrix2D(center, angle, 1.0)
        rot_gray = cv2.warpAffine(gray, M_rot, (w_g, h_g), borderValue=255)
        matches = try_decode_detailed(rot_gray, allow_standard_opencv=False)
        if matches:
            return matches

        rot_clahe = cv2.warpAffine(clahe_gray, M_rot, (w_g, h_g), borderValue=255)
        matches = try_decode_detailed(rot_clahe, allow_standard_opencv=False)
        if matches:
            return matches

    # PASS 9: Aggressive Downscale/Upscale
    small = cv2.resize(gray, (max(1, w_g // 2), max(1, h_g // 2)), interpolation=cv2.INTER_AREA)
    large = cv2.resize(small, (w_g, h_g), interpolation=cv2.INTER_CUBIC)
    matches = try_decode_detailed(large, allow_standard_opencv=False)
    if matches:
        return matches

    matches = try_decode_detailed(cv2.bitwise_not(large), allow_standard_opencv=False)
    if matches:
        return matches

    # PASS 10: 1D Barcode Fallback (Gray, CLAHE, and 90/180/270 cardinal rotations)
    for candidate in [
        gray,
        clahe_gray,
        cv2.rotate(gray, cv2.ROTATE_90_CLOCKWISE),
        cv2.rotate(gray, cv2.ROTATE_180),
        cv2.rotate(gray, cv2.ROTATE_90_COUNTERCLOCKWISE),
        cv2.rotate(clahe_gray, cv2.ROTATE_90_CLOCKWISE),
    ]:
        barcode_matches = _decode_pyzbar_matches(candidate, try_barcodes=True)
        if barcode_matches:
            return _dedupe_matches(barcode_matches)

    return []


def deep_scan_qr_detailed(file_bytes: bytes) -> list[dict[str, str]]:
    """
    Applies a comprehensive waterfall of computer vision techniques to stubbornly scan
    damaged, shadowed, blurry, degraded, tight-cropped, angled, or multi-code images.
    Returns one or more decoded {text, format} dicts, or raises ValueError if all passes fail.
    """
    try:
        nparr = np.frombuffer(file_bytes, np.uint8)
        raw_img = cv2.imdecode(nparr, cv2.IMREAD_UNCHANGED)
        if raw_img is None:
            raise ValueError("Could not decode image bytes into a valid image matrix.")

        matches = _deep_scan_matrix_detailed(raw_img, max_dim=1000)
        if matches:
            return matches
    except Exception as e:
        logger.exception("Error in deep_scan_qr OpenCV processing")
        raise e

    raise ValueError("Deep Scan failed: No valid QR code detected after all passes.")


def deep_scan_pdf_detailed(
    file_bytes: bytes,
    max_pages: int = 5,
    dpi: int = 200,
) -> list[dict[str, Any]]:
    """
    Rasterizes up to `max_pages` pages of a PDF document via PyMuPDF and extracts
    all readable QR codes and barcodes across scanned pages with page numbers.
    """
    if fitz is None:
        raise ValueError("PDF scanning support is unavailable on this server.")

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError("Could not open PDF document for scanning.") from exc

    collected: list[dict[str, Any]] = []
    seen_keys: set[tuple[str, str]] = set()

    try:
        if getattr(doc, "is_encrypted", False) and doc.authenticate("") == 0:
            raise ValueError("Password-protected PDF files cannot be scanned.")

        page_limit = min(len(doc), max_pages)
        for page_idx in range(page_limit):
            page = doc.load_page(page_idx)
            pix = page.get_pixmap(dpi=dpi, alpha=False)
            raw_arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
            if pix.n == 1:
                bgr = cv2.cvtColor(raw_arr, cv2.COLOR_GRAY2BGR)
            elif pix.n == 4:
                bgr = cv2.cvtColor(raw_arr, cv2.COLOR_RGBA2BGR)
            else:
                bgr = cv2.cvtColor(raw_arr, cv2.COLOR_RGB2BGR)

            page_matches = _deep_scan_matrix_detailed(bgr, max_dim=1400)
            for match in page_matches:
                dedupe_key = (match["text"], match["format"])
                if dedupe_key not in seen_keys:
                    seen_keys.add(dedupe_key)
                    collected.append({
                        "text": match["text"],
                        "format": match["format"],
                        "page": page_idx + 1,
                    })
    finally:
        doc.close()

    if not collected:
        raise ValueError("Deep Scan failed: No valid QR code detected across PDF pages.")

    return collected


def deep_scan_qr(file_bytes: bytes) -> str:
    """
    Backward-compatible single-string wrapper over deep_scan_qr_detailed.
    """
    return deep_scan_qr_detailed(file_bytes)[0]["text"]
