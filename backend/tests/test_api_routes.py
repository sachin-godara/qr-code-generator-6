import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_check_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "message": "API is running"}

def test_generate_qr_endpoint_post():
    payload = {
        "data": "https://example.com",
        "dots_style": "star",
        "eye_frame_style": "circle",
        "eyeball_style": "gear"
    }
    response = client.post("/api/generator/generate", json=payload)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert len(response.content) > 0

def test_generate_svg_endpoint_post():
    payload = {
        "data": "https://example.com",
        "fill_color": "#000000"
    }
    response = client.post("/api/generator/generate/svg", json=payload)
    assert response.status_code == 200
    assert "image/svg+xml" in response.headers["content-type"]
    assert b"<svg" in response.content

def test_generate_qr_max_length_validation():
    long_data = "A" * 4001
    payload = {"data": long_data}
    response = client.post("/api/generator/generate", json=payload)
    assert response.status_code == 422

def test_generate_qr_target_size_bounds_validation():
    payload_too_large = {"data": "test", "target_size": 9000}
    response1 = client.post("/api/generator/generate", json=payload_too_large)
    assert response1.status_code == 422

    payload_too_small = {"data": "test", "target_size": 5}
    response2 = client.post("/api/generator/generate", json=payload_too_small)
    assert response2.status_code == 422

def test_generate_8k_svg_and_pdf_endpoints():
    payload = {"data": "https://example.com", "target_size": 8192, "dots_style": "rounded"}
    
    # 8K SVG
    response_svg = client.post("/api/generator/generate/svg", json=payload)
    assert response_svg.status_code == 200
    assert "image/svg+xml" in response_svg.headers["content-type"]
    assert len(response_svg.content) > 0

    # 8K PDF
    response_pdf = client.post("/api/generator/generate/pdf", json=payload)
    assert response_pdf.status_code == 200
    assert "application/pdf" in response_pdf.headers["content-type"]
    assert len(response_pdf.content) > 0

def test_generate_8k_png_with_shadow_effects():
    payload = {
        "data": "https://example.com/shadow",
        "target_size": 8192,
        "effect_shadow": "elevated",
        "effect_shadow_color": "#0066ff",
        "canvas_border_width": 20,
        "canvas_radius": 30
    }
    response = client.post("/api/generator/generate", json=payload)
    assert response.status_code == 200
    assert "image/png" in response.headers["content-type"]
    assert len(response.content) > 0


def test_rate_limit_429_includes_retry_after_header():
    headers = {"CF-Connecting-IP": "198.51.100.77"}
    last_response = None
    for _ in range(65):
        last_response = client.get("/api/health", headers=headers)
        if last_response.status_code == 429:
            break
    assert last_response is not None
    assert last_response.status_code == 429
    assert "Retry-After" in last_response.headers
    assert int(last_response.headers["Retry-After"]) >= 1
    assert last_response.headers.get("Permissions-Policy", "").endswith("unload=()")


def test_generate_qr_accepts_negative_one_logo_clear_size():
    res_ok = client.post("/api/generator/generate", json={"data": "https://example.com", "logo_clear_size": -1.0})
    assert res_ok.status_code == 200

    res_svg = client.post("/api/generator/generate/svg", json={"data": "https://example.com", "logo_clear_size": -1.0})
    assert res_svg.status_code == 200

    res_invalid = client.post("/api/generator/generate", json={"data": "https://example.com", "logo_clear_size": -1.5})
    assert res_invalid.status_code == 422


def test_generate_batch_zip_privacy_dedupe_and_bounds():
    import io
    import zipfile

    # Valid batch with duplicate filenames, traversal, and Windows reserved name CON
    payload = {
        "items": [
            {"data": "https://example.com/1", "filename": "Menú"},
            {"data": "https://example.com/2", "filename": "Menú"},
            {"data": "https://example.com/3", "filename": "../../CON"},
        ],
        "settings": {"dots_style": "square"},
        "format": "svg",
    }
    res = client.post("/api/generator/generate/batch", json=payload)
    assert res.status_code == 200
    assert res.headers.get("Cache-Control") == "private, no-store"
    assert "application/zip" in res.headers.get("content-type", "")

    with zipfile.ZipFile(io.BytesIO(res.content), "r") as zf:
        names = zf.namelist()
        assert names == ["Menú.svg", "Menú_2.svg", "CON_qr.svg"]
        for name in names:
            assert b"<svg" in zf.read(name)

    # > 50 items rejected cleanly by Pydantic (422)
    too_many = {
        "items": [{"data": f"https://example.com/{i}"} for i in range(51)],
        "settings": {"dots_style": "square"},
        "format": "png",
    }
    res_over = client.post("/api/generator/generate/batch", json=too_many)
    assert res_over.status_code == 422



