import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '../src');

const readSrc = (rel) => fs.readFileSync(path.join(srcDir, rel), 'utf-8');
const stripComments = (src) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

const scannerPage = readSrc('page-templates/ScannerPage.astro');
const termsPage = readSrc('page-templates/TermsPage.astro');
const privacyPage = readSrc('page-templates/PrivacyPage.astro');
const contactPage = readSrc('page-templates/ContactPage.astro');
const logoPanel = stripComments(readSrc('react/panels/LogoPanel.tsx'));
const contentPanel = stripComments(readSrc('react/panels/ContentPanel.tsx'));
const contentForms = stripComments(readSrc('components/generator/forms/ContentForms.tsx'));
const errorBoundary = stripComments(readSrc('react/ErrorBoundary.tsx'));

let failed = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  failed = true;
};

if (scannerPage.includes('>Built-in Camera<') || scannerPage.includes('Built-in Camera\n')) {
  fail('ScannerPage.astro contains hardcoded "Built-in Camera"');
}

if (termsPage.includes('Pre-Press Verification Requirement:</strong> Always test-scan')) {
  fail('TermsPage.astro contains hardcoded English pre-press callout');
}

if (privacyPage.includes('>Privacy Policy</a>')) {
  fail('PrivacyPage.astro contains hardcoded "Privacy Policy" link text');
}

if (contactPage.includes('placeholder="Jane Doe"') || contactPage.includes('placeholder="jane@example.com"')) {
  fail('ContactPage.astro contains unlocalized English form placeholders');
}

for (const phrase of ['Custom Logo Loaded', 'Click or drag to replace', 'Icon Visual Style', 'Preset Logo Color', 'Clear all filters', 'alt="Uploaded logo preview"']) {
  if (logoPanel.includes(phrase)) fail(`LogoPanel.tsx contains hardcoded English phrase "${phrase}"`);
}

for (const phrase of ['Batch ZIP Generation', 'Download Sample CSV', 'Data Preview (First 5 rows)', 'CSV file size exceeds 5MB limit.']) {
  if (contentPanel.includes(phrase)) fail(`ContentPanel.tsx contains hardcoded English phrase "${phrase}"`);
}

for (const phrase of ['label="Payee Name"', 'label="Amount (Optional, INR)"', 'label="App Store URL"', 'label="Google Play URL"', 'label="Platform"', 'label="Username / Handle"']) {
  if (contentForms.includes(phrase)) fail(`ContentForms.tsx contains hardcoded English ${phrase}`);
}

if (errorBoundary.includes('Something went wrong.')) {
  fail('ErrorBoundary.tsx contains hardcoded English fallback title');
}

// Walk src for synthetic lint-patch input attributes
const checkA11yArtifacts = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkA11yArtifacts(fullPath);
    } else if (/\.(tsx?|astro)$/.test(entry.name)) {
      const code = fs.readFileSync(fullPath, 'utf-8');
      if (/\binput_field_[0-9a-f]+\b/.test(code)) {
        fail(`${path.relative(srcDir, fullPath)} still contains synthetic input_field_<hash> name`);
      }
      if (/aria-label="Input Field"/.test(code)) {
        fail(`${path.relative(srcDir, fullPath)} still contains generic aria-label="Input Field"`);
      }
    }
  }
};
checkA11yArtifacts(srcDir);

if (failed) {
  process.exit(1);
} else {
  console.log('PASS: All templates and React panels are properly localized with descriptive input labels.');
  process.exit(0);
}
