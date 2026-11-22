// Adds a content-hash version (?v=…) to every local .js and .css reference in
// the site's HTML pages, so browsers and the CDN fetch a file again whenever
// it changes. Run before each deploy:  node version-assets.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const pages = readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith('.html') && !f.split(/[\\/]/).some((part) => part.startsWith('.')))
  .map((f) => join(root, f));

// src="theme.js", href="../theme.css?v=1a2b3c4d", … — local paths only.
const ASSET = /\b(src|href)="((?![a-z]+:|\/\/)[^"?#]+\.(?:js|css))(?:\?v=[0-9a-f]+)?"/g;
const hashes = new Map();

function versionOf(file) {
  if (!hashes.has(file)) {
    hashes.set(file, createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10));
  }
  return hashes.get(file);
}

let changed = 0;
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const next = html.replace(ASSET, (match, attr, path) => {
    try {
      return `${attr}="${path}?v=${versionOf(resolve(dirname(page), path))}"`;
    } catch {
      console.warn(`${relative(root, page)}: ${path} not found, left unchanged`);
      return match;
    }
  });
  if (next !== html) {
    writeFileSync(page, next);
    changed++;
  }
}

for (const [file, hash] of hashes) console.log(`${relative(root, file)}  ${hash}`);
console.log(`${changed} of ${pages.length} pages updated`);
