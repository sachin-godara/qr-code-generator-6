import pytest
from fastapi.testclient import TestClient
from main import app
from engines.frames.text_frames import resolve_font_path
from qr_engine import sanitize_svg_color
import io

client = TestClient(app)

def test_security_headers_present():
    """Verify standard defensive security headers are returned on all API responses."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "SAMEORIGIN"
    assert response.headers.get("X-XSS-Protection") == "1; mode=block"
    assert response.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "camera=()" in response.headers.get("Permissions-Policy", "")

def test_font_path_traversal_resilience():
    """Verify path traversal strings in font resolution fallback securely to standard font."""
    # Attempt directory traversal
    resolved = resolve_font_path("../../../../etc/passwd")
    assert "etc" not in resolved
    assert "passwd" not in resolved
    assert resolved.endswith(".ttf")

    # Attempt absolute Windows path
    resolved_win = resolve_font_path("C:\\Windows\\System32\\drivers\\etc\\hosts")
    assert "System32" not in resolved_win
    assert resolved_win.endswith(".ttf")

def test_svg_color_xss_sanitization():
    """Verify malicious color strings cannot inject XML/script tags into SVG."""
    malicious_color = 'black"><script>alert(1)</script><path style="fill:black'
    sanitized = sanitize_svg_color(malicious_color, default="#000000")
    assert sanitized == "#000000"
    assert "<script>" not in sanitized

    # Valid colors pass through safely
    assert sanitize_svg_color("#ff0000") == "#ff0000"
    assert sanitize_svg_color("rgba(255, 0, 0, 0.5)") == "rgba(255, 0, 0, 0.5)"
    assert sanitize_svg_color("blue") == "blue"

def test_scan_file_type_validation():
    """Verify scan endpoint rejects non-image files."""
    fake_file = io.BytesIO(b"malicious executable payload")
    response = client.post(
        "/api/generator/scan",
        files={"file": ("malicious.exe", fake_file, "application/x-msdownload")}
    )
    assert response.status_code == 400
    assert "Invalid file type" in response.json()["detail"]

def test_contact_form_bounds_validation():
    """Verify contact form rejects oversized field lengths."""
    payload = {
        "name": "A" * 150, # max is 100
        "email": "valid@example.com",
        "subject": "Hello",
        "message": "Valid message"
    }
    response = client.post("/api/contact", json=payload)
    assert response.status_code == 422 # Pydantic validation error

@pytest.mark.parametrize("blocked_url", [
    "http://127.0.0.1/admin",
    "http://169.254.169.254/latest/meta-data/",
    "http://10.0.0.5:8080/internal",
    "http://localhost:8000/api/health",
    "http://[::1]/secret",
    "https://user:pass@example.com/login",
])
def test_resolve_url_blocks_ssrf_targets(blocked_url):
    """Verify resolve-url strictly rejects loopback, private, metadata, and credentialed URLs."""
    response = client.post("/api/generator/resolve-url", json={"url": blocked_url})
    assert response.status_code == 400

def test_resolve_url_rejects_non_http_scheme():
    response = client.post("/api/generator/resolve-url", json={"url": "ftp://example.com/file"})
    assert response.status_code == 422

def test_resolve_url_valid_chain(monkeypatch):
    from routers import generator as generator_router
    monkeypatch.setattr(
        generator_router,
        "resolve_short_url",
        lambda url: {
            "final_url": "https://destination.example/landing",
            "hops": [url, "https://destination.example/landing"],
            "hop_count": 1,
        },
    )
    response = client.post("/api/generator/resolve-url", json={"url": "https://bit.ly/demo"})
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["final_url"] == "https://destination.example/landing"
    assert body["hop_count"] == 1

def test_scan_endpoint_returns_detailed_results():
    import qrcode
    qr = qrcode.QRCode(border=4, box_size=6)
    qr.add_data("https://example.com/route-check")
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    response = client.post(
        "/api/generator/scan",
        files={"file": ("test.png", buf, "image/png")}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["text"] == "https://example.com/route-check"
    assert body["format"] == "QR_CODE"
    assert body["results"] == [{"text": "https://example.com/route-check", "format": "QR_CODE"}]

def test_scan_pdf_endpoint_and_invalid_pdf_rejection():
    import qrcode
    import pymupdf as fitz

    # Reject fake payload claiming application/pdf without %PDF- header
    fake_pdf = io.BytesIO(b"not a real pdf document")
    bad_resp = client.post(
        "/api/generator/scan",
        files={"file": ("spoof.pdf", fake_pdf, "application/pdf")}
    )
    assert bad_resp.status_code == 400
    assert "Invalid PDF" in bad_resp.json()["detail"]

    # Accept valid PDF with embedded QR
    qr = qrcode.QRCode(border=4, box_size=6)
    qr.add_data("https://example.com/pdf-route-ok")
    qr.make(fit=True)
    img_buf = io.BytesIO()
    qr.make_image(fill_color="black", back_color="white").convert("RGB").save(img_buf, format="PNG")

    doc = fitz.open()
    page = doc.new_page(width=400, height=400)
    page.insert_image(fitz.Rect(60, 60, 260, 260), stream=img_buf.getvalue())
    pdf_bytes = doc.tobytes()
    doc.close()

    ok_resp = client.post(
        "/api/generator/scan",
        files={"file": ("ticket.pdf", io.BytesIO(pdf_bytes), "application/pdf")}
    )
    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert body["success"] is True
    assert body["text"] == "https://example.com/pdf-route-ok"
    assert body["results"] == [{"text": "https://example.com/pdf-route-ok", "format": "QR_CODE", "page": 1}]
