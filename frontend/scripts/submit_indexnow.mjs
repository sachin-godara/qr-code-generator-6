import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(FRONTEND_DIR, 'dist');
const CACHE_FILE = path.join(FRONTEND_DIR, '.seo', 'indexnow-manifest.json');

const INDEXNOW_KEY = 'a67e891c3d4f2b5a7e891c3d4f2b5a7e';
const HOST = 'generatecustomqr.com';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const COOLDOWN_MS = 5 * 60 * 1000; // >= 5 minutes per URL
const MAX_BATCH_SIZE = 10000;

const args = new Set(process.argv.slice(2));
const forceAll = args.has('--force');
const dryRun = args.has('--dry-run');

console.log('╔═══════════════════════════════════════════════════════════════╗');
console.log('║   GENERATECUSTOMQR — DELTA INDEXNOW PIPELINE                  ║');
console.log('╚═══════════════════════════════════════════════════════════════╝\n');

function getAllHtmlFiles(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      if (item.name !== '_astro') getAllHtmlFiles(full, list);
    } else if (item.name.endsWith('.html')) {
      list.push(full);
    }
  }
  return list;
}

const htmlFiles = getAllHtmlFiles(DIST_DIR);
if (htmlFiles.length === 0) {
  console.error('❌ dist/ not found or empty. Please run "npm run build" first.');
  process.exit(1);
}

// Load previous submission manifest (tracks content hashes and lastSubmittedAt)
let prevManifest = { urls: {} };
if (fs.existsSync(CACHE_FILE)) {
  try {
    prevManifest = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
    if (!prevManifest || typeof prevManifest.urls !== 'object') {
      prevManifest = { urls: {} };
    }
  } catch {
    prevManifest = { urls: {} };
  }
}

const now = Date.now();
const currentUrls = new Map();

function extractSemanticDigest(html) {
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i);
  const canonMatch = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  const ldMatches = [...html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const mainMatch = html.match(/<main\b[\s\S]*?<\/main>/i) || html.match(/<body\b[\s\S]*?<\/body>/i);

  const normalizedBody = (mainMatch ? mainMatch[0] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\/_astro\/[A-Za-z0-9._-]+\.(?:css|js|mjs|woff2?)/g, '/_astro/ASSET')
    .replace(/\?v=[A-Za-z0-9_-]+/g, '')
    .replace(/data-astro-[a-z0-9-]+(?:="[^"]*")?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const semanticPayload = JSON.stringify({
    title: titleMatch?.[1] || '',
    description: descMatch?.[1] || '',
    canonical: canonMatch?.[1] || '',
    schemas: ldMatches,
    body: normalizedBody,
  });

  return crypto.createHash('sha256').update(semanticPayload).digest('hex');
}

for (const file of htmlFiles) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  if (rel.includes('404') || rel.includes('500')) continue;
  let route = '/' + rel.replace(/\/index\.html$/, '/').replace(/\.html$/, '/');
  if (route === '/index/') route = '/';
  const fullUrl = `https://${HOST}${route}`;
  const html = fs.readFileSync(file, 'utf-8');
  if (html.includes('content="noindex') || html.includes("content='noindex")) continue;

  const hash = extractSemanticDigest(html);
  currentUrls.set(fullUrl, hash);
}

const deltaUrls = [];
const skippedCooldown = [];

// 1. New or substantively changed URLs
for (const [url, hash] of currentUrls.entries()) {
  const prev = prevManifest.urls[url];
  const isChanged = !prev || prev.hash !== hash;
  const inCooldown = prev?.lastSubmittedAt && (now - prev.lastSubmittedAt < COOLDOWN_MS);

  if (forceAll || isChanged) {
    if (!forceAll && inCooldown) {
      skippedCooldown.push(url);
    } else {
      deltaUrls.push(url);
    }
  }
}

// 2. Deleted URLs (previously submitted, now removed from build -> notify 404/410)
for (const oldUrl of Object.keys(prevManifest.urls)) {
  if (!currentUrls.has(oldUrl)) {
    deltaUrls.push(oldUrl);
  }
}

console.log(`📦 Total indexable URLs in build: ${currentUrls.size}`);
console.log(`🔍 Delta URLs to submit (added/changed/deleted): ${deltaUrls.length}`);
if (skippedCooldown.length > 0) {
  console.log(`⏳ Skipped ${skippedCooldown.length} URLs still within 5-minute cooldown.`);
}

if (deltaUrls.length === 0) {
  console.log('✅ Zero unchanged-inventory spam: no URL changes detected since last IndexNow sync.');
  process.exit(0);
}

if (dryRun) {
  console.log('🧪 Dry run enabled. Sample delta URLs:', deltaUrls.slice(0, 10));
  process.exit(0);
}

const endpoints = [
  'https://api.indexnow.org/indexnow',
];

async function submitToIndexNow() {
  let allSucceeded = true;

  for (let i = 0; i < deltaUrls.length; i += MAX_BATCH_SIZE) {
    const batch = deltaUrls.slice(i, i + MAX_BATCH_SIZE);
    const payload = {
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList: batch,
    };

    for (const endpoint of endpoints) {
      try {
        console.log(`🚀 Submitting ${batch.length} delta URLs to: ${endpoint} ...`);
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(payload),
        });

        if (response.status === 200 || response.status === 202) {
          console.log(`✅ Delivery receipt (${response.status} ${response.statusText}) from ${endpoint}`);
        } else {
          const text = await response.text();
          console.warn(`⚠️ Endpoint returned status ${response.status}: ${text}`);
          allSucceeded = false;
        }
      } catch (err) {
        console.error(`❌ Network error submitting to ${endpoint}: ${err.message}`);
        allSucceeded = false;
      }
    }
  }

  if (allSucceeded) {
    const nextUrls = {};
    for (const [url, hash] of currentUrls.entries()) {
      const wasSubmitted = deltaUrls.includes(url);
      nextUrls[url] = {
        hash,
        lastSubmittedAt: wasSubmitted ? now : (prevManifest.urls[url]?.lastSubmittedAt || now),
      };
    }
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify({ updatedAt: new Date(now).toISOString(), urls: nextUrls }, null, 2), 'utf-8');
    console.log(`\n💾 Updated delta manifest at ${path.relative(FRONTEND_DIR, CACHE_FILE)}`);
  }

  console.log('\n🎯 IndexNow delta submission complete.');
}

submitToIndexNow();
