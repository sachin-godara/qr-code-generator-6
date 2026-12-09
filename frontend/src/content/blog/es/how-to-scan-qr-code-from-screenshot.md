---
title: "Cómo Escanear un Código QR de una Captura de Pantalla (Móvil, PC y Mac)"
description: "Guía paso a paso para decodificar códigos QR desde capturas de pantalla o imágenes guardadas en tu teléfono o PC sin necesitar una segunda cámara."
pubDate: 2026-08-28
updatedDate: 2026-12-08
author: "Equipo GenerateCustomQR"
keywords: "como escanear un código qr desde mi celular, escanear codigo qr desde imagen, leer código qr online, lector de qr online, escanear qr desde captura, lector qr online sin descargar, escanear qr en el mismo movil"
category: "guides"
heroImage: "/blog/heroes/how-to-scan-qr-code-from-screenshot.webp"
heroImageAlt: "Decodificación de un código QR desde una captura de pantalla en móvil y ordenador sin segunda cámara"
readingTime: 6
featured: true
faqs:
  - q: "¿Cómo escaneo un código QR que ya está en la pantalla de mi teléfono?"
    a: "Toma una captura de pantalla del código QR. En iPhone, abre la app Fotos y toca el icono de Texto en Vivo / QR en la esquina inferior derecha. En Android, abre Google Fotos y pulsa 'Lens'. También puedes abrir el Escáner de GenerateCustomQR (generatecustomqr.com/es/escanear-codigo-qr) y subir la captura."
  - q: "¿Puedo escanear un código QR pegando con Ctrl+V en PC o Mac?"
    a: "¡Sí! Abre generatecustomqr.com/es/escanear-codigo-qr en cualquier navegador web y presiona Ctrl+V (Windows) o Cmd+V (Mac) con una imagen copiada en tu portapapeles. Nuestro motor en el navegador lo decodifica al instante."
  - q: "¿Por qué mi captura de pantalla de código QR no se puede leer?"
    a: "Las causas más comunes son: (1) Se recortó demasiado cerca, eliminando la zona de silencio blanca. (2) Compresión excesiva en apps de mensajería como WhatsApp. (3) El modo oscuro invirtió los colores a blanco sobre negro. (4) La resolución es inferior a 150x150 píxeles."
howToSteps:
  - name: "Toma la captura de pantalla"
    text: "Captura el código QR en tu teléfono (Botón de encendido + Bajar volumen en Android o Lateral + Subir volumen en iPhone) o en PC (Win + Shift + S o Cmd + Shift + 4)."
  - name: "Abre el Escáner Web de GenerateCustomQR"
    text: "Ve a generatecustomqr.com/es/escanear-codigo-qr en tu navegador y selecciona la pestaña 'Subir Imagen' o presiona Ctrl+V."
  - name: "Visualiza el contenido y ejecuta la acción"
    text: "El escáner decodifica la URL, WiFi, vCard o mensaje de WhatsApp al instante con botones de acción directa."
---

Todos nos hemos encontrado con este problema: alguien nos envía una invitación a un evento, un pago o un enlace en una imagen o PDF. Estás viendo el código QR en la pantalla de tu móvil, pero tu cámara está en la parte trasera del *mismo* teléfono.

¿Cómo puedes escanear un código QR si no puedes apuntarle con una cámara?

No necesitas un segundo dispositivo ni imprimirlo en papel. Aquí tienes la guía completa para escanear códigos QR desde capturas de pantalla en iPhone, Android, Windows y Mac.

---

## Método 1: El Escáner Web Universal (Rápido para Todos los Dispositivos)

Los decodificadores QR en navegador basados en la [API Barcode Detection de MDN](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) y WebAssembly extraen datos de archivos PNG, JPEG, WebP y SVG en milisegundos. Usar [GenerateCustomQR Escáner](/es/escanear-codigo-qr/) con pegado `Ctrl+V` mantiene las capturas sensibles localmente en iPhone, Android, Windows y macOS.

La forma más rápida y sin instalar nada es usar un decodificador web en el navegador como **[GenerateCustomQR Escáner](/es/escanear-codigo-qr/)**.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Tomar Captura</p>
    </div>
    <p class="blog-flow-desc">Guarda la captura en tu iPhone, Android, PC o Mac.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Pegar (Ctrl+V) / Subir</p>
    </div>
    <p class="blog-flow-desc">Arrastra la imagen o pégala directamente desde el portapapeles.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Acción Inmediata</p>
    </div>
    <p class="blog-flow-desc">1 clic para abrir la web, conectar a Wi-Fi o guardar contacto.</p>
  </div>
</div>

### Pasos:
1. Abre **[generatecustomqr.com/es/escanear-codigo-qr](/es/escanear-codigo-qr/)** en Safari, Chrome, Edge o Firefox.
2. Selecciona la pestaña **Subir Imagen**.
3. Elige una de estas opciones:
   - **Haz clic en "Buscar Archivos"** y selecciona tu imagen (`.png`, `.jpg`, `.webp`, `.svg`).
   - **Presiona Ctrl+V (Windows) o Cmd+V (Mac)** para pegar directamente desde tu portapapeles.
   - **Arrastra y suelta** la imagen en el visor.
4. El escáner decodifica la información en milisegundos, verifica la seguridad del enlace y te ofrece botones de 1 clic (Abrir Enlace, Conectar a WiFi, Guardar Contacto vCard o Chat de WhatsApp).

> [!TIP]
> **Privacidad Total**: GenerateCustomQR procesa las imágenes 100% en tu navegador mediante WebAssembly. Tus capturas nunca se suben ni guardan en ningún servidor.

---

## Método 2: Escanear Capturas en iPhone y iPad (iOS 15+)

Apple integra el reconocimiento óptico [Texto en Vivo (Live Text)](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios) directamente dentro de la aplicación Fotos nativa en iPhone XS y modelos posteriores. Según [Apple Support](https://support.apple.com/en-us/102680), abrir una captura guardada y pulsar el icono QR inferior derecho decodifica enlaces [ISO/IEC 18004](https://www.iso.org/standard/83389.html) sin aplicaciones externas.

Apple incluye **Texto en Vivo y Detección de QR** directamente en la aplicación Fotos.

> **Principio de Apple Live Text:** Según [Apple Support](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios), activar Texto en Vivo en *Ajustes → General → Idioma y región* permite a iOS reconocer códigos QR dentro de cualquier foto guardada directamente en el dispositivo.

### Pasos:
1. Toma una captura de pantalla del código QR (presiona **Botón Lateral + Subir Volumen** en iPhones modernos o **Botón Superior + Inicio** en modelos anteriores).
2. Abre la app **Fotos** y visualiza la captura.
3. Busca en la esquina inferior derecha el **icono de Texto en Vivo** (tres líneas dentro de un marco).
4. Toca directamente sobre el código QR en la imagen. Aparecerá un menú emergente con la URL y opciones (*Abrir en Safari*, *Añadir a lista de lectura*, *Copiar Enlace* o *Compartir*).

### ¿Qué hacer si no aparece el icono de QR en iPhone?
- Abre **Ajustes → General → Idioma y región** y comprueba que **Texto en Vivo** esté **ACTIVADO**.
- Si la captura tiene baja resolución, haz zoom pellizcando la pantalla sobre el código QR para que ocupe más espacio y vuelve a tocar el código.

---

## Método 3: Escanear Capturas en Android y Samsung

Los teléfonos Android decodifican capturas guardadas de forma nativa mediante Google Fotos Lens y Samsung Galería Bixby Vision en dispositivos Galaxy. Impulsados por [Google ML Kit](https://developers.google.com/ml-kit/vision/barcode-scanning) y [Google Camera](https://support.google.com/camerafromgoogle/answer/12033278), los analizadores locales identifican los patrones de búsqueda en la galería y muestran enlaces en un segundo.

En Android dispones de dos opciones principales: **Google Fotos (Google Lens)** y la **Galería Samsung con Bixby Vision**.

### Opción A: Con Google Fotos (Cualquier Android)
1. Toma la captura de pantalla (**Encendido + Bajar Volumen**).
2. Abre la app **Google Fotos** y selecciona la imagen.
3. Toca el botón **Lens** en la barra inferior.
4. Google Lens reconocerá el código QR automáticamente y te mostrará un botón para abrir el enlace.

### Opción B: Con la Galería de Samsung
1. Abre la app **Galería** en tu dispositivo Samsung Galaxy.
2. Abre la captura que contiene el código QR.
3. Toca el icono amarillo de **"T" (Texto/QR)** o el icono de **Bixby Vision**.
4. Pulsa en el enlace web resaltado para abrirlo en el navegador.

---

## Método 4: Escanear Capturas en Windows y Mac

Los ordenadores con Windows 11, Windows 10 o macOS Sonoma decodifican códigos QR en correos, documentos PDF y chats usando atajos nativos de recorte. Copiar un área con `Win+Shift+S` o `Cmd+Shift+4` en un lector web con [MDN Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) resuelve cargas [ISO/IEC 18004](https://www.iso.org/standard/83389.html) al instante.

Si estás trabajando en un ordenador portátil o de sobremesa y ves un código QR en un correo electrónico, documento PDF o chat:

| Sistema Operativo | Atajo de Captura | Método Más Rápido |
| :--- | :--- | :--- |
| **Windows 11 / 10** | `Win + Shift + S` (Recortes) | Pegar en [Escáner Web](/es/escanear-codigo-qr/) (`Ctrl+V`) |
| **macOS (Sonoma / Sequoia)** | `Cmd + Shift + 4` | Abrir en Vista Previa (Texto en Vivo) o pegar en [Escáner Web](/es/escanear-codigo-qr/) |
| **Google Chrome (Cualquier SO)** | Clic derecho en imagen | Clic derecho → *"Buscar imagen con Google"* |

### En Windows (Herramienta Recortes + Escáner Web):
1. Presiona `Win + Shift + S` y traza un rectángulo alrededor del código QR en tu pantalla.
2. Abre **[generatecustomqr.com/es/escanear-codigo-qr](/es/escanear-codigo-qr/)**.
3. Pulsa `Ctrl + V`. La imagen se pegará directamente desde tu portapapeles y se descifrará al instante.

---

## 4 Razones por las que una Captura Puede Fallar

Los fallos de decodificación en capturas suelen deberse a cuatro defectos técnicos medibles: inversión de color en modo oscuro, recorte de la [zona de silencio Denso Wave](https://www.qrcode.com/en/about/standards.html), compresión JPEG agresiva en chats o resolución inferior a 150 × 150 píxeles. Conservar 20 px de margen blanco resuelve la mayoría.

Si tu captura no se lee correctamente, revisa estas cuatro causas técnicas habituales:

> **Regla de Zona de Silencio Denso Wave:** Según los [Estándares QR de Denso Wave](https://www.qrcode.com/en/about/standards.html), todo símbolo requiere un margen despejado equivalente a cuatro módulos de ancho en sus cuatro lados para aislar los patrones de esquina frente a elementos de interfaz.

### 1. Colores Invertidos por el Modo Oscuro
- Los lectores QR esperan **módulos oscuros sobre fondo claro**. Si el modo oscuro de tu móvil invirtió la imagen a puntos blancos sobre fondo negro, los algoritmos de cámara estándar fallarán.
- *Solución*: Utiliza un escáner con detección de módulos invertidos (como el modo Deep Scan de GenerateCustomQR).

### 2. Recorte de la Zona de Silencio
- Todo código QR necesita un margen libre de elementos en sus cuatro bordes (la **Zona de Silencio** o Quiet Zone). Si recortas la captura justo en las esquinas de los ojos guía, el escáner no podrá orientar la matriz.
- *Solución*: Captura un marco más amplio que incluya al menos 20–30 píxeles de espacio en blanco alrededor de todo el cuadrado.

### 3. Compresión en Aplicaciones de Mensajería
- Cuando te envían una captura por WhatsApp, Telegram o Messenger, la aplicación recomprime la imagen JPEG, difuminando los bordes nítidos de los módulos individuales.
- *Solución*: Pide al remitente que envíe la imagen como **"Documento / Archivo sin comprimir"**, o amplía la pantalla original antes de hacer la captura.

### 4. Resolución Insuficiente (< 150x150 px)
- Si el código QR aparece diminuto en una captura de pantalla de monitor 4K, los módulos podrían medir apenas 1 o 2 píxeles de ancho.
- *Solución*: Haz zoom en el navegador o visor PDF (`Ctrl + Más` o pellizco en pantalla) hasta que el código mida al menos 300 píxeles de ancho antes de capturarlo.

---

## Consejos para Escaneo de Capturas: Qué Hacer y Qué Evitar

Reconocer capturas de forma fiable exige conservar la nitidez de bordes [W3C PNG](https://www.w3.org/TR/png-3/), mantener al menos 20 píxeles de margen blanco y evitar inversiones oscuras por debajo del umbral de contraste 4.5:1 de [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum). Capturar imágenes de 300 × 300 px o superiores evita borrosidad por compresión.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Buenas Prácticas (Hacer)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Deja al menos 20 px de zona de silencio (margen blanco) alrededor del QR
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Haz zoom previo para capturar una resolución mínima de 300 × 300 px
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Utiliza el escáner web con pegado directo (Ctrl+V) sin instalar nada
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Errores a Evitar (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No recortes justo al borde de las esquinas detectoras
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No utilices capturas comprimidas reenviadas en grupos de chat
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No inviertas a puntos blancos sobre fondo oscuro sin escáner IA
      </li>
    </ul>
  </div>
</div>

---

## Crea Códigos QR Vectoriales en Alta Definición

¿Necesitas compartir una versión limpia del enlace? Utiliza nuestro **[Generador de Códigos QR](/es/)** para recrear un código vectorial en [W3C SVG 2](https://www.w3.org/TR/SVG2/) o [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) a 300 DPI en segundos. Consulta también la **[documentación oficial de Apple Live Text](https://support.apple.com/en-us/102680)** y verifica que las capturas en modo oscuro mantengan contraste **[W3C WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/#contrast-minimum)**.

