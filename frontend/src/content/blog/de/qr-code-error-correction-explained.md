---
title: "QR-Code Fehlerkorrektur erklärt: Low, Medium, Quartile und High (L, M, Q, H)"
description: "Reed-Solomon-Fehlerkorrektur bei QR-Codes verstehen: Welches Level (7%, 15%, 25%, 30%) eignet sich für Logos, Außenwerbung und garantierte Lesbarkeit?"
pubDate: 2026-08-10
updatedDate: 2026-12-08
author: "GenerateCustomQR Team"
keywords: "qr code fehlerkorrektur level, qr code fehlerkorrektur L M Q H, reed solomon qr code, qr code mit logo fehlerkorrektur, maximale logo groesse qr code"
category: "design-tips"
heroImage: "/blog/heroes/qr-code-error-correction-explained.webp"
heroImageAlt: "Technisches Schema der Reed-Solomon-Fehlerkorrekturstufen L, M, Q und H bei QR-Codes mit 7% bis 30% Datenwiederherstellung"
readingTime: 8
featured: false
faqs:
  - q: "Was bedeutet Fehlerkorrektur bei einem QR-Code?"
    a: "Die Fehlerkorrektur basiert auf dem mathematischen Reed-Solomon-Algorithmus, der Redundanz-Codewörter in die Matrix einbettet. Dadurch können Lesegeräte die Daten zu 100% rekonstruieren, selbst wenn bis zu 30% des Codes beschädigt, zerkratzt oder von einem Logo verdeckt sind."
  - q: "Welches Fehlerkorrektur-Level ist für Logos erforderlich?"
    a: "Wählen Sie immer Level H (High - 30%) oder Level Q (25%), wenn Sie ein Logo in der Mitte des QR-Codes platzieren. Level H garantiert, dass trotz Verdeckung der mittleren Module jedes Smartphone den Code blitzschnell liest."
  - q: "Macht eine höhere Fehlerkorrektur das QR-Muster dichter?"
    a: "Ja. Höhere Fehlerkorrektur benötigt mehr Module für die Paritätsblöcke. Auf kleinen Visitenkarten sollte das Verhältnis von Fehlerkorrektur und physischer Druckgröße sorgfältig abgewogen werden."
howToSteps:
  - name: "Einsatzbereich festlegen"
    text: "Entscheiden Sie, ob der QR-Code rein digital angezeigt wird (Level M), gedruckt wird (Level M/Q) oder ein Logo enthält (Level H)."
  - name: "Fehlerkorrektur in GenerateCustomQR wählen"
    text: "Stellen Sie das Level ein: Beim Upload eines Logos empfiehlt GenerateCustomQR automatisch Level H."
  - name: "Mit mehreren Kameras testen"
    text: "Führen Sie vor dem Massendruck immer einen physischen Testscan unter realen Lichtverhältnissen durch."
---

Haben Sie sich jemals gefragt, warum ein QR-Code trotz Kaffeefleck, Knick oder Firmenlogo in der Mitte blitzschnell gescannt werden kann?

Das Geheimnis ist die **Reed-Solomon-Fehlerkorrektur** — ein genialer mathematischer Algorithmus, der ursprünglich für die Raumfahrt und optische Datenträger wie CDs entwickelt wurde.

In diesem Leitfaden erfahren Sie, wie die Fehlerkorrektur funktioniert, welche Unterschiede zwischen den **Levels L, M, Q und H** bestehen und wie Sie das optimale Level für Ihr Projekt wählen.

---

## Die 4 Fehlerkorrektur-Stufen im Überblick

Vier diskrete Reed-Solomon-Stufen – Level L (7%), Level M (15%), Level Q (25%) und Level H (30%) – sind in der internationalen Norm [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) sowie in der [offiziellen Denso-Wave-Spezifikation](https://www.qrcode.com/en/about/error_correction.html) zur Wiederherstellung beschädigter Module definiert. Die passende Stufe balanciert Musterdichte gegen physischen Abrieb und mittige Logo-Flächen.

| Stufe | Kennung | Datenwiederherstellung | Musterdichte | Bester Einsatzzweck |
| :---: | :---: | :---: | :---: | :--- |
| **L** | Low | **~7%** Wiederherstellung | Sehr gering (Grobe Punkte) | Winzige Druckformate, digitale Displays, einfache URLs OHNE Logo |
| **M** | Medium | **~15%** Wiederherstellung | Standard | **Standard-Vorgabe** für Flyer, Plakate und allgemeine Webseiten-Links |
| **Q** | Quartile | **~25%** Wiederherstellung | Mittel-Hoch | Robuste Etiketten, beanspruchte Verpackungen, kleine Grafiken |
| **H** | High | **~30%** Wiederherstellung | Hoch (Feine Punkte) | **Pflicht bei Logos**, Außenwerbung, Bodenaufklebern und Visitenkarten |

---

## Wie Reed-Solomon-Fehlerkorrektur unter der Haube funktioniert

QR-Code-Encoder ergänzen binäre Nutzdaten um mathematische Reed-Solomon-Polynomparitätswörter im Galois-Feld nach den [Denso-Wave-QR-Standards](https://www.qrcode.com/en/about/standards.html), wobei Level H exakt 30% der Symbolblöcke für Redundanz reserviert. Sobald Bildverarbeitungspipelines wie [Google ML Kit Barcode Scanning](https://developers.google.com/ml-kit/vision/barcode-scanning) fehlende Module erkennen, lösen algebraische Gleichungen die verdeckten Bits fehlerfrei auf.

<div class="blog-equation-card">
  <div class="blog-equation-segment data">
    <span class="segment-label">Nutzdaten</span>
    <span class="segment-val">70%</span>
  </div>
  <span class="blog-equation-op">+</span>
  <div class="blog-equation-segment parity">
    <span class="segment-label">Reed-Solomon Parität</span>
    <span class="segment-val">30%</span>
  </div>
  <span class="blog-equation-op">=</span>
  <div class="blog-equation-segment total">
    <span class="segment-label">Gesamtmatrix</span>
    <span class="segment-val">Level H (100%)</span>
  </div>
</div>

Wenn ein Smartphone den Code erfasst:
1. Die Kamera orientiert sich an den **3 Eck-Suchmustern (Augen)**.
2. Der Decoder liest die Datenmodule aus.
3. Fehlende oder durch ein Logo verdeckte Daten werden über Polynomgleichungen exakt mathematisch rekonstruiert.

Solange der Schaden **unter dem Schwellenwert (7% bis 30%)** bleibt, wird der Inhalt zu 100% ohne Datenverlust decodiert.

---

## Fehlerkorrektur vs. Musterdichte: Der Trade-Off

Höhere Fehlerkorrektur vergrößert die Modulanzahl über die 40 Symbolgrößen der [Denso-Wave-Versionstabelle](https://www.qrcode.com/en/about/version.html) hinweg und verschiebt eine 45-Zeichen-URL von einem 25 × 25 Raster (Version 2) bei Level L auf 33 × 33 Module (Version 4) bei Level H. Feinere Raster benötigen größere Mindestdruckmaße.

### Beispiel: 45 Zeichen lange URL (`https://generatecustomqr.com/de/url-qr-code`)

- **Level L (7% Korrektur)**: Matrix **25 × 25 Module** (Version 2). Große, leicht lesbare Punkte bei kleinen Druckformaten (z. B. 1,5 cm).
- **Level H (30% Korrektur)**: Matrix **33 × 33 Module** (Version 4). Deutlich mehr und feinere Punkte. Erfordert eine Mindestdruckgröße von 2,5 cm für zuverlässige Kamerafokussierung.

> [!IMPORTANT]
> **Gestaltungsregel**: Für schlichte Visitenkarten ohne Logo reicht **Level M**. Mit Logo wählen Sie immer **Level H** und drucken mit mindestens **25 × 25 mm**.

---

## Logo-Berechnung: Wie groß darf ein Logo sein?

Zentrierte Markenlogos dürfen unter Fehlerkorrektur-Level H (30% maximale Wiederherstellung) höchstens **20% bis 25%** der gesamten Matrixfläche einnehmen, sodass ein Puffer von rund 8% für Unschärfe und Reflexionen auf [Apple-Camera](https://support.apple.com/en-us/102680)-Linsen verbleibt. Ein sauberer weißer Abstandshalter trennt die Grafik zuverlässig von aktiven Datenmodulen.

> **Denso-Wave-Paritätsregel:** Die Begrenzung mittiger Logos auf **maximal 22% der gesamten Matrixfläche** unter Level H (30% Wiederherstellung) erhält entscheidende Reed-Solomon-Reserven für schwaches Licht und Farbzuwachs im Druck.

### Die goldene Regel für Logo-Größen:
- **Maximale Logo-Fläche bei Level H**: Maximal **20% bis 25%** der Gesamtfläche.
- **5% Sicherheitspuffer**: Bei maximal 22% bleibt genügend Toleranz für schwaches Licht und Reflexionen.
- **Abstandshalter**: Immer eine weiße Schutzfläche um das Logo legen, damit die Grafik nicht in die Datenpunkte übergeht.

---

## Reale Einsatzszenarien und Empfehlungen

Physische Einsatzbedingungen bestimmen die optimale Stufe in Handel, Gastronomie und Logistik: Level H übersteht bis zu 30% Oberflächenabrieb auf Restauranttischen, Level Q schützt Versandkartons mit 25% Redundanz, und Level M hält die Rasterdichte für gestochen scharfe Darstellungen auf hochauflösenden digitalen Displays und E-Mail-Signaturen niedrig.

| Einsatzbereich | Belastung | Empfohlene Stufe | Grund |
| :--- | :--- | :---: | :--- |
| **Gastro-Tischaufsteller** | Verschmutzung, Reinigungsmittel | **Level H** | Widersteht Abnutzung im täglichen Betrieb |
| **Vinyl-Banner im Freien** | Sonne, Regen, Knicke | **Level Q / H** | Scannt auch bei Wellenbildung sicher |
| **Produktverpackungen** | Druckabrieb, Versandbelastung | **Level Q** | Gute Balance aus Druckqualität und Lesbarkeit |
| **E-Mail-Signaturen & Web** | Keine physische Abnutzung | **Level M** | Hält das Raster sauber für Bildschirme |
| **Gebrandete Logo-Codes** | Gezielte Verdeckung von Modulen | **Level H** | Garantiert Lesbarkeit um das Logo herum |

---

## 3 Best Practices für High-Level-Fehlerkorrektur

Hochredundante Level-H-Symbole bleiben jederzeit lesbar, wenn sie mit URLs unter 50 Zeichen, mindestens 4,5:1 Kontrast gemäß [W3C WCAG 2.2 Contrast Minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum) sowie verlustfreien Vektordateien nach [W3C SVG 2](https://www.w3.org/TR/SVG2/) oder [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) kombiniert werden. Diese drei Vorgaben verhindern überladene Version-10-Druckraster zuverlässig.

> **ISO/IEC 18004 Vektorprinzip:** Dichte Level-H-Symbole müssen als verlustfreie **SVG-Vektoren oder 300-DPI-PDFs** exportiert werden, damit feine Module der Versionen 4–10 im Auflagendruck nicht verschwimmen.

1. **Kurze URLs verwenden**: Halten Sie URLs unter 50 Zeichen und orientieren Sie sich an unserem [QR-Code-Größenleitfaden](/de/blog/qr-code-size-guide/), um feine Muster zu vermeiden.
2. **4,5:1 Mindestkontrast wahren**: Dichte Level-H-Codes reagieren empfindlicher auf geringen Kontrast — beachten Sie den [Farb- und Kontrast-Leitfaden](/de/blog/qr-code-color-guide/).
3. **Vektor-SVG für den Druck nutzen**: Für Banner immer Vektor-SVG oder 300-DPI-PDF exportieren ([SVG vs PNG vs PDF im Vergleich](/de/blog/svg-vs-png-vs-pdf-qr-code-export/)).

---

## Zusammenfassung

Die Reed-Solomon-Fehlerkorrektur nach [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) ermöglicht sichere Scans selbst unter anspruchsvollen Bedingungen: Level M (15%) eignet sich für digitale Displays, Level Q (25%) für robuste Verpackungen und Level H (30%) für zentrierte Markenlogos. Vorherige Testscans auf mehreren Endgeräten verhindern teure Fehldrucke zuverlässig.

- **Level M (15%)** für normale Weblinks und Displays ohne Logo.
- **Level H (30%)** für [QR-Codes mit eigenem Logo](/de/qr-code-with-logo/) und Außenwerbung.
- Testen Sie alle Stufen kostenlos mit 47 Punkt-Stilen auf **[GenerateCustomQR](/de/)**.
