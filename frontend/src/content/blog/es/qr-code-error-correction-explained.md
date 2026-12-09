---
title: "Corrección de Errores en Códigos QR Explicada: Niveles L, M, Q y H"
description: "Domina la corrección de errores Reed-Solomon en códigos QR. Aprende qué nivel (7%, 15%, 25%, 30%) elegir para logotipos, vallas y escaneo infalible."
pubDate: 2026-08-10
updatedDate: 2026-12-08
author: "Equipo GenerateCustomQR"
keywords: "correccion de errores codigo qr, niveles de correccion qr l m q h, reed solomon qr, qr con logo correccion de errores, tamano maximo logo qr"
category: "design-tips"
heroImage: "/blog/heroes/qr-code-error-correction-explained.webp"
heroImageAlt: "Esquema técnico de los niveles de corrección de errores Reed-Solomon L, M, Q y H en códigos QR del 7% al 30%"
readingTime: 8
featured: false
faqs:
  - q: "¿Qué es la corrección de errores en un código QR?"
    a: "Es un algoritmo matemático (código Reed-Solomon) que añade redundancia a la matriz QR. Esto permite que los lectores reconstruyan el 100% de la URL o texto aunque el código esté rayado, manchado o cubierto por un logotipo central hasta en un 30%."
  - q: "¿Qué nivel de corrección debo usar para incluir un logo?"
    a: "Usa siempre el Nivel H (Alto - 30%) o Nivel Q (25%) cuando agregues un logotipo personalizado en el centro. El Nivel H tolera hasta un 30% de datos cubiertos manteniendo un escaneo instantáneo en cualquier smartphone."
  - q: "¿Una mayor corrección de errores hace que el código QR sea más denso?"
    a: "Sí. Mayor corrección requiere más módulos (puntos) para almacenar los bloques de paridad. Por ejemplo, una URL de 50 caracteres en Nivel L genera una cuadrícula de 25×25, mientras que en Nivel H genera 33×33 módulos."
howToSteps:
  - name: "Identifica el soporte y objetivo de tu código"
    text: "Determina si el código se mostrará en pantallas digitales (Nivel M), en papel limpio (Nivel M/Q) o si incluirá un logotipo central (Nivel H)."
  - name: "Configura la Corrección de Errores en GenerateCustomQR"
    text: "En GenerateCustomQR, la corrección de error se ajusta automáticamente a Nivel H (Alto) al subir un logotipo corporativo."
  - name: "Realiza pruebas con diferentes teléfonos"
    text: "Prueba el escaneo a diferentes distancias y condiciones de luz antes de imprimir grandes tiradas."
---

¿Te has preguntado alguna vez por qué un código QR con una mancha de café, una esquina rasgada o un logotipo de empresa en el centro sigue funcionando al instante?

El secreto es la **Corrección de Errores Reed-Solomon**, un algoritmo matemático desarrollado originalmente para comunicaciones espaciales y discos compactos (CDs).

En esta guía te explicamos cómo funciona la corrección de errores, la relación entre los **Niveles L, M, Q y H** y cuál elegir para tu proyecto.

## Los 4 Niveles de Corrección de Errores

Cuatro niveles discretos de redundancia Reed-Solomon —Nivel L (7%), Nivel M (15%), Nivel Q (25%) y Nivel H (30%)— están estandarizados por [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) y la [especificación oficial de Denso Wave](https://www.qrcode.com/en/about/error_correction.html) para reconstruir módulos dañados u ocultos. Elegir el nivel adecuado equilibra densidad matricial, desgaste físico y cobertura de logotipos.

| Nivel | Identificador | Capacidad de Recuperación | Densidad de Cuadrícula | Caso de Uso Recomendado |
| :---: | :---: | :---: | :---: | :--- |
| **L** | Low (Bajo) | **~7%** de datos | Mínima (puntos grandes) | Impresiones muy pequeñas, pantallas digitales, URLs simples sin logo |
| **M** | Medium (Medio) | **~15%** de datos | Estándar | **Estándar por defecto** para marketing general, folletos y enlaces web |
| **Q** | Quartile (Cuartil) | **~25%** de datos | Media-Alta | Embalajes industriales, señalización de alto tránsito, micro-logos |
| **H** | High (Alto) | **~30%** de datos | Máxima (densa) | **Obligatorio para Logos Centrales**, vallas, pegatinas de suelo |

## ¿Cómo Funciona Reed-Solomon por Dentro?

Los codificadores QR añaden palabras código de paridad polinomial Reed-Solomon en campos de Galois según los [estándares de Denso Wave](https://www.qrcode.com/en/about/standards.html), reservando el 30% de los bloques del Nivel H para redundancia. Cuando motores ópticos como [Google ML Kit Barcode Scanning](https://developers.google.com/ml-kit/vision/barcode-scanning) detectan módulos ausentes, ecuaciones algebraicas reconstruyen los bits perdidos sin errores.

<div class="blog-equation-card">
  <div class="blog-equation-segment data">
    <span class="segment-label">Datos Codificados</span>
    <span class="segment-val">70%</span>
  </div>
  <span class="blog-equation-op">+</span>
  <div class="blog-equation-segment parity">
    <span class="segment-label">Paridad Reed-Solomon</span>
    <span class="segment-val">30%</span>
  </div>
  <span class="blog-equation-op">=</span>
  <div class="blog-equation-segment total">
    <span class="segment-label">Matriz Completa</span>
    <span class="segment-val">Nivel H (100%)</span>
  </div>
</div>

Cuando la cámara escanea el código:
1. Localiza los **3 ojos de las esquinas** para corregir la perspectiva.
2. Lee los módulos binarios.
3. Si faltan datos porque están tapados por un logo o dañados por arañazos, las ecuaciones matemáticas reconstruyen los datos ausentes al 100% sin pérdida.

## Corrección de Errores vs. Densidad: El Compromiso Técnico

Una mayor paridad de corrección amplía las dimensiones de la matriz entre las 40 versiones definidas en la [tabla de versiones de Denso Wave](https://www.qrcode.com/en/about/version.html), pasando una URL de 45 caracteres de una rejilla 25 × 25 (Versión 2) en Nivel L a 33 × 33 (Versión 4) en Nivel H. Más densidad exige mayor tamaño impreso.

### Ejemplo: Codificación de una URL de 45 caracteres (`https://generatecustomqr.com/es/url-qr-code`)

- **Nivel L (7% Recuperación)**: Cuadrícula de **25 × 25 módulos** (Versión 2). Puntos anchos muy fáciles de leer a tamaños pequeños.
- **Nivel H (30% Recuperación)**: Cuadrícula de **33 × 33 módulos** (Versión 4). Mayor detalle que exige un tamaño físico de impresión ligeramente superior (mínimo 2,5 cm).

> [!IMPORTANT]
> **Regla de Diseño**: En tarjetas de visita sin logo, usa **Nivel M**. Si añades un logotipo, usa siempre **Nivel H** e imprime a un tamaño mínimo de **25 mm × 25 mm**.

## ¿Qué Nivel Deberías Elegir en la Práctica?

Cada entorno físico determina el nivel idóneo en comercio, hostelería y logística: el Nivel H soporta un 30% de abrasión química en mesas de restaurantes, el Nivel Q protege cajas de envío con 25% de recuperación y el Nivel M mantiene matrices ligeras para pantallas digitales y firmas de correo con contraste [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1.

> **Regla de Paridad Denso Wave:** Mantener los logotipos incrustados en un **22% o menos del área total de la matriz** bajo Nivel H (30% de recuperación) conserva margen Reed-Solomon esencial frente a ruido de cámara y ganancia de tinta.

| Caso de Uso Real | Peligro Potencial | Nivel Recomendado | Motivo |
| :--- | :--- | :---: | :--- |
| **Pegatinas en Mesas de Bar** | Derrames de líquidos, roces | **Nivel H** | Resiste el desgaste físico continuo de los clientes |
| **Lonas de Exterior** | Sol, lluvia, arrugas por viento | **Nivel Q o H** | Escanea incluso con sombras o dobleces |
| **Cajas y Embalajes** | Esquinas aplastadas, etiquetas | **Nivel Q** | Equilibra velocidad de lectura con tolerancia a daños |
| **Pantallas Digitales / Email** | Cero daño físico | **Nivel M** | Mantiene baja la densidad para pantallas Retina |
| **Códigos con Logotipo de Marca** | Obstrucción deliberada de datos | **Nivel H** | Asegura que la cámara lea los datos alrededor del logo |

## Cálculo de Logotipo: ¿Qué Tamaño Puede Tener?

Los logotipos centrales corporativos deben cubrir como máximo entre un **20% y un 25%** del área total bajo Nivel H (30% de recuperación máxima), conservando un margen de seguridad del 8% para desenfoque y reflejos en lentes como [Apple Camera](https://support.apple.com/en-us/102680). Un anillo protector blanco aísla la imagen de los patrones de sincronización.

### La Proporción Áurea para el Tamaño del Logotipo:
- **Área Máxima**: El logo no debe cubrir más del **20% al 25%** del área total del código QR.
- **Margen de Seguridad (5%)**: Aunque el Nivel H tolera hasta un 30%, mantener el logo bajo el 22% deja un margen vital para cámaras con poco enfoque o sombras.
- **Anillo de Protección (Padding)**: Añade siempre un marco blanco o del color de fondo alrededor del logotipo.

## Cómo Elegir el Nivel en GenerateCustomQR

Las plataformas de producción conforme a [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) automatizan la selección de redundancia y exportación vectorial en [W3C SVG 2](https://www.w3.org/TR/SVG2/) o [PDF ISO 32000-2](https://www.iso.org/standard/75839.html) a 300 DPI. En [GenerateCustomQR](/es/), los enlaces estándar activan Nivel M (15%) por defecto y suben automáticamente a Nivel H (30%) al incorporar un logotipo.

> **Principio Vectorial ISO/IEC 18004:** Los símbolos densos de Nivel H deben exportarse como **vectores SVG sin pérdidas o PDF a 300+ DPI** para que los módulos finos de las Versiones 4–10 nunca se difuminen ni se fusionen en imprenta.

En [GenerateCustomQR](/es/) no necesitas calcular fórmulas complejas:
1. Al crear un código estándar, el sistema selecciona automáticamente **Nivel M (15%)** para máxima velocidad.
2. En cuanto subes un logotipo o imagen corporativa, el motor activa automáticamente **Nivel H (30%)**.
3. Tienes control manual para ajustar entre L, M, Q y H en cualquier momento.

## Resumen

La corrección de errores Reed-Solomon bajo la norma [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) garantiza escaneos fiables en entornos exigentes: utiliza Nivel M (15%) en pantallas digitales limpias, Nivel Q (25%) en embalajes y Nivel H (30%) para logotipos corporativos centrales. Probar los cuatro niveles antes de imprimir evita costosas reimpresiones.

- Usa **Nivel M (15%)** para enlaces estándar y pantallas sin logotipo, aplicando las medidas recomendadas en nuestra [guía de tamaños QR](/es/blog/qr-code-size-guide/) y [guía de contraste](/es/blog/qr-code-color-guide/).
- Usa **Nivel H (30%)** siempre que crees un [código QR con logotipo](/es/qr-code-with-logo/) o imprimas en exteriores usando formato vectorial ([SVG vs PNG vs PDF](/es/blog/svg-vs-png-vs-pdf-qr-code-export/)).
- Genera y prueba los 4 niveles gratis en **[GenerateCustomQR](/es/)**.
