---
title: "QR-Code aus Screenshot scannen (Smartphone, PC & Mac)"
seoTitle: "QR-Code aus Screenshot scannen | GenerateCustomQR"
description: "Schritt-für-Schritt-Anleitung zum Scannen von QR-Codes aus Screenshots oder gespeicherten Bildern auf Smartphone und PC ohne zweite Kamera."
pubDate: 2026-08-28
updatedDate: 2026-12-08
author: "GenerateCustomQR Team"
keywords: "qr code aus screenshot scannen, qr code von bild lesen, qr code scannen ohne zweites handy, qr scanner kostenlos, qr code lesen, code scannen, qr code am pc scannen, qr code aus bilddatei lesen"
category: "guides"
heroImage: "/blog/heroes/how-to-scan-qr-code-from-screenshot.webp"
heroImageAlt: "Auslesen eines QR-Codes direkt aus einem Smartphone- oder Desktop-Screenshot ohne zweite Kamera"
readingTime: 6
featured: true
faqs:
  - q: "Wie scanne ich einen QR-Code, der auf meinem Smartphone-Bildschirm angezeigt wird?"
    a: "Mache einen Screenshot des QR-Codes. Auf dem iPhone öffnest du die Fotos-App und tippst auf das Live-Text / QR-Symbol unten rechts. Auf Android öffnest du Google Fotos und tippst auf 'Lens'. Alternativ kannst du den GenerateCustomQR Web-Scanner (generatecustomqr.com/de/qr-code-scannen/) im Browser öffnen und den Screenshot hochladen."
  - q: "Kann ich einen QR-Code am PC mit Strg+V einfügen und scannen?"
    a: "Ja! Öffne generatecustomqr.com/de/qr-code-scannen/ im Browser und drücke Strg+V (Windows) oder Cmd+V (Mac) mit einem Bild in der Zwischenablage. Unsere browserbasierte Engine liest den Code in Millisekunden aus."
  - q: "Warum schlägt der Scan meines QR-Code-Screenshots fehl?"
    a: "Häufige Ursachen: (1) Der Screenshot wurde zu eng beschnitten (fehlende weiße Ruhezone). (2) Kompressionsartefakte in Messenger-Apps wie WhatsApp. (3) Der Dunkelmodus hat die Farben invertiert. (4) Die Auflösung liegt unter 150x150 Pixeln."
howToSteps:
  - name: "Screenshot erstellen"
    text: "Erstellen Sie einen Screenshot des QR-Codes auf dem Smartphone (Ein/Aus + Leiser bei Android oder Seitentaste + Lauter bei iPhone) bzw. am PC (Win + Umschalt + S oder Cmd + Umschalt + 4)."
  - name: "GenerateCustomQR Web-Scanner öffnen"
    text: "Rufen Sie generatecustomqr.com/de/qr-code-scannen/ auf und wählen Sie 'Bild Hochladen' oder drücken Sie Strg+V."
  - name: "Ergebnis abrufen & Aktion ausführen"
    text: "Der Scanner decodiert URL, WLAN-Daten, vCard oder WhatsApp-Nachrichten sofort mit 1-Klick-Aktionen."
---

Wir alle kennen das Problem: Jemand schickt uns ein Ticket, eine Zahlung oder einen Link als QR-Code in einem Bild oder PDF. Der QR-Code ist auf dem Handy-Display, aber die Kamera befindet sich auf der *Rückseite* desselben Smartphones.

Wie scannt man einen QR-Code, ohne ein zweites Gerät zu benutzen oder ihn auszudrucken?

Hier ist die vollständige Anleitung für iPhone, Android, Windows und Mac.

---

## Methode 1: Der Universelle Web-Scanner (Am schnellsten für alle Geräte)

Browserbasierte QR-Decoder auf Basis der [MDN Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) und WebAssembly extrahieren Nutzdaten direkt aus lokalen PNG-, JPEG-, WebP- und SVG-Bilddateien in wenigen Millisekunden. Der [GenerateCustomQR Online QR-Code Scanner](/de/qr-code-scannen/) verarbeitet Einfügen per `Strg+V` oder Drag-and-Drop vollständig lokal direkt auf iPhone, Android, Windows und macOS.

Die einfachste Methode ohne Installation ist ein browserbasierter QR-Decoder wie **[GenerateCustomQR Online QR-Code Scanner (Ohne App)](/de/qr-code-scannen/)**.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Screenshot erstellen</p>
    </div>
    <p class="blog-flow-desc">Speichern Sie den Screenshot auf iPhone, Android, PC oder Mac.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Einfügen (Strg+V) / Upload</p>
    </div>
    <p class="blog-flow-desc">Bild per Drag & Drop oder direkt aus der Zwischenablage einfügen.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Sofortige Aktion</p>
    </div>
    <p class="blog-flow-desc">Mit 1 Klick Link öffnen, WLAN verbinden oder Kontakt speichern.</p>
  </div>
</div>

### Schritte:
1. Öffnen Sie **[generatecustomqr.com/de/qr-code-scannen](/de/qr-code-scannen/)** in Chrome, Safari, Edge oder Firefox.
2. Wählen Sie den Reiter **Bild Hochladen**.
3. Wählen Sie eine Option:
   - **Klicken Sie auf "Dateien Durchsuchen"** und wählen Sie Ihre Bilddatei (`.png`, `.jpg`, `.webp`, `.svg`).
   - **Drücken Sie Strg+V (Windows) oder Cmd+V (Mac)**, um ein kopiertes Bild direkt aus der Zwischenablage einzufügen.
   - **Ziehen Sie das Bild per Drag & Drop** direkt in das Scanfenster.
4. Der Scanner liest die Daten in Millisekunden aus, prüft die URL-Sicherheit und bietet 1-Klick-Aktionen (Link öffnen, WLAN verbinden, vCard speichern, WhatsApp-Chat).

> [!TIP]
> **Datenschutzhinweis**: GenerateCustomQR verarbeitet Bilder zu 100% lokal im Browser via WebAssembly. Ihre Screenshots werden niemals auf externe Server hochgeladen.

---

## Methode 2: Screenshot auf iPhone & iPad scannen (iOS 15+)

Apple integriert die optische Barcode-Erkennung von [Live Text](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios) ab dem iPhone XS direkt in die vorinstallierte Fotos-App. Laut [Apple Support](https://support.apple.com/en-us/102680) reicht das Öffnen eines gespeicherten Bildschirmfotos sowie ein Tipp auf das QR-Symbol unten rechts, um [ISO/IEC 18004](https://www.iso.org/standard/83389.html)-Links ohne Zusatz-App zu öffnen.

Apple hat **Live-Text & QR-Erkennung** direkt in die Fotos-App integriert:

> **Apple Live-Text Prinzip:** Laut [Apple Support](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios) erkennt iOS nach Aktivierung von Live-Text unter *Einstellungen → Allgemein → Sprache & Region* QR-Codes in gespeicherten Fotos vollständig offline auf dem Gerät.

### Schritte:
1. Erstellen Sie einen Screenshot (**Seitentaste + Lauter** auf aktuellen iPhones oder **Obere Taste + Home** auf älteren Modellen).
2. Öffnen Sie die **Fotos-App** und wählen Sie den Screenshot aus.
3. Achten Sie auf das **Live-Text-Symbol** (drei horizontale Linien im Kasten) unten rechts.
4. Tippen Sie direkt auf den QR-Code im Bild. Es öffnet sich ein Menü mit der Ziel-URL und Aktionen (*In Safari öffnen*, *Zur Leseliste hinzufügen*, *Link kopieren*, *Teilen*).

### Was tun, wenn das QR-Symbol auf dem iPhone nicht erscheint?
- Öffnen Sie **Einstellungen → Allgemein → Sprache & Region** und stellen Sie sicher, dass **Live-Text** aktiviert (**EIN**) ist.
- Wenn der Screenshot eine niedrige Auflösung hat, zoomen Sie mit zwei Fingern in den QR-Code hinein, damit er mehr Bildschirmfläche einnimmt, und tippen Sie erneut darauf.

---

## Methode 3: Screenshot auf Android & Samsung scannen

Android-Smartphones decodieren gespeicherte Screenshots nativ über Google Fotos mit integriertem Lens sowie über die Samsung Galerie mit Bixby Vision auf Galaxy-Geräten. Angetrieben durch [Google ML Kit](https://developers.google.com/ml-kit/vision/barcode-scanning) und die Bildverarbeitung von [Google Camera](https://support.google.com/camerafromgoogle/answer/12033278) lokalisieren lokale Modelle Suchmuster blitzschnell direkt in gespeicherten Galeriebildern.

Android bietet zwei integrierte Methoden: **Google Fotos (Google Lens)** und die native **Samsung Galerie mit Bixby Vision**.

### Option A: Mit Google Fotos (Google Lens)
1. Erstellen Sie einen Screenshot (**Ein/Aus + Leiser**).
2. Öffnen Sie die App **Google Fotos** und wählen Sie das Bild.
3. Tippen Sie in der unteren Leiste auf **Lens**.
4. Google Lens erkennt das QR-Muster automatisch und zeigt den anklickbaren Link an.

### Option B: Mit der Samsung Galerie
1. Öffnen Sie die **Galerie-App** auf Ihrem Samsung Galaxy.
2. Öffnen Sie den Screenshot mit dem QR-Code.
3. Tippen Sie auf das gelbe **"T"-Symbol** unten rechts oder das **Bixby Vision-Auge**.
4. Tippen Sie auf den angezeigten Link, um ihn im Browser zu öffnen.

---

## Methode 4: Screenshots am Windows PC & Mac scannen

Moderne Desktop-Arbeitsplätze unter Windows 11, Windows 10 oder macOS Sonoma lesen angezeigte QR-Codes aus E-Mails, PDF-Dokumenten und Chats mithilfe nativer Screenshot-Tastenkürzel aus. Ein Bildausschnitt per `Win+Umschalt+S` oder `Cmd+Umschalt+4` im Web-Scanner mit [MDN Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) decodiert jede [ISO/IEC 18004](https://www.iso.org/standard/83389.html)-Matrix in Sekundenbruchteilen.

Wenn Sie an einem Laptop oder Desktop-PC arbeiten und einen QR-Code in einer E-Mail, einem PDF-Dokument oder einem Chat sehen:

| Betriebssystem | Screenshot-Tastenkombination | Schnellste Decodierung |
| :--- | :--- | :--- |
| **Windows 11 / 10** | `Win + Umschalt + S` (Snipping Tool) | In [Web-Scanner](/de/qr-code-scannen/) einfügen (`Strg+V`) |
| **macOS (Sonoma / Sequoia)** | `Cmd + Umschalt + 4` | In Vorschau (Live-Text) oder im [Web-Scanner](/de/qr-code-scannen/) |
| **Google Chrome (Alle OS)** | Rechtsklick auf Bild | Rechtsklick → *"Bild mit Google suchen"* |

### Auf Windows (Snipping Tool + Web-Scanner):
1. Drücken Sie `Win + Umschalt + S` und ziehen Sie ein Rechteck um den QR-Code auf Ihrem Bildschirm.
2. Öffnen Sie **[generatecustomqr.com/de/qr-code-scannen](/de/qr-code-scannen/)**.
3. Drücken Sie `Strg + V`. Das Bild wird sofort aus Ihrer Zwischenablage eingefügt und decodiert.

---

## 4 Häufige Gründe für Scanfehler bei Screenshots

Scanfehler bei Screenshots entstehen meist durch vier messbare Bilddefekte: Polaritätsinversion im Dunkelmodus, abgeschnittene [Denso Wave Ruhezonen](https://www.qrcode.com/en/about/standards.html), starke JPEG-Komprimierung in Messengern oder Rastergrößen unter 150 × 150 Pixeln. Ein weißer Rand von 20 Pixeln sowie Zoomen über 300 Pixel lösen fast alle Erkennungsprobleme zuverlässig.

Wenn Ihr Screenshot nicht korrekt gelesen werden kann, prüfen Sie diese vier häufigen technischen Ursachen:

> **Denso Wave Ruhezonen-Regel:** Nach den [Denso Wave QR-Code-Standards](https://www.qrcode.com/en/about/standards.html) benötigt jedes Symbol einen freien Rand von mindestens vier Modulbreiten an allen vier Seiten, damit Decoder Suchmuster sauber vom Hintergrund abgrenzen können.

### 1. Invertierte Farben im Dunkelmodus
- QR-Scanner erwarten **dunkle Punkte auf hellem Hintergrund**. Wenn ein mobiler Dunkelmodus das Bild in weiße Module auf tiefschwarzem Hintergrund invertiert hat, scheitern Standardkamera-Algorithmen.
- *Lösung*: Verwenden Sie einen Scanner mit automatischer Invertierungserkennung (wie den KI-gestützten Deep-Scan-Modus von GenerateCustomQR).

### 2. Ruhezone abgeschnitten
- Jeder QR-Code benötigt einen klaren Freiraum um seine vier Außenkanten (die sogenannte **Ruhezone** bzw. Quiet Zone). Wenn Ihr Screenshot direkt an den Eckmarkierungen (Suchmustern) abschneidet, können Scanner die Matrixausrichtung nicht mehr erkennen.
- *Lösung*: Erstellen Sie einen großzügigeren Screenshot, der mindestens 20–30 Pixel weißen Rand um das gesamte QR-Quadrat enthält.

### 3. Komprimierungsunschärfe in Messaging-Apps
- Wenn Bekannte Ihnen einen Screenshot über WhatsApp, Telegram oder Messenger senden, komprimiert die App das JPEG-Bild stark, was die scharfen Ecken einzelner quadratischer Module verwischt.
- *Lösung*: Bitten Sie den Absender, das Bild als **"Dokument / Unkomprimierte Datei"** zu senden, oder zoomen Sie vor dem Erstellen des Screenshots auf dem Bildschirm heran.

### 4. Zu geringe Auflösung (< 150x150 px)
- Wenn der QR-Code auf einem 4K-Monitor-Screenshot winzig klein erscheint, sind die einzelnen Module oft nur 1–2 Pixel breit.
- *Lösung*: Zoomen Sie im Webbrowser oder PDF-Betrachter (`Strg + Plus` oder Zoom-Geste) heran, bis der QR-Code mindestens 300 Pixel breit ist, bevor Sie den Screenshot aufnehmen.

---

## Screenshot-Scan Best Practices: Do's & Don'ts

Zuverlässiges Scannen von Bildschirmfotos erfordert scharfe Kanten im Format [W3C PNG](https://www.w3.org/TR/png-3/), mindestens 20 Pixel weiße Ruhezone rund um den Code sowie die Vermeidung invertierter Dunkelmodus-Farben unterhalb des [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) Kontrastwerts von 4,5:1. Aufnahmen ab 300 × 300 Pixel verhindern Unschärfe.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Screenshot Best Practices (Do)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Mindestens 20 px Ruhezone (weißer Rand) um den Code belassen
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Vor dem Screenshot heranzoomen für mindestens 300 × 300 px Auflösung
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Web-Scanner mit direktem Strg+V Einfügen aus der Zwischenablage nutzen
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Häufige Fehler (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Kein bündiges Abschneiden an den Eck-Positionsmarkierungen
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Keine komprimierten JPEG-Screenshots aus Chat-Gruppen verwenden
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Keine invertierten weißen Punkte auf dunklem Grund ohne KI-Tools
      </li>
    </ul>
  </div>
</div>

---

## Gestochen scharfe Vektor-QR-Codes erstellen

Möchten Sie einen dekodierten Link als sauberen, hochauflösenden QR-Code neu generieren? Nutzen Sie unseren **[Kostenlosen QR-Code-Generator](/de/)**, um in Sekunden druckfertige Vektordateien in [W3C SVG 2](https://www.w3.org/TR/SVG2/) oder [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) zu erstellen. Hinweise zur iOS-Erkennung finden Sie in der **[offiziellen Apple-Anleitung](https://support.apple.com/en-us/102680)**; achten Sie bei Dark-Mode-Screenshots zudem auf **[W3C WCAG 2.2 AA Kontraste](https://www.w3.org/TR/WCAG22/#contrast-minimum)**.

