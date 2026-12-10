// Regenerates the version + precache list inside sw.js from the files in the repo.
// Run `node scripts/build-sw.mjs` after changing any app file (tests/sw.test.mjs fails if sw.js is stale).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INCLUDE_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.png', '.woff2', '.webmanifest', '.py', '.cpp']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tests', 'docs', 'scripts', '_src', 'pyodide']);
// Big or not needed offline: share images, the logo preview sheet, the runtime-only Pyodide bundle (cached after first Run).
const SKIP_FILES = new Set(['assets/og-image.png', 'assets/logo-preview.png', 'methods/_template.js', 'sw.js', 'package.json', 'vercel.json']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(full, out); continue; }
    const rel = relative(ROOT, full).split('\\').join('/');
    if (SKIP_FILES.has(rel) || !INCLUDE_EXT.has(extname(name))) continue;
    out.push(rel);
  }
  return out;
}

export function compute() {
  const files = walk(ROOT).sort();
  const hash = createHash('sha256');
  for (const f of files) { hash.update(f); hash.update('\0'); hash.update(readFileSync(join(ROOT, f))); hash.update('\0'); }
  return { files, version: hash.digest('hex').slice(0, 10) };
}

export function render({ files, version }) {
  return `// BEGIN GENERATED (node scripts/build-sw.mjs)\nconst VERSION = '${version}';\nconst PRECACHE = ${JSON.stringify(['./', ...files], null, 2)};\n// END GENERATED`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = join(ROOT, 'sw.js');
  const src = readFileSync(p, 'utf8');
  const next = src.replace(/\/\/ BEGIN GENERATED[\s\S]*?\/\/ END GENERATED/, () => render(compute()));
  writeFileSync(p, next);
  console.log('sw.js updated:', compute().version, compute().files.length + 1, 'files');
}
