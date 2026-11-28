import pytest
import io
from PIL import Image
from services.qr_service import generate_qr_image

@pytest.mark.parametrize("target_size", [1024, 2048, 4096, 8192])
def test_plain_qr_scaling(target_size):
    """Verify plain QR codes scale accurately at all target sizes."""
    params = {
        "target_size": target_size,
        "no_stretching": True,
        "dots_style": "square",
    }
    buf = generate_qr_image("https://example.com/test", params)
    img = Image.open(buf)
    assert img.size == (target_size, target_size)
    assert img.width == target_size
    assert img.height == target_size

def test_plain_qr_canvas_does_not_clip_when_target_size_is_small():
    params = {
        "target_size": 20,
        "no_stretching": True,
        "dots_style": "square",
    }
    buf = generate_qr_image("https://example.com/test", params)
    img = Image.open(buf)
    # The canvas must expand to at least the minimum integer module size to prevent quiet zone clipping
    assert img.width >= 20
    assert img.height >= 20

def test_plain_qr_canvas_border_zero_preserves_dimensions_and_background():
    """Verify canvas_border_width=0 is not falsely scaled to 1 and does not introduce border or transparency."""
    params = {
        "target_size": 1000,
        "no_stretching": True,
        "dots_style": "square",
        "bg_color": "#ffffff",
        "bg_transparent": False,
        "canvas_border_width": 0,
        "canvas_radius": 0,
        "effect_shadow": "none",
    }
    buf = generate_qr_image("https://example.com/test", params)
    img = Image.open(buf)
    assert img.size == (1000, 1000)
    # Corner pixel should be the white background, not a black border (0,0,0,255) or transparent (0,0,0,0)
    assert img.getpixel((0, 0)) == (255, 255, 255, 255)

@pytest.mark.parametrize("frame_style", [
    "browser_window",
    "coffee_mug",
    "vinyl_record",
    "laptop_mockup",
    "diploma_scroll",
    "retro_tv_set",
    "sushi_roll",
    "ticket_stub",
    "polaroid_photo",
    "phone_frame",
    "beer_mug",
    "waiter_tray",
    "speed_lines_frame",
    "delivery_scooter",
    "mail_envelope",
    "video_play_pill",
    "award_badge",
    "vintage_stamp",
    "chat_bubble",
    "security_shield",
])
@pytest.mark.parametrize("target_size", [1024, 2048, 4096])
def test_text_frame_high_res_no_crash_and_aspect_ratio(frame_style, target_size):
    """Verify previously crashing text frames render cleanly without coordinate inversion and preserve aspect ratio."""
    # Base render
    base_params = {
        "text_style": frame_style,
        "frame_text": "SCAN NOW",
        "frame_color": "#0050cb",
        "no_stretching": True,
    }
    base_buf = generate_qr_image("https://example.com/test", base_params)
    base_img = Image.open(base_buf)
    base_aspect = base_img.height / base_img.width

    # High-res export
    hi_params = {
        "text_style": frame_style,
        "frame_text": "SCAN NOW",
        "frame_color": "#0050cb",
        "target_size": target_size,
        "no_stretching": True,
    }
    hi_buf = generate_qr_image("https://example.com/test", hi_params)
    hi_img = Image.open(hi_buf)

    assert hi_img.width > 0 and hi_img.height > 0
    assert max(hi_img.width, hi_img.height) == target_size

    # Verify aspect ratio is preserved within 1.5%
    hi_aspect = hi_img.height / hi_img.width
    assert abs(hi_aspect - base_aspect) / base_aspect < 0.015

def test_8k_framed_export():
    """Verify 8K (8192px) framed export executes without DecompressionBomb or coordinate error."""
    params = {
        "text_style": "coffee_mug",
        "frame_text": "8K MUG",
        "target_size": 8192,
        "no_stretching": True,
    }
    buf = generate_qr_image("https://example.com/8k", params)
    img = Image.open(buf)
    assert max(img.width, img.height) == 8192

def test_canvas_effects_pipeline_order_dimensions():
    """Verify outer border and shadow expand around the framed card rather than squashing it."""
    params_frame_only = {
        "text_style": "polaroid_photo",
        "frame_text": "MEMORIES",
        "box_size": 10,
    }
    img_frame = Image.open(generate_qr_image("test", params_frame_only))

    params_with_effects = {
        "text_style": "polaroid_photo",
        "frame_text": "MEMORIES",
        "box_size": 10,
        "canvas_border_width": 10,
        "effect_shadow": "soft",
    }
    img_fx = Image.open(generate_qr_image("test", params_with_effects))

    # Outer border and shadow must wrap around the frame, making the total image larger than frame alone
    assert img_fx.width > img_frame.width
    assert img_fx.height > img_frame.height
