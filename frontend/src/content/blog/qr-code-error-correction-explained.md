---
title: "QR Code Error Correction Explained: Low, Medium, Quartile vs High (L, M, Q, H)"
description: "Master Reed-Solomon error correction in QR codes. Learn which level (7%, 15%, 25%, 30%) to pick for custom logos and outdoor signage."
pubDate: 2026-08-10
updatedDate: 2026-12-08
author: "GenerateCustomQR Team"
keywords: "qr code error correction levels, qr code error correction L M Q H, reed solomon error correction qr code, qr code with logo error correction, maximum logo size qr code"
category: "design-tips"
heroImage: "/blog/heroes/qr-code-error-correction-explained.webp"
heroImageAlt: "Technical schematic of QR code Reed-Solomon error correction levels L, M, Q, and H illustrating 7% to 30% parity codeword recovery"
readingTime: 8
featured: false
faqs:
  - q: "What is QR code error correction?"
    a: "Error correction is a mathematical algorithm (Reed-Solomon coding) that embeds redundant parity data into a QR code matrix. This enables scanners to reconstruct 100% of the original URL or text even if up to 30% of the code is torn, scratched, dirty, or covered by a custom company logo."
  - q: "Which error correction level should I choose for adding a logo?"
    a: "Always choose Level H (High) or Level Q (Quartile) when embedding a custom brand logo in the center of your QR code. Level H allows up to 30% of the center modules to be overlaid with an image while maintaining instant scan reliability across all smartphones."
  - q: "Does higher error correction make the QR code denser?"
    a: "Yes. Higher error correction requires more data modules to store the parity recovery blocks. For example, a 50-character URL at Level L produces a 25x25 Version 2 grid, while Level H produces a 33x33 Version 4 grid. On small business cards, balance error correction with minimum print size."
howToSteps:
  - name: "Select your target deployment"
    text: "Determine whether your QR code will be displayed on digital screens (Level M), printed on paper (Level M/Q), or includes a custom center logo (Level H)."
  - name: "Choose Error Correction in GenerateCustomQR"
    text: "Open GenerateCustomQR and set Error Correction: choose High (H) automatically when you upload a custom brand logo."
  - name: "Test across multiple phone cameras"
    text: "Perform a physical scan test from varying distances and lighting angles before sending high-volume print runs to production."
---

Have you ever wondered why a QR code can have a coffee stain, a torn corner, or a company logo plastered right in the middle and still scan instantly?

The secret is **Reed-Solomon Error Correction** — an ingenious mathematical algorithm originally developed for deep-space communications and optical CDs.

In this guide, we break down how error correction works, the trade-offs between **Levels L, M, Q, and H**, and exactly which level to choose for your project.

---

## The 4 QR Code Error Correction Levels

Four discrete Reed-Solomon tiers—Level L (7%), Level M (15%), Level Q (25%), and Level H (30%)—are standardized by [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) and [Denso Wave's error correction specification](https://www.qrcode.com/en/about/error_correction.html) to rebuild damaged or obstructed modules. Selecting the appropriate tier balances matrix symbol density against real-world scuff resistance and center logo coverage.

| Level | Identifier | Recovery Capacity | Matrix Density | Best Use Case |
| :---: | :---: | :---: | :---: | :--- |
| **L** | Low | **~7%** of data restored | Lowest (Cleanest grid) | Tiny print sizes, clean indoor digital screens, simple URLs with NO logo |
| **M** | Medium | **~15%** of data restored | Standard | **Default standard** for general marketing, flyers, and standard web links |
| **Q** | Quartile | **~25%** of data restored | Medium-High | Industrial packaging, high-traffic signage, micro-logos |
| **H** | High | **~30%** of data restored | Highest (Dense grid) | **Mandatory for Center Logos**, outdoor billboards, floor stickers, business cards |

---

## How Reed-Solomon Error Correction Works Under the Hood

QR encoders append Galois-field Reed-Solomon polynomial parity codewords to encoded binary payloads per [Denso Wave QR standards](https://www.qrcode.com/en/about/standards.html), dedicating 30% of Level H symbol blocks to redundancy. When smartphone vision pipelines such as [Google ML Kit Barcode Scanning](https://developers.google.com/ml-kit/vision/barcode-scanning) detect missing modules, algebraic equations solve erased bits mathematically with zero payload corruption.

<div class="blog-equation-card">
  <div class="blog-equation-segment data">
    <span class="segment-label">Encoded Data</span>
    <span class="segment-val">70%</span>
  </div>
  <span class="blog-equation-op">+</span>
  <div class="blog-equation-segment parity">
    <span class="segment-label">Reed-Solomon Parity</span>
    <span class="segment-val">30%</span>
  </div>
  <span class="blog-equation-op">=</span>
  <div class="blog-equation-segment total">
    <span class="segment-label">Complete Matrix</span>
    <span class="segment-val">Level H (100%)</span>
  </div>
</div>

When a smartphone camera scans the code:
1. The camera locates the **3 corner finder eyes** to establish orientation and perspective correction.
2. The decoder reads the binary modules across 8 masked patterns.
3. If modules are missing, obscured by a logo, or damaged by physical scratches, the decoder uses polynomial equations to solve for the missing values.

As long as the total damaged or covered area is **less than the error correction threshold (7%–30%)**, 100% of the original content is decoded with zero data loss.

---

## Error Correction vs. Matrix Density: The Trade-Off

Higher error correction parity expands module dimensions across the 40 symbol sizes defined in [Denso Wave's version table](https://www.qrcode.com/en/about/version.html), shifting a 45-character URL from a 25 × 25 Version 2 grid at Level L to a 33 × 33 Version 4 grid at Level H. Finer grids require larger minimum print widths.

### Example: Encoding a 45-character URL (`https://generatecustomqr.com/url-qr-code`)

- **Level L (7% Recovery)**: Matrix size **25 × 25 modules** (Version 2). Wide, chunky dots that are very easy to scan at small print sizes (e.g., 1.5 cm).
- **Level H (30% Recovery)**: Matrix size **33 × 33 modules** (Version 4). Significantly more dots and finer detail. Requires a slightly larger physical print size (minimum 2.5 cm) so camera sensors can resolve individual pixels.

> [!IMPORTANT]
> **Design Rule of Thumb**: For small business cards without a logo, use **Level M**. If you add a logo, always use **Level H** and print at a minimum of **25 mm × 25 mm (1 × 1 inch)**.

---

## Center Logo Math: How Big Can Your Logo Be?

Branded center logos should cover no more than **20% to 25%** of total symbol area under Level H (30% maximum recovery), preserving an 8% safety margin for focus blur and glare on [Apple Camera](https://support.apple.com/en-us/102680) lenses. Clean padding collars isolate center artwork from adjacent timing patterns and active codewords.

> **Denso Wave Parity Rule:** Keeping embedded center logos at or below **22% of total matrix area** under Level H (30% recovery) preserves vital Reed-Solomon parity headroom for low-light lens noise and print dot gain.

### The Golden Ratio for Logo Sizing:
- **Maximum Logo Area at Level H**: The logo should cover **no more than 20% to 25%** of the total matrix area.
- **Leave a 5% Safety Buffer**: Even though Level H technically recovers up to 30%, keeping your logo under 22% leaves an essential 8% margin for poor camera focus, thumb shadows, and ambient lighting variations.
- **Include Dot Clearance**: Always add a clean circular or square background pad around the logo to prevent adjacent data modules from touching the graphic artwork.

---

## Real-World Damage Scenarios & Recommended Levels

Physical environments dictate error correction selection across retail, hospitality, and logistics deployments: Level H withstands 30% chemical abrasion on restaurant tables, Level Q protects corrugated shipping boxes with 25% recovery, and Level M maintains sparse module geometry for crisp rendering across high-DPI digital displays and email signatures.

| Real-World Use Case | Potential Hazard | Recommended Level | Why |
| :--- | :--- | :---: | :--- |
| **Restaurant Table Stickers** | Food spills, cleaning chemicals, surface scratches | **Level H** | Resists physical abrasion over months of heavy customer use |
| **Outdoor Vinyl Banners** | Sunlight fading, rain, wind wrinkles | **Level Q or H** | Scans reliably even if parts are creased or partially shadowed |
| **Product Packaging / Boxes** | Crushed cardboard corners, shipping labels | **Level Q** | Balances package print quality with barcode scanner speed |
| **Email Signatures / Digital Screens** | Zero physical damage | **Level M** | Keeps module density low for fast rendering on high-DPI retina displays |
| **Branded Custom Logo QR Codes** | Deliberate data obstruction | **Level H** | Ensures the camera decodes the URL around the graphic logo |

---

## 3 Best Practices When Generating QR Codes with High Error Correction

High-redundancy Level H QR symbols perform reliably when paired with URLs under 50 characters, foreground contrast meeting [W3C WCAG 2.2 Contrast Minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 ratios, and vector output in [W3C SVG 2](https://www.w3.org/TR/SVG2/) or [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html). Following these three engineering constraints prevents high-density Version 10 module crowding in print.

> **ISO/IEC 18004 Vector Principle:** High-density Level H symbols must be exported as lossless **SVG vectors or 300+ DPI PDF** artwork so fine Version 4–10 modules never anti-alias or bleed together on press.

1. **Shorten Your URLs First**: A 150-character URL at Level H creates an ultra-dense Version 10 matrix (57×57 modules). Keep your URLs under 50 characters and follow our [QR code size guide](/blog/qr-code-size-guide/) to maintain clean, scannable dot patterns.
2. **Maintain 4.5:1 Contrast Ratio**: High-density Level H codes are more sensitive to low contrast — verify palettes with our [QR code color and contrast guide](/blog/qr-code-color-guide/) (4.5:1 minimum per WCAG 2.2 AA).
3. **Export in Vector SVG for Print**: For billboards, business cards, or branded stickers, always export in scalable vector SVG or 300 DPI PDF (see [SVG vs PNG vs PDF export guide](/blog/svg-vs-png-vs-pdf-qr-code-export/)).

---

## Summary

Reed-Solomon error correction under [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) enables durable scanning across harsh environments: select Level M (15%) for clean digital screens, Level Q (25%) for shipping packaging, and Level H (30%) for branded center logos. Testing all four tiers before bulk printing eliminates costly reprint defects across mobile devices.

- Use **Level M (15%)** for standard web links, digital displays, and general marketing without logos.
- Use **Level H (30%)** whenever you create a [custom QR code with logo](/qr-code-with-logo/) or print on high-traffic outdoor surfaces.
- Generate and test all 4 error correction levels for free with 47 dot styles on **[GenerateCustomQR](/)**.
