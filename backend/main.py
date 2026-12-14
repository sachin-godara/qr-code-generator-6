import json
import math
import os
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi.errors import RateLimitExceeded
from routers import generator
from limiter import limiter

# --- Request Body Size Limit Middleware (Pure ASGI, handles chunked streams & invalid Content-Length) ---
MAX_BODY_SIZE = 10 * 1024 * 1024  # 10 MB


class _BodyTooLargeError(Exception):
    pass


class LimitRequestBodyMiddleware:
    def __init__(self, app, max_body_size: int = MAX_BODY_SIZE):
        self.app = app
        self.max_body_size = max_body_size

    @staticmethod
    async def _send_json_error(send, status_code: int, detail: str) -> None:
        payload = json.dumps({"detail": detail}).encode("utf-8")
        await send(
            {
                "type": "http.response.start",
                "status": status_code,
                "headers": [
                    (b"content-type", b"application/json"),
                    (b"content-length", str(len(payload)).encode("ascii")),
                ],
            }
        )
        await send({"type": "http.response.body", "body": payload})

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        cl_headers = [v for k, v in scope.get("headers", []) if k.lower() == b"content-length"]
        if len(cl_headers) > 1:
            await self._send_json_error(send, 400, "Duplicate Content-Length header.")
            return
        if len(cl_headers) == 1:
            try:
                content_length = int(cl_headers[0].decode("ascii").strip())
            except (UnicodeDecodeError, ValueError):
                await self._send_json_error(send, 400, "Invalid Content-Length header.")
                return
            if content_length < 0:
                await self._send_json_error(send, 400, "Negative Content-Length header.")
                return
            if content_length > self.max_body_size:
                await self._send_json_error(
                    send,
                    413,
                    f"Request body too large. Maximum is {self.max_body_size // (1024 * 1024)} MB.",
                )
                return

        received = 0
        response_started = False

        async def limited_receive():
            nonlocal received
            message = await receive()
            if message.get("type") == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_body_size:
                    raise _BodyTooLargeError()
            return message

        async def tracked_send(message):
            nonlocal response_started
            if message.get("type") == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, limited_receive, tracked_send)
        except _BodyTooLargeError:
            if not response_started:
                await self._send_json_error(
                    send,
                    413,
                    f"Request body too large. Maximum is {self.max_body_size // (1024 * 1024)} MB.",
                )

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), unload=()"
        response.headers["X-Robots-Tag"] = "noindex, nofollow"
        return response

def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Return HTTP 429 with an explicit integer Retry-After header for crawlers and clients."""
    retry_after = 60
    view_limit = getattr(request.state, "view_rate_limit", None)
    if view_limit is not None:
        try:
            reset_in, _ = limiter.limiter.get_window_stats(view_limit[0], *view_limit[1])
            retry_after = max(1, math.ceil(reset_in - time.time()))
        except Exception:
            retry_after = 60

    response = JSONResponse(
        status_code=429,
        content={"error": f"Rate limit exceeded: {exc.detail}"},
    )
    response.headers["Retry-After"] = str(retry_after)
    return response

is_prod = os.getenv("ENV", "development").lower() == "production"

app = FastAPI(
    title="Custom QR Studio API",
    description="Backend API for generating highly customized QR Codes.",
    version="1.0.0",
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(LimitRequestBodyMiddleware)

# Configure CORS
ALLOWED_ORIGINS = os.getenv("CORS_ORIGINS", "*").split(",")

if "*" in ALLOWED_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "Authorization"],
    )

# Include Routers
app.include_router(generator.router)

@app.get("/api/health")
@limiter.limit("60/minute")
def health_check(request: Request):
    return {"status": "ok", "message": "API is running"}

if __name__ == "__main__":
    import uvicorn
    is_dev = os.getenv("ENV", "development").lower() == "development"
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=is_dev)

