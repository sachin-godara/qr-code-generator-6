import fs from 'fs';
import path from 'path';

import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '../src');

const locales = ['en', 'es', 'pt', 'de', 'tr'];
const dicts = {};

locales.forEach(loc => {
  dicts[loc] = JSON.parse(fs.readFileSync(path.join(srcDir, `i18n/locales/${loc}.json`), 'utf8'));
});

function getVal(dict, key) {
  const parts = key.split('.');
  let curr = dict;
  for (const p of parts) {
    if (curr && typeof curr === 'object' && p in curr) {
      curr = curr[p];
    } else {
      return undefined;
    }
  }
  return typeof curr === 'string' ? curr : undefined;
}

const scanRoots = [
  path.join(srcDir, 'react'),
  path.join(srcDir, 'components'),
  path.join(srcDir, 'hooks'),
];
const allKeys = new Set();

function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
      const code = fs.readFileSync(fullPath, 'utf8');
      const matches = code.matchAll(/\bt\(\s*["']([^"'\r\n]+)["']/g);
      for (const m of matches) {
        allKeys.add(m[1]);
      }
    }
  }
}

scanRoots.forEach(scanDir);

console.log(`Found ${allKeys.size} unique translation keys across React components.`);

let missingCount = 0;

for (const key of allKeys) {
  for (const loc of locales) {
    const val = getVal(dicts[loc], key);
    if (val === undefined) {
      console.warn(`[MISSING KEY] [${loc}] "${key}"`);
      missingCount++;
    }
  }
}

if (missingCount === 0) {
  console.log('✅ ALL React translation keys exist across ALL 5 locales (en, es, pt, de, tr)!');
} else {
  console.error(`❌ Total missing keys: ${missingCount}`);
  process.exit(1);
}
