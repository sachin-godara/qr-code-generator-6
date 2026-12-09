import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(FRONTEND_DIR, 'dist');
const CACHE_FILE = path.join(FRONTEND_DIR, '.seo', 'websub-manifest.json');
const HUB_URL = 'https://pubsubhubbub.appspot.com/';
const SITE_URL = 'https://generatecustomqr.com';

const FEEDS = [
  { file: 'rss.xml', url: `${SITE_URL}/rss.xml` },
  { file: 'es/rss.xml', url: `${SITE_URL}/es/rss.xml` },
  { file: 'pt/rss.xml', url: `${SITE_URL}/pt/rss.xml` },
  { file: 'de/rss.xml', url: `${SITE_URL}/de/rss.xml` },
  { file: 'tr/rss.xml', url: `${SITE_URL}/tr/rss.xml` },
];

const args = new Set(process.argv.slice(2));
const forceAll = args.has('--force');
const dryRun = args.has('--dry-run');

console.log('╔═══════════════════════════════════════════════════════════════╗');
console.log('║   GENERATECUSTOMQR — DELTA WEBSUB PUBLISH PING                ║');
console.log('╚═══════════════════════════════════════════════════════════════╝\n');

let prevManifest = { feeds: {} };
if (fs.existsSync(CACHE_FILE)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
    if (parsed && typeof parsed.feeds === 'object') prevManifest = parsed;
  } catch {
    prevManifest = { feeds: {} };
  }
}

const currentHashes = {};
const changedFeeds = [];

for (const feed of FEEDS) {
  const fullPath = path.join(DIST_DIR, feed.file);
  if (!fs.existsSync(fullPath)) {
    console.warn(`⚠️ Missing built feed: ${feed.file}`);
    continue;
  }
  const xml = fs.readFileSync(fullPath, 'utf-8');
  const hash = crypto.createHash('sha256').update(xml).digest('hex');
  currentHashes[feed.url] = hash;

  if (forceAll || prevManifest.feeds[feed.url]?.hash !== hash) {
    changedFeeds.push(feed);
  }
}

console.log(`📦 RSS feeds inspected: ${Object.keys(currentHashes).length}`);
console.log(`🔔 Delta feeds to ping: ${changedFeeds.length}`);

if (changedFeeds.length === 0) {
  console.log('✅ All 5 RSS feeds unchanged since last WebSub ping.');
  process.exit(0);
}

if (dryRun) {
  console.log('🧪 Dry run enabled. Would ping hub for:', changedFeeds.map((f) => f.url));
  process.exit(0);
}

async function pingHub() {
  let allOk = true;
  const now = Date.now();

  for (const feed of changedFeeds) {
    try {
      const body = new URLSearchParams({
        'hub.mode': 'publish',
        'hub.url': feed.url,
      });
      const res = await fetch(HUB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (res.status >= 200 && res.status < 300) {
        console.log(`✅ WebSub ping (${res.status}) accepted for ${feed.url}`);
      } else {
        const text = await res.text();
        console.warn(`⚠️ WebSub hub returned ${res.status} for ${feed.url}: ${text}`);
        allOk = false;
      }
    } catch (err) {
      console.error(`❌ WebSub ping failed for ${feed.url}: ${err.message}`);
      allOk = false;
    }
  }

  if (allOk) {
    const nextFeeds = {};
    for (const [url, hash] of Object.entries(currentHashes)) {
      const pinged = changedFeeds.some((f) => f.url === url);
      nextFeeds[url] = {
        hash,
        lastPingedAt: pinged ? now : (prevManifest.feeds[url]?.lastPingedAt || now),
      };
    }
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify({ updatedAt: new Date(now).toISOString(), feeds: nextFeeds }, null, 2), 'utf-8');
    console.log(`💾 Updated WebSub manifest at ${path.relative(FRONTEND_DIR, CACHE_FILE)}`);
  }
}

pingHub();
