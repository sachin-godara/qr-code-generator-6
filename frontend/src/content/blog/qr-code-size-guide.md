---
title: "QR Code Size Guide — Minimum Sizes for Print and Billboards"
seoTitle: "Minimum QR Code Sizes for Print | GenerateCustomQR"
description: "Complete sizing reference for QR codes. Learn the minimum dimensions for business cards, stickers, posters, billboards, and digital screens."
pubDate: 2026-08-22
updatedDate: 2026-12-08
author: "GenerateCustomQR Team"
keywords: "qr code size, qr code minimum size, qr code dimensions, qr code print size, how big should a qr code be, qr code size for business card"
category: "guides"
heroImage: "/blog/heroes/qr-code-size-guide.webp"
heroImageAlt: "Technical preview of a QR code print size guide comparing 2x2 cm business cards, 4x4 cm table tents, and 100x100 cm billboards"
readingTime: 6
featured: false
faqs:
  - q: "What is the minimum size for a QR code?"
    a: "The absolute minimum size for reliable scanning is 2×2 cm (0.8×0.8 inches) for QR codes scanned at close range (less than 20 cm). However, 3×3 cm is recommended as a safe minimum for most print applications. Use the rule: minimum size = scanning distance ÷ 10."
  - q: "How big should a QR code be on a business card?"
    a: "On a standard business card (8.5×5.5 cm), the QR code should be at least 1.5×1.5 cm, ideally 2×2 cm. Place it in a corner with at least 3mm of white quiet zone on all sides to avoid scanning errors."
  - q: "What size QR code do I need for a billboard or outdoor signage?"
    a: "For a billboard scanned from a car at 10 meters: minimum 100×100 cm. For pedestrian signage at 2 meters: minimum 20×20 cm. The formula is: QR size = viewing distance (cm) ÷ 10. Always use SVG or PDF export for lossless scaling."
  - q: "Does more data in a QR code require a larger print size?"
    a: "Yes. A QR code encoding a short URL (20 characters) has fewer modules than one encoding a full vCard (300+ characters). More data = more modules = more detail = requires larger print size for the same scan distance. Keep URLs short to enable smaller print sizes."
  - q: "What resolution should I use when printing a QR code?"
    a: "Always print QR codes at 300 DPI minimum for professional print quality. For high-quality print (magazines, signage), use 600 DPI. GenerateCustomQR exports SVG (infinitely scalable) and PDF (300 DPI) — both are ideal for any print size without pixelation."
---

One of the most common questions when creating a QR code is: *"How big does it need to be?"* The answer depends on where you're placing it, how far away people will scan it, and how much data the code contains.

This guide provides definitive sizing recommendations for every common use case.

## The Golden Rule: Scan Distance ÷ 10

Optical camera geometry dictates that a QR code's minimum physical width equals its intended scanning distance divided by 10. Applying this 10:1 distance-to-width ratio ensures [Apple iOS Camera](https://support.apple.com/en-us/102680) and [Google Camera Lens](https://support.google.com/camerafromgoogle/answer/12033278) sensors resolve individual [ISO/IEC 18004](https://www.iso.org/standard/83389.html) modules cleanly from 15 cm business cards to 20 m billboards.

The golden optical rule for reliable smartphone focusing:

<div class="blog-equation-card">
  <div class="blog-equation-segment data">
    <span class="segment-label">Scanning Distance</span>
    <span class="segment-val">Distance (cm)</span>
  </div>
  <span class="blog-equation-op">÷</span>
  <div class="blog-equation-segment parity">
    <span class="segment-label">Optical Constant</span>
    <span class="segment-val">10</span>
  </div>
  <span class="blog-equation-op">=</span>
  <div class="blog-equation-segment total">
    <span class="segment-label">Minimum QR Width</span>
    <span class="segment-val">Print Size (cm)</span>
  </div>
</div>

- **30 cm distance** (Business card held at arm's length) → **3 × 3 cm** minimum.
- **3 meters distance** (Storefront poster or directional sign) → **30 × 30 cm** minimum.

## Size Chart by Use Case

Print dimensions scale directly with real-world viewing distance across packaging, hospitality, retail signage, and outdoor advertising. While 2×2 cm serves as the close-range floor for stickers and cards, table tents require 4–5 cm and highway billboards demand 80–100 cm widths per [Denso Wave symbol standards](https://www.qrcode.com/en/about/standards.html).

| Use Case | Typical Scan Distance | Minimum QR Size | Recommended Size |
|----------|----------------------|-----------------|-----------------|
| **Business card** | 15–30 cm | 2 cm × 2 cm | 2.5–3 cm × 2.5–3 cm |
| **Product label** | 15–25 cm | 1.5 cm × 1.5 cm | 2 cm × 2 cm |
| **Sticker / Badge** | 20–40 cm | 2 cm × 2 cm | 3 cm × 3 cm |
| **Flyer / Brochure** | 25–40 cm | 2.5 cm × 2.5 cm | 3–4 cm × 3–4 cm |
| **Restaurant table tent** | 30–50 cm | 3 cm × 3 cm | 4–5 cm × 4–5 cm |
| **A4 Poster** | 0.5–1.5 m | 5 cm × 5 cm | 8–10 cm × 8–10 cm |
| **A3/A2 Poster** | 1–3 m | 10 cm × 10 cm | 15 cm × 15 cm |
| **Banner / Roll-up** | 1–5 m | 15 cm × 15 cm | 20–25 cm × 20–25 cm |
| **Billboard** | 5–20 m | 50 cm × 50 cm | 80–100 cm × 80–100 cm |
| **Stadium display** | 20–50 m | 2 m × 2 m | 3 m × 3 m |

## How Data Complexity Affects Size

Payload length directly determines QR matrix version from Version 1 (21×21 modules) up to Version 40 (177×177 modules) under the [Denso Wave version specification](https://www.qrcode.com/en/about/version.html). Short URLs under 50 characters stay near 25×25 modules, whereas full 300-character vCards expand to 45×45 modules and require roughly 30% wider print dimensions.

The more data you encode in a QR code, the more *modules* (tiny squares) it needs. More modules require a larger physical size to remain scannable.

| Content Type | Approximate Module Count | Minimum Size Impact |
|-------------|------------------------|-------------------|
| **Short URL** (under 50 chars) | 25×25 modules | Standard sizing works |
| **Medium URL** (50–100 chars) | 33×33 modules | +10% size increase |
| **Long URL** (100–200 chars) | 41×41 modules | +25% size increase |
| **vCard** (full contact info) | 45×45 modules | +30% size increase |
| **WiFi credentials** | 29×29 modules | Standard sizing works |
| **Plain text** (500+ chars) | 57×57+ modules | +50% or more |

**Pro tip:** Use URL shorteners for long URLs to keep the module count low, which means smaller QR codes that are easier to scan.

## Error Correction and Size

Reed-Solomon error correction levels L (7%), M (15%), Q (25%), and H (30%) trade codeword redundancy for matrix density under [ISO/IEC 18004](https://www.iso.org/standard/83389.html). Selecting [Denso Wave Level H](https://www.qrcode.com/en/about/error_correction.html) to embed a centered brand logo adds parity blocks that often bump the symbol up one version, requiring 30% larger print footprints.

> **Denso Wave Error Correction Guidance:** "Level H allows recovery of approximately 30% of codewords when symbols suffer physical damage, dirt, or centered brand overlays, at the cost of higher module density." — [Denso Wave Error Correction Specification](https://www.qrcode.com/en/about/error_correction.html)

QR codes have four error correction levels that affect size:

| Level | Recovery Capacity | Size Impact | Best For |
|-------|------------------|-------------|---------|
| **L** (Low) | 7% recovery | Smallest code | Digital screens, clean environments |
| **M** (Medium) | 15% recovery | +10% larger | General use, printed materials |
| **Q** (Quartile) | 25% recovery | +20% larger | Outdoor use, textured surfaces |
| **H** (High) | 30% recovery | +30% larger | Logo embedding, harsh environments |

When you embed a logo in your QR code, always use Error Correction **H**. This means the code will be physically larger, so account for the extra 30% in your size planning.

## Resolution Requirements by Export Format

Physical centimeter targets fail in production if exported at low pixel density. Vector formats built on [W3C SVG 2](https://www.w3.org/TR/SVG2/) or [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) scale infinitely for crisp 300–600 DPI press plates, while raster exports conforming to the [W3C PNG specification](https://www.w3.org/TR/png-3/) require at least 1200×1200 px for small printouts.

Size isn't just about physical dimensions — you also need the right resolution for crisp printing.

| Export Format | Best Resolution | Use Case |
|--------------|----------------|---------|
| **PNG** | 300 DPI for print, 72 DPI for web | Most versatile format |
| **SVG** | Infinite (vector) | Print at any size without pixelation |
| **PDF** | 300 DPI embedded | Professional print shops, brochures |

With [GenerateCustomQR](/), you can export PNG at up to **8192 × 8192 pixels** — more than enough for even billboard-sized prints. For unlimited scaling, use SVG export.

## Common Sizing Mistakes

Field scan failures typically stem from shrinking codes below 2×2 cm, trimming the mandatory 4-module quiet zone around the perimeter, exporting blurry 300 px web thumbnails, or ignoring [W3C WCAG 2.2 AA contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) ratios. Physical 100%-scale proof testing catches every optical defect before bulk printing.

> **Denso Wave Quiet Zone Specification:** "A margin of at least four modules in width is required around all four sides of a QR code symbol so scanners can isolate finder patterns from surrounding artwork." — [Denso Wave QR Code Standards](https://www.qrcode.com/en/about/standards.html)

### Making it too small
QR codes under 2 cm × 2 cm are risky. Older phones and low-light conditions make small codes unreliable. Always err on the side of bigger.

### Forgetting the quiet zone
The **quiet zone** (white border around the QR code) must be at least 4 modules wide. This border is part of the code's scanning specification — cropping it will cause scan failures.

### Using low resolution for print
A 300×300 pixel PNG looks fine on a phone screen but will be blurry on a printed flyer. For print, export at minimum 1200×1200 pixels or use SVG.

### Not testing at actual size
Before printing 10,000 flyers, print a single test copy and scan it with 3 different phones. What looks good on screen may not scan reliably when printed.

## Size Checklist Before Printing

Pre-press verification confirms six measurable parameters before sending artwork to a commercial printer: the 10:1 distance ratio, 30% Level H size margin for centered logos, 4-module quiet zones, 300+ DPI or [W3C SVG 2](https://www.w3.org/TR/SVG2/) vectors, multi-device scan testing, and 4.5:1 [W3C WCAG 2.2 contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum).

- Calculate minimum size using scan distance ÷ 10
- Add 30% if using Error Correction H (for logo)
- Include quiet zone (4+ module widths of padding)
- Export at 300+ DPI for print materials
- Test scan with 3 different devices at the intended distance
- Check on both light and dark backgrounds

## Create the Perfect QR Code

Custom QR codes generated with [GenerateCustomQR](/) export cleanly in lossless [W3C SVG 2](https://www.w3.org/TR/SVG2/), [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html), and ultra-high-resolution [W3C PNG](https://www.w3.org/TR/png-3/) up to 8192×8192 pixels. Apply the 10:1 distance formula, preserve quiet zones, and download print-ready static codes with zero subscription fees.

Ready to generate a QR code at the perfect size? [GenerateCustomQR](/) lets you export at custom resolutions up to 8192×8192px, with SVG vector export for unlimited scaling. All styles, all formats, 100% free.

- [Create a URL QR code →](/url-qr-code-generator/)
- [Create a WiFi QR code →](/wifi-qr-code/)
- [Create a vCard QR code →](/vcard-qr-code/)
- [Learn print best practices →](/blog/qr-code-design-best-practices-for-print/)

> [!NOTE]
> Module grid dimensions and quiet-zone margins follow the official **[Denso Wave Information Capacity & Version Specification](https://www.qrcode.com/en/about/version.html)** and **[Reed-Solomon Error Correction guidelines](https://www.qrcode.com/en/about/error_correction.html)**.

