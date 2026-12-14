import fs from 'fs';
import path from 'path';

console.log('╔═══════════════════════════════════════════════════╗');
console.log('║   GENERATECUSTOMQR — MULTILINGUAL SEO AUDITOR     ║');
console.log('╚═══════════════════════════════════════════════════╝\n');

const locales = ['en', 'es', 'pt', 'de', 'tr'];
const pagesDir = path.resolve('src/pages');
const templatesDir = path.resolve('src/page-templates');
const blogBaseDir = path.resolve('src/content/blog');

let totalChecks = 0;
let errors = [];
let warnings = [];

// 1. Audit Page Templates
console.log('🔍 Auditing Reusable Page Templates (src/page-templates)...');
const templateFiles = fs.readdirSync(templatesDir).filter(f => f.endsWith('.astro'));
templateFiles.forEach(file => {
  const content = fs.readFileSync(path.join(templatesDir, file), 'utf8');
  totalChecks += 2;

  // Check if BaseLayout or LegalLayout is used
  if (!content.includes('BaseLayout') && !content.includes('LegalLayout')) {
    errors.push(`[template/${file}] Missing BaseLayout or LegalLayout wrapper`);
  }

  // Check if all 4 locales are handled or if i18n utils are imported
  if (!content.includes('Locale') && !content.includes('locale')) {
    warnings.push(`[template/${file}] Locale prop might not be utilized`);
  }
});

// 2. Audit All Localized Route Pages
console.log('🔍 Auditing Localized Routes (src/pages)...');
const scanPages = (dir, prefix = '') => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.join(prefix, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'api') {
        scanPages(fullPath, relPath);
      }
    } else if (entry.name.endsWith('.astro')) {
      totalChecks += 1;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.trim().length === 0) {
        errors.push(`[page/${relPath}] Empty Astro page file`);
      }
    }
  }
};
scanPages(pagesDir);

// 3. Audit Blog Posts across EN, ES, PT, DE, TR
console.log('🔍 Auditing Multilingual Blog Posts (100 articles across EN, ES, PT, DE, TR)...');
const blogDirs = [
  { locale: 'en', dir: blogBaseDir },
  { locale: 'es', dir: path.join(blogBaseDir, 'es') },
  { locale: 'pt', dir: path.join(blogBaseDir, 'pt') },
  { locale: 'de', dir: path.join(blogBaseDir, 'de') },
  { locale: 'tr', dir: path.join(blogBaseDir, 'tr') }
];

blogDirs.forEach(({ locale, dir }) => {
  if (!fs.existsSync(dir)) {
    errors.push(`[blog] Missing directory for locale ${locale}: ${dir}`);
    return;
  }
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
  files.forEach(file => {
    const content = fs.readFileSync(path.join(dir, file), 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    
    totalChecks += 3;

    if (!fmMatch) {
      errors.push(`[blog/${locale}/${file}] Missing YAML frontmatter`);
      return;
    }

    const fm = fmMatch[1];
    const titleMatch = fm.match(/title:\s*["']?([^"'\r\n]+)["']?/);
    const descMatch = fm.match(/description:\s*["']?([^\r\n]+?)["']?\s*$/m);

    const title = titleMatch ? titleMatch[1] : null;
    const desc = descMatch ? descMatch[1].replace(/^["']|["']$/g, '').trim() : null;

    if (!title) errors.push(`[blog/${locale}/${file}] Missing frontmatter title`);
    if (!desc) errors.push(`[blog/${locale}/${file}] Missing frontmatter description`);
    if (desc && desc.length > 152) {
      errors.push(`[blog/${locale}/${file}] Meta description exceeds 152 chars (${desc.length}) — triggers BaseLayout mid-sentence truncation`);
    }

    const hasInternalLink = content.includes('](/') || content.includes('href="/');
    if (!hasInternalLink) {
      warnings.push(`[blog/${locale}/${file}] Recommended internal link to QR generator tool pages`);
    }
  });
});

// 4. Audit i18n Translation Files & Keys
console.log('🔍 Auditing Translation Dictionaries (EN, ES, PT, DE)...');
const localesDir = path.resolve('src/i18n/locales');
const seoDir = path.resolve('src/i18n/seo');

locales.forEach(loc => {
  totalChecks += 2;
  const localeFile = path.join(localesDir, `${loc}.json`);
  const seoFile = path.join(seoDir, `${loc}.json`);

  if (!fs.existsSync(localeFile)) {
    errors.push(`[i18n] Missing locale dictionary: ${loc}.json`);
  } else {
    try {
      const data = JSON.parse(fs.readFileSync(localeFile, 'utf8'));
      if (!data.studio || !data.nav || !data.footer) {
        errors.push(`[i18n] Incomplete top-level keys in ${loc}.json`);
      }
    } catch (e) {
      errors.push(`[i18n] Syntax error in ${loc}.json: ${e.message}`);
    }
  }

  if (!fs.existsSync(seoFile)) {
    errors.push(`[seo] Missing SEO metadata: ${loc}.json`);
  } else {
    try {
      const data = JSON.parse(fs.readFileSync(seoFile, 'utf8'));
      if (!data.home || !data.scanner) {
        errors.push(`[seo] Missing home or scanner SEO in ${loc}.json`);
      }
      for (const pageKey of ['home', 'scanner']) {
        const rawDesc = data[pageKey]?.description;
        if (typeof rawDesc === 'string') {
          const resolved = rawDesc
            .replace(/\{dotCount\}/g, '47')
            .replace(/\{maxPngPx\}/g, '8192')
            .replace(/\{textStyleCount\}/g, '57');
          if (resolved.length > 152) {
            errors.push(`[seo/${loc}.json] ${pageKey}.description exceeds 152 chars (${resolved.length})`);
          }
        }
      }
    } catch (e) {
      errors.push(`[seo] Syntax error in seo/${loc}.json: ${e.message}`);
    }
  }
});

// 5. Audit Google Search Console Technical Files
console.log('🔍 Auditing Search Console Technical Configuration (robots.txt, _redirects, _headers)...');
const robotsFile = path.resolve('public/robots.txt');
const redirectsFile = path.resolve('public/_redirects');
const headersFile = path.resolve('public/_headers');

totalChecks += 3;
if (!fs.existsSync(robotsFile)) {
  errors.push('[gsc] Missing public/robots.txt');
} else {
  const robotsContent = fs.readFileSync(robotsFile, 'utf8');
  if (!robotsContent.includes('Sitemap: https://generatecustomqr.com/sitemap-index.xml')) {
    errors.push('[gsc/robots.txt] Missing primary sitemap-index.xml directive');
  }
}

if (!fs.existsSync(redirectsFile)) {
  errors.push('[gsc] Missing public/_redirects');
} else {
  const redContent = fs.readFileSync(redirectsFile, 'utf8');
  if (!redContent.includes('www.generatecustomqr.com')) {
    warnings.push('[gsc/_redirects] Recommended WWW to non-WWW canonical redirect');
  }
}

if (!fs.existsSync(headersFile)) {
  warnings.push('[gsc] Missing public/_headers for staging noindex');
} else {
  const hdrContent = fs.readFileSync(headersFile, 'utf8');
  if (!hdrContent.includes('noindex')) {
    warnings.push('[gsc/_headers] Recommended X-Robots-Tag: noindex for preview deployments');
  }
}

// 6. Audit Against Fake Ratings / AggregateRating Schema Violations
console.log('🔍 Auditing for Fake Ratings & Schema Compliance...');
const componentsDir = path.resolve('src/components');
const scanForRatings = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
      scanForRatings(fullPath);
    } else if (entry.name.endsWith('.astro') || entry.name.endsWith('.json') || entry.name.endsWith('.tsx')) {
      totalChecks += 1;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (/aggregateRating|ratingValue|ratingCount|reviewCount|worstRating|bestRating/i.test(content)) {
        errors.push(`[fake-ratings/${entry.name}] Found prohibited aggregateRating schema property`);
      }
      if (/4\.9\s*\/\s*5|4\.8\s*\/\s*5|5\.0\s*\/\s*5/i.test(content)) {
        errors.push(`[fake-ratings/${entry.name}] Found prohibited hardcoded score rating`);
      }
    }
  }
};
scanForRatings(templatesDir);
scanForRatings(componentsDir);
scanForRatings(localesDir);

// 7. Audit Feature Count Parity & Required UI Keys Across 5 Locales
console.log('🔍 Auditing Studio Metric Parity & Required Landing/Studio Keys...');
const optionsPath = path.resolve('src/data/options.ts');
const templatesPath = path.resolve('src/data/templates.ts');
const logosPath = path.resolve('src/data/presetLogoSvgs.ts');
const contentTypesPath = path.resolve('src/data/contentTypes.ts');
const metricNumbersPath = path.resolve('src/data/studioMetricNumbers.ts');

const optionsSrc = fs.readFileSync(optionsPath, 'utf8');
const templatesSrc = fs.readFileSync(templatesPath, 'utf8');
const logosSrc = fs.readFileSync(logosPath, 'utf8');
const contentTypesSrc = fs.readFileSync(contentTypesPath, 'utf8');
const metricNumbersSrc = fs.readFileSync(metricNumbersPath, 'utf8');

const countArrayItems = (src, exportName, excludeNone = false, quoteChar = '"') => {
  const m = src.match(new RegExp(`export const ${exportName}\\s*=\\s*\\[([\\s\\S]*?)\\]`));
  if (!m) return 0;
  const re = quoteChar === "'" ? /'([^']+)'/g : /"([^"]+)"/g;
  const items = m[1].match(re) || [];
  return excludeNone ? items.filter((i) => i !== `${quoteChar}none${quoteChar}`).length : items.length;
};

const actualMetrics = {
  dotCount: countArrayItems(optionsSrc, 'DOT_STYLES'),
  eyeFrameCount: countArrayItems(optionsSrc, 'EYE_FRAME_STYLES'),
  eyeballCount: countArrayItems(optionsSrc, 'EYEBALL_STYLES'),
  frameCount: countArrayItems(optionsSrc, 'FRAME_STYLES', true),
  textStyleCount: countArrayItems(optionsSrc, 'TEXT_STYLES', true),
  silhouetteCount: countArrayItems(optionsSrc, 'SILHOUETTE_STYLES', true),
  templateCount: (templatesSrc.match(/^\s{2}\{\s*\r?\n\s{4}name:\s*"/gm) || []).length,
  logoCount: ((logosSrc.match(/export const PRESET_LOGO_BRAND_COLORS[\s\S]*?=\s*\{([\s\S]*?)\};/)?.[1] || '').match(/^\s*[A-Za-z0-9_]+\s*:/gm) || []).length,
  contentTypeCount: countArrayItems(contentTypesSrc, 'QR_CONTENT_TYPE_IDS', false, "'"),
};
actualMetrics.totalFramesCount = actualMetrics.frameCount + actualMetrics.textStyleCount;

Object.entries(actualMetrics).forEach(([k, v]) => {
  totalChecks += 1;
  const match = metricNumbersSrc.match(new RegExp(`${k}:\\s*(\\d+)`));
  const declared = match ? Number(match[1]) : -1;
  if (declared !== v) {
    errors.push(`[metrics/studioMetricNumbers.ts] ${k}=${declared} does not match live catalog (${v})`);
  }
});

console.log(
  `   Live engine counts: ${actualMetrics.dotCount} dots, ${actualMetrics.eyeFrameCount} eye frames, ` +
  `${actualMetrics.eyeballCount} eyeballs, ${actualMetrics.textStyleCount} CTA frames, ` +
  `${actualMetrics.templateCount} templates, ${actualMetrics.logoCount} logos, ${actualMetrics.contentTypeCount} content types`
);

const requiredKeys = [
  'nav.brandTagline',
  'studio.content.categories.essentials',
  'studio.content.categories.messagingApps',
  'studio.labels.templateApplied',
  'landing.introTitle',
  'landing.introSub',
  'landing.stats.printSpec',
  'landing.showcase.kicker',
  'landing.showcase.title',
  'landing.showcase.applyCta',
  'landing.showcase.browseAll',
  'landing.faq.sub',
  'landing.faq.guideLink',
  'landing.toolOverviewTitle',
  'studio.logo.uploadedPreviewAlt',
  'blog.updatedOn',
  'blog.editorialReviewed',
  'blog.updatedGuidesBadge',
];

const staleCountPatterns = [
  { re: /\b39\b/, label: 'stale count 39' },
  { re: /\b46\b/, label: 'stale count 46 (should be 70 icons)' },
  { re: /\b47\b/, label: 'stale count 47 (should be 49 dots)' },
  { re: /\b51\b/, label: 'stale count 51' },
  { re: /\b121\b/, label: 'stale count 121 (should be 159 templates)' },
  { re: /\b4096\b/, label: 'stale max PNG 4096' },
  { re: /\b40\+/, label: 'stale 40+ count' },
  { re: /\b19\s+(?:eye|marcos|molduras|Augen|göz)/i, label: 'stale 19 eye frames' },
  { re: /\b23\s+(?:eyeball|patrones|formatos|Augen|göz)/i, label: 'stale 23 eyeballs' },
  { re: /\b28\s+(?:eye|göz)/i, label: 'stale 28 eye patterns' },
  { re: /\b38\s+(?:eye|Ecken|marcos|molduras|göz)/i, label: 'stale 38 eye frames (should be 63)' },
  { re: /\b34\s+(?:eyeball|Mittelpunkt|centros|estilos de centro|göz bebeği)/i, label: 'stale 34 eyeballs (should be 52)' },
  { re: /\b(?:up to|hasta|até|bis zu)\s+500\b|500['’]e\s+kadar|500\s+(?:adede|QR)/i, label: 'stale 500 batch claim (max 50)' },
];

locales.forEach((loc) => {
  const locData = JSON.parse(fs.readFileSync(path.join(localesDir, `${loc}.json`), 'utf8'));
  const seoData = JSON.parse(fs.readFileSync(path.join(seoDir, `${loc}.json`), 'utf8'));

  requiredKeys.forEach((dotKey) => {
    totalChecks += 1;
    const val = dotKey.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), locData);
    if (typeof val !== 'string' || val.trim().length === 0) {
      errors.push(`[i18n/${loc}.json] Missing required key: ${dotKey}`);
    }
  });

  const scopedText = JSON.stringify({
    landing_intro: locData.landing?.introTitle,
    landing_heroSub: locData.landing?.heroSub,
    landing_stats: locData.landing?.stats,
    landing_showcase: locData.landing?.showcase,
    landing_features: locData.landing?.features,
    landing_simpleFeatures: locData.landing?.simpleFeatures,
    studio_mode: { switchToPro: locData.studio?.mode?.switchToPro, proDesc: locData.studio?.mode?.proDesc },
    studio_logo: locData.studio?.logo?.searchIcons,
    studio_halftone: locData.studio?.halftone?.searchLogos,
    studio_batch: locData.studio?.forms?.batch?.sub,
    blog_cta: locData.blog?.ctaDesc,
    how_to_use: locData.howToUse,
    seo_home: seoData.home,
  });

  staleCountPatterns.forEach(({ re, label }) => {
    totalChecks += 1;
    if (re.test(scopedText)) {
      errors.push(`[parity/${loc}] Found ${label} in locale/SEO copy — sync with STUDIO_METRICS`);
    }
  });

  // Require dynamic {metricKey} tokens in scoped locale UI/SEO copy instead of hardcoded numbers
  totalChecks += 1;
  if (!scopedText.includes('{dotCount}') || !scopedText.includes('{logoCount}') || !scopedText.includes('{contentTypeCount}')) {
    errors.push(`[parity/${loc}] Missing required {dotCount}/{logoCount}/{contentTypeCount} interpolation tokens in scoped locale/SEO JSON`);
  }
});

// Scan Astro page templates and blog markdown content for leaked stale counts
const contentStalePatterns = [
  { re: /\b(?:39|51|121)\b/, label: 'stale metric count (39/51/121)' },
  { re: /\b47(?:\s+|-)(?:dot|Punkt|estilo|padr|nokta|style|Stil)/i, label: 'stale 47 dot count (should be 49)' },
  { re: /\b38\s+(?:eye|Augen|marco|moldura|göz)/i, label: 'stale 38 eye frame count (should be 63)' },
  { re: /\b34\s+(?:eyeball|Mittelpunkt|centros|estilos de centro|göz bebeği)/i, label: 'stale 34 eyeball count (should be 52)' },
  { re: /\b40\+|(?:über|más de|mais de)\s+40\b/i, label: 'stale 40+ count' },
  { re: /\b28\s+(?:eye|forma|Augen|göz)/i, label: 'stale 28 eye patterns' },
  { re: /\b4096\s*[×x]\s*4096\b/i, label: 'stale 4096x4096 max PNG claim' },
];

templateFiles.forEach((file) => {
  const raw = fs.readFileSync(path.join(templatesDir, file), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\bclass="[^"]*"/g, '');
  contentStalePatterns.forEach(({ re, label }) => {
    totalChecks += 1;
    if (re.test(raw)) {
      errors.push(`[parity/template/${file}] Found ${label} — sync with STUDIO_METRICS`);
    }
  });
});

blogDirs.forEach(({ locale, dir }) => {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).filter(f => f.endsWith('.md')).forEach((file) => {
    const cleaned = fs.readFileSync(path.join(dir, file), 'utf8')
      .replace(/Code[\s-]+39/gi, 'Code_Symbology')
      .replace(/^\s*keywords:.*$/gmi, '');
    contentStalePatterns.forEach(({ re, label }) => {
      totalChecks += 1;
      if (re.test(cleaned)) {
        errors.push(`[parity/blog/${locale}/${file}] Found ${label}`);
      }
    });
  });
});

console.log('\n===================================================');
console.log(`TOTAL AUDIT CHECKS: ${totalChecks}`);
console.log(`ERRORS: ${errors.length}`);
console.log(`WARNINGS: ${warnings.length}`);
console.log('===================================================\n');

if (errors.length > 0) {
  console.error('❌ CRITICAL SEO / I18N ERRORS:');
  errors.forEach(e => console.error('  - ' + e));
}

if (warnings.length > 0) {
  console.warn('⚠️ SEO OPTIMIZATION NOTICES:');
  warnings.forEach(w => console.warn('  - ' + w));
}

if (errors.length === 0) {
  console.log('✅ 100% PASS: ALL MULTILINGUAL SEO & I18N CHECKS PASSED WITH 0 ERRORS!');
  process.exit(0);
} else {
  process.exit(1);
}
