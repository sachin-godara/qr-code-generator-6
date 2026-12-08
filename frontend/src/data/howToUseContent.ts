import type { Locale } from '../i18n/config';
import type { AstroIconName } from '../lib/astroIcons';
import { STUDIO_METRICS } from './metrics';

export interface HowToUseStep {
  number: string;
  icon: AstroIconName;
  title: string;
  description: string;
  tags: string[];
  hint: string;
}

export interface HowToUseFeature {
  icon: AstroIconName;
  title: string;
  desc: string;
}

export interface HowToUseExportRow {
  format: string;
  icon: AstroIconName;
  resolution: string;
  useCase: string;
  pros: string;
  notFor: string;
}

export interface HowToUseLocaleContent {
  title: string;
  desc: string;
  keywords: string;
  heroBadge: string;
  heroHeading: string;
  heroDesc: string;
  startBtn: string;
  seeHowBtn: string;
  stats: Array<{ value: string; label: string }>;
  stepsBadge: string;
  stepsHeading: string;
  steps: HowToUseStep[];
  featuresBadge: string;
  featuresHeading: string;
  featuresSub: string;
  features: HowToUseFeature[];
  tipsBadge: string;
  tipsHeading: string;
  tipsSub: string;
  dosTitle: string;
  dontsTitle: string;
  doTips: string[];
  dontTips: string[];
  exportBadge: string;
  exportHeading: string;
  exportSub: string;
  exportTableCols: {
    format: string;
    res: string;
    bestFor: string;
    pros: string;
    limit: string;
  };
  exportsList: HowToUseExportRow[];
  shortcutsTitle: string;
  shortcutsSub: string;
  shortcutsNote: string;
  shortcuts: Array<{ keys: string[]; desc: string }>;
  faqBadge: string;
  faqHeading: string;
  faqSub: string;
  faqs: Array<{ q: string; a: string }>;
  ctaBadge: string;
  ctaHeading: string;
  ctaDesc: string;
  ctaStartBtn: string;
  ctaReadAgain: string;
}

const M = STUDIO_METRICS;

export const howToUseContent: Record<Locale, HowToUseLocaleContent> = {
  en: {
    title: 'How to Make a QR Code — Step-by-Step Guide',
    desc: `Learn how to make a custom QR code in 5 steps using ${M.dotCount} dot styles, ${M.textStyleCount} text frames, logos, and print-ready PNG, SVG, or PDF export.`,
    keywords: 'how to make a qr code, qr code guide, custom qr code tutorial, qr code print settings',
    heroBadge: 'User Guide',
    heroHeading: 'How to Create a Custom QR Code in 5 Steps',
    heroDesc:
      'Configure your payload, style modules and corner eyes, embed a center logo with safe dot clearance, and export print-ready files with no signup or watermarks.',
    startBtn: 'Open QR Generator',
    seeHowBtn: 'Read the 5 Steps',
    stats: [
      { value: String(M.dotCount), label: 'Dot Styles' },
      { value: String(M.textStyleCount), label: 'Text Frames' },
      { value: String(M.templateCount), label: 'Templates' },
      { value: '8K / SVG', label: 'Print & Vector' },
    ],
    stepsBadge: 'Workflow',
    stepsHeading: 'Five Steps to a Reliable QR Code',
    steps: [
      {
        number: '01',
        icon: 'type',
        title: 'Choose Your Content Type',
        description:
          'Select from 17 active content types including URL, Plain Text, WiFi credentials, vCard, Email, SMS, WhatsApp, Event (iCal), Phone, UPI, Crypto, Location, PayPal, App Store, Google Play, Socials, and Google Reviews.',
        tags: ['URL', 'WiFi', 'vCard', 'Email', 'SMS', 'Event'],
        hint: 'Keep URLs short and clean so the resulting QR grid stays less dense and scans faster.',
      },
      {
        number: '02',
        icon: 'swatch-book',
        title: 'Style Dots, Eyes & Colors',
        description: `Pick a preset from ${M.templateCount} templates or customize ${M.dotCount} dot styles, ${M.eyeFrameCount} eye frames, and ${M.eyeballCount} eyeball patterns. Apply solid fills or linear/radial gradients while keeping dark modules on a light background.`,
        tags: [`${M.dotCount} Dots`, `${M.eyeFrameCount} Eye Frames`, 'Gradients'],
        hint: 'Maintain at least a 4.5:1 contrast ratio between foreground modules and background.',
      },
      {
        number: '03',
        icon: 'image',
        title: 'Add a Center Logo',
        description: `Upload a custom PNG, JPG, WebP, or SVG logo or pick from ${M.logoCount} preset brand icons. Adjust badge shape and dot clearance, and keep Error Correction at Level H so up to 30% parity recovery protects scan reliability.`,
        tags: ['Custom Upload', `${M.logoCount} Presets`, 'Level H Recovery'],
        hint: 'Keep center logos within 20–25% of the QR area and retain light padding around dark logos.',
      },
      {
        number: '04',
        icon: 'frame',
        title: 'Apply Frames, Silhouettes & Effects',
        description: `Wrap the matrix in ${M.textStyleCount} CTA text frames, ${M.frameCount} border frames, or ${M.silhouetteCount} shape-morph silhouettes. Optionally enable shadows, halftone background art, or kinetic GIF motion.`,
        tags: [`${M.textStyleCount} Text Frames`, `${M.silhouetteCount} Silhouettes`, 'Halftone Art'],
        hint: 'Always preserve a quiet zone of at least 4 module widths around the matrix.',
      },
      {
        number: '05',
        icon: 'download',
        title: 'Export & Test Scan',
        description: `Download PNG up to ${M.maxPngPx}px, scalable vector SVG, 300 DPI print-ready PDF, or animated GIF (up to 1024px). Always test-scan on both iOS and Android cameras before committing to print.`,
        tags: ['PNG up to 8K', 'Vector SVG', '300 DPI PDF', 'Animated GIF'],
        hint: 'Use SVG or PDF for business cards, flyers, packaging, and signage.',
      },
    ],
    featuresBadge: 'Capabilities',
    featuresHeading: 'Studio Features Overview',
    featuresSub: 'Every tool included in the browser studio, with no account or paywall.',
    features: [
      { icon: 'qr-code', title: '17 Active Content Types', desc: 'URL, Text, WiFi, vCard, Email, SMS, WhatsApp, Event, Phone, UPI, Crypto, Maps, PayPal, App Links, Socials, and Reviews.' },
      { icon: 'grip', title: `${M.dotCount} Dot Patterns`, desc: 'Squares, circles, rounded modules, fluid bridges, stars, diamonds, hexagons, and 3D glyph styles.' },
      { icon: 'eye', title: `${M.eyeFrameCount} Eye Frames & ${M.eyeballCount} Eyeballs`, desc: 'Customize all three corner finder patterns together or configure each corner independently.' },
      { icon: 'frame', title: `${M.textStyleCount} Text Frames & ${M.frameCount} Borders`, desc: 'Add call-to-action labels with custom fonts, border frames, and badge styles.' },
      { icon: 'layout-template', title: `${M.templateCount} Ready Templates`, desc: 'One-click starting configurations across WiFi, Business, Restaurant, Social, Retail, and GIF.' },
      { icon: 'image', title: `${M.logoCount} Logos & Custom Upload`, desc: 'Embed uploaded images or preset icons with automatic background clearance and card shapes.' },
      { icon: 'blend', title: 'Gradients & Shadows', desc: 'Linear and radial color blends plus soft, elevated, and neon shadow presets.' },
      { icon: 'sparkles', title: 'Halftone Art & Silhouettes', desc: `Blend background artwork across ${M.silhouetteCount} silhouette shapes and 6 halftone render modes.` },
      { icon: 'film', title: 'Animated GIF Motion', desc: 'Export animated QR codes up to 1024px using 5 kinetic motion presets.' },
      { icon: 'history', title: 'Session Undo / Redo', desc: 'Step backward and forward through design edits with Ctrl+Z and Ctrl+Shift+Z.' },
      { icon: 'shield-check', title: 'Live Scannability Checks', desc: 'Real-time contrast and quiet-zone alerts flag risky color or margin settings as you edit.' },
      { icon: 'file-spreadsheet', title: 'Batch CSV Export (Coming Soon)', desc: 'Multi-row CSV-to-ZIP generation is in preparation and marked Coming Soon in the Content tab.' },
    ],
    tipsBadge: 'Print & Scan Checklist',
    tipsHeading: 'Pro Tips for Reliable Scanning',
    tipsSub: 'Follow these rules to prevent failed scans in real-world lighting and print runs.',
    dosTitle: 'Best Practices',
    dontsTitle: 'Common Mistakes to Avoid',
    doTips: [
      'Use Error Correction **H** when embedding a center logo.',
      'Maintain at least a **4.5:1 contrast ratio** between dark modules and a light background.',
      'Keep the **quiet zone** at 4 modules or wider around all four sides.',
      'Test-scan on **at least two physical devices** (iOS Camera and Android Google Lens) before mass printing.',
      'Export **SVG or 300 DPI PDF** for print materials to avoid raster blur.',
    ],
    dontTips: [
      'Do not **invert light dots on dark backgrounds** without testing older camera scanners.',
      'Do not print standard URL QR codes **smaller than 2 cm × 2 cm** (or 2.5 cm+ for dense vCards).',
      'Do not use **low-contrast pastels** or busy textures directly behind data modules.',
      'Do not crop or cover the **three corner finder squares** with frames or decorative stickers.',
      'Do not use Error Correction **L** on outdoor signs or surfaces prone to wear.',
    ],
    exportBadge: 'Formats',
    exportHeading: 'PNG vs SVG vs PDF vs GIF — Which to Choose?',
    exportSub: 'Match the output format to your final medium.',
    exportTableCols: {
      format: 'Format',
      res: 'Resolution',
      bestFor: 'Best For',
      pros: 'Advantages',
      limit: 'Limitations',
    },
    exportsList: [
      {
        format: 'PNG',
        icon: 'maximize',
        resolution: `Native up to ${M.maxPngPx} × ${M.maxPngPx} px`,
        useCase: 'Websites, social media, slides, email signatures, quick mockups',
        pros: 'Universal browser/app support, transparent background option, generated in-browser',
        notFor: 'Large signage that printers need to resize cleanly',
      },
      {
        format: 'SVG',
        icon: 'spline',
        resolution: 'Infinite (vector paths)',
        useCase: 'Print design, packaging, business cards, banners, Figma/Illustrator edits',
        pros: 'Lossless scaling at any dimension with crisp edges',
        notFor: 'Email clients or apps that block inline SVG images',
      },
      {
        format: 'PDF',
        icon: 'file-text',
        resolution: '300 DPI print-ready',
        useCase: 'Commercial print shops, brochures, flyers, table tents',
        pros: 'Self-contained print document ready for pre-press workflows',
        notFor: 'Inline web embeds or animated displays',
      },
      {
        format: 'GIF',
        icon: 'film',
        resolution: 'Up to 1024 × 1024 px',
        useCase: 'Digital displays, social posts, kiosks, presentations',
        pros: 'Supports kinetic motion effects with pure client-side encoding',
        notFor: 'Static paper printing',
      },
    ],
    shortcutsTitle: 'Studio Keyboard Shortcuts',
    shortcutsSub: 'Speed up edits inside the QR Studio workspace.',
    shortcutsNote: 'Design history persists for your active browser session.',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], desc: 'Undo last design change' },
      { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Redo last undone change' },
      { keys: ['⌘', 'Z'], desc: 'Undo (Mac)' },
      { keys: ['⌘', 'Shift', 'Z'], desc: 'Redo (Mac)' },
    ],
    faqBadge: 'FAQ',
    faqHeading: 'Frequently Asked Questions',
    faqSub: 'Direct answers about scannability, licensing, and export formats.',
    faqs: [
      {
        q: 'Is GenerateCustomQR free for commercial use?',
        a: 'Yes. All QR codes generated in the studio can be downloaded without watermarks or accounts and used for personal or commercial projects.',
      },
      {
        q: 'Do generated QR codes expire?',
        a: 'No. GenerateCustomQR creates static ISO/IEC 18004 QR codes where your payload is encoded directly in the matrix, so they never depend on a redirect server.',
      },
      {
        q: 'How do I ensure my customized QR code scans reliably?',
        a: 'Use Error Correction Level H when adding a logo, keep foreground-to-background contrast above 4.5:1, leave a quiet zone of at least 4 modules, and test with physical phone cameras.',
      },
      {
        q: 'Is Batch CSV export available right now?',
        a: 'Batch CSV-to-ZIP export is currently marked Coming Soon inside the Content panel while we finalize multi-row packaging.',
      },
      {
        q: 'What is the difference between Eye Frames and Eyeballs?',
        a: 'Eye Frames form the outer 7×7 border of the three corner finder patterns; Eyeballs form the inner 3×3 core. You can style all three corners together or unlink them individually.',
      },
      {
        q: 'Which format should I send to a print shop?',
        a: 'Export SVG for vector workflows (Illustrator, Figma, InDesign) or 300 DPI PDF for direct print submission.',
      },
    ],
    ctaBadge: 'Free · Static · No Watermarks',
    ctaHeading: 'Ready to Create Your Custom QR Code?',
    ctaDesc: 'Open the studio to customize modules, embed your logo, and export print-ready PNG, SVG, or PDF files.',
    ctaStartBtn: 'Open QR Generator',
    ctaReadAgain: 'Back to Top of Guide',
  },
  es: {
    title: 'Cómo Crear un Código QR — Guía Paso a Paso',
    desc: `Aprende a crear un código QR personalizado en 5 pasos con ${M.dotCount} estilos de puntos, ${M.textStyleCount} marcos con texto, logotipos y exportación PNG, SVG o PDF.`,
    keywords: 'como hacer un codigo qr, guia para crear codigo qr, tutorial codigo qr personalizado, ajustes de impresion qr',
    heroBadge: 'Guía de Uso',
    heroHeading: 'Cómo Crear un Código QR Personalizado en 5 Pasos',
    heroDesc:
      'Configura tus datos, personaliza puntos y esquinas, inserta tu logotipo con respiro protector y exporta archivos listos para imprenta sin registro ni marcas de agua.',
    startBtn: 'Abrir Generador QR',
    seeHowBtn: 'Ver los 5 Pasos',
    stats: [
      { value: String(M.dotCount), label: 'Estilos de Puntos' },
      { value: String(M.textStyleCount), label: 'Marcos de Texto' },
      { value: String(M.templateCount), label: 'Plantillas' },
      { value: '8K / SVG', label: 'Impresión y Vector' },
    ],
    stepsBadge: 'Flujo de Trabajo',
    stepsHeading: 'Cinco Pasos para un Código QR Fiable',
    steps: [
      {
        number: '01',
        icon: 'type',
        title: 'Elige el Tipo de Contenido',
        description:
          'Selecciona entre 17 tipos activos: URL, texto, WiFi, vCard, correo, SMS, WhatsApp, evento (iCal), teléfono, UPI, cripto, ubicación, PayPal, App Store, Google Play, redes sociales y reseñas de Google.',
        tags: ['URL', 'WiFi', 'vCard', 'Correo', 'SMS', 'Evento'],
        hint: 'Usa URLs cortas y limpias para que la matriz sea menos densa y se escanee más rápido.',
      },
      {
        number: '02',
        icon: 'swatch-book',
        title: 'Personaliza Puntos, Esquinas y Colores',
        description: `Elige entre ${M.templateCount} plantillas o combina ${M.dotCount} estilos de puntos, ${M.eyeFrameCount} marcos de esquina y ${M.eyeballCount} centros de ojo. Aplica colores sólidos o degradados con alto contraste.`,
        tags: [`${M.dotCount} Puntos`, `${M.eyeFrameCount} Esquinas`, 'Degradados'],
        hint: 'Mantén una relación de contraste mínima de 4.5:1 entre módulos oscuros y fondo claro.',
      },
      {
        number: '03',
        icon: 'image',
        title: 'Añade un Logotipo Central',
        description: `Sube un archivo PNG, JPG, WebP o SVG o elige entre ${M.logoCount} iconos predefinidos. Configura la forma de tarjeta, el margen protector y mantén corrección Nivel H (hasta 30% de recuperación).`,
        tags: ['Logo Propio', `${M.logoCount} Iconos`, 'Nivel H'],
        hint: 'Limita el logotipo al 20–25% del área total y deja un respiro claro alrededor.',
      },
      {
        number: '04',
        icon: 'frame',
        title: 'Aplica Marcos, Siluetas y Efectos',
        description: `Envuelve el código en ${M.textStyleCount} marcos con texto CTA, ${M.frameCount} bordes decorativos o ${M.silhouetteCount} siluetas. Añade sombras, arte halftone o movimiento GIF.`,
        tags: [`${M.textStyleCount} Marcos Texto`, `${M.silhouetteCount} Siluetas`, 'Arte Halftone'],
        hint: 'Conserva siempre una zona de silencio mínima de 4 módulos alrededor del código.',
      },
      {
        number: '05',
        icon: 'download',
        title: 'Exporta y Prueba el Escaneo',
        description: `Descarga en PNG hasta ${M.maxPngPx}px, SVG vectorial, PDF a 300 DPI o GIF animado (hasta 1024px). Haz pruebas reales con cámaras iOS y Android antes de imprimir.`,
        tags: ['PNG hasta 8K', 'Vector SVG', 'PDF 300 DPI', 'GIF Animado'],
        hint: 'Usa SVG o PDF para tarjetas de visita, folletos, envases y cartelería.',
      },
    ],
    featuresBadge: 'Capacidades',
    featuresHeading: 'Resumen de Funciones del Estudio',
    featuresSub: 'Todas las herramientas disponibles directamente en el navegador sin muros de pago.',
    features: [
      { icon: 'qr-code', title: '17 Tipos de Contenido Activos', desc: 'URL, texto, WiFi, vCard, correo, SMS, WhatsApp, evento, teléfono, UPI, cripto, mapas, PayPal, tiendas de apps, redes y reseñas.' },
      { icon: 'grip', title: `${M.dotCount} Patrones de Puntos`, desc: 'Cuadrados, círculos, módulos redondeados, puentes fluidos, estrellas, diamantes, hexágonos y glifos.' },
      { icon: 'eye', title: `${M.eyeFrameCount} Marcos y ${M.eyeballCount} Centros de Ojo`, desc: 'Personaliza las tres esquinas de localización juntas o por separado.' },
      { icon: 'frame', title: `${M.textStyleCount} Marcos de Texto y ${M.frameCount} Bordes`, desc: 'Llamadas a la acción personalizadas con tipografías, marcos y tarjetas.' },
      { icon: 'layout-template', title: `${M.templateCount} Plantillas Listas`, desc: 'Ajustes preconfigurados en un clic para WiFi, empresas, restaurantes, redes sociales y GIF.' },
      { icon: 'image', title: `${M.logoCount} Logos y Subida Propia`, desc: 'Inserta tu logotipo o elige iconos de marca con respiro automático.' },
      { icon: 'blend', title: 'Degradados y Sombras', desc: 'Degradados lineales y radiales junto con efectos de sombra suave, elevada o neón.' },
      { icon: 'sparkles', title: 'Arte Halftone y Siluetas', desc: `Integra imágenes de fondo en ${M.silhouetteCount} siluetas y 6 modos de tramado halftone.` },
      { icon: 'film', title: 'Movimiento GIF Animado', desc: 'Exporta códigos QR animados de hasta 1024px con 5 efectos cinéticos.' },
      { icon: 'history', title: 'Historial Deshacer / Rehacer', desc: 'Navega por todos tus cambios de diseño con Ctrl+Z y Ctrl+Shift+Z.' },
      { icon: 'shield-check', title: 'Alertas de Escaneabilidad', desc: 'Avisos automáticos cuando el contraste o la zona de silencio bajan de niveles seguros.' },
      { icon: 'file-spreadsheet', title: 'Lotes CSV (Próximamente)', desc: 'La exportación masiva de CSV a ZIP está marcada como Próximamente en el panel de Contenido.' },
    ],
    tipsBadge: 'Lista de Verificación',
    tipsHeading: 'Consejos Pro para un Escaneo Fiable',
    tipsSub: 'Sigue estas reglas para evitar fallos de lectura en distintos entornos e impresiones.',
    dosTitle: 'Buenas Prácticas',
    dontsTitle: 'Errores Comunes a Evitar',
    doTips: [
      'Usa corrección de error **H** al insertar un logotipo central.',
      'Mantén una relación de **contraste mínima de 4.5:1** entre módulos oscuros y fondo claro.',
      'Conserva la **zona de silencio** de al menos 4 módulos en los cuatro lados.',
      'Prueba el código en **al menos 2 dispositivos físicos** (Cámara iOS y Google Lens en Android) antes de tiradas grandes.',
      'Exporta en **SVG o PDF a 300 DPI** para imprenta y material físico.',
    ],
    dontTips: [
      'No **inviertas módulos claros sobre fondo oscuro** sin probar en varios escáneres.',
      'No imprimas códigos estándar por **debajo de 2 cm × 2 cm** (ni vCards densas bajo 2.5 cm).',
      'No uses **colores pastel de bajo contraste** ni texturas cargadas detrás de los puntos.',
      'No cubras ni recortes los **tres patrones de esquina** con marcos o adornos.',
      'No uses nivel de corrección **L** en cartelería exterior o superficies expuestas a desgaste.',
    ],
    exportBadge: 'Formatos',
    exportHeading: 'PNG vs SVG vs PDF vs GIF — ¿Cuál Elegir?',
    exportSub: 'Elige el formato adecuado según el soporte final.',
    exportTableCols: {
      format: 'Formato',
      res: 'Resolución',
      bestFor: 'Ideal Para',
      pros: 'Ventajas',
      limit: 'Limitaciones',
    },
    exportsList: [
      {
        format: 'PNG',
        icon: 'maximize',
        resolution: `Nativo hasta ${M.maxPngPx} × ${M.maxPngPx} px`,
        useCase: 'Web, redes sociales, presentaciones, firmas de correo',
        pros: 'Compatibilidad universal, opción de fondo transparente, generación local en el navegador',
        notFor: 'Cartelería de gran tamaño que requiera reescalado posterior',
      },
      {
        format: 'SVG',
        icon: 'spline',
        resolution: 'Infinita (vectorial)',
        useCase: 'Diseño gráfico, envases, tarjetas de visita, lonas, Illustrator/Figma',
        pros: 'Escalado sin pérdida a cualquier tamaño con bordes perfectamente nítidos',
        notFor: 'Clientes de correo antiguos que bloquean SVG',
      },
      {
        format: 'PDF',
        icon: 'file-text',
        resolution: '300 DPI listo para imprenta',
        useCase: 'Imprentas comerciales, folletos, carteles de mesa, catálogos',
        pros: 'Documento estándar listo para preimpresión',
        notFor: 'Incrustación directa en páginas web o pantallas animadas',
      },
      {
        format: 'GIF',
        icon: 'film',
        resolution: 'Hasta 1024 × 1024 px',
        useCase: 'Pantallas digitales, publicaciones sociales, quioscos',
        pros: 'Conserva efectos de movimiento codificados localmente en el navegador',
        notFor: 'Impresión en papel',
      },
    ],
    shortcutsTitle: 'Atajos de Teclado del Estudio',
    shortcutsSub: 'Agiliza la edición dentro del espacio de trabajo.',
    shortcutsNote: 'El historial de cambios se conserva durante toda tu sesión activa.',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], desc: 'Deshacer el último cambio' },
      { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Rehacer el cambio deshecho' },
      { keys: ['⌘', 'Z'], desc: 'Deshacer (Mac)' },
      { keys: ['⌘', 'Shift', 'Z'], desc: 'Rehacer (Mac)' },
    ],
    faqBadge: 'Preguntas Frecuentes',
    faqHeading: 'Preguntas Frecuentes',
    faqSub: 'Respuestas directas sobre escaneabilidad, licencia y formatos de exportación.',
    faqs: [
      {
        q: '¿GenerateCustomQR es gratuito para uso comercial?',
        a: 'Sí. Todos los códigos generados pueden descargarse sin marcas de agua ni registro y usarse en proyectos personales o comerciales.',
      },
      {
        q: '¿Los códigos QR generados caducan?',
        a: 'No. Se crean códigos QR estáticos ISO/IEC 18004 cuya información se codifica directamente en la matriz sin depender de servidores intermediarios.',
      },
      {
        q: '¿Cómo garantizo que mi QR personalizado escanee bien?',
        a: 'Activa corrección Nivel H cuando uses logo, mantén un contraste mayor a 4.5:1, conserva una zona de silencio de 4 módulos y prueba con cámaras reales.',
      },
      {
        q: '¿Está disponible la exportación por lotes CSV ahora mismo?',
        a: 'La generación masiva de CSV a ZIP aparece marcada como Próximamente en la pestaña Contenido mientras finalizamos el empaquetado.',
      },
      {
        q: '¿Qué diferencia hay entre Marcos de Ojos y Centros?',
        a: 'Los marcos forman el borde exterior de 7×7 de cada esquina y los centros forman el núcleo interior de 3×3. Puedes editarlos juntos o de forma independiente.',
      },
      {
        q: '¿Qué formato debo enviar a la imprenta?',
        a: 'Exporta SVG para flujos vectoriales (Illustrator, Figma, InDesign) o PDF a 300 DPI para envío directo a impresión.',
      },
    ],
    ctaBadge: 'Gratis · Estáticos · Sin Marcas de Agua',
    ctaHeading: '¿Listo para Crear tu Código QR Personalizado?',
    ctaDesc: 'Abre el estudio para personalizar puntos, añadir tu logo y exportar PNG, SVG o PDF listos para imprimir.',
    ctaStartBtn: 'Abrir Generador QR',
    ctaReadAgain: 'Volver Arriba',
  },
  pt: {
    title: 'Como Criar um QR Code — Guia Passo a Passo',
    desc: `Aprenda a criar um QR code personalizado em 5 passos com ${M.dotCount} estilos de pontos, ${M.textStyleCount} molduras de texto, logotipos e exportação PNG, SVG ou PDF.`,
    keywords: 'como criar qr code, guia para fazer qr code, tutorial qr code personalizado, configuracoes impressao qr',
    heroBadge: 'Guia de Uso',
    heroHeading: 'Como Criar um QR Code Personalizado em 5 Passos',
    heroDesc:
      'Configure seus dados, estilize módulos e cantos, adicione seu logotipo com margem de proteção e exporte arquivos prontos para impressão sem cadastro ou marcas d’água.',
    startBtn: 'Abrir Gerador QR',
    seeHowBtn: 'Ver os 5 Passos',
    stats: [
      { value: String(M.dotCount), label: 'Estilos de Pontos' },
      { value: String(M.textStyleCount), label: 'Molduras de Texto' },
      { value: String(M.templateCount), label: 'Modelos' },
      { value: '8K / SVG', label: 'Impressão e Vetor' },
    ],
    stepsBadge: 'Fluxo de Trabalho',
    stepsHeading: 'Cinco Passos para um QR Code Confiável',
    steps: [
      {
        number: '01',
        icon: 'type',
        title: 'Escolha o Tipo de Conteúdo',
        description:
          'Selecione entre 17 tipos ativos: URL, Texto simples, WiFi, vCard, E-mail, SMS, WhatsApp, Evento (iCal), Telefone, UPI, Cripto, Localização, PayPal, App Store, Google Play, Redes Sociais e Avaliações Google.',
        tags: ['URL', 'WiFi', 'vCard', 'E-mail', 'SMS', 'Evento'],
        hint: 'Use URLs curtas para manter a matriz menos densa e acelerar a leitura.',
      },
      {
        number: '02',
        icon: 'swatch-book',
        title: 'Estilize Pontos, Cantos e Cores',
        description: `Escolha um dos ${M.templateCount} modelos prontos ou personalize ${M.dotCount} estilos de pontos, ${M.eyeFrameCount} molduras de canto e ${M.eyeballCount} centros de olho com cores sólidas ou degradês.`,
        tags: [`${M.dotCount} Pontos`, `${M.eyeFrameCount} Cantos`, 'Degradês'],
        hint: 'Mantenha contraste mínimo de 4.5:1 entre módulos escuros e fundo claro.',
      },
      {
        number: '03',
        icon: 'image',
        title: 'Adicione um Logotipo Central',
        description: `Envie um arquivo PNG, JPG, WebP ou SVG ou escolha entre ${M.logoCount} ícones de marca. Ajuste o formato do cartão, o espaçamento de segurança e mantenha correção Nível H (até 30% de recuperação).`,
        tags: ['Upload Próprio', `${M.logoCount} Ícones`, 'Nível H'],
        hint: 'Mantenha o logo entre 20–25% da área do código e preserve um respiro claro ao redor.',
      },
      {
        number: '04',
        icon: 'frame',
        title: 'Aplique Molduras, Silhuetas e Efeitos',
        description: `Envolva o código em ${M.textStyleCount} molduras com texto CTA, ${M.frameCount} bordas ou ${M.silhouetteCount} silhuetas. Adicione sombras, arte halftone ou animação GIF.`,
        tags: [`${M.textStyleCount} Molduras Texto`, `${M.silhouetteCount} Silhuetas`, 'Halftone'],
        hint: 'Preserve sempre uma zona de silêncio de pelo menos 4 módulos ao redor da matriz.',
      },
      {
        number: '05',
        icon: 'download',
        title: 'Exporte e Faça Teste de Leitura',
        description: `Baixe em PNG até ${M.maxPngPx}px, SVG vetorial, PDF 300 DPI para gráfica ou GIF animado (até 1024px). Sempre teste com câmeras iOS e Android antes de imprimir.`,
        tags: ['PNG até 8K', 'Vetor SVG', 'PDF 300 DPI', 'GIF Animado'],
        hint: 'Use SVG ou PDF para cartões de visita, embalagens, panfletos e placas.',
      },
    ],
    featuresBadge: 'Recursos',
    featuresHeading: 'Visão Geral do Estúdio',
    featuresSub: 'Todos os recursos disponíveis no navegador sem necessidade de conta.',
    features: [
      { icon: 'qr-code', title: '17 Tipos de Conteúdo Ativos', desc: 'URL, texto, WiFi, vCard, e-mail, SMS, WhatsApp, eventos, telefone, UPI, cripto, mapas, PayPal, lojas de apps, redes e avaliações.' },
      { icon: 'grip', title: `${M.dotCount} Padrões de Pontos`, desc: 'Quadrados, círculos, cantos arredondados, conexões fluidas, estrelas, diamantes, hexágonos e glifos.' },
      { icon: 'eye', title: `${M.eyeFrameCount} Molduras e ${M.eyeballCount} Centros`, desc: 'Edite os três cantos localizadores em conjunto ou configure cada canto separadamente.' },
      { icon: 'frame', title: `${M.textStyleCount} Molduras de Texto e ${M.frameCount} Bordas`, desc: 'Textos de chamada personalizáveis com seleção de fontes e molduras.' },
      { icon: 'layout-template', title: `${M.templateCount} Modelos Prontos`, desc: 'Estilos em um clique para WiFi, negócios, restaurantes, redes sociais e GIF.' },
      { icon: 'image', title: `${M.logoCount} Logos e Upload Próprio`, desc: 'Incorpore sua marca com remoção automática de fundo e margem segura.' },
      { icon: 'blend', title: 'Degradês e Sombras', desc: 'Gradientes lineares/radiais e sombras suaves, elevadas ou neon.' },
      { icon: 'sparkles', title: 'Arte Halftone e Silhuetas', desc: `Combine imagens de fundo com ${M.silhouetteCount} silhuetas e 6 modos halftone.` },
      { icon: 'film', title: 'Movimento em GIF Animado', desc: 'Exporte QR codes animados até 1024px com 5 estilos cinéticos.' },
      { icon: 'history', title: 'Histórico Desfazer / Refazer', desc: 'Volte ou avance nas edições durante a sessão com Ctrl+Z e Ctrl+Shift+Z.' },
      { icon: 'shield-check', title: 'Alertas de Leitura em Tempo Real', desc: 'Avisos automáticos caso o contraste ou a margem fiquem abaixo do ideal.' },
      { icon: 'file-spreadsheet', title: 'Lote CSV (Em Breve)', desc: 'A exportação em lote CSV para ZIP está em preparação e marcada como Em Breve na aba Conteúdo.' },
    ],
    tipsBadge: 'Checklist de Impressão',
    tipsHeading: 'Dicas Práticas para Leitura Confiável',
    tipsSub: 'Siga estas recomendações para evitar falhas de leitura em impressos e telas.',
    dosTitle: 'Boas Práticas',
    dontsTitle: 'Erros Comuns a Evitar',
    doTips: [
      'Use Correção de Erro **H** sempre que inserir um logotipo central.',
      'Mantenha **contraste mínimo de 4.5:1** entre os pontos escuros e o fundo claro.',
      'Preserve a **zona de silêncio** com pelo menos 4 módulos de margem nos quatro lados.',
      'Teste em **pelo menos 2 aparelhos físicos** (Câmera iOS e Google Lens no Android) antes de imprimir em massa.',
      'Exporte em **SVG ou PDF 300 DPI** para evitar serrilhado na impressão.',
    ],
    dontTips: [
      'Não **inverta pontos claros sobre fundo escuro** sem testar em múltiplos leitores.',
      'Não imprima códigos padrão **menores que 2 cm × 2 cm** (ou 2.5 cm+ para vCards extensos).',
      'Não aplique **cores pastel de baixo contraste** ou fundos ruidosos atrás dos módulos.',
      'Não corte nem cubra os **três quadrados de canto** com molduras.',
      'Não use Correção de Erro **L** em sinalização externa ou superfícies sujeitas a desgaste.',
    ],
    exportBadge: 'Formatos',
    exportHeading: 'PNG vs SVG vs PDF vs GIF — Qual Escolher?',
    exportSub: 'Escolha o formato certo para cada uso.',
    exportTableCols: {
      format: 'Formato',
      res: 'Resolução',
      bestFor: 'Ideal Para',
      pros: 'Vantagens',
      limit: 'Limitações',
    },
    exportsList: [
      {
        format: 'PNG',
        icon: 'maximize',
        resolution: `Nativo até ${M.maxPngPx} × ${M.maxPngPx} px`,
        useCase: 'Sites, redes sociais, slides, assinaturas de e-mail',
        pros: 'Compatibilidade universal, suporte a fundo transparente, gerado no navegador',
        notFor: 'Impressões grandes que precisem de ampliação na gráfica',
      },
      {
        format: 'SVG',
        icon: 'spline',
        resolution: 'Infinita (vetorial)',
        useCase: 'Gráficas, embalagens, cartões de visita, banners, Figma/Illustrator',
        pros: 'Escala infinita sem perda de nitidez',
        notFor: 'Clientes de e-mail que bloqueiam imagens SVG',
      },
      {
        format: 'PDF',
        icon: 'file-text',
        resolution: '300 DPI pronto para gráfica',
        useCase: 'Impressão comercial, catálogos, displays de mesa, folhetos',
        pros: 'Documento pronto para pré-impressão',
        notFor: 'Uso direto em páginas web ou exibições animadas',
      },
      {
        format: 'GIF',
        icon: 'film',
        resolution: 'Até 1024 × 1024 px',
        useCase: 'Telas digitais, redes sociais, totens, apresentações',
        pros: 'Mantém efeitos animados codificados localmente',
        notFor: 'Materiais impressos em papel',
      },
    ],
    shortcutsTitle: 'Atalhos de Teclado do Estúdio',
    shortcutsSub: 'Agilize ajustes dentro da área de criação.',
    shortcutsNote: 'O histórico permanece ativo durante toda a sessão atual.',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], desc: 'Desfazer a última alteração' },
      { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Refazer a alteração desfeita' },
      { keys: ['⌘', 'Z'], desc: 'Desfazer (Mac)' },
      { keys: ['⌘', 'Shift', 'Z'], desc: 'Refazer (Mac)' },
    ],
    faqBadge: 'FAQ',
    faqHeading: 'Perguntas Frequentes',
    faqSub: 'Respostas diretas sobre leitura, licença e formatos de exportação.',
    faqs: [
      {
        q: 'O GenerateCustomQR é gratuito para uso comercial?',
        a: 'Sim. Todos os QR codes criados podem ser baixados sem marcas d’água ou cadastro e usados em projetos pessoais ou comerciais.',
      },
      {
        q: 'Os QR codes gerados expiram?',
        a: 'Não. Criamos QR codes estáticos no padrão ISO/IEC 18004 com os dados gravados diretamente na matriz, sem depender de servidores de redirecionamento.',
      },
      {
        q: 'Como garantir que meu QR code personalizado leia perfeitamente?',
        a: 'Use correção Nível H com logotipos, mantenha contraste acima de 4.5:1, preserve uma zona de silêncio de 4 módulos e faça testes físicos.',
      },
      {
        q: 'A exportação em lote via CSV está ativa agora?',
        a: 'A exportação em lote CSV para ZIP está marcada como Em Breve na aba Conteúdo enquanto finalizamos o empacotamento.',
      },
      {
        q: 'Qual a diferença entre Moldura do Canto e Centro do Olho?',
        a: 'A moldura forma a borda externa 7×7 dos três cantos de localização, enquanto o centro é o núcleo 3×3. Você pode editar todos juntos ou separadamente.',
      },
      {
        q: 'Qual formato devo enviar para a gráfica?',
        a: 'Exporte em SVG para edição vetorial ou em PDF 300 DPI para envio direto de impressão.',
      },
    ],
    ctaBadge: 'Grátis · Estático · Sem Marca d’Água',
    ctaHeading: 'Pronto para Criar seu QR Code Personalizado?',
    ctaDesc: 'Abra o estúdio para personalizar módulos, incluir seu logo e exportar em PNG, SVG ou PDF.',
    ctaStartBtn: 'Abrir Gerador QR',
    ctaReadAgain: 'Voltar ao Topo',
  },
  de: {
    title: 'QR-Code erstellen — Schritt-für-Schritt-Anleitung',
    desc: `Erfahren Sie in 5 Schritten, wie Sie individuelle QR-Codes mit ${M.dotCount} Punktstilen, ${M.textStyleCount} Textrahmen, Logos und PNG-, SVG- oder PDF-Export erstellen.`,
    keywords: 'qr code erstellen anleitung, qr code tutorial, individueller qr code, druckvorgaben qr code',
    heroBadge: 'Anleitung',
    heroHeading: 'Individuellen QR-Code in 5 Schritten erstellen',
    heroDesc:
      'Inhalt festlegen, Module und Ecken gestalten, Firmenlogo mit Schutzabstand einbetten und druckfertige Dateien ohne Registrierung oder Wasserzeichen exportieren.',
    startBtn: 'QR-Generator öffnen',
    seeHowBtn: 'Die 5 Schritte lesen',
    stats: [
      { value: String(M.dotCount), label: 'Punktstile' },
      { value: String(M.textStyleCount), label: 'Textrahmen' },
      { value: String(M.templateCount), label: 'Vorlagen' },
      { value: '8K / SVG', label: 'Druck & Vektor' },
    ],
    stepsBadge: 'Workflow',
    stepsHeading: 'Fünf Schritte zum zuverlässigen QR-Code',
    steps: [
      {
        number: '01',
        icon: 'type',
        title: 'Inhaltstyp wählen',
        description:
          'Wählen Sie aus 17 aktiven Typen: URL, Klartext, WLAN, vCard, E-Mail, SMS, WhatsApp, Termin (iCal), Telefon, UPI, Krypto, Standort, PayPal, App Store, Google Play, Socials und Google-Bewertungen.',
        tags: ['URL', 'WLAN', 'vCard', 'E-Mail', 'SMS', 'Termin'],
        hint: 'Kurze URLs erzeugen ein weniger dichtes Raster und scannen schneller.',
      },
      {
        number: '02',
        icon: 'swatch-book',
        title: 'Punkte, Ecken & Farben anpassen',
        description: `Starten Sie mit einer von ${M.templateCount} Vorlagen oder kombinieren Sie ${M.dotCount} Punktstile, ${M.eyeFrameCount} Eckenrahmen und ${M.eyeballCount} Mittelpunkte mit Volltonfarben oder Verläufen.`,
        tags: [`${M.dotCount} Punktstile`, `${M.eyeFrameCount} Eckenrahmen`, 'Verläufe'],
        hint: 'Achten Sie auf ein Kontrastverhältnis von mindestens 4,5:1 zwischen dunklen Punkten und hellem Hintergrund.',
      },
      {
        number: '03',
        icon: 'image',
        title: 'Logo im Zentrum einbinden',
        description: `Laden Sie ein PNG, JPG, WebP oder SVG hoch oder wählen Sie aus ${M.logoCount} Marken-Icons. Passen Sie Kartenform und Schutzabstand an und nutzen Sie Fehlerkorrektur Level H (30% Wiederherstellung).`,
        tags: ['Logo-Upload', `${M.logoCount} Icons`, 'Level H'],
        hint: 'Halten Sie das Logo bei 20–25% der Gesamtfläche mit hellem Schutzrand um dunkle Grafiken.',
      },
      {
        number: '04',
        icon: 'frame',
        title: 'Rahmen, Silhouetten & Effekte anwenden',
        description: `Ergänzen Sie den Code mit ${M.textStyleCount} CTA-Textrahmen, ${M.frameCount} Rahmenstilen oder ${M.silhouetteCount} Silhouetten sowie optionalen Schatten, Halftone-Hintergründen oder GIF-Animation.`,
        tags: [`${M.textStyleCount} Textrahmen`, `${M.silhouetteCount} Silhouetten`, 'Halftone-Kunst'],
        hint: 'Lassen Sie rund um den Code stets eine Ruhezone von mindestens 4 Modulen frei.',
      },
      {
        number: '05',
        icon: 'download',
        title: 'Exportieren & Scan testen',
        description: `Exportieren Sie als PNG bis ${M.maxPngPx}px, skalierbares Vektor-SVG, druckfertiges 300-DPI-PDF oder animiertes GIF (bis 1024px). Prüfen Sie den Code vor dem Druck mit iOS und Android.`,
        tags: ['PNG bis 8K', 'Vektor SVG', '300 DPI PDF', 'Animiertes GIF'],
        hint: 'Nutzen Sie SVG oder PDF für Visitenkarten, Flyer, Verpackungen und Schilder.',
      },
    ],
    featuresBadge: 'Funktionen',
    featuresHeading: 'Studio-Funktionsübersicht',
    featuresSub: 'Alle Werkzeuge direkt im Browser — ohne Konto und ohne Wasserzeichen.',
    features: [
      { icon: 'qr-code', title: '17 aktive Inhaltstypen', desc: 'URL, Text, WLAN, vCard, E-Mail, SMS, WhatsApp, Termin, Telefon, UPI, Krypto, Standort, PayPal, App-Links, Socials und Bewertungen.' },
      { icon: 'grip', title: `${M.dotCount} Punktmuster`, desc: 'Quadrate, Kreise, abgerundete Zellen, verbundene Brücken, Sterne, Rauten, Sechsecke und Glyphen.' },
      { icon: 'eye', title: `${M.eyeFrameCount} Eckenrahmen & ${M.eyeballCount} Mittelpunkte`, desc: 'Alle drei Eckmarkierungen gemeinsam oder jede Ecke unabhängig gestalten.' },
      { icon: 'frame', title: `${M.textStyleCount} Textrahmen & ${M.frameCount} Rahmen`, desc: 'Individuelle Handlungsaufforderungen mit wählbaren Schriftarten und Plaketten.' },
      { icon: 'layout-template', title: `${M.templateCount} Vorlagen`, desc: '1-Klick-Ausgangspunkte für WLAN, Business, Gastronomie, Social Media und GIF.' },
      { icon: 'image', title: `${M.logoCount} Icons & eigener Upload`, desc: 'Logo-Einbettung mit automatischem Punktfreigabe-Bereich und Kartenformen.' },
      { icon: 'blend', title: 'Farbverläufe & Schatten', desc: 'Lineare und radiale Verläufe sowie Soft-, Elevated- und Neon-Schatten.' },
      { icon: 'sparkles', title: 'Halftone & Silhouetten', desc: `Hintergrundbilder kombinierbar mit ${M.silhouetteCount} Silhouetten und 6 Halftone-Modi.` },
      { icon: 'film', title: 'Animierter GIF-Export', desc: 'Animierte QR-Codes bis 1024px mit 5 Bewegungseffekten.' },
      { icon: 'history', title: 'Rückgängig / Wiederherstellen', desc: 'Kompletter Sitzungsverlauf per Strg+Z und Strg+Umschalt+Z.' },
      { icon: 'shield-check', title: 'Live-Scan-Prüfung', desc: 'Echtzeit-Hinweise warnen bei zu geringem Kontrast oder zu schmaler Ruhezone.' },
      { icon: 'file-spreadsheet', title: 'CSV-Stapelverarbeitung (Bald)', desc: 'Der CSV-zu-ZIP-Massenexport befindet sich in Vorbereitung und ist im Inhaltsbereich entsprechend markiert.' },
    ],
    tipsBadge: 'Checkliste',
    tipsHeading: 'Praxis-Tipps für zuverlässiges Scannen',
    tipsSub: 'Vermeiden Sie typische Scanfehler bei schwierigem Licht oder kleinem Druck.',
    dosTitle: 'Empfohlen',
    dontsTitle: 'Häufige Fehler vermeiden',
    doTips: [
      'Bei eingebettetem Logo immer Fehlerkorrektur **H** aktivieren.',
      'Mindestens **4,5:1 Kontrast** zwischen dunklen Punkten und hellem Hintergrund einhalten.',
      'Eine **Ruhezone** von mindestens 4 Modulen auf allen vier Seiten bewahren.',
      'Vor dem Massendruck auf **mindestens 2 physischen Geräten** (iOS-Kamera & Android Google Lens) testen.',
      'Für Druckaufträge **SVG oder 300-DPI-PDF** exportieren.',
    ],
    dontTips: [
      'Keine **invertierten hellen Punkte auf dunklem Grund** ungetestet drucken.',
      'Standard-Codes nicht **kleiner als 2 cm × 2 cm** drucken (bei dichten vCards mindestens 2,5 cm).',
      'Keine **kontrastarmen Pastelltöne** oder unruhigen Texturen hinter den Datenmodulen verwenden.',
      'Die **drei Eck-Suchmuster** niemals beschneiden oder überdecken.',
      'Fehlerkorrektur **L** nicht für Außenwerbung oder stark beanspruchte Flächen wählen.',
    ],
    exportBadge: 'Formate',
    exportHeading: 'PNG vs. SVG vs. PDF vs. GIF — Welches Format?',
    exportSub: 'Das passende Ausgabeformat für Ihren Einsatzzweck.',
    exportTableCols: {
      format: 'Format',
      res: 'Auflösung',
      bestFor: 'Ideal für',
      pros: 'Vorteile',
      limit: 'Einschränkungen',
    },
    exportsList: [
      {
        format: 'PNG',
        icon: 'maximize',
        resolution: `Nativ bis ${M.maxPngPx} × ${M.maxPngPx} px`,
        useCase: 'Websites, Social Media, Präsentationen, E-Mail-Signaturen',
        pros: 'Universelle Unterstützung, transparenter Hintergrund, direkte Browser-Erzeugung',
        notFor: 'Großflächen-Drucke mit nachträglicher Vergrößerung',
      },
      {
        format: 'SVG',
        icon: 'spline',
        resolution: 'Unendlich (Vektor)',
        useCase: 'Druckvorstufe, Verpackungen, Visitenkarten, Banner, Figma/Illustrator',
        pros: 'Verlustfreie Skalierung mit gestochen scharfen Kanten',
        notFor: 'Manche E-Mail-Programme ohne SVG-Unterstützung',
      },
      {
        format: 'PDF',
        icon: 'file-text',
        resolution: '300 DPI druckfertig',
        useCase: 'Druckereien, Broschüren, Tischaufsteller, Flyer',
        pros: 'Eigenständiges Druckdokument für den professionellen Druck',
        notFor: 'Direkte Web-Einbettung oder animierte Anzeigen',
      },
      {
        format: 'GIF',
        icon: 'film',
        resolution: 'Bis 1024 × 1024 px',
        useCase: 'Digitale Bildschirme, Social Posts, Kiosksysteme',
        pros: 'Animierte Effekte ohne Zusatzsoftware im Browser erzeugt',
        notFor: 'Papierdruck',
      },
    ],
    shortcutsTitle: 'Tastaturkürzel im Studio',
    shortcutsSub: 'Schneller arbeiten im QR-Design-Studio.',
    shortcutsNote: 'Der Verlauf bleibt während Ihrer aktuellen Sitzung gespeichert.',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], desc: 'Letzte Designänderung rückgängig machen' },
      { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Rückgängig gemachte Änderung wiederherstellen' },
      { keys: ['⌘', 'Z'], desc: 'Rückgängig (Mac)' },
      { keys: ['⌘', 'Shift', 'Z'], desc: 'Wiederherstellen (Mac)' },
    ],
    faqBadge: 'FAQ',
    faqHeading: 'Häufig gestellte Fragen',
    faqSub: 'Klare Antworten zu Scan-Sicherheit, Lizenz und Exportformaten.',
    faqs: [
      {
        q: 'Ist GenerateCustomQR für gewerbliche Projekte kostenlos?',
        a: 'Ja. Alle erstellten QR-Codes lassen sich ohne Konto und ohne Wasserzeichen für private und kommerzielle Zwecke herunterladen.',
      },
      {
        q: 'Laufen die generierten QR-Codes ab?',
        a: 'Nein. GenerateCustomQR erzeugt statische QR-Codes nach ISO/IEC 18004, bei denen Ihre Daten direkt im Muster gespeichert sind.',
      },
      {
        q: 'Wie stelle ich zuverlässiges Scannen sicher?',
        a: 'Nutzen Sie Fehlerkorrektur H bei Logos, mindestens 4,5:1 Kontrast, mindestens 4 Module Ruhezone und testen Sie mit echten Smartphone-Kameras.',
      },
      {
        q: 'Ist der CSV-Stapel-Export bereits verfügbar?',
        a: 'Der CSV-zu-ZIP-Export ist im Inhaltsbereich aktuell als Bald verfügbar gekennzeichnet.',
      },
      {
        q: 'Worin unterscheiden sich Eckenrahmen und Mittelpunkte?',
        a: 'Eckenrahmen bilden den äußeren 7×7-Rahmen der drei Positionierungsquadrate, Mittelpunkte den inneren 3×3-Kern. Beide lassen sich getrennt gestalten.',
      },
      {
        q: 'Welches Format benötigt die Druckerei?',
        a: 'Exportieren Sie SVG für Vektorprogramme oder 300-DPI-PDF für die direkte Druckabgabe.',
      },
    ],
    ctaBadge: 'Kostenlos · Statisch · Ohne Wasserzeichen',
    ctaHeading: 'Bereit für Ihren individuellen QR-Code?',
    ctaDesc: 'Öffnen Sie das Studio, passen Sie Module und Logo an und exportieren Sie druckfertige PNG-, SVG- oder PDF-Dateien.',
    ctaStartBtn: 'QR-Generator öffnen',
    ctaReadAgain: 'Nach oben',
  },
  tr: {
    title: 'QR Kod Nasıl Oluşturulur — Adım Adım Rehber',
    desc: `${M.dotCount} nokta stili, ${M.textStyleCount} metin çerçevesi, logo ekleme ve baskıya hazır PNG, SVG veya PDF dışa aktarma ile 5 adımda özel QR kod oluşturun.`,
    keywords: 'qr kod nasil yapilir, ozel qr kod rehberi, karekod olusturma adimlari, baski qr kod ayarlari',
    heroBadge: 'Kullanım Rehberi',
    heroHeading: '5 Adımda Özel QR Kod Nasıl Oluşturulur',
    heroDesc:
      'İçeriğinizi girin, modülleri ve köşeleri özelleştirin, güvenli boşlukla logonuzu ekleyin ve kayıt veya filigran olmadan baskıya hazır dosyalar indirin.',
    startBtn: 'QR Oluşturucuyu Aç',
    seeHowBtn: '5 Adımı İncele',
    stats: [
      { value: String(M.dotCount), label: 'Nokta Stili' },
      { value: String(M.textStyleCount), label: 'Metin Çerçevesi' },
      { value: String(M.templateCount), label: 'Şablon' },
      { value: '8K / SVG', label: 'Baskı & Vektör' },
    ],
    stepsBadge: 'İş Akışı',
    stepsHeading: 'Güvenilir Bir QR Kod İçin 5 Adım',
    steps: [
      {
        number: '01',
        icon: 'type',
        title: 'İçerik Türünü Seçin',
        description:
          '17 aktif içerik türünden birini seçin: URL, Düz Metin, WiFi, vCard, E-posta, SMS, WhatsApp, Etkinlik (iCal), Telefon, UPI, Kripto, Konum, PayPal, App Store, Google Play, Sosyal Medya ve Google Yorumları.',
        tags: ['URL', 'WiFi', 'vCard', 'E-posta', 'SMS', 'Etkinlik'],
        hint: 'Kısa bağlantılar daha az yoğun bir matris oluşturur ve daha hızlı taranır.',
      },
      {
        number: '02',
        icon: 'swatch-book',
        title: 'Nokta, Göz ve Renkleri Ayarlayın',
        description: `${M.templateCount} şablondan birini seçin veya ${M.dotCount} nokta deseni, ${M.eyeFrameCount} göz çerçevesi ve ${M.eyeballCount} göz bebeği stilini birleştirin. Yüksek kontrastlı düz renkler veya degradeler uygulayın.`,
        tags: [`${M.dotCount} Nokta`, `${M.eyeFrameCount} Göz Çerçevesi`, 'Degrade'],
        hint: 'Koyu modüller ile açık arka plan arasında en az 4.5:1 kontrast oranı koruyun.',
      },
      {
        number: '03',
        icon: 'image',
        title: 'Merkez Logo Ekleyin',
        description: `Özel PNG, JPG, WebP veya SVG logo yükleyin ya da ${M.logoCount} hazır simgeden seçin. Kart şeklini ve nokta boşluğunu ayarlayın; %30 kurtarma için Hata Düzeltmeyi H düzeyinde tutun.`,
        tags: ['Logo Yükle', `${M.logoCount} Simge`, 'H Seviyesi'],
        hint: 'Logoyu QR alanının %20–25’i ile sınırlayın ve koyu logoların çevresinde açık dolgu bırakın.',
      },
      {
        number: '04',
        icon: 'frame',
        title: 'Çerçeve, Silüet ve Efekt Uygulayın',
        description: `Kodunuzu ${M.textStyleCount} CTA metin çerçevesi, ${M.frameCount} kenarlık çerçevesi veya ${M.silhouetteCount} silüetle tamamlayın. İsteğe bağlı olarak gölge, halftone sanat veya GIF hareketi ekleyin.`,
        tags: [`${M.textStyleCount} Metin Çerçevesi`, `${M.silhouetteCount} Silüet`, 'Halftone'],
        hint: 'Kodun dört tarafında en az 4 modül genişliğinde sessiz alan bırakın.',
      },
      {
        number: '05',
        icon: 'download',
        title: 'Dışa Aktarın ve Test Edin',
        description: `${M.maxPngPx}px’e kadar PNG, ölçeklenebilir vektör SVG, 300 DPI baskıya hazır PDF veya animasyonlu GIF (1024px’e kadar) indirin. Baskı öncesinde hem iOS hem Android kameralarla test edin.`,
        tags: ['8K’ya Kadar PNG', 'Vektör SVG', '300 DPI PDF', 'Animasyonlu GIF'],
        hint: 'Kartvizit, broşür, ambalaj ve afişler için SVG veya PDF tercih edin.',
      },
    ],
    featuresBadge: 'Özellikler',
    featuresHeading: 'Stüdyo Yeteneklerine Genel Bakış',
    featuresSub: 'Hesap veya ödeme duvarı olmadan doğrudan tarayıcıda çalışan tüm araçlar.',
    features: [
      { icon: 'qr-code', title: '17 Aktif İçerik Türü', desc: 'URL, metin, WiFi, vCard, e-posta, SMS, WhatsApp, etkinlik, telefon, UPI, kripto, harita, PayPal, uygulama bağlantıları, sosyal medya ve yorumlar.' },
      { icon: 'grip', title: `${M.dotCount} Nokta Deseni`, desc: 'Kare, daire, yuvarlatılmış, akıcı köprüler, yıldız, elmas, altıgen ve glif stilleri.' },
      { icon: 'eye', title: `${M.eyeFrameCount} Göz Çerçevesi & ${M.eyeballCount} Göz Bebeği`, desc: 'Üç köşe konumlandırma desenini birlikte veya ayrı ayrı özelleştirin.' },
      { icon: 'frame', title: `${M.textStyleCount} Metin Çerçevesi & ${M.frameCount} Kenarlık`, desc: 'Özel yazı tipleri ve rozet stilleriyle harekete geçirici metin etiketleri ekleyin.' },
      { icon: 'layout-template', title: `${M.templateCount} Hazır Şablon`, desc: 'WiFi, iş, restoran, sosyal medya ve GIF için tek tıkla başlangıç tasarımları.' },
      { icon: 'image', title: `${M.logoCount} Hazır Logo & Özel Yükleme`, desc: 'Otomatik arka plan boşluğu ve kart şekilleriyle marka simgeleri ekleyin.' },
      { icon: 'blend', title: 'Degradeler ve Gölgeler', desc: 'Doğrusal/radyal renk geçişleri ve yumuşak, yükseltilmiş veya neon gölgeler.' },
      { icon: 'sparkles', title: 'Halftone Sanat ve Silüetler', desc: `Arka plan görsellerini ${M.silhouetteCount} silüet şekli ve 6 halftone moduyla birleştirin.` },
      { icon: 'film', title: 'Animasyonlu GIF Dışa Aktarma', desc: '5 hareket ön ayarıyla 1024px’e kadar animasyonlu QR kodları oluşturun.' },
      { icon: 'history', title: 'Geri Al / Yinele Geçmişi', desc: 'Ctrl+Z ve Ctrl+Shift+Z ile oturum içi düzenleme geçmişinde gezinin.' },
      { icon: 'shield-check', title: 'Canlı Taranabilirlik Uyarıları', desc: 'Düşük kontrast veya yetersiz kenar boşluğu durumunda anlık uyarılar alın.' },
      { icon: 'file-spreadsheet', title: 'Toplu CSV Dışa Aktarma (Yakında)', desc: 'Çok satırlı CSV-ZIP üretimi geliştirme aşamasındadır ve İçerik sekmesinde Yakında olarak işaretlidir.' },
    ],
    tipsBadge: 'Kontrol Listesi',
    tipsHeading: 'Güvenilir Tarama İçin İpuçları',
    tipsSub: 'Gerçek baskı ve aydınlatma koşullarında tarama hatalarını önlemek için bu kuralları izleyin.',
    dosTitle: 'En İyi Uygulamalar',
    dontsTitle: 'Kaçınılması Gereken Hatalar',
    doTips: [
      'Merkez logo eklerken daima **H** hata düzeltme seviyesini kullanın.',
      'Koyu modüller ile açık arka plan arasında en az **4.5:1 kontrast oranı** koruyun.',
      'Dört kenarda en az 4 modül genişliğinde **sessiz alan** bırakın.',
      'Toplu baskıdan önce **en az 2 fiziksel cihazda** (iOS Kamera ve Android Google Lens) test taraması yapın.',
      'Baskı materyallerinde keskinlik için **SVG veya 300 DPI PDF** dışa aktarın.',
    ],
    dontTips: [
      'Farklı okuyucularda test etmeden **koyu zemin üzerine açık nokta (ters renk)** basmayın.',
      'Standart QR kodlarını **2 cm × 2 cm’den** (yoğun vCard’ları 2.5 cm’den) küçük basmayın.',
      'Veri modüllerinin arkasında **düşük kontrastlı pastel renkler** veya karmaşık dokular kullanmayın.',
      'Çerçeve eklerken **üç köşe konumlandırma karesini** kesmeyin veya kapatmayın.',
      'Dış mekan tabelalarında veya aşınmaya açık yüzeylerde **L** hata düzeltme seviyesi seçmeyin.',
    ],
    exportBadge: 'Formatlar',
    exportHeading: 'PNG, SVG, PDF ve GIF — Hangisini Seçmeli?',
    exportSub: 'Çıktı formatını kullanım ortamına göre belirleyin.',
    exportTableCols: {
      format: 'Format',
      res: 'Çözünürlük',
      bestFor: 'En Uygun Kullanım',
      pros: 'Avantajlar',
      limit: 'Sınırlamalar',
    },
    exportsList: [
      {
        format: 'PNG',
        icon: 'maximize',
        resolution: `${M.maxPngPx} × ${M.maxPngPx} px’e kadar doğal`,
        useCase: 'Web siteleri, sosyal medya, sunumlar, e-posta imzaları',
        pros: 'Evrensel uyumluluk, şeffaf arka plan seçeneği, tarayıcıda hızlı üretim',
        notFor: 'Matbaada sonradan büyütülmesi gereken büyük tabelalar',
      },
      {
        format: 'SVG',
        icon: 'spline',
        resolution: 'Sonsuz (vektörel yollar)',
        useCase: 'Baskı tasarımı, ambalaj, kartvizit, afiş, Figma/Illustrator',
        pros: 'Her boyuta sıfır kalite kaybıyla ölçeklenir',
        notFor: 'SVG görsellerini engelleyen eski e-posta istemcileri',
      },
      {
        format: 'PDF',
        icon: 'file-text',
        resolution: '300 DPI baskıya hazır',
        useCase: 'Profesyonel matbaalar, broşürler, masa kartları, el ilanları',
        pros: 'Baskı öncesi süreçlere doğrudan hazır belge',
        notFor: 'Web içi gömme veya hareketli ekranlar',
      },
      {
        format: 'GIF',
        icon: 'film',
        resolution: '1024 × 1024 px’e kadar',
        useCase: 'Dijital ekranlar, sosyal paylaşımlar, kiosklar',
        pros: 'Tarayıcı içinde kodlanan kinetik hareket efektlerini korur',
        notFor: 'Kağıt baskı',
      },
    ],
    shortcutsTitle: 'Stüdyo Klavye Kısayolları',
    shortcutsSub: 'QR Stüdyosu çalışma alanında düzenlemeleri hızlandırın.',
    shortcutsNote: 'Tasarım geçmişi aktif tarayıcı oturumunuz boyunca saklanır.',
    shortcuts: [
      { keys: ['Ctrl', 'Z'], desc: 'Son tasarım değişikliğini geri al' },
      { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Geri alınan değişikliği yinele' },
      { keys: ['⌘', 'Z'], desc: 'Geri al (Mac)' },
      { keys: ['⌘', 'Shift', 'Z'], desc: 'Yinele (Mac)' },
    ],
    faqBadge: 'SSS',
    faqHeading: 'Sıkça Sorulan Sorular',
    faqSub: 'Taranabilirlik, lisanslama ve dışa aktarma formatları hakkında net yanıtlar.',
    faqs: [
      {
        q: 'GenerateCustomQR ticari kullanım için ücretsiz mi?',
        a: 'Evet. Stüdyoda oluşturulan tüm QR kodları hesap açmadan ve filigran olmadan kişisel veya ticari projeler için indirilebilir.',
      },
      {
        q: 'Oluşturulan QR kodlarının süresi dolar mı?',
        a: 'Hayır. GenerateCustomQR verileri doğrudan matrisin içine kodlayan statik ISO/IEC 18004 QR kodları üretir ve yönlendirme sunucusuna bağımlı değildir.',
      },
      {
        q: 'Özelleştirilmiş QR kodumun sorunsuz taranmasını nasıl sağlarım?',
        a: 'Logo eklerken H hata düzeltmesini seçin, kontrastı 4.5:1 üzerinde tutun, en az 4 modüllük sessiz alan bırakın ve fiziksel telefonlarla test edin.',
      },
      {
        q: 'Toplu CSV dışa aktarma şu anda kullanılabilir mi?',
        a: 'Çok satırlı CSV’den ZIP’e dışa aktarma özelliği İçerik panelinde şu anda Yakında olarak işaretlidir.',
      },
      {
        q: 'Göz Çerçevesi ile Göz Bebeği arasındaki fark nedir?',
        a: 'Göz çerçevesi üç köşe işaretinin dış 7×7 kenarlığını, göz bebeği ise iç 3×3 çekirdeğini oluşturur. İkisini birlikte veya ayrı ayrı özelleştirebilirsiniz.',
      },
      {
        q: 'Matbaaya hangi formatı göndermeliyim?',
        a: 'Vektörel düzenleme için SVG veya doğrudan baskı teslimi için 300 DPI PDF dışa aktarın.',
      },
    ],
    ctaBadge: 'Ücretsiz · Statik · Filigransız',
    ctaHeading: 'Özel QR Kodunuzu Oluşturmaya Hazır mısınız?',
    ctaDesc: 'Modülleri özelleştirmek, logonuzu eklemek ve baskıya hazır PNG, SVG veya PDF indirmek için stüdyoyu açın.',
    ctaStartBtn: 'QR Oluşturucuyu Aç',
    ctaReadAgain: 'Yukarı Dön',
  },
};

