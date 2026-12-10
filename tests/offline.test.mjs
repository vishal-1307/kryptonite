import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compute, render } from '../scripts/build-sw.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const sw = read('sw.js');

test('sw.js is up to date: run `node scripts/build-sw.mjs` after changing app files', () => {
  const block = sw.match(/\/\/ BEGIN GENERATED[\s\S]*?\/\/ END GENERATED/)[0];
  assert.equal(block, render(compute()));
});

test('the precache covers every module the app imports, and leaves the big runtimes to run-time caching', () => {
  const list = JSON.parse(sw.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1]);
  const set = new Set(list);
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file)) return; seen.add(file);
    assert.ok(set.has(file), `${file} must be in the precache`);
    for (const m of read(file).matchAll(/(?:from\s+|import\s+|import\()\s*['"](\.[^'"]+)['"]/g)) walk(normalize(join(dirname(file), m[1])).split('\\').join('/'));
  };
  walk('core/app.js');
  for (const f of ['index.html', 'styles.css', 'manifest.webmanifest', 'core/python-worker.mjs', 'vendor/clang-in-browser/clang-worker.mjs', 'code/manifest.json', 'assets/icon-192.png', 'assets/icon-512.png', 'favicon.svg']) assert.ok(set.has(f), `${f} must be precached`);
  assert.ok(list.every((f) => !f.startsWith('vendor/pyodide/')), 'Pyodide is cached only after a user runs code');
  assert.ok(list.every((f) => existsSync(join(ROOT, f)) || f === './'));
});

test('web app manifest is installable and linked; the CSP allows the worker', () => {
  const man = JSON.parse(read('manifest.webmanifest'));
  assert.equal(man.display, 'standalone');
  assert.ok(man.icons.some((i) => i.sizes === '192x192') && man.icons.some((i) => i.sizes === '512x512'));
  for (const i of man.icons) assert.ok(existsSync(join(ROOT, i.src)), i.src);
  assert.match(read('index.html'), /<link rel="manifest" href="manifest\.webmanifest">/);
  const csp = JSON.parse(read('vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /script-src 'self'/);
});

test('sw.js: versioned caches, old caches removed, HTML network-first, runtimes cache-first', () => {
  assert.match(sw, /SHELL_CACHE = `\$\{PREFIX\}shell-\$\{VERSION\}`/);
  assert.match(sw, /caches\.delete\(key\)/);
  assert.match(sw, /networkFirst\(request, SHELL_CACHE/);
  assert.match(sw, /cacheFirst\(request, RUNTIME_CACHE\)/);
  assert.match(sw, /cdn\.jsdelivr\.net/);
});
