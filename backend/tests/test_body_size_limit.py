import asyncio
import json

from main import LimitRequestBodyMiddleware, MAX_BODY_SIZE, app
from fastapi.testclient import TestClient


client = TestClient(app)


def test_max_body_size_is_10mb():
    assert MAX_BODY_SIZE == 10 * 1024 * 1024, f"MAX_BODY_SIZE should be 10MB, but is {MAX_BODY_SIZE}"


def test_rejects_invalid_and_negative_content_length():
    bad = client.post(
        "/api/generator/generate",
        headers={"Content-Length": "not-an-int"},
        content=b"{}",
    )
    assert bad.status_code == 400

    neg = client.post(
        "/api/generator/generate",
        headers={"Content-Length": "-5"},
        content=b"{}",
    )
    assert neg.status_code == 400


def test_asgi_middleware_rejects_duplicate_content_length_and_oversized_chunked_stream():
    async def dummy_app(scope, receive, send):
        while True:
            msg = await receive()
            if not msg.get("more_body", False):
                break
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"ok"})

    mw = LimitRequestBodyMiddleware(dummy_app, max_body_size=100)

    # 1. Duplicate Content-Length -> 400
    sent_dup = []

    async def recv_empty():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send_dup(msg):
        sent_dup.append(msg)

    asyncio.run(
        mw(
            {"type": "http", "headers": [(b"content-length", b"10"), (b"content-length", b"20")]},
            recv_empty,
            send_dup,
        )
    )
    assert sent_dup[0]["status"] == 400

    # 2. Chunked stream without Content-Length exceeding max_body_size -> 413
    chunks = [
        {"type": "http.request", "body": b"a" * 60, "more_body": True},
        {"type": "http.request", "body": b"b" * 60, "more_body": False},
    ]
    sent_chunked = []

    async def recv_chunk():
        return chunks.pop(0) if chunks else {"type": "http.request", "body": b"", "more_body": False}

    async def send_chunk(msg):
        sent_chunked.append(msg)

    asyncio.run(mw({"type": "http", "headers": []}, recv_chunk, send_chunk))
    assert sent_chunked[0]["status"] == 413
    assert "too large" in json.loads(sent_chunked[1]["body"].decode("utf-8"))["detail"].lower()
