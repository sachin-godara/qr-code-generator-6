import pytest
from services.qr_service import generate_qr_image, generate_qr_svg
from services.scan_service import deep_scan_qr

def test_generate_qr_image_default():
    img_bytes = generate_qr_image("https://example.com", {})
    assert img_bytes is not None
    assert img_bytes.getbuffer().nbytes > 0

def test_generate_qr_image_styled():
    params = {
        "dot_style": "diamond",
        "eye_frame_style": "octagon",
        "eyeball_style": "diamond",
        "fill_color": "#1e293b",
        "back_color": "#f8fafc"
    }
    img_bytes = generate_qr_image("https://example.com", params)
    assert img_bytes is not None
    assert img_bytes.getbuffer().nbytes > 0

def test_no_stretching_resolution_strategy():
    # Native 1:1 crisp grid mode
    img_bytes_native = generate_qr_image("test", {"target_size": 1024, "no_stretching": True})
    # Smooth upscaling mode
    img_bytes_smooth = generate_qr_image("test", {"target_size": 1024, "no_stretching": False})
    
    assert img_bytes_native.getbuffer().nbytes > 0
    assert img_bytes_smooth.getbuffer().nbytes > 0
    # Crisp native render has cleaner grid lines and smaller compressed byte size
    assert img_bytes_native.getbuffer().nbytes != img_bytes_smooth.getbuffer().nbytes

def test_generate_qr_svg():
    svg_bytes = generate_qr_svg("https://example.com", {})
    assert svg_bytes is not None
    assert b"<svg" in svg_bytes


def test_leaf_eye_frame_renders_and_decodes():
    payload = "https://generatecustomqr.com/leaf-eye-frame"
    img_bytes = generate_qr_image(
        payload,
        {
            "dots_style": "rounded",
            "eye_frame_style": "leaf",
            "eyeball_style": "perfect_leaf",
            "dots_color": "#0f172a",
            "bg_color": "#ffffff",
            "error_correction": "H",
            "target_size": 400,
        },
    )
    assert img_bytes is not None
    assert img_bytes.getbuffer().nbytes > 0
    assert deep_scan_qr(img_bytes.getvalue()) == payload


def test_smart_error_correction_defaults_and_v40_stepdown():
    import qrcode
    from engines.halftone.matrix_zones import build_qr_with_min_version, resolve_effective_error_correction

    assert resolve_effective_error_correction({}) == "M"
    assert resolve_effective_error_correction({"preset_logo": "WiFi"}) == "H"
    assert resolve_effective_error_correction({"halftone_mode": "smooth", "halftone_preset": "wifi_waves"}) == "H"
    assert resolve_effective_error_correction({"error_correction": "L", "preset_logo": "WiFi"}) == "L"

    # 1450+ bytes exceeds V40 'H' (1273 bytes) and should step down gracefully to 'Q' (1663 bytes)
    long_payload = "https://example.com/?d=" + ("x" * 1430)
    qr = build_qr_with_min_version(long_payload, error_correction="H")
    assert 1 <= qr.version <= 40
    assert qr.error_correction == qrcode.constants.ERROR_CORRECT_Q
