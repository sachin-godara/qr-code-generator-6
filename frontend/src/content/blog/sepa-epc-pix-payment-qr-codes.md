---
title: "SEPA EPC GiroCode & Pix BR Code: Payment QR Standards Guide"
seoTitle: "SEPA EPC GiroCode & Pix BR Code QR Guide"
description: "Technical breakdown of European SEPA EPC BCD v002 GiroCode (IBAN Mod-97) and Brazilian Pix static BR Code (EMVCo CRC-16) payment QR standards."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/sepa-epc-pix-payment-qr-codes.webp"
heroImageAlt: "Side-by-side comparison of European SEPA EPC BCD v002 GiroCode and Brazilian Pix BR Code EMVCo payment QR specifications"
author: "GenerateCustomQR Team"
keywords: "sepa epc qr code, girocode generator, pix br code qr generator, epc069-12, emvco pix crc16, iban mod-97 qr"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "SEPA EPC GiroCode and Pix BR Code technical standards"
readingTime: 8
featured: false
faqs:
  - q: "What is the maximum byte size for a SEPA EPC GiroCode?"
    a: "According to the European Payments Council EPC069-12 specification, the complete BCD v002 payload must stay within 331 UTF-8 bytes and encode cleanly at Error Correction Level M inside QR Version 13 or smaller."
  - q: "Why should reusable Pix static QR codes omit Tag 01?"
    a: "EMVCo Tag 01 value 12 marks a single-use dynamic transaction. Many Brazilian mobile banking applications reject static Point-of-Sale standees if Tag 01 indicates dynamic mode instead of omitting Tag 01 cleanly."
  - q: "Do SEPA EPC or Pix static QR codes require paid intermediary gateways?"
    a: "No. Both specifications encode standardized plain-text wire instructions directly inside an ISO/IEC 18004 QR matrix so banking apps initiate fee-free direct transfers without external SaaS redirects."
howToSteps:
  - name: "Choose SEPA EPC or Pix BR in QR Studio"
    text: "Open Payments inside Content in GenerateCustomQR and pick SEPA EPC for European IBAN invoices or Pix BR for Brazilian accounts."
  - name: "Verify check digits and limits"
    text: "Enter your IBAN (validated automatically with ISO 13616 Mod-97) or Pix key (CPF/CNPJ Mod-11, +55 phone, email, or EVP UUID)."
  - name: "Select Level M or Level H error correction"
    text: "Keep Error Correction at Level M (15%) per EPC069-12 rules or elevate to Level H (30%) when embedding a center brand mark."
  - name: "Export print-ready SVG or 300 DPI PDF"
    text: "Download vector SVG or PDF artwork for sharp invoices, checkout counters, and packaging slips."
---

Static payment QR codes eliminate manual IBAN and tax-ID typing errors across invoices, restaurant bills, and retail counters. Understanding exact binary boundaries prevents real banking applications from rejecting printed payment codes.

Two regional standards lead global static bank transfers: Europe's **SEPA EPC GiroCode** and Brazil's **Pix BR Code**.

## SEPA EPC GiroCode (EPC069-12 v002) Specification

European banking apps parse contactless SEPA Credit Transfers using the structured 12-line **BCD v002** plaintext specification published under [European Payments Council EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation). Valid symbols verify account checksums via [ISO 13616 IBAN Mod-97](https://www.iso.org/standard/81090.html) arithmetic, preserve exact blank optional line positions, and never exceed 331 UTF-8 bytes.

> **EPC069-12 Physical Density Rule:** Under [European Payments Council guidelines](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), payloads must fit within QR Version 13 at Error Correction Level M (15%) with mandatory UTF-8 character encoding (Line 3 = `1`).

| Line | EPC Field | Format Rule | Example |
| :--- | :--- | :--- | :--- |
| **1–4** | Header | `BCD` / `002` / `1` (UTF-8) / `SCT` | `BCD\n002\n1\nSCT` |
| **5** | BIC | Optional inside EEA (`8` or `11` chars; blank slot retained) | `COBADEFFXXX` |
| **6–7** | Beneficiary & IBAN | Max `70` chars + verified [ISO 13616](https://www.iso.org/standard/81090.html) IBAN | `DE89370400440532013000` |
| **8–11** | EUR / Purpose / Ref | `EUR0.01..999999999.99`, optional RF ref OR text (`<=140`) | `EUR42.50` |

## Pix Static BR Code (BCB EMVCo MPM) Architecture

Brazilian Pix standees encode Type-Length-Value tags conforming to the [EMVCo Merchant-Presented Specification](https://www.emvco.com/emv-technologies/qrcode/) and the [Banco Central do Brasil BR Code Manual](https://www.bcb.gov.br/estabilidadefinanceira/pix). Static reusable merchant symbols omit initiation Tag `01`, embed `br.gov.bcb.pix` inside Tag `26`, validate CPF/CNPJ via Mod-11 check digits, and terminate with a **CRC-16/CCITT-FALSE** checksum over `6304`.

> **BCB Key & ASCII Encoding Mandate:** Per [Banco Central do Brasil Pix standards](https://www.bcb.gov.br/estabilidadefinanceira/pix), merchant names (`<=25` chars) and cities (`<=15` chars) strip accented characters to pure ASCII before measuring two-digit TLV byte lengths, while EVP random keys require lowercase UUID formatting.

```text
000201 26300014br.gov.bcb.pix010812345678 52040000 5303986 5802BR 5910LOJA TESTE 6009SAO PAULO 62070503*** 6304XXXX
```

## Validation Traps That Break Mobile Banking Scanners

Real banking apps enforce strict binary validation thresholds established across [ISO/IEC 18004](https://www.iso.org/standard/83389.html) and regional clearing houses before presenting a confirm-transfer screen. Miscomputing BigInt Mod-97 IBAN remainders, dropping intermediate blank newlines, counting multi-byte European umlauts as single characters, or appending `010212` triggers instant scan rejection.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">BigInt IBAN Mod-97</p>
    </div>
    <p class="blog-flow-desc">Checks 34-char IBANs safely without JavaScript 53-bit integer precision overflow.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Mod-11 Tax Keys</p>
    </div>
    <p class="blog-flow-desc">Rejects mistyped 11-digit CPF or 14-digit CNPJ Pix keys before printing collateral.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">CRC-16 Checksum</p>
    </div>
    <p class="blog-flow-desc">Computes polynomial <code>0x1021</code> across UTF-8 bytes including trailing <code>6304</code>.</p>
  </div>
</div>

## Creating and Testing SEPA & Pix QRs Locally

Merchant finance teams can assemble, check, and verify regional payment matrices inside [GenerateCustomQR Studio](/free-qr-code-generator/) and decode finished images via [the local browser QR Scanner](/qr-code-scanner/). Applying [W3C WCAG 2.2 AA 4.5:1 contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) and [Denso Wave quiet zone rules](https://www.qrcode.com/en/about/standards.html) guarantees immediate camera recognition on matte invoices.

> **European & Brazilian Cross-Check:** Always proof-scan exported PDFs inside at least two bank apps (plus [GenerateCustomQR Scanner](/qr-code-scanner/)) prior to mass invoice printing to confirm beneficiary name, currency, and checksum accuracy.
