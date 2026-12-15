import logging
import json
import zipfile
import io
import re
from typing import Optional, Any, List, Dict

from limiter import limiter
from fastapi import APIRouter, HTTPException, Request, UploadFile, File
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse, Response
from pydantic import BaseModel, Field, HttpUrl, field_validator

from services.scan_service import deep_scan_qr_detailed, deep_scan_pdf_detailed
from services.url_resolver_service import resolve_short_url
from engines.frames.silhouette import SILHOUETTE_SPECS
from engines.halftone import verify_and_tune_halftone

from services.qr_service import (
    generate_qr_image,
    generate_qr_svg,
    generate_qr_svg_with_meta,
    generate_qr_pdf,
    generate_qr_pdf_with_meta,
    generate_qr_gif,
    get_frame_preview,
    get_text_frame_preview,
    get_silhouette_preview,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/generator",
    tags=["Generator"]
)

class QRRequest(BaseModel):
    data: str = Field(..., max_length=4000)
    dots_color: str = Field("#000000", max_length=50)
    bg_color: str = Field("#ffffff", max_length=50)
    bg_transparent: bool = False
    bg_image: Optional[str] = None
    bg_blend_mode: str = Field("normal", max_length=30)
    bg_image_opacity: int = Field(100, ge=0, le=100)
    dots_style: str = Field("square", max_length=50)
    
    # Eye styling
    link_eyes: bool = True
    auto_align_eyes: bool = True
    eye_color: str = Field("#000000", max_length=50)
    eyeball_color: str = Field("#000000", max_length=50)
    eye_frame_style: str = Field("square", max_length=50)
    eyeball_style: str = Field("square", max_length=50)
    
    eye_color_tl: Optional[str] = Field(None, max_length=50)
    eyeball_color_tl: Optional[str] = Field(None, max_length=50)
    eye_frame_style_tl: Optional[str] = Field(None, max_length=50)
    eyeball_style_tl: Optional[str] = Field(None, max_length=50)

    eye_color_tr: Optional[str] = Field(None, max_length=50)
    eyeball_color_tr: Optional[str] = Field(None, max_length=50)
    eye_frame_style_tr: Optional[str] = Field(None, max_length=50)
    eyeball_style_tr: Optional[str] = Field(None, max_length=50)

    eye_color_bl: Optional[str] = Field(None, max_length=50)
    eyeball_color_bl: Optional[str] = Field(None, max_length=50)
    eye_frame_style_bl: Optional[str] = Field(None, max_length=50)
    eyeball_style_bl: Optional[str] = Field(None, max_length=50)
    
    # Frame styling
    frame_style: str = Field("none", max_length=50)
    frame_color: str = Field("#000000", max_length=50)
    text_style: str = Field("none", max_length=50)
    frame_text: str = Field("SCAN ME", max_length=100)
    frame_sublabel: str = Field("", max_length=120)
    frame_text_color: str = Field("#ffffff", max_length=50)
    frame_text_size: int = Field(60, ge=10, le=200)
    frame_padding: int = Field(30, ge=0, le=200)
    frame_radius: int = Field(25, ge=0, le=100)
    frame_border: int = Field(15, ge=0, le=100)
    top_text: str = Field("SCAN ME", max_length=100)
    font_name: str = Field("Outfit-Bold.ttf", max_length=100)

    # Silhouette Camouflage (Shape-Morph)
    silhouette_style: str = Field("none", max_length=50)
    silhouette_color_mode: str = Field("match_dots", pattern="^(match_dots|custom|match_frame)$")
    silhouette_color: str = Field("#2563eb", max_length=50)
    silhouette_outline: bool = True
    silhouette_density: float = Field(0.48, ge=0.25, le=0.70)
    silhouette_surface: str = Field("clean", pattern="^(clean|tinted|sticker)$")
    silhouette_faux_scale: str = Field("auto", pattern="^(auto|fine|bold)$")
    silhouette_outline_weight: str = Field("medium", pattern="^(thin|medium|bold)$")

    @field_validator("silhouette_style")
    @classmethod
    def validate_silhouette_style(cls, v: str) -> str:
        val = (v or "none").strip().lower()
        if val != "none" and val not in SILHOUETTE_SPECS:
            raise ValueError(f"Unsupported silhouette_style: {v}")
        return val
    
    # Gradient styling
    gradient_type: str = Field("Solid Color", max_length=50)
    dots_color_end: str = Field("#000000", max_length=50)
    
    # Logo embedding
    logo_image: Optional[str] = None
    preset_logo: str = Field("None", max_length=50)
    preset_logo_color: Optional[str] = Field(None, max_length=50)
    logo_card_shape: str = Field("None", max_length=50)
    remove_logo_bg: bool = False
    logo_size_ratio: float = Field(0.18, ge=0.05, le=0.5)
    logo_card_padding: int = Field(10, ge=0, le=100)
    logo_clear_size: float = Field(0.5, ge=-1.0, le=5.0)
    logo_bg_color: str = Field("#ffffff", max_length=50)
    logo_bg_tolerance: int = Field(30, ge=0, le=255)
    
    # Effects
    effect_shadow: str = Field("none", max_length=50)
    effect_shadow_color: str = Field("rgba(0,0,0,0.15)", max_length=50)
    canvas_radius: int = Field(0, ge=0, le=200)
    canvas_border_width: int = Field(0, ge=0, le=100)
    canvas_border_color: str = Field("#000000", max_length=50)
    canvas_border_radius: int = Field(16, ge=0, le=200)
    invert_colors: bool = False
    effect_risograph: bool = False

    # Animation (Option D — Kinetic / GIF)
    animation_style: str = Field(
        "none",
        pattern="^(none|equalizer_pulse|orbiting_seal|liquid_shimmer|heartbeat_pulse|cyber_glitch)$",
    )
    animation_speed: str = Field("normal", pattern="^(slow|normal|fast)$")

    box_size: int = Field(10, ge=1, le=30)
    error_correction: Optional[str] = Field(None, pattern="^(L|M|Q|H|l|m|q|h)$")
    quiet_zone: int = Field(4, ge=0, le=20)
    target_size: Optional[int] = Field(None, ge=10, le=8192)
    no_stretching: bool = False

    # Halftone QR Art Engine
    halftone_mode: str = Field(
        "none",
        pattern="^(none|smooth|mosaic|variable_dots|liquid_fluid|glass_mosaic|duotone_etch)$",
    )
    halftone_preset: str = Field("none", max_length=50)
    halftone_mask_type: str = Field("preset", pattern="^(preset|logo|monogram|upload)$")
    halftone_logo_name: str = Field("", max_length=50)
    halftone_monogram_text: str = Field("", max_length=12)
    halftone_monogram_font: str = Field("Outfit (Modern)", max_length=100)
    halftone_mask_style: str = Field(
        "soft_card",
        pattern="^(soft_card|bold_badge|clean_glyph|contour_echo|sticker_pop|silhouette_glow|etched_aura)$",
    )
    halftone_mask_color_mode: str = Field("brand", pattern="^(brand|custom|match_dots)$")
    halftone_mask_color: str = Field("#6366f1", max_length=50)
    halftone_core_ratio: float = Field(0.38, ge=0.25, le=0.65)
    halftone_pip_shape: str = Field("circle", pattern="^(circle|rounded|square|diamond|plus)$")
    halftone_adaptive: bool = True
    halftone_protect_alignment: bool = True
    halftone_min_version: int = Field(0, ge=0, le=40)
    halftone_mosaic_gap: float = Field(0.06, ge=0.0, le=0.25)
    halftone_auto_tune: bool = False
    halftone_emblem_clarity: str = Field("textured", pattern="^(textured|soft_ghost|clean_cutout)$")
    halftone_bleed_quiet_zone: bool = True
    halftone_art_blur: float = Field(0.0, ge=0.0, le=10.0)
    halftone_art_contrast: int = Field(100, ge=50, le=150)
    halftone_vignette: int = Field(0, ge=0, le=100)
    halftone_mask_scale: float = Field(1.0, ge=0.4, le=1.4)
    
    model_config = {"extra": "ignore"}

@router.post("/generate")
@limiter.limit("120/minute")
async def generate_qr(payload: QRRequest, request: Request):
    try:
        img_bytes = await run_in_threadpool(generate_qr_image, payload.data, payload.model_dump())
        content = img_bytes.getvalue() if hasattr(img_bytes, 'getvalue') else img_bytes
        return Response(
            content=content,
            media_type="image/png",
            headers={"Cache-Control": "private, no-store"}
        )
    except Exception as e:
        logger.exception("Failed to generate QR PNG image")
        raise HTTPException(status_code=500, detail="Failed to generate QR code")

@router.post("/generate/svg")
@limiter.limit("60/minute")
async def generate_svg(payload: QRRequest, request: Request):
    try:
        svg_bytes, vector_mode = await run_in_threadpool(generate_qr_svg_with_meta, payload.data, payload.model_dump())
        return Response(
            content=svg_bytes,
            media_type="image/svg+xml",
            headers={
                "Cache-Control": "private, no-store",
                "X-Vector-Mode": vector_mode,
            },
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception:
        logger.exception("Failed to generate QR SVG")
        raise HTTPException(status_code=500, detail="Failed to generate SVG QR code")

@router.post("/generate/pdf")
@limiter.limit("60/minute")
async def generate_pdf(payload: QRRequest, request: Request):
    try:
        pdf_bytes, vector_mode = await run_in_threadpool(generate_qr_pdf_with_meta, payload.data, payload.model_dump())
        content = pdf_bytes.getvalue() if hasattr(pdf_bytes, "getvalue") else pdf_bytes
        return Response(
            content=content,
            media_type="application/pdf",
            headers={
                "Cache-Control": "private, no-store",
                "X-Vector-Mode": vector_mode,
            },
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception:
        logger.exception("Failed to generate QR PDF")
        raise HTTPException(status_code=500, detail="Failed to generate PDF QR code")


@router.post("/generate/gif")
@limiter.limit("30/minute")
async def generate_gif(payload: QRRequest, request: Request):
    try:
        gif_bytes = await run_in_threadpool(generate_qr_gif, payload.data, payload.model_dump())
        content = gif_bytes.getvalue() if hasattr(gif_bytes, 'getvalue') else gif_bytes
        return Response(
            content=content,
            media_type="image/gif",
            headers={
                "Cache-Control": "private, no-store",
                "X-Frame-Count": "20",
            },
        )
    except Exception:
        logger.exception("Failed to generate QR GIF")
        raise HTTPException(status_code=500, detail="Failed to generate GIF QR code")

@router.post("/halftone/verify")
@limiter.limit("30/minute")
async def verify_halftone(payload: QRRequest, request: Request):
    try:
        params = payload.model_dump()
        params["halftone_auto_tune"] = False
        if params.get("halftone_mode", "none") == "none":
            params["halftone_mode"] = "smooth"
        if not params.get("target_size"):
            params["target_size"] = 600
        result = await run_in_threadpool(
            verify_and_tune_halftone,
            payload.data,
            params,
            generate_qr_image,
        )
        return result
    except Exception:
        logger.exception("Halftone scannability verification failed")
        raise HTTPException(status_code=500, detail="Failed to verify halftone QR scannability")

@router.get("/preview/frame/{style}")
@limiter.limit("200/minute")
async def get_frame_thumbnail(style: str, request: Request):
    try:
        img_bytes = await run_in_threadpool(get_frame_preview, style)
        return Response(
            content=img_bytes,
            media_type="image/png",
            headers={"Cache-Control": "public, max-age=604800, immutable"}
        )
    except Exception as e:
        logger.exception(f"Failed to render frame thumbnail for style {style}")
        raise HTTPException(status_code=500, detail="Failed to render frame preview")

@router.get("/preview/text_frame/{style}")
@limiter.limit("200/minute")
async def get_text_frame_thumbnail(style: str, request: Request):
    try:
        img_bytes = await run_in_threadpool(get_text_frame_preview, style)
        return Response(
            content=img_bytes,
            media_type="image/png",
            headers={"Cache-Control": "public, max-age=604800, immutable"}
        )
    except Exception as e:
        logger.exception(f"Failed to render text frame thumbnail for style {style}")
        raise HTTPException(status_code=500, detail="Failed to render text frame preview")

@router.get("/preview/silhouette/{style}")
@limiter.limit("200/minute")
async def get_silhouette_thumbnail(style: str, request: Request):
    try:
        img_bytes = await run_in_threadpool(get_silhouette_preview, style)
        return Response(
            content=img_bytes,
            media_type="image/png",
            headers={"Cache-Control": "public, max-age=604800, immutable"}
        )
    except Exception:
        logger.exception(f"Failed to render silhouette thumbnail for style {style}")
        raise HTTPException(status_code=500, detail="Failed to render silhouette preview")

_WINDOWS_RESERVED_FILENAMES = {
    "CON", "PRN", "AUX", "NUL",
    "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
    "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
}

class BatchItem(BaseModel):
    data: str = Field(..., min_length=1, max_length=4000)
    filename: Optional[str] = Field(None, max_length=128)

class BatchQRRequest(BaseModel):
    items: List[BatchItem] = Field(..., min_length=1, max_length=50)
    settings: Dict[str, Any]
    format: str = "png"
    target_size: Optional[int] = Field(1024, ge=10, le=8192)

def sanitize_filename(name: str) -> str:
    name = re.sub(r'[\\/*?:"<>|\x00-\x1f]', "", name)
    name = name.replace("..", "").strip().strip(".")
    name = name[:64].strip()
    if not name:
        return "QR_Item"
    stem = name.split(".")[0].upper()
    if stem in _WINDOWS_RESERVED_FILENAMES:
        name = f"{name}_qr"
    return name

def _dedupe_zip_filename(base_name: str, ext: str, seen_names: Dict[str, int]) -> str:
    raw = f"{base_name}.{ext}"
    key = raw.lower()
    if key not in seen_names:
        seen_names[key] = 1
        return raw
    counter = seen_names[key] + 1
    while f"{base_name}_{counter}.{ext}".lower() in seen_names:
        counter += 1
    seen_names[key] = counter
    deduped = f"{base_name}_{counter}.{ext}"
    seen_names[deduped.lower()] = 1
    return deduped

@router.post("/generate/batch")
@limiter.limit("10/minute")
async def generate_batch(payload: BatchQRRequest, request: Request):
    try:
        if len(payload.items) > 50:
            raise HTTPException(status_code=400, detail="Batch size limited to 50 items per request.")

        non_empty_items = [item for item in payload.items if item.data and item.data.strip()]
        if not non_empty_items:
            raise HTTPException(status_code=400, detail="Batch must contain at least one non-empty data item.")

        zip_buffer = io.BytesIO()
        batch_settings = dict(payload.settings)
        if payload.target_size:
            batch_settings["target_size"] = payload.target_size

        def process_batch():
            seen_names: Dict[str, int] = {}
            ext = payload.format.lower()
            if ext not in ["png", "svg", "pdf"]:
                ext = "png"

            with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
                for idx, item in enumerate(non_empty_items):
                    base_name = sanitize_filename(item.filename) if item.filename else f"QR_Item_{idx+1:03d}"
                    file_name = _dedupe_zip_filename(base_name, ext, seen_names)
                    
                    if ext == "svg":
                        svg_bytes = generate_qr_svg(item.data, batch_settings)
                        zip_file.writestr(file_name, svg_bytes)
                    elif ext == "pdf":
                        pdf_io = generate_qr_pdf(item.data, batch_settings)
                        zip_file.writestr(file_name, pdf_io.getvalue())
                    else:
                        png_io = generate_qr_image(item.data, batch_settings)
                        zip_file.writestr(file_name, png_io.getvalue())
            zip_buffer.seek(0)
            return zip_buffer
            
        final_buffer = await run_in_threadpool(process_batch)

        return StreamingResponse(
            final_buffer,
            media_type="application/zip",
            headers={
                "Content-Disposition": "attachment; filename=batch_qrcodes.zip",
                "Cache-Control": "private, no-store",
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Batch QR generation failed")
        raise HTTPException(status_code=500, detail="Batch generation failed due to internal error")

ALLOWED_SCAN_MIMES = {
    "image/png", "image/jpeg", "image/jpg", "image/webp",
    "image/gif", "image/bmp", "image/tiff", "application/pdf",
    "application/octet-stream"
}

@router.post("/scan")
@limiter.limit("60/minute")
async def scan_qr_file(request: Request, file: UploadFile = File(...)):
    try:
        content_type = (file.content_type or "").lower()
        if content_type and content_type not in ALLOWED_SCAN_MIMES:
            raise HTTPException(
                status_code=400,
                detail="Invalid file type. Please upload a valid image or PDF file (PNG, JPEG, WebP, GIF, BMP, PDF)."
            )

        file_bytes = await file.read()
        if len(file_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        if len(file_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large. Maximum scan file size is 10 MB.")

        filename = (file.filename or "").lower()
        looks_like_pdf = (
            content_type == "application/pdf"
            or filename.endswith(".pdf")
            or file_bytes.lstrip()[:5] == b"%PDF-"
        )
        if looks_like_pdf and file_bytes.lstrip()[:5] != b"%PDF-":
            raise HTTPException(status_code=400, detail="Invalid PDF file header.")

        # Run computer vision or PDF rendering in threadpool so it doesn't block async event loop
        scanner_fn = deep_scan_pdf_detailed if looks_like_pdf else deep_scan_qr_detailed
        matches = await run_in_threadpool(scanner_fn, file_bytes)
        
        return {
            "success": True,
            "text": matches[0]["text"],
            "format": matches[0]["format"],
            "results": matches,
        }
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception("Failed to deep scan QR image")
        raise HTTPException(status_code=500, detail="Failed to analyze image for QR code")


class ResolveUrlRequest(BaseModel):
    url: HttpUrl


@router.post("/resolve-url")
@limiter.limit("30/minute")
async def resolve_shortened_url(request: Request, body: ResolveUrlRequest):
    try:
        resolved = await run_in_threadpool(resolve_short_url, str(body.url))
        return {
            "success": True,
            **resolved,
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception:
        logger.exception("Failed to resolve destination URL")
        raise HTTPException(status_code=502, detail="Could not reach destination URL.")
