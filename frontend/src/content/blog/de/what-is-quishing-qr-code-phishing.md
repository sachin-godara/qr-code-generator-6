---
title: "Was ist Quishing? Schutz vor Phishing-Angriffen mit QR-Codes (Leitfaden 2026)"
seoTitle: "Was ist Quishing? Schutz vor Phishing mit QR-Codes"
description: "Umfassender Leitfaden 2026 zu Quishing (QR-Code-Phishing). Wie Angreifer E-Mail-Filter umgehen, MFA-Tokens stehlen und wie Sie Unternehmen absichern."
pubDate: 2026-08-25
author: "GenerateCustomQR Sicherheitsforschung"
keywords: "was ist quishing, qr code phishing, quishing schutz, qr code sicherheit, quishing unternehmen verhindern"
category: "industry"
readingTime: 10
featured: true
faqs:
  - q: "Was bedeutet Quishing?"
    a: "Quishing (ein Kunstwort aus 'QR-Code' und 'Phishing') bezeichnet einen Cyberangriff, bei dem Angreifer QR-Codes anstelle von Text-Links nutzen, um Secure Email Gateways (SEGs) zu umgehen und Zugangsdaten zu erbeuten."
  - q: "Warum ist Quishing gefährlicher als klassisches E-Mail-Phishing?"
    a: "Weil der Nutzer vom geschützten Firmencomputer auf das ungeschützte private Smartphone wechselt. Zudem können klassische E-Mail-Sicherheitsfilter optische Bildmuster schwerer automatisiert analysieren."
  - q: "Kann ein QR-Code mein Telefon allein durch das Scannen hacken?"
    a: "Der Scan liest Text oder URLs aus. Das Öffnen des Links kann jedoch Browser-Sicherheitslücken ausnutzen oder auf gefälschte Login-Seiten führen."
  - q: "Wie erkenne ich gefährliche QR-Codes vor dem Öffnen?"
    a: "Prüfen Sie physische Schilder auf Aufkleber. Kontrollieren Sie in der Kamera-Vorschau die Ziel-URL auf verdächtige Schreibweisen oder Domain-Endungen."
  - q: "Wie sollten Unternehmen sich vor Quishing schützen?"
    a: "Durch KI-gestützte E-Mail-Sicherheit mit OCR-Analyse, verbindliche FIDO2-Sicherheitsschlüssel (YubiKeys) und DNS-Filter auf Mobilgeräten."
  - q: "Sind statische QR-Codes sicherer als dynamische?"
    a: "Ja. Statische QR-Codes speichern den Link direkt im Bildmuster ohne Server-Zwischenstationen. Dynamische Codes laufen über externe Server, die manipuliert werden können."
howToSteps:
  - name: "Physischen QR-Code prüfen"
    text: "Prüfen Sie, ob der QR-Code an Parkscheinautomaten oder Plakaten als Aufkleber überklebt wurde."
  - name: "Ziel-URL in der Kamera kontrollieren"
    text: "Tippen Sie nicht blind auf Vorschläge, sondern kontrollieren Sie den echten Domainnamen und HTTPS."
  - name: "FIDO2-Hardware-Schlüssel nutzen"
    text: "Nutzen Sie YubiKeys, um Logins kryptografisch an die echte Domain zu binden."
  - name: "Mit privatem Scanner prüfen"
    text: "Nutzen Sie den GenerateCustomQR Scanner, um Inhalte ohne Scriptausführung gefahrlos zu analysieren."
---

Mit der weltweiten Verbreitung von QR-Codes im Alltag nutzen Cyberkriminelle ein neues Einfallstor: **Quishing** (QR-Code-Phishing).

Im Gegensatz zu klassischen Phishing-Mails mit Text-Links bettet Quishing schädliche URLs in 2D-Barcodes ein. Dies umgeht herkömmliche E-Mail-Sicherheitsfilter und ermöglicht Angreifern den Zugriff auf sensible Unternehmensnetzwerke.

---

## Warum Quishing klassische Schutzmechanismen umgeht

Vier technische Faktoren erklären, warum QR-Phishing häufig klassische E-Mail-Filter aushebelt:

| Risikofaktor | Klassisches Link-Phishing | Optischer Quishing-Angriff | Schutzmaßnahme |
|---|---|---|---|
| **E-Mail-Inspektion** | Gateways prüfen ASCII-URLs und Hyperlinks | Ziel-URL steckt in PNG- oder PDF-Grafiken | Optische QR-Erkennung (OCR) in Mail-Gateways |
| **Endgerät** | Firmen-PC mit EDR und Webfilter | Privates Smartphone ohne Unternehmensverwaltung | MDM mit DNS-Filter und FIDO2-Hardware-Keys |
| **Sichtprüfung** | Domain-Vorschau beim Hover über Links | Menschliches Auge kann QR-Matrix nicht direkt lesen | Domain in der Kamera-Vorschau genau prüfen |
| **Physische Manipulation** | Temporäre digitale Kampagnen | Gefälschte Aufkleber auf Automaten & Schildern | Vor dem Scan prüfen, ob ein Aufkleber überklebt wurde |

Die psychologische Wirksamkeit von Quishing liegt im Wechsel von einem überwachten Arbeitsplatzrechner auf ein privates Smartphone.

---

## Die Quishing-Angriffskette in 4 Stufen

Quishing nutzt den Wechsel vom geschützten Firmencomputer auf das ungesicherte Privathandy aus:

<div class="blog-threat-container">
  <div class="blog-threat-header">
    <svg class="blog-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
    Die 4-stufige Quishing-Angriffskette
  </div>
  <div class="blog-threat-flow">
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Stufe 1: Zustellung</span>
      <p class="blog-threat-title">Optischer Bild-Anhang</p>
      <p class="blog-threat-desc">Gefälschte Support-Mail als PDF oder Bild mit Aufforderung zur 'MFA-Aktualisierung in Microsoft 365'.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Stufe 2: Gerätewechsel</span>
      <p class="blog-threat-title">Scan mit Smartphone</p>
      <p class="blog-threat-desc">Mitarbeiter scannt mit eigenem Smartphone außerhalb des Firmen-VPNs und EDR-Schutzes.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Stufe 3: Täuschung</span>
      <p class="blog-threat-title">Geklonte Login-Seite</p>
      <p class="blog-threat-desc">Täuschend echte Anmeldeseite für Microsoft Entra ID, Okta oder Google Workspace.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Stufe 4: Zugriff</span>
      <p class="blog-threat-title">Session-Hijacking</p>
      <p class="blog-threat-desc">Angreifer erbeutet Zugangsdaten und aktive MFA-Sitzungstoken in Echtzeit für vollen Zugriff.</p>
    </div>
  </div>
</div>

---

## Warum klassische Firewalls & E-Mail-Gateways (SEGs) versagen

Klassische E-Mail-Gateways analysieren Textinhalte. Bei Hyperlinks prüfen sie Domains gegen Reputationslisten.

Quishing umgeht diese Schutzmechanismen vollständig:

1. **Keine Text-Links:** Im Mailtext existieren keine anklickbaren Links, die der Filter untersuchen könnte.
2. **Dynamische Weiterleitungen:** Die Zielseite liegt zunächst auf seriösen Plattformen wie SharePoint oder Google Docs und wird erst später umgeleitet.
3. **Evasions-Muster:** Subtile Farbverläufe verwirren serverseitige OCR-Filter, werden von Smartphone-Kameras jedoch problemlos decodiert.

---

## Die 4 wichtigsten Quishing-Vektoren in der Praxis

### 1. Gefälschte MFA-Rücksetz-Mails in Unternehmen
Mails, die vorgeben, von der IT-Abteilung zu stammen, und unter Androhung einer Kontosperrung zum Bestätigen von Sicherheitszertifikaten auffordern.

### 2. Überklebte QR-Codes an Parkscheinautomaten & Ladesäulen
Kriminelle drucken eigene Aufkleber und überkleben offizielle Bezahl-Codes im öffentlichen Raum, um Zahlungen abzufangen.

### 3. Manipulierte Speisekarten in Restaurants
In Lokalen werden Menü-Codes überklebt, um Gäste zur Eingabe von Kreditkartendaten oder zum Download von Spyware zu verleiten.

### 4. Gefälschte WLAN-Zugangs-Codes
Auf Messen und in Hotels leiten betrügerische QR-Codes auf manipulierte Access Points um, die Datenverkehr mitschneiden.

---

## Typische Angriffsszenarien & technische Mechanik

### Szenario 1: Dringende MFA- oder Personalmitteilungen im PDF-Anhang
Angreifer versenden PDF-Dokumente mit personalisierten QR-Codes (z. B. angeblich abgelaufene MFA-Token). Nach dem Scan auf dem Handy leitet ein Reverse-Proxy (AiTM) das Firmen-Login-Portal nach, um Zugangsdaten und Session-Cookies abzugreifen — sofern keine FIDO2-/WebAuthn-Sicherheitsschlüssel vorgeschrieben sind.

### Szenario 2: Manipulierte Aufkleber auf Parkschein- und Ladeautomaten
Betrüger überkleben echte QR-Codes an Parkautomaten oder Ladesäulen mit manipulierten Aufklebern. Statt zur offiziellen Betreiberseite führt der Scan auf täuschend ähnliche `.cc`- oder `.top`-Zahlungsseiten.

---

## Verschleierungsmethoden bösartiger QR-Payloads

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Typosquatting</span>
  <span class="blog-endpoint-url">https://login.micros0ft-online-security.com/mfa/auth-session</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Open Redirect Missbrauch</span>
  <span class="blog-endpoint-url">https://www.google.com/url?q=https://phishing-portal-intern.ru</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Data-URI Payload</span>
  <span class="blog-endpoint-url">data:text/html;base64,PHNjcmlwdD53aW5kb3cubG9jYXRpb249...</span>
</div>

---

## Unternehmens-Sicherheitsplan: 4 Schutzebenen

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Computer Vision</p>
    </div>
    <p class="blog-flow-desc">KI-gestützte E-Mail-Filter, die QR-Codes extrahieren und Zielseiten in Sandboxes prüfen.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">FIDO2-Hardware</p>
    </div>
    <p class="blog-flow-desc">Physische YubiKeys binden Logins kryptografisch an die Domain und verhindern Passwortdiebstahl.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Mobilgeräte-Schutz</p>
    </div>
    <p class="blog-flow-desc">Mobile Device Management mit aktivem DNS-Schutz auf allen geschäftlich genutzten Smartphones.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">4</span>
      <p class="blog-flow-title font-bold">Schulungen</p>
    </div>
    <p class="blog-flow-desc">Regelmäßige Praxissimulationen von Quishing-Szenarien für alle Mitarbeiter.</p>
  </div>
</div>

---

## Sicherheits-Checkliste für Nutzer & Mitarbeiter

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
      Wichtige Verhaltensweisen (Do)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Prüfen Sie stets die vollständige Domain in der Handy-Kamera vor dem Öffnen
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Tasten Sie QR-Schilder im öffentlichen Raum auf überklebte Kanten ab
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Nutzen Sie Lesezeichen für Banking und interne Firmenportale
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Analysieren Sie unbekannte Codes mit einem privaten, serverlosen Scanner
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16h.01"/><path d="M12 8v4"/><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/></svg>
      Kritische Fehler (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Geben Sie niemals Passwörter auf Seiten ein, die Sie per E-Mail-QR geöffnet haben
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Bestätigen Sie keine Push-Benachrichtigungen, die Sie nicht selbst ausgelöst haben
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Installieren Sie keine Drittanbieter-Scanner-Apps mit Werbung
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Verlassen Sie sich nicht auf unsichere dynamische Weiterleitungsdienste
      </li>
    </ul>
  </div>
</div>

---

## Warum direkte statische QR-Codes ohne Weiterleitungs-Proxy sicherer sind

Viele Risiken entstehen über dynamische Weiterleitungsdienste von Drittanbietern: Wird ein zwischengeschalteter Proxy-Dienst kompromittiert, lassen sich gedruckte Codes nachträglich unbemerkt umleiten.

Bei **[GenerateCustomQR](/de/)** kodieren statische QR-Codes Ihr Ziel direkt in der Pixelmatrix ohne Weiterleitungs-Server beim Scannen (und Vorschau- sowie PNG-Erzeugung laufen lokal in Ihrem Browser):

- **Direktes Domain-Ziel:** Der Code verweist unmittelbar auf Ihre offizielle Adresse ohne Tracking-Umwege.
- **Keine Scan-Telemetrie:** Beim Scannen werden weder Zeitstempel noch IP-Adressen oder Standorte erfasst.
- **Immun gegen Proxy-Hijacking:** Unveränderliche statische Daten können nach dem Druck nicht über kompromittierte Drittkonten manipuliert werden.

---

## Fazit & Handlungsempfehlungen

1. **Sensibilisierung:** Schulen Sie Mitarbeiter auf Domain-Prüfung bei QR-Codes in E-Mails.
2. **FIDO2-Schutz:** Sichern Sie kritische Logins mit physischen WebAuthn-Sicherheitsschlüsseln.
3. **Direkte statische Codes:** Erstellen Sie manipulationssichere Codes auf **[GenerateCustomQR](/de/)** ohne Weiterleitungs-Server.
4. **Sichere Vorschau:** Nutzen Sie unseren **[QR-Code Scanner](/de/qr-code-scannen/)** (optional im *Nur-Lokal-Modus*), um Inhalte vor dem Öffnen zu prüfen.
