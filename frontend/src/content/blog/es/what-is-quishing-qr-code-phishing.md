---
title: "¿Qué es el Quishing? Cómo Reconocer y Protegerte del Phishing con Códigos QR (Guía 2026)"
seoTitle: "¿Qué es el Quishing? Guía de Protección y Defensa"
description: "Guía completa 2026 sobre Quishing (phishing con códigos QR). Descubre cómo los ciberdelincuentes eluden cortafuegos de correo y cómo blindar tu empresa."
pubDate: 2026-08-25
updatedDate: 2026-12-08
heroImage: "/blog/heroes/what-is-quishing-qr-code-phishing.webp"
heroImageAlt: "Diagrama de seguridad que ilustra la cadena de ataque de phishing por código QR quishing en cuatro fases y defensas empresariales"
author: "Equipo de Investigación de Seguridad GenerateCustomQR"
keywords: "que es el quishing, qr phishing, como evitar estafas con codigos qr, seguridad codigos qr, proteccion quishing empresas"
category: "industry"
readingTime: 10
featured: true
faqs:
  - q: "¿Qué es el quishing?"
    a: "El quishing (combinación de 'QR' y 'Phishing') es un ciberataque de ingeniería social donde los códigos de barras 2D sustituyen a los hipervínculos de texto para eludir las pasarelas de seguridad de correo (SEG) y robar credenciales corporativas."
  - q: "¿Por qué es más peligroso que el phishing tradicional?"
    a: "Porque fuerza al usuario a pasar de un ordenador corporativo protegido por antivirus y cortafuegos a un móvil personal sin supervisión. Además, las imágenes ópticas QR ocultan los enlaces a los filtros de correo que analizan solo texto plano."
  - q: "¿Un código QR puede piratear mi teléfono con solo escanearlo?"
    a: "El escaneo extrae el texto o la URL. No obstante, al abrir el enlace se pueden desencadenar vulnerabilidades en el navegador, descargar software espía o dirigir a portales clonados de inicio de sesión."
  - q: "¿Cómo saber si un código QR es malicioso antes de abrirlo?"
    a: "Inspecciona el soporte físico en busca de pegatinas superpuestas. Al reconocer el código, examina con atención el dominio mostrado en la cámara antes de pulsar."
  - q: "¿Cómo deben protegerse las empresas frente al quishing?"
    a: "Implementando seguridad de correo con visión artificial y OCR, exigiendo llaves físicas de seguridad FIDO2 (inmunes al robo de credenciales) e instalando filtros DNS en dispositivos móviles."
  - q: "¿Los códigos QR estáticos son más seguros que los dinámicos?"
    a: "Sí. Los códigos estáticos integran los datos directamente en la cuadrícula sin servidores intermedios. Los códigos dinámicos dependen de bases de datos de terceros que pueden ser hackeadas o manipuladas."
howToSteps:
  - name: "Inspecciona el soporte físico"
    text: "Comprueba si el código QR es una pegatina pegada encima del panel original en parquímetros o cartas de restaurantes."
  - name: "Examina la URL de destino"
    text: "No abras enlaces a ciegas. Comprueba que el dominio coincida exactamente con la entidad oficial y use HTTPS."
  - name: "Adopta llaves de seguridad FIDO2"
    text: "Utiliza llaves físicas como YubiKeys para que las contraseñas no puedan ser interceptadas en portales falsos."
  - name: "Escanea con herramientas privadas"
    text: "Usa un escáner privado con procesamiento local (como GenerateCustomQR Scanner con Modo Solo Local) para revisar el enlace antes de abrirlo."
---

Con la adopción masiva de los códigos QR en el comercio, la hostelería y los entornos corporativos, los ciberdelincuentes han transformado esta tecnología en una de las mayores ciberamenazas de la década: el **Quishing** (phishing mediante códigos QR).

A diferencia de los ataques de phishing tradicionales basados en enlaces de texto en el correo, el quishing oculta los destinos maliciosos dentro de imágenes de códigos de barras 2D. Este cambio elude los filtros de seguridad de correo convencionales y permite a los atacantes acceder a redes empresariales críticas.

---

## Por Qué el Quishing Evade las Defensas Tradicionales

El quishing (phishing mediante códigos QR) elude las defensas tradicionales codificando URI maliciosos [RFC 3986](https://datatracker.ietf.org/doc/html/rfc3986) dentro de imágenes ópticas en lugar de enlaces de texto plano inspeccionables. Según el [aviso PSA220118 del FBI IC3](https://www.ic3.gov/PSA/2022/PSA220118), el escaneo traslada a los empleados de ordenadores supervisados a teléfonos personales sin protección EDR.

Cuatro factores técnicos explican por qué el quishing supera con frecuencia a los filtros de correo convencionales:

| Factor de Riesgo | Phishing Clásico por Enlace | Ataque Quishing Óptico | Defensa Técnica |
| :--- | :--- | :--- | :--- |
| **Inspección del Correo** | Los filtros revisan URLs de texto y etiquetas HTML | El destino va oculto en imágenes PNG o documentos PDF | Análisis óptico y OCR en pasarelas de correo |
| **Dispositivo de Ejecución** | PC corporativo protegido por EDR y firewall | Teléfono personal del empleado sin gestión corporativa | Filtrado DNS móvil (MDM) y llaves FIDO2 |
| **Verificación Visual** | El usuario pasa el cursor para revisar el enlace | El ojo humano no puede leer una matriz QR a simple vista | Comprobar siempre el dominio completo tras escanear |
| **Persistencia Física** | Campañas digitales temporales | Pegatinas físicas falsas sobre parquímetros o carteles | Revisar físicamente la superficie buscando adhesivos superpuestos |

La clave psicológica del quishing es directa: el usuario confía en el formato visual del código QR y cambia de un equipo corporativo supervisado a su teléfono personal.

> «Los ciberdelincuentes manipulan códigos QR para redirigir a las víctimas hacia sitios maliciosos que roban credenciales y datos financieros; verifica siempre la vista previa de la URL antes de abrir cualquier enlace escaneado.» — [Aviso de Servicio Público PSA220118 del FBI IC3](https://www.ic3.gov/PSA/2022/PSA220118)

---

## Anatomía del Quishing: Cadena de Ataque en 4 Fases

Las campañas de quishing mediante intermediario ejecutan una cadena de cuatro fases que va desde el correo corporativo hasta el robo móvil de credenciales. Los atacantes combinan señuelos de [phishing definidos por el NIST](https://csrc.nist.gov/glossary/term/phishing) con portales clonados para interceptar cookies de sesión MFA activas tras escanear adjuntos fuera de la red.

<div class="blog-threat-container">
  <div class="blog-threat-header">
    <svg class="blog-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
    Cadena de Ataque del Quishing en 4 Fases
  </div>
  <div class="blog-threat-flow">
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 1: Envío</span>
      <p class="blog-threat-title">Adjunto de Imagen Óptico</p>
      <p class="blog-threat-desc">El atacante envía un PDF o imagen haciéndose pasar por RRHH o un aviso urgente de 'Reinicio de MFA en Microsoft 365'.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 2: Salto</span>
      <p class="blog-threat-title">Paso al Móvil</p>
      <p class="blog-threat-desc">El empleado escanea la pantalla con su móvil personal, saliendo de la VPN corporativa y del control del antivirus.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 3: Engaño</span>
      <p class="blog-threat-title">Portal Clonado Idéntico</p>
      <p class="blog-threat-desc">El navegador móvil carga una réplica exacta de Microsoft Entra ID, Okta o Google Workspace mediante proxys inversos.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 4: Brecha</span>
      <p class="blog-threat-title">Secuestro de Sesión</p>
      <p class="blog-threat-desc">El atacante captura usuario, contraseña y tokens de sesión MFA en tiempo real, accediendo a toda la red interna.</p>
    </div>
  </div>
</div>

---

## Por Qué Fallan los Cortafuegos y Pasarelas de Correo Clásicas (SEG)

Las pasarelas de seguridad de correo clásicas (SEG) analizan etiquetas HTML e hipervínculos ASCII, dejando sin analizar gráficos [ISO/IEC 18004](https://www.iso.org/standard/83389.html) incrustados por defecto. Como las cargas ópticas ocultan destinos en adjuntos PNG o PDF y usan redirecciones diferidas en la nube, las listas negras tradicionales omiten campañas activas de robo.

Las pasarelas de correo tradicionales (SEG) fueron diseñadas para analizar texto. Cuando un correo contiene un enlace estándar, el filtro comprueba el dominio en listas negras y lo analiza en entornos seguros.

El quishing desactiva este sistema de protección por completo:

1. **Cero Enlaces de Texto:** El cuerpo del mensaje solo contiene texto normal y una imagen. Para el filtro antispam, no hay ningún enlace que evaluar.
2. **Redirecciones Dinámicas Tardías:** Los atacantes alojan la página inicial en servicios de alta reputación (como SharePoint, Google Docs o AWS S3). Horas después de la entrega, redirigen el enlace al portal fraudulento.
3. **Evasión de Motores OCR:** Introducen degradados sutiles y ruido visual que confunden a los analizadores OCR de servidor pero que las cámaras de los móviles leen sin problema.

> «Los estafadores ocultan enlaces dañinos en códigos QR para robar información personal, disfrazando mensajes falsos como avisos urgentes de entrega o alertas de seguridad de cuenta.» — [Consejos al Consumidor de la FTC](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information)

---

## Los 4 Vectores Principales de Quishing en el Mundo Real

Los atacantes despliegan cuatro vectores principales de quishing en buzones corporativos, parquímetros municipales, locales de hostelería y redes inalámbricas públicas. Según documenta la [Comisión Federal de Comercio (FTC)](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information), las pegatinas de vinilo superpuestas y los avisos falsos de restablecimiento MFA engañan de forma constante a las víctimas.

### 1. Correos Falsos de Reinicio de Doble Factor (MFA)
El vector más habitual en empresas: notificaciones que exigen revalidar Microsoft Authenticator u Okta antes de 24 horas bajo amenaza de bloqueo de cuenta.

### 2. Pegatinas en Parquímetros y Cargadores de Vehículos Eléctricos
Delincuentes colocan pegatinas con códigos fraudulentos sobre los paneles de pago de parquímetros urbanos y puntos de recarga para desviar transferencias a cuentas criminales.

### 3. Manipulación de Cartas en Restaurantes y Bares
En locales concurridos, se sustituyen códigos de menú por adhesivos maliciosos que piden datos bancarios o descargar supuestas aplicaciones de fidelización infectadas.

### 4. Redes Wi-Fi Falsas con Código QR
En conferencias y hoteles, atacantes colocan códigos con el lema "Wi-Fi Gratis de Alta Velocidad" que conectan a puntos de acceso diseñados para interceptar todo el tráfico de datos.

---

## Escenarios Típicos y Mecánica de Ataque

Los incidentes operativos de quishing suelen desarrollarse mediante adjuntos PDF corporativos que simulan plazos urgentes de TI o sobre terminales de pago físicos sin vigilancia. Ambas mecánicas explotan la confianza del usuario en flujos visuales cotidianos y redirigen el navegador móvil hacia portales falsos antes de inspeccionar el dominio [RFC 3986](https://datatracker.ietf.org/doc/html/rfc3986).

### Escenario 1: Avisos Urgentes de MFA o Recursos Humanos en PDF
Los atacantes adjuntan un código QR dentro de documentos PDF falsos (como supuestas caducidades de MFA). Al escanear con el móvil, el enlace abre un proxy inverso (AiTM) que imita el portal SSO de la empresa y captura contraseña y token de sesión salvo que se exijan llaves físicas FIDO2/WebAuthn.

### Escenario 2: Pegatinas Superpuestas en Parquímetros y Terminales de Pago
En parquímetros o carteles de pago en vía pública, los estafadores pegan un código QR adhesivo encima del código legítimo del comercio. Quienes escanean son redirigidos a dominios engañosos (`.cc` o `.top`) donde se solicitan datos bancarios manualmente.

---

## Cómo Ocultan los Ciberdelincuentes sus Enlaces Maliciosos

Los ciberdelincuentes ocultan destinos QR maliciosos mediante dominios imitados, redirecciones abiertas en buscadores legítimos y cargas codificadas según la sintaxis [ZXing URI](https://github.com/zxing/zxing/wiki/Barcode-Contents). Reconocer estos patrones y revisar la vista previa nativa de la cámara en [iOS](https://support.apple.com/en-us/102680) y [Android](https://support.google.com/camerafromgoogle/answer/12033278) permite detectar enlaces engañosos antes de abrirlos.

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Dominio Engañoso (Typosquatting)</span>
  <span class="blog-endpoint-url">https://login.micros0ft-online-security.com/mfa/auth-session</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Redirección Abierta</span>
  <span class="blog-endpoint-url">https://www.google.com/url?q=https://portal-phishing-interno.ru</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Carga Data URI</span>
  <span class="blog-endpoint-url">data:text/html;base64,PHNjcmlwdD53aW5kb3cubG9jYXRpb249...</span>
</div>

> «El phishing es una técnica para intentar adquirir datos confidenciales, como números de cuentas bancarias, mediante una solicitud fraudulenta en un correo electrónico o en un sitio web.» — [Centro de Recursos de Seguridad Informática del NIST (CSRC)](https://csrc.nist.gov/glossary/term/phishing)

---

## Plan de Defensa Empresarial: 4 Niveles de Protección

Los equipos de seguridad empresarial frenan el phishing óptico combinando inspección de correo por visión artificial, llaves físicas FIDO2 vinculadas al dominio, filtrado DNS móvil y simulacros periódicos. Integrar análisis basado en [Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) y verificación zero-trust bloquea el secuestro de sesiones incluso tras escanear imágenes comprometidas.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Visión Artificial</p>
    </div>
    <p class="blog-flow-desc">Seguridad de correo con IA que extrae imágenes QR y analiza los enlaces de destino.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Llaves FIDO2</p>
    </div>
    <p class="blog-flow-desc">Llaves físicas YubiKey que vinculan el inicio de sesión al dominio real, impidiendo el robo de claves.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Filtros Móviles (MDM)</p>
    </div>
    <p class="blog-flow-desc">Sistemas de gestión móvil con filtrado DNS activo en dispositivos con acceso a la empresa.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">4</span>
      <p class="blog-flow-title font-bold">Simulacros Periódicos</p>
    </div>
    <p class="blog-flow-desc">Entrenamiento práctico a empleados con simulaciones periódicas de ataques de quishing.</p>
  </div>
</div>

---

## Lista de Comprobación para Usuarios y Empleados

La vigilancia individual evita la mayoría de manipulaciones físicas con pegatinas y fraudes por correo cuando se combina con la vista previa nativa en [Apple iPhone](https://support.apple.com/en-us/102680) y [Google Camera](https://support.google.com/camerafromgoogle/answer/12033278). Comprobar bordes adhesivos superpuestos y verificar exactamente el dominio raíz HTTPS protege cuentas bancarias, nóminas y accesos corporativos.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
      Hábitos de Seguridad Obligatorios (Hacer)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Comprueba siempre el dominio completo en la pantalla de la cámara antes de pulsar
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Toca físicamente los carteles en parquímetros para detectar bordes de pegatinas
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Entra directamente desde favoritos del navegador para banca y accesos de trabajo
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Examina los códigos con un escáner privado local antes de abrir enlaces
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16h.01"/><path d="M12 8v4"/><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/></svg>
      Errores Críticos (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Nunca introduzcas contraseñas de trabajo en páginas abiertas tras escanear un correo
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No apruebes solicitudes de autenticador que no hayas iniciado tú mismo
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No descargues aplicaciones de escaneo no oficiales repletas de anuncios
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        No utilices plataformas dinámicas de terceros vulnerables a secuestros
      </li>
    </ul>
  </div>
</div>

---

## Por Qué los Códigos QR Estáticos Directos son Más Seguros

Los intermediarios dinámicos canalizan cada escaneo a través de bases de datos externas de redirección que exponen carteles y envases impresos al secuestro de cuentas. La codificación estática según [Denso Wave](https://www.qrcode.com/en/about/standards.html) graba el destino inmutable directamente en la matriz geométrica, eliminando servidores proxy intermedios y registros de telemetría.

En **[GenerateCustomQR](/es/)**, los códigos estáticos codifican el enlace directamente en la matriz sin proxies de redirección en el escaneo (y la vista previa y exportación PNG se procesan localmente en tu navegador):

- **Destino Directo:** El contenido apunta sin rodeos a tu dominio oficial, sin intermediarios de rastreo.
- **Sin Telemetría de Escaneo:** No se registran marcas de tiempo, direcciones IP ni ubicaciones al escanear.
- **Inmune a Secuestros de Redirección:** Al quedar grabado de forma inmutable en la imagen, nadie puede alterar el destino de forma remota.

> «En iPhone y iPad, apuntar la aplicación Cámara integrada hacia un código QR muestra una notificación con el dominio decodificado antes de que Safari abra el destino.» — [Guía de Soporte de Apple para Códigos QR](https://support.apple.com/en-us/102680)

---

## Resumen y Recomendaciones Clave

La defensa eficaz contra el quishing combina verificación de dominios por parte del usuario, autenticación física FIDO2, códigos QR estáticos directos e inspección sin conexión antes de abrir URLs desconocidas. Seguir las recomendaciones del [FBI IC3](https://www.ic3.gov/PSA/2022/PSA220118) y la [FTC](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information) reduce la exposición de credenciales en buzones y puntos físicos.

Consulta también nuestra [comparativa entre QR estáticos y dinámicos](/es/blog/static-vs-dynamic-qr-codes/) y aplica estas cuatro medidas:

1. **Formación:** Entrena al personal para comprobar el dominio antes de iniciar sesión desde un QR recibido por correo.
2. **Autenticación FIDO2:** Protege los accesos clave con llaves físicas vinculadas al dominio real.
3. **Códigos Estáticos Directos:** Genera códigos permanentes en **[GenerateCustomQR](/es/)** sin depender de servidores intermediarios de redirección.
4. **Inspección Segura:** Utiliza nuestro **[Escáner de Códigos QR](/es/escanear-codigo-qr/)** (con opción *Solo Local*) para inspeccionar el destino antes de abrirlo.
