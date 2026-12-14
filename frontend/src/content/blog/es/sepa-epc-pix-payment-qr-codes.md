---
title: "SEPA EPC GiroCode y Pix BR Code: Guía Técnica de QR de Pagos"
seoTitle: "SEPA EPC GiroCode y Pix BR Code (Guía QR)"
description: "Análisis técnico de los estándares estáticos de pago QR SEPA EPC BCD v002 (IBAN Mod-97) en Europa y Pix BR Code (EMVCo CRC-16) en Brasil."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/sepa-epc-pix-payment-qr-codes.webp"
heroImageAlt: "Comparativa técnica entre códigos QR de pago SEPA EPC BCD v002 europeo y Pix BR Code EMVCo brasileño"
author: "Equipo GenerateCustomQR"
keywords: "codigo qr sepa epc, generador girocode iban, codigo qr pix br code, epc069-12, emvco pix crc16, validacion mod-97 iban"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "Estándares técnicos SEPA EPC GiroCode y Pix BR Code"
readingTime: 8
featured: false
faqs:
  - q: "¿Cuál es el límite de bytes de un código SEPA EPC GiroCode?"
    a: "Según la norma EPC069-12 del Consejo Europeo de Pagos, la carga BCD v002 no puede superar los 331 bytes UTF-8 y debe codificarse con Nivel de Corrección M en una versión QR igual o inferior a 13."
  - q: "¿Por qué los QR estáticos Pix reutilizables deben omitir la etiqueta Tag 01?"
    a: "La etiqueta EMVCo Tag 01 con valor 12 identifica cobros dinámicos de un solo uso. Muchas apps bancarias brasileñas rechazan carteles estáticos si incluyen ese campo en vez de omitirlo."
  - q: "¿Los QR estáticos SEPA EPC o Pix cobran comisiones de intermediarios?"
    a: "No. Ambas especificaciones graban instrucciones bancarias estandarizadas directamente en la matriz ISO/IEC 18004 sin servidores acortadores ni pasarelas SaaS de terceros."
howToSteps:
  - name: "Elige SEPA EPC o Pix BR en QR Studio"
    text: "Abre la categoría Pagos en Contenido dentro de GenerateCustomQR y selecciona SEPA EPC para euros o Pix BR para reales."
  - name: "Valida dígitos de control y límites"
    text: "Introduce tu IBAN (comprobado automáticamente con ISO 13616 Mod-97) o tu clave Pix (CPF/CNPJ Mod-11, teléfono +55, correo o UUID)."
  - name: "Usa corrección de errores Nivel M o H"
    text: "Mantén Nivel M (15%) según EPC069-12 o sube a Nivel H (30%) si añades un logotipo corporativo."
  - name: "Exporta en SVG vectorial o PDF a 300 DPI"
    text: "Descarga archivos vectoriales nítidos para facturas impresas, mostradores y envases."
---

Los códigos QR estáticos de pago eliminan errores manuales al teclear números IBAN o claves fiscales en facturas y puntos de venta. Conocer los requisitos binarios exactos evita rechazos silenciosos en aplicaciones bancarias.

Dos estándares lideran las transferencias bancarias estáticas: el **SEPA EPC GiroCode** en Europa y el **Pix BR Code** en Brasil.

## Especificación Europea SEPA EPC GiroCode (EPC069-12 v002)

Las apps bancarias europeas leen transferencias SEPA mediante la estructura posicional de 12 líneas **BCD v002** publicada en [EPC069-12 del Consejo Europeo de Pagos](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation). Cada símbolo válido verifica la cuenta mediante aritmética [ISO 13616 IBAN Mod-97](https://www.iso.org/standard/81090.html), conserva los saltos de línea vacíos intermedios y respeta el límite de 331 bytes UTF-8.

> **Límite de Versión EPC069-12:** Según la [guía técnica EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), la matriz debe caber como máximo en la Versión QR 13 usando Corrección de Errores Nivel M (15%) y codificación UTF-8 obligatoria (línea 3 = `1`).

| Línea | Campo EPC | Regla de Formato | Ejemplo |
| :--- | :--- | :--- | :--- |
| **1–4** | Cabecera | `BCD` / `002` / `1` (UTF-8) / `SCT` | `BCD\n002\n1\nSCT` |
| **5** | BIC | Opcional dentro del EEE (`8` u `11` caracteres; mantener línea vacía) | `CAIXESBBXXX` |
| **6–7** | Titular e IBAN | Máx. `70` caracteres + IBAN validado [ISO 13616](https://www.iso.org/standard/81090.html) | `ES9121000418450200051332` |
| **8–11** | EUR / Propósito / Ref | `EUR0.01..999999999.99`, ref RF O texto (`<=140`) | `EUR42.50` |

## Arquitectura Pix Static BR Code (BCB EMVCo MPM)

Los QR brasileños Pix codifican etiquetas Tipo-Longitud-Valor conformes al [estándar EMVCo Merchant-Presented](https://www.emvco.com/emv-technologies/qrcode/) y al [Manual BR Code del Banco Central de Brasil](https://www.bcb.gov.br/estabilidadefinanceira/pix). Los códigos estáticos reutilizables omiten la etiqueta Tag `01`, incluyen `br.gov.bcb.pix` en Tag `26`, validan CPF/CNPJ con Módulo 11 y cierran con suma **CRC-16/CCITT-FALSE** sobre `6304`.

> **Normalización ASCII BCB:** Conforme al [manual técnico Pix del Banco Central de Brasil](https://www.bcb.gov.br/estabilidadefinanceira/pix), el nombre comercial (`<=25`) y la ciudad (`<=15`) eliminan tildes hacia ASCII antes de medir longitudes TLV de dos dígitos, mientras las claves EVP usan UUID en minúsculas.

```text
000201 26300014br.gov.bcb.pix010812345678 52040000 5303986 5802BR 5910LOJA TESTE 6009SAO PAULO 62070503*** 6304XXXX
```

## Errores Técnicos Que Provocan Rechazo Bancario

Las entidades financieras validan reglas binarias estrictas definidas en [ISO/IEC 18004](https://www.iso.org/standard/83389.html) y en cámaras de compensación antes de mostrar la confirmación de pago. Usar enteros estándar con desbordamiento al calcular Mod-97, omitir líneas vacías intermedias, medir diéresis alemanas como 1 byte o enviar `010212` provoca error de lectura.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">IBAN Mod-97 BigInt</p>
    </div>
    <p class="blog-flow-desc">Valida códigos IBAN de hasta 34 caracteres sin desbordar enteros de 53 bits.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Claves Mod-11</p>
    </div>
    <p class="blog-flow-desc">Bloquea dígitos erróneos en CPF o CNPJ antes de imprimir carteles comerciales.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Checksum CRC-16</p>
    </div>
    <p class="blog-flow-desc">Calcula el polinomio <code>0x1021</code> sobre bytes UTF-8 incluyendo el sufijo <code>6304</code>.</p>
  </div>
</div>

## Generación y Verificación Local de Pagos SEPA y Pix

Los equipos administrativos pueden generar y comprobar estos códigos en el [Estudio QR de GenerateCustomQR](/es/free-qr-code-generator/) y decodificar el archivo exportado mediante [el escáner QR en navegador](/es/escanear-codigo-qr/). Respetar el [contraste WCAG 2.2 AA de 4.5:1](https://www.w3.org/TR/WCAG22/#contrast-minimum) y las [zonas tranquilas Denso Wave](https://www.qrcode.com/en/about/standards.html) asegura lectura instantánea en papel mate.

> **Prueba Cruzada Bancaria:** Escanea siempre tus facturas PDF exportadas con al menos dos aplicaciones bancarias y con [el escáner web local](/es/escanear-codigo-qr/) antes de enviar diseños a imprenta masiva.
