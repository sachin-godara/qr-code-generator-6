import math
import os
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi.errors import RateLimitExceeded
from routers import generator, contact
from limiter import limiter

# --- Request Body Size Limit Middleware ---
MAX_BODY_SIZE = 10 * 1024 * 1024  # 10 MB

class LimitRequestBodyMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > MAX_BODY_SIZE:
            return JSONResponse(
                status_code=413,
                content={"detail": f"Request body too large. Maximum is {MAX_BODY_SIZE // (1024*1024)} MB."}
            )
        return await call_next(request)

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
app.include_router(contact.router)

@app.get("/api/health")
@limiter.limit("60/minute")
def health_check(request: Request):
    return {"status": "ok", "message": "API is running"}

if __name__ == "__main__":
    import uvicorn
    is_dev = os.getenv("ENV", "development").lower() == "development"
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=is_dev)

