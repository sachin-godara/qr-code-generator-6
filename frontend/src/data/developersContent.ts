import { type Locale } from '../i18n/config';
import { STUDIO_METRICS } from './metrics';

export interface ApiEndpointSpec {
  method: 'GET' | 'POST';
  path: string;
  rateLimit: string;
  responseType: string;
  summary: string;
  headersNote: string;
}

export interface ApiParamSpec {
  field: string;
  type: string;
  defaultVal: string;
  notes: string;
}

export interface DevelopersLocaleContent {
  breadcrumb: string;
  badge: string;
  heading: string;
  lead: string;
  baseUrlLabel: string;
  privacyBadge: string;
  endpointsTitle: string;
  endpointsIntro: string;
  tableHeaders: {
    methodPath: string;
    rateLimit: string;
    output: string;
    behavior: string;
  };
  endpoints: ApiEndpointSpec[];
  paramsTitle: string;
  paramsIntro: string;
  paramHeaders: {
    field: string;
    type: string;
    defaultVal: string;
    notes: string;
  };
  params: ApiParamSpec[];
  examplesTitle: string;
  examplesIntro: string;
  copyBtn: string;
  copiedBtn: string;
  securityTitle: string;
  securityItems: Array<{ code: string; desc: string }>;
  faqTitle: string;
  faqs: Array<{ q: string; a: string }>;
  ctaTitle: string;
  ctaDesc: string;
  ctaStudioBtn: string;
}

const M = STUDIO_METRICS;

const SHARED_ENDPOINTS_DATA = {
  generate: { method: 'POST' as const, path: '/api/generator/generate', rateLimit: '120 / min', responseType: 'image/png' },
  svg: { method: 'POST' as const, path: '/api/generator/generate/svg', rateLimit: '60 / min', responseType: 'image/svg+xml' },
  pdf: { method: 'POST' as const, path: '/api/generator/generate/pdf', rateLimit: '60 / min', responseType: 'application/pdf' },
  gif: { method: 'POST' as const, path: '/api/generator/generate/gif', rateLimit: '30 / min', responseType: 'image/gif' },
  batch: { method: 'POST' as const, path: '/api/generator/generate/batch', rateLimit: '10 / min', responseType: 'application/zip' },
  scan: { method: 'POST' as const, path: '/api/generator/scan', rateLimit: '60 / min', responseType: 'application/json' },
  resolve: { method: 'POST' as const, path: '/api/generator/resolve-url', rateLimit: '30 / min', responseType: 'application/json' },
  health: { method: 'GET' as const, path: '/api/health', rateLimit: '60 / min', responseType: 'application/json' },
};

const CORE_PARAMS_SHARED: Array<Omit<ApiParamSpec, 'notes'> & { notesByLoc: Record<Locale, string> }> = [
  {
    field: 'data',
    type: 'string (max 4000)',
    defaultVal: 'required',
    notesByLoc: {
      en: 'UTF-8 string to encode (URL, Wi-Fi, vCard, SEPA BCD, Pix EMVCo, GS1 Digital Link).',
      es: 'Cadena UTF-8 a codificar (URL, Wi-Fi, vCard, SEPA BCD, Pix EMVCo, GS1 Digital Link).',
      pt: 'Texto UTF-8 a codificar (URL, Wi-Fi, vCard, SEPA BCD, Pix EMVCo, GS1 Digital Link).',
      de: 'Zu kodierender UTF-8-String (URL, WLAN, vCard, SEPA BCD, Pix EMVCo, GS1 Digital Link).',
      tr: 'Kodlanacak UTF-8 metin (URL, Wi-Fi, vCard, SEPA BCD, Pix EMVCo, GS1 Digital Link).',
    },
  },
  {
    field: 'dots_style',
    type: 'string',
    defaultVal: '"square"',
    notesByLoc: {
      en: `Any of ${M.dotCount} matrix module patterns (e.g. square, rounded, circle, star, fluid).`,
      es: `Cualquiera de los ${M.dotCount} estilos de puntos (p. ej. square, rounded, circle, star).`,
      pt: `Qualquer um dos ${M.dotCount} estilos de pontos (ex.: square, rounded, circle, star).`,
      de: `Einer von ${M.dotCount} Punktstilen (z. B. square, rounded, circle, star, fluid).`,
      tr: `${M.dotCount} nokta deseninden biri (ör. square, rounded, circle, star, fluid).`,
    },
  },
  {
    field: 'eye_frame_style / eyeball_style',
    type: 'string',
    defaultVal: '"square"',
    notesByLoc: {
      en: `${M.eyeFrameCount} outer finder frames & ${M.eyeballCount} inner eyeballs (pure vector SVG/PDF supported).`,
      es: `${M.eyeFrameCount} marcos de esquina y ${M.eyeballCount} centros de ojo (soporta SVG/PDF vectorial).`,
      pt: `${M.eyeFrameCount} molduras de cantos e ${M.eyeballCount} centros (suporta SVG/PDF vetorial).`,
      de: `${M.eyeFrameCount} Eckenrahmen und ${M.eyeballCount} Augenpunkte (als echtes Vektor-SVG/PDF).`,
      tr: `${M.eyeFrameCount} göz çerçevesi ve ${M.eyeballCount} göz bebeği stili (vektörel SVG/PDF destekli).`,
    },
  },
  {
    field: 'dots_color / bg_color',
    type: 'hex string',
    defaultVal: '"#000000" / "#ffffff"',
    notesByLoc: {
      en: 'Keep foreground-to-background contrast >= 4.5:1; set bg_transparent=true for alpha.',
      es: 'Mantener contraste >= 4.5:1; usa bg_transparent=true para fondo transparente.',
      pt: 'Mantenha contraste >= 4.5:1; defina bg_transparent=true para transparência.',
      de: 'Kontrast >= 4,5:1 einhalten; bg_transparent=true aktiviert Transparenz.',
      tr: 'En az 4.5:1 kontrast koruyun; şeffaflık için bg_transparent=true ayarlayın.',
    },
  },
  {
    field: 'gradient_type / dots_color_end',
    type: 'string / hex',
    defaultVal: '"Solid Color" / "#000000"',
    notesByLoc: {
      en: 'Supports "Linear Gradient", "Radial Gradient", "Vertical", "Horizontal", "Diagonal".',
      es: 'Soporta degradados lineal, radial, vertical, horizontal y diagonal.',
      pt: 'Suporta degradê linear, radial, vertical, horizontal e diagonal.',
      de: 'Unterstützt lineare, radiale, vertikale, horizontale und diagonale Verläufe.',
      tr: 'Doğrusal, radyal, dikey, yatay ve çapraz renk geçişlerini destekler.',
    },
  },
  {
    field: 'error_correction',
    type: '"L" | "M" | "Q" | "H"',
    defaultVal: 'auto ("M" or "H")',
    notesByLoc: {
      en: 'Use "M" (15%) for SEPA EPC; "H" (30%) whenever logo_image or preset_logo is set.',
      es: 'Usa "M" (15%) para SEPA EPC; "H" (30%) al incluir logo_image o preset_logo.',
      pt: 'Use "M" (15%) para SEPA EPC; "H" (30%) ao usar logo_image ou preset_logo.',
      de: 'Nutze "M" (15%) für SEPA EPC; "H" (30%) bei logo_image oder preset_logo.',
      tr: 'SEPA EPC için "M" (%15), logo_image veya preset_logo varsa "H" (%30) kullanın.',
    },
  },
  {
    field: 'quiet_zone / target_size',
    type: 'int (0..20) / int (10..8192)',
    defaultVal: `4 / null (up to ${M.maxPngPx}px)`,
    notesByLoc: {
      en: 'Minimum 4-module quiet zone recommended; target_size scales PNGs up to 8192px.',
      es: 'Se recomienda zona tranquila mínima de 4 módulos; PNG hasta 8192 px.',
      pt: 'Recomenda-se margem mínima de 4 módulos; PNG até 8192 px.',
      de: 'Mindestens 4 Module Ruhezone empfohlen; target_size skaliert PNG bis 8192 px.',
      tr: 'En az 4 modüllük sessiz bölge önerilir; target_size PNG çıktıyı 8192 px’e kadar ölçekler.',
    },
  },
  {
    field: 'logo_image / preset_logo',
    type: 'data URI / string',
    defaultVal: 'null / "None"',
    notesByLoc: {
      en: `Pass base64 data:image/svg+xml (sanitized via defusedxml) or one of ${M.logoCount} preset names.`,
      es: `Envía data:image/svg+xml (sanitizado) o uno de los ${M.logoCount} iconos predefinidos.`,
      pt: `Envie data:image/svg+xml (sanitizado) ou um dos ${M.logoCount} ícones prontos.`,
      de: `Erlaubt data:image/svg+xml (sanitisiert) oder eines von ${M.logoCount} Marken-Icons.`,
      tr: `data:image/svg+xml verisi (temizlenir) veya ${M.logoCount} hazır simgeden birini gönderin.`,
    },
  },
];

function buildParamsForLocale(locale: Locale): ApiParamSpec[] {
  return CORE_PARAMS_SHARED.map(({ field, type, defaultVal, notesByLoc }) => ({
    field,
    type,
    defaultVal,
    notes: notesByLoc[locale],
  }));
}

export const developersContent: Record<Locale, DevelopersLocaleContent> = {
  en: {
    breadcrumb: 'Developer API Docs',
    badge: 'REST API · ZERO-RETENTION',
    heading: 'QR Code REST API & Developer Reference',
    lead: `Generate custom ISO/IEC 18004 PNGs up to ${M.maxPngPx}px, pure vector SVG paths, 300 DPI sRGB print PDFs, and 50-item ZIP archives over stateless HTTPS endpoints with zero disk storage.`,
    baseUrlLabel: 'Production API Origin',
    privacyBadge: 'Cache-Control: private, no-store · No DB Logs',
    endpointsTitle: '1. Endpoints & Rate Limits',
    endpointsIntro: 'All generator endpoints return raw binary streams directly in memory with Cache-Control: private, no-store headers and never store user payloads to disk or cross-user caches.',
    tableHeaders: { methodPath: 'Endpoint', rateLimit: 'Limit', output: 'MIME Type', behavior: 'Behavior & Headers' },
    endpoints: [
      { ...SHARED_ENDPOINTS_DATA.generate, summary: `Custom raster PNG export (10–${M.maxPngPx}px) supporting all ${M.dotCount} dots, frames, and halftones.`, headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.svg, summary: 'Pure vector SVG <path> stream across all dot/eye styles, gradients, and sanitized SVG logos.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.pdf, summary: 'PyMuPDF 300 DPI print-ready sRGB PDF with zero embedded raster images for pure vector designs.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.gif, summary: 'Ephemeral looping animated GIF89a export (5 preset motion effects).', headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.batch, summary: 'Generate 1 to 50 stylized PNG, SVG, or PDF codes inside a single ZIP archive with safe deduplicated names.', headersNote: 'max 50 items · private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.scan, summary: 'Multipart upload fallback decoder for heavily damaged PNG/JPEG/WebP images or PDFs (<= 10 MB).', headersNote: 'application/json matches[]' },
      { ...SHARED_ENDPOINTS_DATA.resolve, summary: 'SSRF-hardened hop-by-hop redirect resolver (5 hops max, IP pinning, CGNAT/private IP blocklist).', headersNote: 'JSON safety & destination' },
      { ...SHARED_ENDPOINTS_DATA.health, summary: 'Stateless liveness health probe returning {"status":"ok"}.', headersNote: '200 OK' },
    ],
    paramsTitle: '2. QRRequest Schema Reference',
    paramsIntro: 'Share identical JSON fields across /generate, /generate/svg, /generate/pdf, and inside /generate/batch.settings. Unknown extra fields are safely ignored.',
    paramHeaders: { field: 'Field', type: 'Type', defaultVal: 'Default', notes: 'Specification & Constraints' },
    params: buildParamsForLocale('en'),
    examplesTitle: '3. Copyable Request Examples',
    examplesIntro: 'Call endpoints directly with curl, Node/TypeScript fetch, or Python requests — no API key signup required for standard rate limits.',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    securityTitle: '4. Error Codes, Payload Limits & Security Boundaries',
    securityItems: [
      { code: '400 Bad Request', desc: 'Malformed Content-Length, invalid PDF header, batch > 50 items, or SSRF-blocked internal/loopback URL.' },
      { code: '413 Payload Too Large', desc: 'Hard 10 MB pure-ASGI streaming body limit across JSON requests and /scan multipart uploads.' },
      { code: '422 Unprocessable', desc: 'Pydantic V2 field validation failure (e.g., data > 4000 chars or target_size > 8192).' },
      { code: '429 Too Many Requests', desc: 'Per-IP SlowAPI rate limit triggered; response includes standard integer Retry-After header.' },
    ],
    faqTitle: 'Developer API FAQ',
    faqs: [
      {
        q: 'How can I verify SVG and PDF exports contain pure vectors?',
        a: 'Inspect the X-Vector-Mode HTTP response header ("pure" vs "hybrid"). Pure SVG responses contain vector <path> geometry without base64 <image> wrappers, and pure PDF responses contain zero embedded raster XObjects.',
      },
      {
        q: 'Are user QR payloads or logos cached or logged on the server?',
        a: 'No. Every /api/generator/generate* and /batch endpoint returns Cache-Control: private, no-store, renders ephemerally in RAM, and disables Swagger/OpenAPI introspection endpoints in production.',
      },
      {
        q: 'What is the maximum batch archive size?',
        a: 'Batch requests accept 1 to 50 items per ZIP request on /api/generator/generate/batch. Inside the web studio, all PNG and hybrid SVG batches run 100% locally in your browser without uploading your CSV.',
      },
    ],
    ctaTitle: 'Test Visually Inside QR Studio',
    ctaDesc: `Preview all ${M.dotCount} dot patterns, ${M.eyeFrameCount} eye frames, and live WCAG contrast warnings before automating requests.`,
    ctaStudioBtn: 'Open QR Studio',
  },
  es: {
    breadcrumb: 'Documentación API',
    badge: 'API REST · RETENCIÓN CERO',
    heading: 'API REST de Códigos QR y Guía Técnica',
    lead: `Genera PNG ISO/IEC 18004 hasta ${M.maxPngPx}px, SVG vectoriales puros, PDF sRGB a 300 DPI y archivos ZIP de hasta 50 códigos mediante endpoints HTTPS sin estado y sin almacenamiento en disco.`,
    baseUrlLabel: 'Origen API en Producción',
    privacyBadge: 'Cache-Control: private, no-store · Sin Logs DB',
    endpointsTitle: '1. Endpoints y Límites de Frecuencia',
    endpointsIntro: 'Todos los endpoints devuelven binarios directamente desde memoria con Cache-Control: private, no-store y nunca guardan datos de usuario en disco.',
    tableHeaders: { methodPath: 'Endpoint', rateLimit: 'Límite', output: 'MIME', behavior: 'Comportamiento y Cabeceras' },
    endpoints: [
      { ...SHARED_ENDPOINTS_DATA.generate, summary: `Exportación PNG rasterizada (10–${M.maxPngPx}px) con ${M.dotCount} estilos de puntos, marcos y halftone.`, headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.svg, summary: 'Flujo SVG <path> vectorial puro con degradados y logotipos SVG sanitizados.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.pdf, summary: 'PDF PyMuPDF sRGB a 300 DPI listo para imprenta con cero imágenes raster en modo puro.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.gif, summary: 'Exportación GIF89a animada efímera (5 efectos de movimiento).', headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.batch, summary: 'Genera de 1 a 50 códigos PNG, SVG o PDF en un ZIP con nombres únicos seguros.', headersNote: 'máx 50 ítems · private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.scan, summary: 'Decodificador multipart auxiliar para imágenes muy dañadas o PDFs (<= 10 MB).', headersNote: 'application/json results[]' },
      { ...SHARED_ENDPOINTS_DATA.resolve, summary: 'Inspector de redirecciones con bloqueo SSRF por IP y salto manual (máx. 5 saltos).', headersNote: 'JSON seguridad y destino' },
      { ...SHARED_ENDPOINTS_DATA.health, summary: 'Comprobación de disponibilidad sin estado {"status":"ok"}.', headersNote: '200 OK' },
    ],
    paramsTitle: '2. Esquema QRRequest',
    paramsIntro: 'Comparte los mismos campos JSON en /generate, /generate/svg, /generate/pdf y dentro de /generate/batch.settings.',
    paramHeaders: { field: 'Campo', type: 'Tipo', defaultVal: 'Por defecto', notes: 'Especificación y Reglas' },
    params: buildParamsForLocale('es'),
    examplesTitle: '3. Ejemplos Listos para Copiar',
    examplesIntro: 'Invoca los endpoints con curl, fetch o Python requests sin necesidad de registro previo para uso estándar.',
    copyBtn: 'Copiar',
    copiedBtn: 'Copiado',
    securityTitle: '4. Códigos de Error y Límites de Seguridad',
    securityItems: [
      { code: '400 Bad Request', desc: 'Content-Length inválido, cabecera PDF corrupta, lote > 50 ítems o URL interna bloqueada por SSRF.' },
      { code: '413 Payload Too Large', desc: 'Límite estricto ASGI de 10 MB en flujo JSON y subidas /scan.' },
      { code: '422 Unprocessable', desc: 'Error de validación Pydantic V2 (p. ej., data > 4000 caracteres o target_size > 8192).' },
      { code: '429 Too Many Requests', desc: 'Límite por IP alcanzado; incluye cabecera entera estándar Retry-After.' },
    ],
    faqTitle: 'Preguntas Frecuentes de la API',
    faqs: [
      {
        q: '¿Cómo compruebo si mi SVG o PDF es vector puro?',
        a: 'Revisa la cabecera HTTP X-Vector-Mode ("pure" vs "hybrid"). En modo pure, el SVG usa trazados <path> sin <image> base64 y el PDF contiene cero objetos raster.',
      },
      {
        q: '¿Se almacenan o registran las URLs y logos enviados?',
        a: 'No. Todos los endpoints devuelven Cache-Control: private, no-store, procesan exclusivamente en RAM efímera y desactivan /docs y /openapi.json en producción.',
      },
      {
        q: '¿Cuál es el límite por petición de lote ZIP?',
        a: 'Cada llamada a /api/generator/generate/batch admite entre 1 y 50 ítems. En el estudio web, todos los lotes PNG y SVG híbridos se empaquetan localmente en el navegador sin enviar tu CSV.',
      },
    ],
    ctaTitle: 'Pruébalo Visualmente en QR Studio',
    ctaDesc: `Explora los ${M.dotCount} estilos de puntos, ${M.eyeFrameCount} marcos de ojos y alertas de contraste WCAG antes de automatizar.`,
    ctaStudioBtn: 'Abrir QR Studio',
  },
  pt: {
    breadcrumb: 'Documentação da API',
    badge: 'API REST · RETENÇÃO ZERO',
    heading: 'API REST de QR Code para Desenvolvedores',
    lead: `Gere PNGs ISO/IEC 18004 até ${M.maxPngPx}px, SVG vetorial puro, PDF sRGB 300 DPI e arquivos ZIP com até 50 códigos via endpoints HTTPS sem estado e sem gravação em disco.`,
    baseUrlLabel: 'Origem da API em Produção',
    privacyBadge: 'Cache-Control: private, no-store · Sem Banco',
    endpointsTitle: '1. Endpoints e Limites de Requisição',
    endpointsIntro: 'Todos os endpoints retornam fluxos binários diretamente da memória com Cache-Control: private, no-store e nunca armazenam dados de usuários.',
    tableHeaders: { methodPath: 'Endpoint', rateLimit: 'Limite', output: 'MIME Type', behavior: 'Comportamento e Cabeçalhos' },
    endpoints: [
      { ...SHARED_ENDPOINTS_DATA.generate, summary: `Exportação PNG (10–${M.maxPngPx}px) com ${M.dotCount} estilos de pontos, molduras e halftone.`, headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.svg, summary: 'SVG vetorial puro (<path>) com degradês e logotipos SVG sanitizados.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.pdf, summary: 'PDF PyMuPDF sRGB 300 DPI para gráfica com zero bitmaps no modo vetorial puro.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.gif, summary: 'Exportação GIF89a animada efêmera com 5 estilos de movimento.', headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.batch, summary: 'Gera de 1 a 50 QR codes PNG, SVG ou PDF em um arquivo ZIP com nomes deduplicados.', headersNote: 'máx 50 itens · private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.scan, summary: 'Decodificador multipart auxiliar para imagens danificadas ou PDFs (<= 10 MB).', headersNote: 'application/json results[]' },
      { ...SHARED_ENDPOINTS_DATA.resolve, summary: 'Inspetor de redirecionamentos com proteção SSRF e fixação de IP (máx. 5 saltos).', headersNote: 'JSON segurança e destino' },
      { ...SHARED_ENDPOINTS_DATA.health, summary: 'Sonda de disponibilidade sem estado {"status":"ok"}.', headersNote: '200 OK' },
    ],
    paramsTitle: '2. Referência do Esquema QRRequest',
    paramsIntro: 'Use o mesmo JSON em /generate, /generate/svg, /generate/pdf e dentro de /generate/batch.settings.',
    paramHeaders: { field: 'Campo', type: 'Tipo', defaultVal: 'Padrão', notes: 'Especificação e Limites' },
    params: buildParamsForLocale('pt'),
    examplesTitle: '3. Exemplos Prontos (curl / JS / Python)',
    examplesIntro: 'Integre rapidamente sem necessidade de cadastro ou chaves de API dentro dos limites padrão por IP.',
    copyBtn: 'Copiar',
    copiedBtn: 'Copiado',
    securityTitle: '4. Códigos de Erro e Segurança',
    securityItems: [
      { code: '400 Bad Request', desc: 'Content-Length inválido, cabeçalho PDF incorreto, lote > 50 itens ou URL interna bloqueada (SSRF).' },
      { code: '413 Payload Too Large', desc: 'Limite rígido ASGI de 10 MB para payloads JSON e uploads em /scan.' },
      { code: '422 Unprocessable', desc: 'Erro de validação Pydantic V2 (ex.: data > 4000 chars ou target_size > 8192).' },
      { code: '429 Too Many Requests', desc: 'Limite por IP atingido; resposta inclui o cabeçalho Retry-After em segundos.' },
    ],
    faqTitle: 'Dúvidas Frequentes da API',
    faqs: [
      {
        q: 'Como confirmar se o SVG ou PDF é realmente vetorial?',
        a: 'Verifique o cabeçalho HTTP X-Vector-Mode ("pure" vs "hybrid"). No modo pure, o SVG possui geometria <path> pura sem <image> embutida e o PDF não contém imagens raster.',
      },
      {
        q: 'Os payloads enviados ficam salvos ou em cache?',
        a: 'Não. Todos os endpoints enviam Cache-Control: private, no-store, processam apenas em RAM volátil e mantêm /docs e /openapi.json desativados em produção.',
      },
      {
        q: 'Quantos QR codes posso gerar por chamada em lote?',
        a: 'O endpoint /api/generator/generate/batch aceita de 1 a 50 itens por arquivo ZIP. No navegador, todos os lotes PNG e SVG híbridos são montados localmente sem enviar seu CSV.',
      },
    ],
    ctaTitle: 'Teste Visualmente no Estúdio',
    ctaDesc: `Ajuste os ${M.dotCount} estilos de pontos, ${M.eyeFrameCount} molduras e contrastes WCAG antes de automatizar.`,
    ctaStudioBtn: 'Abrir QR Studio',
  },
  de: {
    breadcrumb: 'Entwickler-API-Doku',
    badge: 'REST API · ZERO-RETENTION',
    heading: 'QR-Code REST API & Entwickler-Referenz',
    lead: `Erstellen Sie ISO/IEC-18004-PNGs bis ${M.maxPngPx}px, echte Vektor-SVG-Pfade, druckfertige 300-DPI-sRGB-PDFs und 50er-ZIP-Archive über zustandslose HTTPS-Endpunkte ohne Datenspeicherung.`,
    baseUrlLabel: 'Produktions-API-Basis',
    privacyBadge: 'Cache-Control: private, no-store · Keine DB-Logs',
    endpointsTitle: '1. Endpunkte & Rate-Limits',
    endpointsIntro: 'Alle Generierungs-Endpunkte liefern Binärströme direkt aus dem Arbeitsspeicher mit Cache-Control: private, no-store und speichern keine Nutzdaten.',
    tableHeaders: { methodPath: 'Endpunkt', rateLimit: 'Limit', output: 'MIME-Typ', behavior: 'Verhalten & Header' },
    endpoints: [
      { ...SHARED_ENDPOINTS_DATA.generate, summary: `Raster-PNG-Export (10–${M.maxPngPx}px) mit ${M.dotCount} Punktstilen, Rahmen und Halftone.`, headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.svg, summary: 'Reiner Vektor-SVG-<path>-Stream mit Verläufen und bereinigten SVG-Logos.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.pdf, summary: 'PyMuPDF-300-DPI-sRGB-PDF ohne eingebettete Rasterbilder im Pure-Vektor-Modus.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.gif, summary: 'Animierter GIF89a-Export in Schleife (5 Bewegungseffekte).', headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.batch, summary: 'Erstellt 1 bis 50 PNG-, SVG- oder PDF-Codes in einem deduplizierten ZIP-Archiv.', headersNote: 'max. 50 · private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.scan, summary: 'Multipart-Decoder-Fallback für stark beschädigte Bilder oder PDFs (<= 10 MB).', headersNote: 'application/json results[]' },
      { ...SHARED_ENDPOINTS_DATA.resolve, summary: 'SSRF-gehärteter Redirect-Resolver (max. 5 Hops, IP-Pinning, Private-IP-Sperre).', headersNote: 'JSON Ziel-Check' },
      { ...SHARED_ENDPOINTS_DATA.health, summary: 'Zustandsloser Health-Check mit Antwort {"status":"ok"}.', headersNote: '200 OK' },
    ],
    paramsTitle: '2. QRRequest Schema-Referenz',
    paramsIntro: 'Verwenden Sie dieselben JSON-Felder für /generate, /generate/svg, /generate/pdf sowie /generate/batch.settings.',
    paramHeaders: { field: 'Feld', type: 'Typ', defaultVal: 'Standard', notes: 'Spezifikation & Grenzen' },
    params: buildParamsForLocale('de'),
    examplesTitle: '3. Kopierfertige Code-Beispiele',
    examplesIntro: 'Rufen Sie Endpunkte direkt mit curl, Node fetch oder Python requests auf — ohne Registrierung innerhalb der Standardlimits.',
    copyBtn: 'Kopieren',
    copiedBtn: 'Kopiert',
    securityTitle: '4. Fehlercodes & Sicherheitsgrenzen',
    securityItems: [
      { code: '400 Bad Request', desc: 'Ungültiges Content-Length, falscher PDF-Header, Batch > 50 Einträge oder SSRF-blockierte URL.' },
      { code: '413 Payload Too Large', desc: 'Strikte 10-MB-ASGI-Streamgrenze für JSON-Anfragen und /scan-Uploads.' },
      { code: '422 Unprocessable', desc: 'Pydantic-V2-Validierungsfehler (z. B. data > 4000 Zeichen oder target_size > 8192).' },
      { code: '429 Too Many Requests', desc: 'IP-Rate-Limit erreicht; enthält einen ganzzahligen Retry-After-Header.' },
    ],
    faqTitle: 'Häufige API-Fragen',
    faqs: [
      {
        q: 'Wie erkenne ich, ob SVG und PDF reine Vektoren enthalten?',
        a: 'Prüfen Sie den Header X-Vector-Mode ("pure" vs. "hybrid"). Im Pure-Modus enthält SVG reine <path>-Geometrie ohne Base64-<image> und PDF enthält null Raster-XObjects.',
      },
      {
        q: 'Werden QR-Inhalte oder Logos auf dem Server zwischengespeichert?',
        a: 'Nein. Jeder Generierungsendpunkt setzt Cache-Control: private, no-store, arbeitet flüchtig im RAM und deaktiviert /docs sowie /openapi.json in der Produktion.',
      },
      {
        q: 'Wie groß darf ein Batch-ZIP-Request maximal sein?',
        a: '/api/generator/generate/batch akzeptiert 1 bis 50 Einträge pro Anfrage. Im Browser-Studio werden alle PNG- und Hybrid-SVG-Stapel komplett lokal ohne Upload verpackt.',
      },
    ],
    ctaTitle: 'Visuell im QR-Studio testen',
    ctaDesc: `Kombinieren Sie alle ${M.dotCount} Punktmuster, ${M.eyeFrameCount} Rahmen und Live-WCAG-Checks vor der API-Automatisierung.`,
    ctaStudioBtn: 'QR-Studio öffnen',
  },
  tr: {
    breadcrumb: 'Geliştirici API Belgeleri',
    badge: 'REST API · SIFIR KAYIT',
    heading: 'QR Kod REST API ve Geliştirici Başvurusu',
    lead: `${M.maxPngPx}px’e kadar ISO/IEC 18004 PNG, saf vektörel SVG, 300 DPI sRGB baskı PDF’i ve 50 öğeli ZIP arşivlerini disk kaydı olmadan durumsuz HTTPS uç noktalarıyla üretin.`,
    baseUrlLabel: 'Üretim API Adresi',
    privacyBadge: 'Cache-Control: private, no-store · Veritabanı Yok',
    endpointsTitle: '1. Uç Noktalar ve Hız Sınırları',
    endpointsIntro: 'Tüm üretim uç noktaları çıktıları Cache-Control: private, no-store başlığıyla bellekten doğrudan döndürür; kullanıcı verilerini diske kaydetmez.',
    tableHeaders: { methodPath: 'Uç Nokta', rateLimit: 'Limit', output: 'MIME Türü', behavior: 'Davranış ve Başlıklar' },
    endpoints: [
      { ...SHARED_ENDPOINTS_DATA.generate, summary: `Özel PNG dışa aktarma (10–${M.maxPngPx}px); ${M.dotCount} nokta stili, çerçeve ve halftone destekler.`, headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.svg, summary: 'Renk geçişleri ve temizlenmiş SVG logolarla saf vektörel SVG <path> akışı.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.pdf, summary: 'Saf vektör modunda sıfır gömülü bitmap içeren PyMuPDF 300 DPI sRGB PDF.', headersNote: 'X-Vector-Mode: pure | hybrid' },
      { ...SHARED_ENDPOINTS_DATA.gif, summary: 'Geçici döngülü hareketli GIF89a çıktısı (5 animasyon stili).', headersNote: 'Cache-Control: private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.batch, summary: 'Tekil ve güvenli dosya adlarıyla tek ZIP içinde 1–50 arası PNG, SVG veya PDF üretir.', headersNote: 'maks 50 öğe · private, no-store' },
      { ...SHARED_ENDPOINTS_DATA.scan, summary: 'Hasarlı görseller veya PDF’ler (<= 10 MB) için multipart yedek çözümleyici.', headersNote: 'application/json results[]' },
      { ...SHARED_ENDPOINTS_DATA.resolve, summary: 'IP sabitlemeli ve özel IP engelli SSRF korumalı yönlendirme denetleyicisi.', headersNote: 'JSON güvenlik özeti' },
      { ...SHARED_ENDPOINTS_DATA.health, summary: 'Durumsuz sağlık kontrolü ({"status":"ok"}).', headersNote: '200 OK' },
    ],
    paramsTitle: '2. QRRequest Şema Başvurusu',
    paramsIntro: '/generate, /generate/svg, /generate/pdf ve /generate/batch.settings içinde aynı JSON alanlarını kullanın.',
    paramHeaders: { field: 'Alan', type: 'Tür', defaultVal: 'Varsayılan', notes: 'Özellikler ve Sınırlar' },
    params: buildParamsForLocale('tr'),
    examplesTitle: '3. Kopyalanabilir Örnek İstekler',
    examplesIntro: 'Standart hız sınırları dahilinde API anahtarı almadan curl, Node fetch veya Python requests ile çağırın.',
    copyBtn: 'Kopyala',
    copiedBtn: 'Kopyalandı',
    securityTitle: '4. Hata Kodları ve Güvenlik Sınırları',
    securityItems: [
      { code: '400 Bad Request', desc: 'Hatalı Content-Length, geçersiz PDF başlığı, 50 üzeri toplu öğe veya SSRF engelli URL.' },
      { code: '413 Payload Too Large', desc: 'JSON ve /scan yüklemeleri için 10 MB ASGI akış gövde sınırı.' },
      { code: '422 Unprocessable', desc: 'Pydantic V2 doğrulama hatası (ör. data > 4000 karakter veya target_size > 8192).' },
      { code: '429 Too Many Requests', desc: 'IP hız sınırı aşıldı; standart tamsayı Retry-After başlığı döner.' },
    ],
    faqTitle: 'Geliştirici API SSS',
    faqs: [
      {
        q: 'SVG ve PDF çıktılarının saf vektör olduğunu nasıl doğrularım?',
        a: 'X-Vector-Mode HTTP yanıt başlığını ("pure" vs "hybrid") kontrol edin. Pure modunda SVG base64 <image> sarmalayıcısı olmadan <path> geometrisi, PDF ise sıfır raster nesne içerir.',
      },
      {
        q: 'Gönderilen QR verileri veya logolar sunucuda önbelleğe alınır mı?',
        a: 'Hayır. Tüm üretim uç noktaları Cache-Control: private, no-store başlığı döner, bellekte anlık işler ve üretimde /docs ile /openapi.json uçlarını kapatır.',
      },
      {
        q: 'Toplu ZIP isteği en fazla kaç kod alabilir?',
        a: '/api/generator/generate/batch isteği başına 1–50 öğe kabul eder. Web stüdyosunda tüm PNG ve hibrit SVG paketleri CSV yüklemeden tarayıcıda yerel üretilir.',
      },
    ],
    ctaTitle: 'QR Stüdyo’da Görsel Olarak Deneyin',
    ctaDesc: `API otomasyonundan önce ${M.dotCount} nokta desenini, ${M.eyeFrameCount} göz çerçevesini ve WCAG kontrast uyarılarını önizleyin.`,
    ctaStudioBtn: 'QR Stüdyo’yu Aç',
  },
};
