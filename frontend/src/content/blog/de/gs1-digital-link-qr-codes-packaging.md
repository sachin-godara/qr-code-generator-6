---
title: "GS1 Digital Link QR-Codes: Sunrise-2027-Ratgeber für Verpackungen"
seoTitle: "GS1 Digital Link QR Guide (Sunrise 2027)"
description: "Bereiten Sie Handelsverpackungen auf GS1 Sunrise 2027 vor: GS1 Digital Link QR-Codes mit GTIN-14 Mod-10, Charge (10), Serie (21) und MHD (17)."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/gs1-digital-link-qr-codes-packaging.webp"
heroImageAlt: "GS1 Digital Link 2D-Verpackungs-QR-Code mit AI (01) GTIN-14, Charge (10), Serie (21) und Ablaufdatum (17)"
author: "GenerateCustomQR Team"
keywords: "gs1 digital link qr code, gs1 sunrise 2027, gtin-14 qr generator, pruefziffer mod-10 gs1, verpackung 2d barcode"
category: "industry"
image: "/og-blog.jpg"
imageAlt: "GS1 Digital Link 2D Verpackungs-QR-Code Spezifikation"
readingTime: 7
featured: false
faqs:
  - q: "Was bedeutet der globale Meilenstein GS1 Sunrise 2027?"
    a: "GS1 Sunrise 2027 bezeichnet das Branchenziel, bis Ende 2027 sämtliche Kassen- und Point-of-Sale-Scanner weltweit für 2D-Codes mit GS1-Digital-Link-Daten parallel zu klassischen 1D-EAN-Strichcodes auszurüsten."
  - q: "Verändert das Voranstellen von Nullen bei EAN-13 auf GTIN-14 die Prüfziffer?"
    a: "Nein. Da die GS1-Mod-10-Gewichtung von der rechtesten Nutzziffer aus abwechselnd mit 3 und 1 rechnet, bleibt die Prüfziffer bei führenden Nullen für 8-, 12- oder 13-stellige Codes identisch gültig."
  - q: "Warum reicht ein einziger GS1-Digital-Link-QR auf Produktverpackungen?"
    a: "Eine einzige GS1-Digital-Link-Web-URI liefert Kassen-Scannern sofort die GTIN für den Preisabruf und öffnet gleichzeitig auf Kunden-Smartphones Nährwerte, Anleitungen oder digitale Produktpässe."
howToSteps:
  - name: "GS1 Link im QR-Studio auswählen"
    text: "Öffnen Sie Inhalt in GenerateCustomQR, wechseln Sie zu Messaging & Apps und wählen Sie GS1 Link."
  - name: "GTIN eingeben und Mod-10 prüfen"
    text: "Tragen Sie Ihre 8-, 12-, 13- oder 14-stellige GTIN ein; das Studio ergänzt auf GTIN-14 und prüft die Prüfziffer automatisch."
  - name: "Optionale Charge, Serie und MHD ergänzen"
    text: "Geben Sie bei Bedarf Los AI (10), Seriennummer AI (21) und Datum JJMMTT AI (17) über https://id.gs1.org oder Ihre Resolver-Domain ein."
  - name: "Vektor-SVG oder 300-DPI-PDF exportieren"
    text: "Laden Sie Druckvorlagen als reines SVG oder PDF herunter und testen Sie extrahierte GS1-Felder direkt im Browser-Scanner."
---

Moderne Handelsverpackungen wandeln sich weltweit von rein linearen Kassenstrichcodes hin zu smarten 2D-Matrizen, die Kassensysteme und digitale Produktinformationen nahtlos verbinden.

Unter der Initiative **GS1 Sunrise 2027** macht **GS1 Digital Link** jede klassische Produkt-GTIN zu einer standardisierten Webadresse für Kassen und Smartphones gleichermaßen.

## Was GS1 Digital Link vor Sunrise 2027 Ablöst

Handelsverpackungen trugen weltweit bisher meist zwei getrennte Symbole direkt nebeneinander: einen linearen Strichcode nach [ISO/IEC 15420 EAN/UPC](https://www.iso.org/standard/46143.html) für die Supermarktkasse sowie einen separaten Marketing-QR-Code für Produktinfos. Das Programm [GS1 Sunrise 2027](https://www.gs1.org/industries/retail/sunrise-2027) und der offene [GS1-Digital-Link-Standard](https://www.gs1.org/standards/gs1-digital-link) verschmelzen beide Aufgaben zuverlässig in einer einzigen 2D-Matrix.

> **GS1 Branchen-Meilenstein 2027:** Laut [GS1 Global Standards](https://www.gs1.org/industries/retail/sunrise-2027) müssen Kassensysteme im Handel bis Ende 2027 in der Lage sein, 2D-Barcodes mit GS1-Digital-Link-Struktur zuverlässig einzulesen.

| Merkmal | 1D-Barcode (EAN-13 / UPC-A) | GS1 Digital Link QR-Code |
| :--- | :--- | :--- |
| **Kassen-Scan (POS)** | Klassischer Laser-Piepton | **2D-Kassen-Scan + GTIN-14** |
| **Charge & Ablaufdatum** | Nicht abbildbar | **Integriert über AI `(10)` & AI `(17)`** |
| **Smartphone-Nutzung** | Benötigt Zusatz-App | **Öffnet iOS/Android Weblink direkt** |
| **Druckfläche** | Breites Querformat | Kompaktes Quadrat (`>= 20 mm`) |

## URI-Aufbau: GTIN-14 (01), Charge (10), Serie (21) & MHD (17)

Die kanonische Struktur gemäß [GS1 Digital Link 1.4 Web URI Syntax](https://ref.gs1.org/standards/digital-link/uri-syntax/) setzt den weltweiten Hauptschlüssel AI `01` samt 14-stelliger GTIN fest in den URL-Pfad. Zusätzliche Qualifizierer wie Charge `10` und Seriennummer `21` bilden weitere saubere Pfadsegmente, während das Ablaufdatum `17` stets als standardisierter Query-Parameter folgt.

```text
https://id.gs1.org/01/04006381333931/10/LOT2026A/21/SN10024?17=271231
```

> **Mathematik der Mod-10-Prüfziffer:** Nach den [offiziellen GS1-Prüfziffernregeln](https://www.gs1.org/services/how-calculate-check-digit-manually) verändert das Auffüllen von 8-, 12- oder 13-stelligen EAN/UPC-Nummern mit führenden Nullen auf 14 Stellen das abwechselnde `3-1-3-1`-Prüfergebnis zu keinem Zeitpunkt.

## Druckgeometrie & Optische Scanner-Vorgaben auf Verpackungen

Der industrielle Verpackungsdruck von GS1-2D-Symbolen auf gewölbten Dosen, Schrumpffolien oder Faltschachteln verlangt strikte Modulmaße gemäß [ISO/IEC 18004](https://www.iso.org/standard/83389.html) sowie den aktuellen [GS1 General Specifications](https://www.gs1.org/standards/barcodes-epcrfid-id-keys/gs1-general-specifications). Konstante Kontraste nach [WCAG 2.2 AA (`>= 4,5:1`)](https://www.w3.org/TR/WCAG22/#contrast-minimum) und vier vollkommen freie Ruhezone-Module verhindern zuverlässig kostspielige Scan-Ausfälle am Kassenband.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">GTIN Mod-10 Prüfung</p>
    </div>
    <p class="blog-flow-desc">Stoppt Zahlendreher bei EAN-8, UPC-A, EAN-13 und GTIN-14 sofort im Studio.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Vektor-Stanzvorlage</p>
    </div>
    <p class="blog-flow-desc">Lossless SVG und 300-DPI-PDF fügen sich nahtlos in Verpackungslayouts in Illustrator ein.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">AI-Datenkontrolle</p>
    </div>
    <p class="blog-flow-desc">Prüft GTIN, Charge (10), Serie (21) und MHD (17) direkt über den lokalen Web-Scanner.</p>
  </div>
</div>

## GS1 Digital Link Codes Direkt im Browser Erstellen und Prüfen

Verpackungsteams und Produktdesigner erzeugen normgerechte Resolver-URIs völlig kostenlos direkt im [GenerateCustomQR-Studio](/de/free-qr-code-generator/), exportieren verlustfreie Vektor-Druckdaten gemäß unserem detaillierten [Druckdesign-Ratgeber](/de/blog/qr-code-design-best-practices-for-print/) und verifizieren anschließend jedes einzelne Feld lokal im integrierten [Online-QR-Scanner](/de/qr-code-scannen/). Mit [Denso-Wave-Fehlerkorrektur Level M oder Q](https://www.qrcode.com/en/about/error_correction.html) bleiben alle Symbole selbst auf sehr kleinen Etiketten kompakt.

> **Pre-Press-Verpackungsprüfung:** Kontrollieren Sie jeden gedruckten 1:1-Andruck vor der Druckformfreigabe sowohl mit handelsüblichen POS-Kassenscannern als auch im [lokalen GenerateCustomQR-Scanner](/de/qr-code-scannen/) auf exakte GTIN-14-, Chargen- und MHD-Werte.
