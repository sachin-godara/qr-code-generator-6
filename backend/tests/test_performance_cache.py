import time
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_user_payloads_never_cached_and_static_previews_cached():
    payload = {
        "data": "https://example.com/privacy-ephemeral-test",
        "dots_color": "#1e40af",
        "bg_color": "#ffffff",
        "dots_style": "rounded",
        "eye_frame_style": "rounded",
        "eyeball_style": "circle",
        "effect_shadow": "soft",
        "canvas_radius": 12,
        "box_size": 10
    }

    # 1. User payload endpoints must enforce private, no-store privacy headers
    for endpoint in ("/api/generator/generate", "/api/generator/generate/svg", "/api/generator/generate/pdf"):
        resp = client.post(endpoint, json=payload)
        assert resp.status_code == 200
        assert resp.headers.get("cache-control") == "private, no-store"

    # 2. Static UI preview thumbnails remain cached via @lru_cache + public immutable headers
    t0 = time.perf_counter()
    p1 = client.get("/api/generator/preview/frame/border")
    t_cold = (time.perf_counter() - t0) * 1000
    assert p1.status_code == 200
    assert "public" in p1.headers.get("cache-control", "")

    t1 = time.perf_counter()
    p2 = client.get("/api/generator/preview/frame/border")
    t_cached = (time.perf_counter() - t1) * 1000
    assert p2.status_code == 200
    assert p1.content == p2.content
    assert t_cached < t_cold
