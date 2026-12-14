import io
import base64
import pytest
from PIL import Image
from services.qr_service import generate_qr_image, generate_qr_svg

def create_sample_image_b64(width=300, height=150, color=(100, 150, 200, 255)):
    img = Image.new("RGBA", (width, height), color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")

def test_backend_invert_colors_solid():
    params = {
        "dots_color": "#000000",
        "bg_color": "#ffffff",
        "invert_colors": True,
        "box_size": 10,
    }
    img_io = generate_qr_image("INVERT_TEST", params)
    img = Image.open(img_io).convert("RGB")
    # Top-left corner outside finder eye should be background (inverted to black)
    # The quiet zone margin at (2, 2) should be dark
    corner_pixel = img.getpixel((2, 2))
    assert corner_pixel[0] < 50 and corner_pixel[1] < 50 and corner_pixel[2] < 50

def test_backend_invert_colors_gradient():
    params = {
        "dots_color": "#000000",
        "dots_color_end": "#333333",
        "bg_color": "#ffffff",
        "gradient_type": "Vertical Gradient",
        "invert_colors": True,
        "box_size": 10,
    }
    img_io = generate_qr_image("GRADIENT_INVERT_TEST", params)
    img = Image.open(img_io).convert("RGB")
    assert img.size[0] > 0

def test_backend_background_image_cover_crop_and_blend():
    bg_b64 = create_sample_image_b64(width=400, height=200)
    for blend_mode in ["normal", "multiply", "screen", "overlay", "soft_light"]:
        params = {
            "bg_image": bg_b64,
            "bg_image_opacity": 75,
            "bg_blend_mode": blend_mode,
            "box_size": 10,
        }
        img_io = generate_qr_image("BG_BLEND_TEST", params)
        img = Image.open(img_io)
        assert img.size[0] > 0
        assert img.size[0] == img.size[1] # Cover-crop preserves 1:1 square output without distortion

def test_backend_svg_with_complex_styling():
    bg_b64 = create_sample_image_b64(width=100, height=100)
    # When invert_colors is True, SVG now exports as pure vector paths with inverted palette
    svg_invert = generate_qr_svg("SVG_TEST", {"invert_colors": True})
    assert b"<path" in svg_invert.lower()
    assert b"<image" not in svg_invert.lower()
    assert b"#ffffff" in svg_invert.lower()

    # When bg_image is provided, SVG should embed high-fidelity rasterized PNG
    svg_bg = generate_qr_svg("SVG_TEST", {"bg_image": bg_b64})
    assert b"data:image/png;base64" in svg_bg

def test_backend_drop_shadow_zero_border():
    params = {
        "canvas_border_width": 0,
        "canvas_radius": 16,
        "effect_shadow": "elevated",
        "effect_shadow_color": "rgba(0,0,0,0.2)",
        "box_size": 10,
    }
    img_io = generate_qr_image("SHADOW_TEST", params)
    img = Image.open(img_io)
    # Elevated shadow with margin should be larger than standard QR
    assert img.size[0] > 250
