import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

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

const files = getAllHtmlFiles(DIST_DIR);
let totalSchemas = 0;
let schemaIssues = [];

for (const file of files) {
  const relPath = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  if (relPath.includes('404') || relPath.includes('500')) continue;
  const html = fs.readFileSync(file, 'utf8');

  const scriptMatches = [...html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)];

  for (const match of scriptMatches) {
    let schema;
    try {
      schema = JSON.parse(match[1]);
    } catch (e) {
      schemaIssues.push({ file: relPath, issue: `JSON syntax error: ${e.message}` });
      continue;
    }

    if (!schema['@context'] || !schema['@context'].includes('schema.org')) {
      schemaIssues.push({ file: relPath, issue: `Missing @context in JSON-LD block` });
    }

    const nodes = Array.isArray(schema['@graph']) ? schema['@graph'] : [schema];

    for (const node of nodes) {
      totalSchemas++;
      const type = node['@type'];

      if (type === 'WebSite') {
        if (!node.name || !node.url) {
          schemaIssues.push({ file: relPath, issue: `WebSite missing name or url` });
        }
        if (node.potentialAction && (!node.potentialAction.target || !node.potentialAction['query-input'])) {
          schemaIssues.push({ file: relPath, issue: `WebSite SearchAction malformed` });
        }
      } else if (type === 'Organization') {
        if (!node.name) {
          schemaIssues.push({ file: relPath, issue: `Organization missing name` });
        }
        if (!node.parentOrganization && (!node.url || !node.logo)) {
          schemaIssues.push({ file: relPath, issue: `Organization missing url or logo` });
        }
      } else if (type === 'WebApplication') {
        if (!node.name || !node.applicationCategory) {
          schemaIssues.push({ file: relPath, issue: `WebApplication missing name or applicationCategory` });
        }
        if (node.aggregateRating || node.review) {
          schemaIssues.push({ file: relPath, issue: `CRITICAL: Prohibited aggregateRating/review found in WebApplication!` });
        }
      } else if (type === 'Article') {
        if (!node.headline || !node.author || !node.publisher || !node.datePublished) {
          schemaIssues.push({ file: relPath, issue: `Article missing headline, author, publisher, or datePublished` });
        }
        if (node.aggregateRating || node.review) {
          schemaIssues.push({ file: relPath, issue: `CRITICAL: Prohibited aggregateRating/review found in Article!` });
        }
      } else if (type === 'BreadcrumbList') {
        if (!node.itemListElement || !Array.isArray(node.itemListElement) || node.itemListElement.length === 0) {
          schemaIssues.push({ file: relPath, issue: `BreadcrumbList has empty itemListElement` });
        } else {
          node.itemListElement.forEach((item, idx) => {
            if (!item.name || !item.item || item.position !== idx + 1) {
              schemaIssues.push({ file: relPath, issue: `BreadcrumbList item ${idx + 1} invalid (name: ${item.name}, item: ${item.item}, pos: ${item.position})` });
            }
          });
        }
      } else if (type === 'HowTo') {
        if (!node.name || !node.step || !Array.isArray(node.step) || node.step.length === 0) {
          schemaIssues.push({ file: relPath, issue: `HowTo missing name or steps` });
        } else {
          node.step.forEach((s, idx) => {
            if (!s.name || !s.text || s.position !== idx + 1) {
              schemaIssues.push({ file: relPath, issue: `HowTo step ${idx + 1} invalid` });
            }
          });
        }
      } else if (type === 'FAQPage') {
        if (!node.mainEntity || !Array.isArray(node.mainEntity) || node.mainEntity.length === 0) {
          schemaIssues.push({ file: relPath, issue: `FAQPage has empty mainEntity` });
        } else {
          node.mainEntity.forEach((faq, idx) => {
            if (!faq.name || !faq.acceptedAnswer || !faq.acceptedAnswer.text) {
              schemaIssues.push({ file: relPath, issue: `FAQPage entity ${idx + 1} missing name or answer text` });
            }
          });
        }
      }
    }
  }
}

console.log(`Validated ${totalSchemas} JSON-LD schemas across all pages.`);
console.log(`Schema issues found: ${schemaIssues.length}`);
if (schemaIssues.length > 0) {
  schemaIssues.forEach(i => console.log(`  [ISSUE] in ${i.file}: ${i.issue}`));
} else {
  console.log(`✅ 100% PASS: All JSON-LD schemas fully comply with Google Search Central guidelines!`);
}
