import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const ASTRO_BIN = path.join(FRONTEND_DIR, 'node_modules', 'astro', 'bin', 'astro.mjs');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 4322;
      server.close(() => resolve(port));
    });
  });
}
const GOOGLEBOT_MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

function resolveChromeExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function waitForServer(url, getLogs, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  const logs = getLogs();
  throw new Error(`Timed out waiting for astro preview at ${url}${logs ? `\nServer output:\n${logs}` : ''}`);
}

const ROUTES = [
  { path: '/', expectedStatus: 200 },
  { path: '/wifi-qr-code/', expectedStatus: 200 },
  { path: '/vcard-qr-code/', expectedStatus: 200 },
  { path: '/es/email-qr-code/', expectedStatus: 200 },
  { path: '/de/url-qr-code-generator/', expectedStatus: 200 },
  { path: '/pt/event-qr-code/', expectedStatus: 200 },
  { path: '/tr/qr-code-with-logo/', expectedStatus: 200 },
  { path: '/qr-code-scanner/', expectedStatus: 200 },
  { path: '/blog/', expectedStatus: 200 },
  { path: '/blog/what-is-quishing-qr-code-phishing/', expectedStatus: 200 },
  { path: '/de/blog/qr-code-vs-barcode/', expectedStatus: 200 },
  { path: '/about/', expectedStatus: 200 },
  { path: '/developers/', expectedStatus: 200 },
  { path: '/blog/self-hosted-dynamic-qr-redirects/', expectedStatus: 200 },
  { path: '/non-existent-test-slug-98765', expectedStatus: 404 },
];

async function main() {
  const PORT = process.env.CWV_PREVIEW_PORT ? Number(process.env.CWV_PREVIEW_PORT) : await getFreePort();
  const BASE = `http://127.0.0.1:${PORT}`;
  const preview = spawn(process.execPath, [ASTRO_BIN, 'preview', '--port', String(PORT), '--host', '127.0.0.1'], {
    cwd: FRONTEND_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLogs = '';
  preview.stdout?.on('data', (chunk) => { serverLogs += chunk.toString(); });
  preview.stderr?.on('data', (chunk) => { serverLogs += chunk.toString(); });

  try {
    await waitForServer(`${BASE}/`, () => serverLogs.trim());

    const executablePath = resolveChromeExecutable();
    const browser = await chromium.launch({
      ...(executablePath ? { executablePath } : {}),
      headless: true,
      args: ['--no-sandbox', '--disable-gpu'],
    });

    const failures = [];

    for (const route of ROUTES) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        userAgent: GOOGLEBOT_MOBILE_UA,
        isMobile: true,
        hasTouch: true,
        permissions: [],
      });

      await context.addInitScript(() => {
        window.__cwv = { lcpMs: null, cls: 0 };
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__cwv.lcpMs = Math.round(e.startTime);
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (!e.hadRecentInput) window.__cwv.cls += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });

      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const googleFontReqs = [];
      const externalApiReqs = [];
      const failedReqs = [];

      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      page.on('pageerror', (e) => pageErrors.push(e.message));
      page.on('request', (req) => {
        const u = req.url();
        if (u.includes('fonts.googleapis.com') || u.includes('fonts.gstatic.com')) googleFontReqs.push(u);
        if (u.includes('onrender.com') || u.includes('/api/')) externalApiReqs.push(u);
      });
      page.on('requestfinished', async (req) => {
        const res = await req.response().catch(() => null);
        if (res && res.status() >= 400 && route.expectedStatus === 200) {
          failedReqs.push({ url: req.url(), status: res.status() });
        }
      });

      const resp = await page.goto(`${BASE}${route.path}`, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(200);
      const status = resp?.status() ?? null;

      const dom = await page.evaluate(() => {
        const h1 = document.querySelector('h1')?.innerText?.trim() || null;
        const h2s = [...document.querySelectorAll('h2')].map((el) => el.innerText.trim());
        const imgsMissingDims = [...document.querySelectorAll('img')].filter(
          (i) => !i.hasAttribute('width') || !i.hasAttribute('height')
        ).length;
        return {
          title: document.title,
          h1,
          dupTitleH1: Boolean(document.title && h1 && document.title === h1),
          dupH1H2: Boolean(h1 && h2s.includes(h1)),
          imgsMissingDims,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          cwv: window.__cwv,
        };
      });

      const routeIssues = [];
      if (status !== route.expectedStatus) routeIssues.push(`status=${status} (expected ${route.expectedStatus})`);
      if (route.expectedStatus === 200) {
        if (consoleErrors.length > 0) routeIssues.push(`consoleErrors=${consoleErrors.length}`);
        if (pageErrors.length > 0) routeIssues.push(`pageErrors=${pageErrors.length}`);
        if (failedReqs.length > 0) routeIssues.push(`failedReqs=${failedReqs.length}`);
        if (googleFontReqs.length > 0) routeIssues.push(`eagerGoogleFonts=${googleFontReqs.length}`);
        if (externalApiReqs.length > 0) routeIssues.push(`eagerExternalApi=${externalApiReqs.length}`);
        if (!dom.h1) routeIssues.push('missingH1');
        if (dom.dupTitleH1) routeIssues.push('title===h1');
        if (dom.dupH1H2) routeIssues.push('h1===h2');
        if (dom.imgsMissingDims > 0) routeIssues.push(`imgsMissingDims=${dom.imgsMissingDims}`);
        if (dom.overflow) routeIssues.push('horizontalOverflow');
        if ((dom.cwv.lcpMs ?? 0) > 2500) routeIssues.push(`LCP=${dom.cwv.lcpMs}ms (>2500ms)`);
        if (dom.cwv.cls > 0.1) routeIssues.push(`CLS=${dom.cwv.cls.toFixed(3)} (>0.1)`);
      }

      console.log(
        `${routeIssues.length === 0 ? '✅' : '❌'} ${route.path} | status=${status} | LCP=${dom.cwv.lcpMs}ms | CLS=${dom.cwv.cls.toFixed(3)} | fonts=${googleFontReqs.length} | api=${externalApiReqs.length}`
      );
      if (routeIssues.length > 0) {
        failures.push({ path: route.path, issues: routeIssues });
      }

      await context.close();
    }

    // Verify lazy-loading of studio fonts when opening Frames tab
    const lazyCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const lazyPage = await lazyCtx.newPage();
    await lazyPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const hasLinkBefore = await lazyPage.evaluate(() => Boolean(document.querySelector('link[data-studio-fonts="true"]')));
    await lazyPage.getByRole('button', { name: /Frames/i }).first().click();
    await lazyPage.waitForTimeout(250);
    const hasLinkAfter = await lazyPage.evaluate(() => Boolean(document.querySelector('link[data-studio-fonts="true"]')));
    await lazyCtx.close();

    if (hasLinkBefore || !hasLinkAfter) {
      failures.push({ path: '/ (lazy-fonts)', issues: [`hasLinkBefore=${hasLinkBefore}, hasLinkAfter=${hasLinkAfter}`] });
    } else {
      console.log('✅ / (lazy-fonts) | studio fonts deferred until Frames interaction');
    }

    // Verify Sitelinks SearchAction (?q=...) surfaces featured articles in #blog-articles-grid
    const searchCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const searchPage = await searchCtx.newPage();
    await searchPage.goto(`${BASE}/blog/?q=whatsapp`, { waitUntil: 'networkidle' });
    const visibleSearchCards = await searchPage.evaluate(() =>
      [...document.querySelectorAll('#blog-articles-grid .article-item')]
        .filter((el) => getComputedStyle(el).display !== 'none')
        .length
    );
    await searchCtx.close();
    if (visibleSearchCards < 1) {
      failures.push({ path: '/blog/?q=whatsapp', issues: [`visibleSearchCards=${visibleSearchCards} (expected >= 1)`] });
    } else {
      console.log(`✅ /blog/?q=whatsapp | ${visibleSearchCards} matching guide(s) surfaced in grid`);
    }

    await browser.close();

    if (failures.length > 0) {
      console.error('\n❌ CWV & Browser SEO Gate Failures:', JSON.stringify(failures, null, 2));
      process.exitCode = 1;
    } else {
      console.log('\n🎉 ALL BROWSER CWV & SEO GATES PASSED!');
    }
  } finally {
    preview.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
