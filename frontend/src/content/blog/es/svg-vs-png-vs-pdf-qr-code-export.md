---
title: "SVG vs PNG vs PDF para Códigos QR — Guía Completa de Exportación (2026)"
description: "Aprende cuándo exportar códigos QR en SVG, PNG o PDF. Comprende la escalabilidad vectorial, los 300 DPI de imprenta y cómo evitar impresiones borrosas."
pubDate: 2026-08-25
updatedDate: 2026-12-08
heroImage: "/blog/heroes/svg-vs-png-vs-pdf-qr-code-export.webp"
heroImageAlt: "Diagrama comparativo de exportación QR en formatos vectoriales SVG, mapa de bits PNG y documento PDF de impresión a 300 DPI"
author: "Equipo GenerateCustomQR"
keywords: "svg vs png codigo qr, formatos de exportacion qr, descargar qr vector, qr pdf imprimir, qr alta resolucion"
category: "comparisons"
readingTime: 6
featured: false
faqs:
  - q: "¿Cuál es el mejor formato para imprimir un código QR?"
    a: "Los formatos vectoriales como SVG y PDF son los mejores para imprimir. A diferencia de las imágenes rasterizadas en PNG o JPG, los vectores no pierden resolución al ampliarse y garantizan una nitidez perfecta a más de 300 DPI."
  - q: "¿Cuándo debo utilizar el formato PNG?"
    a: "El PNG es ideal para pantallas digitales, páginas web, firmas de correo electrónico y redes sociales, donde se requiere un tamaño de archivo reducido y dimensiones fijas."
  - q: "¿SVG es compatible con programas de diseño como Illustrator o Figma?"
    a: "Sí. El estándar SVG es compatible de forma nativa con Adobe Illustrator, Photoshop, InDesign, Canva y Figma, permitiendo editar trazados e integrarlos en cualquier maquetación."
howToSteps:
  - name: "Identifica el soporte de destino"
    text: "Define si el código QR se imprimirá físicamente (tarjetas, packaging, vallas) o se mostrará en pantallas digitales."
  - name: "Elige SVG o PDF para imprenta"
    text: "Exporta en SVG o PDF para mantener bordes nítidos y compatibilidad con perfiles de preimpresión."
  - name: "Elige PNG de alta resolución para web"
    text: "Exporta en PNG con fondo transparente para presentaciones y páginas web."
---

Elegir el formato de exportación incorrecto puede arruinar una tirada completa de impresión. Si envías una imagen rasterizada de baja resolución (como un JPG o PNG a 72 DPI) a una imprenta comercial, los bordes de los módulos saldrán pixelados y los móviles no podrán leer el código.

En esta guía comparamos **SVG, PNG y PDF** para que elijas siempre el formato idóneo para tus proyectos digitales o impresos.

---

## Comparativa Rápida: SVG vs PNG vs PDF

Los formatos de exportación QR difieren en escalado matemático, resolución de imprenta y renderizado web según la norma [ISO/IEC 18004](https://www.iso.org/standard/83389.html). Formatos vectoriales como [W3C SVG 2](https://www.w3.org/TR/SVG2/) y [PDF ISO 32000-2](https://www.iso.org/standard/75839.html) mantienen bordes nítidos de 300+ DPI a cualquier tamaño, mientras que los mapas de bits [W3C PNG](https://www.w3.org/TR/png-3/) sirven para pantallas fijas.

| Característica | SVG (Vector) | PNG (Píxeles) | PDF (Vector) |
| :--- | :--- | :--- | :--- |
| **Tipo de Gráfico** | Vector Matemático | Mapa de Bits | Documento Vectorial |
| **Escalabilidad** | Infinita (Sin pérdida) | Se pixela al ampliar | Infinita (Sin pérdida) |
| **Uso Principal** | Diseño Gráfico, Packaging | Web, Emails, Redes Sociales | Imprenta Profesional |
| **Transparencia** | Sí | Sí | Sí |
| **Calidad de Impresión** | Óptima (300+ DPI) | Limitada por píxeles | Óptima (300+ DPI) |

> «La norma ISO/IEC 18004 exige una zona de silencio de al menos cuatro módulos de ancho rodeando los cuatro lados del código QR para evitar interferencias de lectura.» — [Estándares QR de Denso Wave](https://www.qrcode.com/en/about/standards.html)

---

## 1. SVG (Scalable Vector Graphics) — La Elección del Diseñador

Los archivos [W3C SVG 2](https://www.w3.org/TR/SVG2/) definen los módulos del código QR mediante coordenadas vectoriales XML matemáticas en lugar de píxeles fijos. Los diseñadores amplían trazados SVG desde etiquetas de 10 mm hasta vallas de 10 metros sin pixelación, manteniendo archivos ligeros por debajo de 10 KB para carga instantánea.

<div class="blog-flow-grid">
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Escalabilidad Infinita</p>
    </div>
    <p class="blog-flow-desc">Amplía desde un reloj de 1 cm hasta una valla publicitaria gigante sin perder nitidez.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Edición Profesional</p>
    </div>
    <p class="blog-flow-desc">Abre e integra los trazados directamente en Illustrator, InDesign, Canva y Figma.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Peso Mínimo</p>
    </div>
    <p class="blog-flow-desc">Archivos ultra ligeros (menos de 10 KB) para cargas instantáneas en cualquier entorno.</p>
  </div>
</div>

> «SVG define gráficos vectoriales en XML para que formas, trazados y contornos escalen limpiamente en cualquier resolución sin pérdida por muestreo.» — [Especificación W3C SVG 2](https://www.w3.org/TR/SVG2/)

---

## 2. PNG (Portable Network Graphics) — El Estándar Digital y Web

El formato [W3C PNG](https://www.w3.org/TR/png-3/) almacena imágenes rasterizadas sin pérdidas como una matriz exacta de píxeles con soporte completo de transparencia alfa. Exportar códigos QR a 1024×1024 píxeles o superior garantiza nitidez absoluta en cabeceras web, presentaciones y correos electrónicos sin bordes borrosos.

- **Uso Recomendado:** Cabeceras web, diapositivas de presentaciones, firmas de correo electrónico y aplicaciones móviles.
- **Limitación:** No se puede ampliar más allá de sus dimensiones originales sin perder nitidez.

---

## 3. PDF (Portable Document Format) — El Estándar de Imprenta

El formato [PDF ISO 32000-2](https://www.iso.org/standard/75839.html) encapsula geometría vectorial limpia dentro de un documento cerrado listo para prensa. Imprentas comerciales y fabricantes de envases utilizan archivos PDF para preservar medidas exactas en milímetros, bordes nítidos y perfiles de color sin cambios accidentales de escala en preimpresión.

- **Uso Recomendado:** Envío directo de archivos a talleres de impresión, rotulistas y fabricantes de packaging.
- **Ventaja:** Fija las medidas exactas en milímetros o pulgadas, evitando desajustes accidentales de escala en la imprenta.

> «La norma ISO 32000-2 especifica el formato PDF para preservar la geometría exacta de página y la fidelidad visual independientemente del software o impresora.» — [Estándar ISO 32000-2](https://www.iso.org/standard/75839.html)

---

## 4. Vectores Puros frente a Contenedores de Alta Fidelidad a 300 DPI

El estilo visual de un código QR determina si el archivo exportado contiene trazados XML editables o gráficos incrustados a 300 DPI. Los códigos cuadrados estándar generan elementos `<path>` matemáticos puros, mientras que degradados, sombras y logotipos renderizan capas suavizadas a 300 DPI dentro de SVG y PDF según [Denso Wave](https://www.qrcode.com/en/about/standards.html).

- **Códigos QR Estándar (Vectores Puros `<path>`):** Al generar un código QR clásico monocromo con módulos cuadrados, la exportación SVG genera elementos XML `<path>` matemáticos puros. Estos se escalan de forma infinita a cualquier tamaño de valla publicitaria sin pixelación y permiten la edición directa de nodos en Illustrator o Figma.
- **Códigos QR Personalizados (Contenedores a 300 DPI de Alta Fidelidad):** Al activar personalizaciones visuales avanzadas (como puntos redondeados, marcos de ojos en forma de hoja, degradados de color, sombras suaves o logotipos en el centro), el motor gráfico genera ilustraciones suavizadas a **300 DPI de alta resolución** dentro de contenedores SVG (`<image>`) y PDF. Esto garantiza que las transiciones de color y los bordes orgánicos se impriman con máxima nitidez y mantengan una lectura óptica del 100% en todos los teléfonos móviles.

---

## Matriz de Decisión: ¿Qué Formato Debes Elegir?

Los equipos de producción eligen formatos QR equilibrando flujos de impresión física frente a canales digitales de píxeles fijos y el contraste 4.5:1 exigido por [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum). Usar SVG para maquetación vectorial, PDF para imprentas comerciales y PNG de 1024 px para pantallas evita reimpresiones costosas.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Elección Recomendada (Hacer)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Usa <strong>SVG</strong> al diseñar en Figma, Illustrator o Canva
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Usa <strong>PDF</strong> al enviar el diseño directamente a la imprenta
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Usa <strong>PNG</strong> (1024×1024px o superior) para web y presentaciones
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
        Nunca utilices imágenes JPG a 72 DPI para impresión física
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No amplíes imágenes PNG pequeñas en carteles de gran formato
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No recortes la zona de silencio (margen blanco de seguridad) al exportar
      </li>
    </ul>
  </div>
</div>

---

## Descarga tu Código QR Vectorial Gratis

GenerateCustomQR exporta códigos QR listos para imprimir en SVG, PDF y PNG con zona de silencio obligatoria de 4 módulos según [ISO/IEC 18004](https://www.qrcode.com/en/about/standards.html) y contraste 4.5:1 de [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum). Utiliza el [generador de códigos QR gratis](/es/free-qr-code-generator/) en **[GenerateCustomQR](/es/)** y revisa nuestra [guía de diseño para imprenta](/es/blog/qr-code-design-best-practices-for-print/) y [guía de tamaños QR](/es/blog/qr-code-size-guide/).
