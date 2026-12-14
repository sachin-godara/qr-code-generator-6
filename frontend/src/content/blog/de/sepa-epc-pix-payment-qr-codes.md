---
title: "SEPA EPC GiroCode & Pix BR-Code: Zahlungs-QR-Standards im Detail"
seoTitle: "SEPA EPC GiroCode & Pix Zahlungs-QR-Guide"
description: "Technische Analyse europäischer SEPA EPC BCD v002 GiroCodes (IBAN Mod-97) und brasilianischer Pix-BR-Codes (EMVCo CRC-16) für fehlerfreies Bezahlen."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/sepa-epc-pix-payment-qr-codes.webp"
heroImageAlt: "Technischer Vergleich zwischen europäischem SEPA EPC BCD v002 GiroCode und brasilianischem Pix BR Code EMVCo"
author: "GenerateCustomQR Team"
keywords: "sepa epc qr code, girocode erstellen iban, epc069-12 spezifikation, pix br code emvco, iban mod-97 pruefziffer, rechnung qr code"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "SEPA EPC GiroCode und Pix BR Code Zahlungs-QR Spezifikationen"
readingTime: 8
featured: false
faqs:
  - q: "Wie viele Bytes darf ein SEPA-EPC-GiroCode maximal umfassen?"
    a: "Gemäß EPC069-12-Richtlinie des European Payments Council darf der vollständige BCD-v002-Text maximal 331 UTF-8-Bytes groß sein und muss auf QR-Version 13 bei Fehlerkorrektur Level M passen."
  - q: "Muss ich die BIC in europäischen SEPA-GiroCodes immer angeben?"
    a: "Innerhalb des EWR ist die BIC auf Zeile 5 optional, sofern eine leere Zeilenposition vor dem Empfängernamen erhalten bleibt. Außerhalb des EWR sollte sie jedoch explizit eingetragen werden."
  - q: "Verlangen statische GiroCodes oder Pix-QRs kostenpflichtige Zahlungs-Gateways?"
    a: "Nein. Beide offenen Bankenstandards speichern die Überweisungsdaten direkt in der ISO/IEC-18004-Matrix, sodass Banking-Apps den Betrag sofort gebührenfrei und ohne Abo einlesen."
howToSteps:
  - name: "SEPA EPC oder Pix BR im Studio wählen"
    text: "Öffnen Sie Zahlungen im Inhaltsbereich von GenerateCustomQR und wählen Sie SEPA EPC für Euro-Überweisungen."
  - name: "IBAN Mod-97 und Textlänge prüfen"
    text: "Geben Sie Empfänger, IBAN, optionalen EUR-Betrag und entweder Referenz oder Verwendungszweck innerhalb des 331-Byte-Limits ein."
  - name: "Fehlerkorrektur M oder H festlegen"
    text: "Nutzen Sie mindestens Fehlerkorrektur Level M (15%) nach EPC069-12 oder Level H (30%) mit Firmenlogo."
  - name: "Vektor-SVG oder 300-DPI-PDF exportieren"
    text: "Laden Sie verlustfreie Vektordaten für gestochen scharfe Rechnungen und Mahnungen herunter."
---

Statische Bezahl-QR-Codes verhindern Tippfehler bei langen IBAN-Kontonummern, Rechnungsbeträgen und Verwendungszwecken auf Papier- sowie PDF-Rechnungen. Bereits kleine Syntaxabweichungen führen jedoch dazu, dass Banking-Apps den Scan kommentarlos abweisen.

Zwei offene Bankenstandards prägen den Zahlungsverkehr: der europäische **SEPA EPC GiroCode** sowie Brasiliens **Pix BR Code**.

## Europäischer SEPA EPC GiroCode (EPC069-12 v002)

Europäische Sparkassen- und Banking-Apps erfassen kontaktlose SEPA-Überweisungen anhand des exakt gegliederten 12-zeiligen **BCD-v002**-Klartextformats der [EPC069-12-Spezifikation des European Payments Council](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation). Jeder gültige GiroCode prüft die Ziel-Kontonummer per [ISO-13616-IBAN-Mod-97](https://www.iso.org/standard/81090.html)-Verfahren, bewahrt leere optionale Zwischenzeilen zuverlässig auf und überschreitet niemals das strikte Limit von 331 UTF-8-Bytes.

> **EPC069-12 Dichte- & Level-M-Regel:** Die [Leitlinie des European Payments Council](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation) fordert maximal QR-Version 13 bei Fehlerkorrektur Level M (15%) sowie UTF-8 als festen Zeichensatz (`1` in Zeile 3), da deutsche Umlaute wie `ä ö ü ß` zwei Bytes verbrauchen.

| Zeile | EPC-Feld | Formatvorgabe | Beispiel |
| :--- | :--- | :--- | :--- |
| **1–4** | Kopfdaten | `BCD` / `002` / `1` (UTF-8) / `SCT` | `BCD\n002\n1\nSCT` |
| **5** | BIC | Optional im EWR (`8`/`11` Zeichen; Leerzeile bewahren) | `COBADEFFXXX` |
| **6–7** | Empfänger & IBAN | Max. `70` Zeichen + [ISO-13616](https://www.iso.org/standard/81090.html)-IBAN | `DE89370400440532013000` |
| **8–11** | EUR / Purpose / Ref | `EUR0.01..999999999.99`, RF-Ref ODER Text (`<=140`) | `EUR42.50` |

## Brasilianischer Pix Static BR Code (BCB EMVCo MPM)

Brasilianische Pix-Kassendisplays kodieren binäre Tag-Length-Value-Felder streng nach dem globalen [EMVCo Merchant-Presented-Standard](https://www.emvco.com/emv-technologies/qrcode/) und dem offiziellen [Pix-Handbuch des Banco Central do Brasil](https://www.bcb.gov.br/estabilidadefinanceira/pix). Wiederverwendbare statische Codes lassen Initiation-Tag `01` komplett weg, platzieren `br.gov.bcb.pix` in Tag `26`, validieren CPF/CNPJ über Mod-11 und schließen stets mit einer **CRC-16/CCITT-FALSE**-Prüfsumme über `6304`.

> **BCB-ASCII-Normalisierung:** Laut [Pix-Spezifikation des Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/pix) werden Akzente in Händlername (`<=25` Zeichen) und Stadt (`<=15` Zeichen) vor Berechnung der zweistelligen TLV-Länge in reines ASCII umgewandelt; EVP-Schlüssel verlangen kleingeschriebene UUIDs.

```text
000201 26300014br.gov.bcb.pix010812345678 52040000 5303986 5802BR 5910LOJA TESTE 6009SAO PAULO 62070503*** 6304XXXX
```

## Typische Validierungsfehler in Banking-Apps Vermeiden

Bankanwendungen prüfen eingehende Zahlungsdaten streng nach der globalen Norm [ISO/IEC 18004](https://www.iso.org/standard/83389.html) sowie nationalen Clearing-Regeln, bevor sie eine Zahlungsfreigabe überhaupt im Display anzeigen. Fehlerhafte JavaScript-Number-Überläufe beim Mod-97-Rest, fehlende leere Zwischenzeilen vor Zeile 11, falsches Zeichenzählen statt echter UTF-8-Byte-Messung oder ein verbotenes `010212`-Tag verursachen sofortige Ablehnung.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">BigInt IBAN Mod-97</p>
    </div>
    <p class="blog-flow-desc">Prüft bis zu 34-stellige IBANs exakt ohne 53-Bit-Zahlenüberlauf im Browser.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Mod-11 Steuerschlüssel</p>
    </div>
    <p class="blog-flow-desc">Erkennt Zahlendreher in 11-stelligen CPF- oder 14-stelligen CNPJ-Schlüsseln vor dem Druck.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">CRC-16 Prüfsumme</p>
    </div>
    <p class="blog-flow-desc">Berechnet Polynom <code>0x1021</code> über alle UTF-8-Bytes samt angehängtem <code>6304</code>.</p>
  </div>
</div>

## SEPA & Pix Direkt im Browser Erzeugen und Prüfen

Buchhaltungsteams generieren geprüfte Bezahlcodes völlig kostenfrei direkt im [GenerateCustomQR-Studio](/de/free-qr-code-generator/) und testen fertige PNG-Dateien sofort vollständig lokal im Browser mit dem integrierten [Online-QR-Scanner](/de/qr-code-scannen/). Durch konsequente Einhaltung von [WCAG 2.2 AA Kontrast ≥ 4,5:1](https://www.w3.org/TR/WCAG22/#contrast-minimum) sowie der [4-Modul-Ruhezone von Denso Wave](https://www.qrcode.com/en/about/standards.html) scannen gedruckte Rechnungen in Sekundenbruchteilen fehlerfrei.

> **Pflicht-Test vor Rechnungsversand:** Prüfen Sie jeden neu generierten GiroCode vor dem Serienversand mit zwei verschiedenen deutschen Banking-Apps sowie dem [lokalen Browser-Scanner](/de/qr-code-scannen/) auf Betrag, Empfänger und Verwendungszweck.
