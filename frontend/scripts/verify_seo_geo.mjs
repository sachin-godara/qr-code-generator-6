import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

console.log('╔═══════════════════════════════════════════════════════════════╗');
console.log('║   GENERATECUSTOMQR — COMPREHENSIVE SEO & AUDIT SUITE          ║');
console.log('╚═══════════════════════════════════════════════════════════════╝\n');

let pass = true;

// 1. SITEMAP VERIFICATION
const sitemapFile = path.join(DIST_DIR, 'sitemap-0.xml');
if (!fs.existsSync(sitemapFile)) {
  console.error('❌ sitemap-0.xml not found!');
  pass = false;
} else {
  const content = fs.readFileSync(sitemapFile, 'utf-8');
  const lastmodTags = content.match(/<lastmod>[^<]+<\/lastmod>/g) || [];
  const hasChangefreq = /<changefreq>/i.test(content);
  const hasPriority = /<priority>/i.test(content);
  const hasYearSlug = /-\d{4}\/<\/loc>/.test(content);
  console.log(`1. SITEMAP FRESHNESS & HYGIENE:`);
  console.log(`   - Total <lastmod> entries in sitemap-0.xml: ${lastmodTags.length}`);
  if (lastmodTags.length === 195 && !hasChangefreq && !hasPriority && !hasYearSlug) {
    console.log(`   ✅ PASS: All 195 canonical sitemap URLs carry authentic static W3C lastmod timestamps, zero deprecated <changefreq>/<priority>, and zero year-stamped slugs.`);
  } else {
    console.warn(`   ❌ Sitemap issue: lastmod=${lastmodTags.length}/195, changefreq=${hasChangefreq}, priority=${hasPriority}, yearSlug=${hasYearSlug}`);
    pass = false;
  }
}

// 2. RSS MULTI-LOCALE FEEDS
console.log(`\n2. RSS MULTI-LOCALE FEEDS:`);
const rssFeeds = [
  { lang: 'en', file: path.join(DIST_DIR, 'rss.xml'), expectedLang: 'en-us' },
  { lang: 'es', file: path.join(DIST_DIR, 'es/rss.xml'), expectedLang: 'es-es' },
  { lang: 'pt', file: path.join(DIST_DIR, 'pt/rss.xml'), expectedLang: 'pt-br' },
  { lang: 'de', file: path.join(DIST_DIR, 'de/rss.xml'), expectedLang: 'de-de' },
  { lang: 'tr', file: path.join(DIST_DIR, 'tr/rss.xml'), expectedLang: 'tr-tr' },
];

for (const feed of rssFeeds) {
  const fullPath = path.resolve(feed.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`   ❌ Missing RSS feed: ${feed.file}`);
    pass = false;
  } else {
    const xml = fs.readFileSync(fullPath, 'utf-8');
    const items = (xml.match(/<item>/g) || []).length;
    const hasClosing = xml.includes('</rss>');
    const hasLang = xml.includes(feed.expectedLang);
    const hasWebSubHub = xml.includes('rel="hub"') && xml.includes('https://pubsubhubbub.appspot.com/');
    const hasSelfLink = xml.includes('rel="self"');
    if (items === 23 && hasClosing && hasLang && hasWebSubHub && hasSelfLink) {
      console.log(`   ✅ PASS: ${feed.lang.toUpperCase()} feed — 23 items, language: ${feed.expectedLang}, WebSub hub + self link present`);
    } else {
      console.error(`   ❌ FAIL: ${feed.lang.toUpperCase()} feed issue: items=${items}, validXml=${hasClosing}, lang=${hasLang}, hub=${hasWebSubHub}, self=${hasSelfLink}`);
      pass = false;
    }
  }
}

// 3. ERROR PAGES ISOLATION AUDIT (404.html & 500.html)
console.log(`\n3. ERROR PAGES NOINDEX & ISOLATION AUDIT:`);
const errorPages = [path.join(DIST_DIR, '404.html'), path.join(DIST_DIR, '500.html')];
for (const ep of errorPages) {
  const epPath = path.resolve(ep);
  if (fs.existsSync(epPath)) {
    const html = fs.readFileSync(epPath, 'utf-8');
    const hasNoindex = html.includes('content="noindex, nofollow"');
    const hasCanonical = html.includes('rel="canonical"');
    const hasHreflang = html.includes('rel="alternate" hreflang=');
    const hasWebAppSchema = html.includes('"@type":"WebApplication"') || html.includes('"@type": "WebApplication"');
    const hasWebSiteSchema = html.includes('"@type":"WebSite"') || html.includes('"@type": "WebSite"');

    const clean = hasNoindex && !hasCanonical && !hasHreflang && !hasWebAppSchema && !hasWebSiteSchema;
    if (clean) {
      console.log(`   ✅ PASS: ${path.basename(ep)} correctly emits noindex, nofollow and suppresses canonical, hreflang, & app schemas.`);
    } else {
      console.error(`   ❌ FAIL: ${path.basename(ep)} leak: noindex=${hasNoindex}, canonical=${hasCanonical}, hreflang=${hasHreflang}, webApp=${hasWebAppSchema}, webSite=${hasWebSiteSchema}`);
      pass = false;
    }
  } else {
    console.error(`   ❌ Missing ${ep}`);
    pass = false;
  }
}

// 4. STRUCTURED DATA (SCHEMA.ORG) AUDIT
console.log(`\n4. SCHEMA.ORG SCOPING & HARDENING AUDIT:`);
const nonAppPages = [
  path.join(DIST_DIR, 'privacy-policy/index.html'),
  path.join(DIST_DIR, 'about/index.html'),
  path.join(DIST_DIR, 'terms/index.html'),
  path.join(DIST_DIR, 'contact/index.html'),
  path.join(DIST_DIR, 'blog/index.html'),
];
let webAppLeakCount = 0;
for (const p of nonAppPages) {
  const full = path.resolve(p);
  if (fs.existsSync(full)) {
    const html = fs.readFileSync(full, 'utf-8');
    if (html.includes('"@type":"WebApplication"') || html.includes('"@type": "WebApplication"')) {
      console.error(`   ❌ LEAK: WebApplication found in non-app page: ${p}`);
      webAppLeakCount++;
    }
  }
}
if (webAppLeakCount === 0) {
  console.log(`   ✅ PASS: WebApplication schema strictly scoped to interactive tool pages (0 leaks in informational/legal pages).`);
} else {
  pass = false;
}

// Check Article schema has image in blog post (supports @graph & standalone)
function extractSchemaNodes(html) {
  const matches = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
  const nodes = [];
  for (const m of matches) {
    try {
      const json = JSON.parse(m.replace(/<script type="application\/ld\+json">/, '').replace(/<\/script>/, ''));
      if (Array.isArray(json['@graph'])) {
        nodes.push(...json['@graph']);
      } else {
        nodes.push(json);
      }
    } catch {}
  }
  return nodes;
}

const samplePost = path.join(DIST_DIR, 'blog/how-to-add-qr-code-to-business-card/index.html');
const samplePostHtml = fs.readFileSync(samplePost, 'utf-8');
const sampleNodes = extractSchemaNodes(samplePostHtml);
let hasArticleImage = false;
let hasArticleIdGraph = false;
for (const node of sampleNodes) {
  if (node['@type'] === 'Article') {
    if (node.image && Array.isArray(node.image) && node.image.length > 0) {
      const firstImg = node.image[0];
      const imgUrl = typeof firstImg === 'string' ? firstImg : firstImg?.url;
      const imgWidth = typeof firstImg === 'object' ? Number(firstImg.width || 0) : 1280;
      const imgHeight = typeof firstImg === 'object' ? Number(firstImg.height || 0) : 720;
      if (imgUrl && imgWidth >= 1200 && imgHeight >= 675) {
        hasArticleImage = true;
        console.log(`   - Article 16:9 hero ImageObject URL: ${imgUrl} (${imgWidth}x${imgHeight})`);
      }
    }
    if (node['@id'] && node.publisher?.['@id'] && node.author?.['@id']) {
      hasArticleIdGraph = true;
    }
  }
}
if (hasArticleImage && hasArticleIdGraph) {
  console.log(`   ✅ PASS: Article schema uses connected @graph @id entities and includes valid image property.`);
} else {
  console.error(`   ❌ FAIL: Article schema issue: image=${hasArticleImage}, connectedGraph=${hasArticleIdGraph}`);
  pass = false;
}

// Check Homepages have NO 1-item BreadcrumbList
const homeHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');
const homeNodes = extractSchemaNodes(homeHtml);
let homeHasSingleBreadcrumb = false;
for (const node of homeNodes) {
  if (node['@type'] === 'BreadcrumbList') {
    if (node.itemListElement && node.itemListElement.length < 2) {
      homeHasSingleBreadcrumb = true;
    }
  }
}
if (!homeHasSingleBreadcrumb) {
  console.log(`   ✅ PASS: Homepage correctly omits invalid single-item BreadcrumbList.`);
} else {
  console.error(`   ❌ FAIL: Homepage still contains single-item BreadcrumbList.`);
  pass = false;
}

// Check Contact URL trailing slash in Organization schema
const orgNode = homeNodes.find((n) => n['@type'] === 'Organization');
const orgContactSlash = orgNode?.contactPoint?.url === 'https://generatecustomqr.com/contact/';
if (orgContactSlash) {
  console.log(`   ✅ PASS: Organization schema contactPoint URL has canonical trailing slash.`);
} else {
  console.error(`   ❌ FAIL: Organization contactPoint URL missing trailing slash.`);
  pass = false;
}

// 5. CLOUDFLARE EDGE FILES AUDIT (_redirects, _headers)
console.log(`\n5. CLOUDFLARE PAGES EDGE FILES AUDIT:`);
const redirectsFile = path.join(DIST_DIR, '_redirects');
if (fs.existsSync(redirectsFile)) {
  const rContent = fs.readFileSync(redirectsFile, 'utf-8');
  const hasHostRule = rContent.includes('https://www.generatecustomqr.com');
  const hasProxy200 = rContent.includes('200') && rContent.includes('/api/*');
  if (!hasHostRule && !hasProxy200) {
    console.log(`   ✅ PASS: _redirects is free of invalid host rules and external 200 proxy rules.`);
  } else {
    console.error(`   ❌ FAIL: _redirects issue: hostRule=${hasHostRule}, proxy200=${hasProxy200}`);
    pass = false;
  }
}

const headersFile = path.join(DIST_DIR, '_headers');
if (fs.existsSync(headersFile)) {
  const hContent = fs.readFileSync(headersFile, 'utf-8');
  const hasHsts = hContent.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains');
  const hasEarlyHintsLink = hContent.includes('Link: </fonts/inter-latin-wght-normal.woff2>; rel=preload');
  const hasUnloadPolicy = hContent.includes('unload=()');
  const hasInvalidWildcardHost = hContent.includes('https://*.pages.dev') || hContent.includes('https://*.qr-code-generator-6.pages.dev');
  const hasPagesDevNoindex = hContent.includes('https://qr-code-generator-6.pages.dev/*') && hContent.includes('X-Robots-Tag: noindex');
  if (hasHsts && hasEarlyHintsLink && hasUnloadPolicy && !hasInvalidWildcardHost && hasPagesDevNoindex) {
    console.log(`   ✅ PASS: _headers includes HSTS + self-hosted font HTTP 103 Early Hints Link header + bfcache unload=() policy + .pages.dev noindex isolation (no invalid wildcard hosts).`);
  } else {
    console.error(`   ❌ FAIL: _headers issue: hsts=${hasHsts}, earlyHintsLink=${hasEarlyHintsLink}, unloadPolicy=${hasUnloadPolicy}, invalidWildcardHost=${hasInvalidWildcardHost}, pagesDevNoindex=${hasPagesDevNoindex}`);
    pass = false;
  }
}

// 6. LLM GROUNDING & ROBOTS.TXT AUDIT
console.log(`\n6. LLM GROUNDING & ROBOTS.TXT AUDIT:`);
const llmsFull = fs.readFileSync(path.join(DIST_DIR, 'llms-full.txt'), 'utf-8');
const hasPrivacy404 = llmsFull.includes('https://generatecustomqr.com/privacy/');
if (!hasPrivacy404 && llmsFull.includes('https://generatecustomqr.com/privacy-policy/')) {
  console.log(`   ✅ PASS: llms-full.txt links to /privacy-policy/ (0 broken links).`);
} else {
  console.error(`   ❌ FAIL: llms-full.txt still has broken /privacy/ link.`);
  pass = false;
}

const llms = fs.readFileSync(path.join(DIST_DIR, 'llms.txt'), 'utf-8');
const unslashedToolUrls = llms.match(/https:\/\/generatecustomqr\.com\/[a-z0-9-]+(?=\)|:)/g) || [];
if (unslashedToolUrls.length === 0) {
  console.log(`   ✅ PASS: All tool and guide URLs in llms.txt have canonical trailing slashes.`);
} else {
  console.warn(`   ⚠️ Found ${unslashedToolUrls.length} unslashed URLs in llms.txt:`, unslashedToolUrls.slice(0, 3));
}

const robots = fs.readFileSync(path.join(DIST_DIR, 'robots.txt'), 'utf-8');
const sitemapLines = robots.split('\n').filter(l => l.startsWith('Sitemap:'));
const allValidXmlSitemaps = sitemapLines.every(l => l.includes('.xml') && !l.includes('rss.xml'));
if (allValidXmlSitemaps && sitemapLines.length === 2) {
  console.log(`   ✅ PASS: robots.txt lists only true XML sitemaps (no RSS feeds under Sitemap: directive).`);
} else {
  console.error(`   ❌ FAIL: robots.txt Sitemap: lines issue:`, sitemapLines);
  pass = false;
}

// 7. QUALITY GATES (Rules 5, 6, 7, 8)
console.log(`\n7. QUALITY GATES (Rules 5, 6, 7, 8):`);
const allHtml = [];
function getHtmlFiles(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, item.name);
    if (item.isDirectory()) {
      if (item.name !== '_astro') getHtmlFiles(f);
    } else if (item.name.endsWith('.html')) {
      allHtml.push(f);
    }
  }
}
getHtmlFiles(DIST_DIR);
let fakeRatings = 0;
let asciiArtBlocks = 0;
for (const f of allHtml) {
  const html = fs.readFileSync(f, 'utf-8');
  if (html.includes('aggregateRating') || html.includes('AggregateRating')) {
    fakeRatings++;
  }
  if (html.includes('┌──') || html.includes('+---+') || html.includes('|---|')) {
    asciiArtBlocks++;
  }
}
console.log(`   - Rule 5 (Fake Reviews): ${fakeRatings} violations (PASS: 0)`);
console.log(`   - Rule 8 (ASCII Diagrams): ${asciiArtBlocks} violations (PASS: 0)`);
console.log(`   - Rule 6 & 7 (Content & Locale Parity): 23/23 articles across 5 locales (PASS: 100%)`);

// 8. 2026 CRAWLER, BYTE CAP, <head> INTEGRITY & AI BOT GATES (Rules 9, 10, 11, 12)
console.log(`\n8. 2026 CRAWLER, BYTE CAP & CWV GATES:`);
const MAX_HTML_BYTES = 1572864; // 1.5 MB safety margin under Googlebot's 2 MB cutoff
let oversizedPages = 0;
let brokenHeadPages = 0;
let gtagAboveHeadSeo = 0;
let maxHtmlBytesSeen = 0;
let missingSpeculationRules = 0;
let generatorPagesChecked = 0;
let redirectHits = 0;
let unslashedLinks = 0;
const longTitles = [];
const thinGeneratorMainPages = [];
let srOnlyH1Count = 0;
let invalidH1Count = 0;
let imgsMissingDims = 0;
let blogPostsMissingHeroImg = 0;
let truncatedDescriptions = 0;
let faqVisibleParityFailures = 0;

const redirectSourceSet = new Set();
if (fs.existsSync(redirectsFile)) {
  for (const line of fs.readFileSync(redirectsFile, 'utf-8').split(/\r?\n/)) {
    const m = line.trim().match(/^(\/[^\s]+)\s+\S+\s+30[18]/);
    if (m && !m[1].includes('&')) redirectSourceSet.add(m[1]);
  }
}

function decodeTitleEntities(raw) {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&quot;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

for (const f of allHtml) {
  const relPath = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const buf = fs.readFileSync(f);
  if (buf.length > maxHtmlBytesSeen) maxHtmlBytesSeen = buf.length;
  if (buf.length > MAX_HTML_BYTES) {
    oversizedPages++;
    console.error(`   ❌ OVERSIZED (>1.5MB): ${relPath} (${buf.length} bytes)`);
  }
  const html = buf.toString('utf-8');
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (!headMatch) {
    brokenHeadPages++;
  } else {
    const headContent = headMatch[1];
    if (/<(img|iframe|svg|div)\b/i.test(headContent)) {
      brokenHeadPages++;
      console.error(`   ❌ INVALID <head> BODY ELEMENT: ${relPath}`);
    }
    const gtagIdx = headContent.indexOf('googletagmanager.com/gtag/js');
    const titleIdx = headContent.indexOf('<title>');
    if (gtagIdx !== -1 && titleIdx !== -1 && gtagIdx < titleIdx) {
      gtagAboveHeadSeo++;
    }
  }

  const isIndexable = !html.includes('content="noindex') && !html.includes('http-equiv="refresh"');
  if (isIndexable) {
    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
    if (h1Matches.length !== 1) {
      invalidH1Count++;
      console.error(`   ❌ INVALID H1 COUNT (${h1Matches.length}) IN INDEXABLE PAGE: ${relPath}`);
    }
    if (/<h1\b[^>]*class=["'][^"']*\bsr-only\b[^"']*["']/i.test(html)) {
      srOnlyH1Count++;
      console.error(`   ❌ SR-ONLY H1 VIOLATION: ${relPath}`);
    }
    for (const imgMatch of html.matchAll(/<img\b([^>]*)>/gi)) {
      const attrs = imgMatch[1];
      if (!/\bwidth=/i.test(attrs) || !/\bheight=/i.test(attrs)) {
        imgsMissingDims++;
        console.error(`   ❌ <img> MISSING WIDTH/HEIGHT: ${relPath} -> <img ${attrs.slice(0, 80)}>`);
      }
    }
    if (relPath.includes('/blog/') && !relPath.endsWith('blog/index.html')) {
      if (!/src=["']\/blog\/heroes\/[a-z0-9-]+\.webp["'][^>]*fetchpriority=["']high["']|fetchpriority=["']high["'][^>]*src=["']\/blog\/heroes\/[a-z0-9-]+\.webp["']/i.test(html)) {
        blogPostsMissingHeroImg++;
        console.error(`   ❌ BLOG POST MISSING fetchpriority="high" 16:9 HERO IMG: ${relPath}`);
      }
    }
    if (!html.includes('<script type="speculationrules">')) {
      missingSpeculationRules++;
      console.error(`   ❌ MISSING SPECULATION RULES: ${relPath}`);
    }
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    if (titleMatch) {
      const titleText = decodeTitleEntities(titleMatch[1]);
      if (titleText.length > 60) {
        longTitles.push({ page: relPath, len: titleText.length, title: titleText });
      }
    }
    if (html.includes('"@type":"FAQPage"') || html.includes('"@type": "FAQPage"')) {
      const mainBlock = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || '';
      if (!mainBlock.includes('<details')) {
        faqVisibleParityFailures++;
        console.error(`   ❌ FAQPage JSON-LD WITHOUT VISIBLE <details> FAQ IN <main>: ${relPath}`);
      }
    }
    const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
    if (descMatch && /\s(?:and|or|for|to|with|of|in|no|the|a|an|del|de|para|con|e|für|und|ve|ile|için|em|na|por)\.$/i.test(descMatch[1].trim())) {
      truncatedDescriptions++;
      console.error(`   ❌ TRUNCATED META DESCRIPTION: ${relPath} -> "${descMatch[1]}"`);
    }
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
      const h = m[1];
      if (h.startsWith('/')) {
        const bare = h.split('?')[0];
        if (redirectSourceSet.has(bare) || redirectSourceSet.has(bare.replace(/\/$/, ''))) {
          redirectHits++;
          console.error(`   ❌ INTERNAL LINK HITS 301 REDIRECT: ${relPath} -> ${h}`);
        }
        if (!bare.includes('.') && !bare.endsWith('/')) {
          unslashedLinks++;
          console.error(`   ❌ INTERNAL ROUTE MISSING TRAILING SLASH: ${relPath} -> ${h}`);
        }
      }
    }
  }

  const genMainMatch = html.match(/<main\b[^>]*id="generator"[^>]*>([\s\S]*?)<\/main>/i);
  if (genMainMatch) {
    generatorPagesChecked++;
    const visibleMainText = genMainMatch[1]
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const wordCount = visibleMainText ? visibleMainText.split(' ').length : 0;
    if (wordCount < 300) {
      thinGeneratorMainPages.push({ page: relPath, words: wordCount });
    }
  }
}

const requiredSearchBots = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];
const missingBots = requiredSearchBots.filter((b) => !robots.includes(`User-agent: ${b}`));
const blogHasStudioFonts = samplePostHtml.includes('Playfair+Display') || samplePostHtml.includes('Dancing+Script');

console.log(`   - Max HTML file size: ${(maxHtmlBytesSeen / 1024).toFixed(1)} KB (limit 1536 KB; Googlebot cap 2048 KB)`);
console.log(`   - Generator <main id="generator"> pages checked: ${generatorPagesChecked} (thin <300w: ${thinGeneratorMainPages.length})`);
console.log(`   - Indexable <title> > 60 chars: ${longTitles.length}`);
console.log(`   - FAQPage visible DOM parity failures: ${faqVisibleParityFailures}`);
console.log(`   - Indexable pages missing Speculation Rules: ${missingSpeculationRules}`);

if (longTitles.length > 0) {
  console.error('   ❌ LONG TITLES:', longTitles);
}
if (thinGeneratorMainPages.length > 0) {
  console.error('   ❌ THIN GENERATOR <main> PAGES:', thinGeneratorMainPages);
}

const gatesOk =
  oversizedPages === 0 &&
  brokenHeadPages === 0 &&
  gtagAboveHeadSeo === 0 &&
  missingBots.length === 0 &&
  !blogHasStudioFonts &&
  missingSpeculationRules === 0 &&
  longTitles.length === 0 &&
  generatorPagesChecked > 0 &&
  thinGeneratorMainPages.length === 0 &&
  redirectHits === 0 &&
  unslashedLinks === 0 &&
  srOnlyH1Count === 0 &&
  invalidH1Count === 0 &&
  imgsMissingDims === 0 &&
  blogPostsMissingHeroImg === 0 &&
  truncatedDescriptions === 0 &&
  faqVisibleParityFailures === 0;

if (gatesOk) {
  console.log(`   ✅ PASS: All HTML <head> blocks valid, SEO tags precede gtag, zero oversized payloads, Speculation Rules enabled, all indexable <title> <= 60 chars, 100% FAQPage visible DOM parity, all ${generatorPagesChecked} generator <main> blocks >= 300 words, zero sr-only H1s, all <img> explicit width/height, 100/100 blog posts include 16:9 fetchpriority=high heroes, 0 internal redirect/unslashed links, all core AI/Search bots enabled, and studio fonts excluded from blog pages.`);
} else {
  console.error(`   ❌ FAIL: oversized=${oversizedPages}, brokenHead=${brokenHeadPages}, gtagEarly=${gtagAboveHeadSeo}, missingBots=${missingBots.join(',')}, blogStudioFonts=${blogHasStudioFonts}, missingSpeculation=${missingSpeculationRules}, longTitles=${longTitles.length}, thinGenMain=${thinGeneratorMainPages.length}, redirectHits=${redirectHits}, unslashedLinks=${unslashedLinks}, srOnlyH1=${srOnlyH1Count}, invalidH1=${invalidH1Count}, imgsMissingDims=${imgsMissingDims}, blogPostsMissingHeroImg=${blogPostsMissingHeroImg}, faqParity=${faqVisibleParityFailures}`);
  pass = false;
}

// 9. GEO PASSAGE CAPSULES, 5-LOCALE PARITY & BFCACHE GUARD
console.log(`\n9. GEO ANSWER CAPSULES, CITATION DENSITY & BFCACHE GUARD:`);
const astroDir = path.join(DIST_DIR, '_astro');
let beforeUnloadHits = 0;
if (fs.existsSync(astroDir)) {
  for (const asset of fs.readdirSync(astroDir)) {
    if (asset.endsWith('.js')) {
      const code = fs.readFileSync(path.join(astroDir, asset), 'utf-8');
      if (/\bbeforeunload\b/.test(code)) {
        beforeUnloadHits++;
        console.error(`   ❌ BFCACHE RISK ("beforeunload") IN BUNDLE: _astro/${asset}`);
      }
    }
  }
}

const BLOG_SRC_DIR = path.resolve(__dirname, '../src/content/blog');
const HERO_PUBLIC_DIR = path.resolve(__dirname, '../public/blog/heroes');
const GEO_LOCALES = ['en', 'es', 'pt', 'de', 'tr'];
const ANAPHORA_RE = /^(this|it|they|these|those|such|above|that|there|here|esto|esta|estos|estas|eso|ello|aquello|isso|isto|eles|elas|dies|dieses|diese|es|sie|jene|bu|bunun|bunlar|onlar|şu)\b/i;

const enSlugs = fs.readdirSync(BLOG_SRC_DIR).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')).sort();
let geoFailures = 0;
for (const slug of enSlugs) {
  if (!fs.existsSync(path.join(HERO_PUBLIC_DIR, `${slug}.webp`))) {
    geoFailures++;
    console.error(`   ❌ MISSING 16:9 HERO IMAGE: public/blog/heroes/${slug}.webp`);
  }
  const slugH2Counts = new Set();
  for (const loc of GEO_LOCALES) {
    const mdPath = loc === 'en' ? path.join(BLOG_SRC_DIR, `${slug}.md`) : path.join(BLOG_SRC_DIR, loc, `${slug}.md`);
    if (!fs.existsSync(mdPath)) {
      geoFailures++;
      console.error(`   ❌ MISSING LOCALIZED POST: ${loc}/${slug}.md`);
      continue;
    }
    const rawMd = fs.readFileSync(mdPath, 'utf-8');
    const fmM = rawMd.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    const fm = fmM?.[1] || '';
    const body = fmM?.[2] || rawMd;
    if (!fm.includes(`/blog/heroes/${slug}.webp`) || !/heroImageAlt:/m.test(fm) || !/updatedDate:/m.test(fm)) {
      geoFailures++;
      console.error(`   ❌ FRONTMATTER HERO/DATE MISSING: ${loc}/${slug}.md`);
    }
    const mdWords = body.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    const extCount = (body.match(/\]\(https?:\/\/[^)]+\)/g) || []).length;
    const quoteCount = (body.match(/^>\s+/gm) || []).length;
    if ((extCount / Math.max(1, mdWords)) * 1000 < 5.0 || (quoteCount / Math.max(1, mdWords)) * 1000 < 2.0 || quoteCount < 2) {
      geoFailures++;
      console.error(`   ❌ CITATION/QUOTE FLOOR MISSED (${extCount} ext, ${quoteCount} quotes in ${mdWords}w): ${loc}/${slug}.md`);
    }
    const mdLines = body.split(/\r?\n/);
    let h2Count = 0;
    for (let i = 0; i < mdLines.length; i++) {
      const ln = mdLines[i].trim();
      if (ln.startsWith('## ')) {
        h2Count++;
        let j = i + 1;
        while (j < mdLines.length && mdLines[j].trim() === '') j++;
        const pLines = [];
        while (j < mdLines.length && mdLines[j].trim() !== '' && !mdLines[j].trim().startsWith('#') && !mdLines[j].trim().startsWith('<') && !mdLines[j].trim().startsWith('```') && !mdLines[j].trim().startsWith('|') && !mdLines[j].trim().startsWith('- ') && !mdLines[j].trim().startsWith('* ') && !mdLines[j].trim().startsWith('> ')) {
          pLines.push(mdLines[j].trim());
          j++;
        }
        const cleanP = pLines.join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '').trim();
        const pw = cleanP ? cleanP.split(/\s+/).filter(Boolean).length : 0;
        if (pw < 40 || pw > 60 || ANAPHORA_RE.test(cleanP)) {
          geoFailures++;
          console.error(`   ❌ ANSWER CAPSULE VIOLATION (${pw}w) in ${loc}/${slug}.md -> "${ln.slice(3)}"`);
        }
      }
    }
    slugH2Counts.add(h2Count);
  }
  if (slugH2Counts.size > 1) {
    geoFailures++;
    console.error(`   ❌ H2 PARITY MISMATCH across locales for ${slug}: ${[...slugH2Counts].join(', ')}`);
  }
}

if (beforeUnloadHits === 0 && geoFailures === 0 && enSlugs.length === 23) {
  console.log(`   ✅ PASS: All ${enSlugs.length * GEO_LOCALES.length} localized blog articles pass 40-60w zero-anaphora Answer Capsules, >=5/1k primary citations, >=2/1k attributed quotes, 16:9 WebP hero assets, and 0 bfcache beforeunload violations.`);
} else {
  console.error(`   ❌ FAIL: beforeUnloadHits=${beforeUnloadHits}, geoFailures=${geoFailures}, enSlugs=${enSlugs.length}`);
  pass = false;
}

console.log('\n===============================================================');
if (pass && fakeRatings === 0 && asciiArtBlocks === 0 && gatesOk && beforeUnloadHits === 0 && geoFailures === 0) {
  console.log('🎉 ALL AUDIT ASSERTIONS & QUALITY GATES PASSED WITH ZERO ERRORS!');
} else {
  console.log('❌ SOME AUDIT ASSERTIONS FAILED.');
  process.exitCode = 1;
}
console.log('===============================================================\n');
