import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('top bar: no GitHub source button and no Motion toggle; only the theme toggle remains', () => {
  const html = read('index.html');
  const top = html.slice(html.indexOf('<header class="topbar">'), html.indexOf('</header>'));
  assert.doesNotMatch(top, /github\.com/i, 'no GitHub link in the top bar');
  assert.match(top, /id="theme-toggle"/);
  const app = read('core/app.js');
  assert.doesNotMatch(app, /motion-toggle|toggleMotion|setMotionPreference/, 'no Motion toggle code left');
  assert.doesNotMatch(read('core/theme-boot.js'), /classList\.add\('reduce-motion'\)/, 'the stored motion choice is no longer applied');
  assert.doesNotMatch(read('styles.css'), /\.reduce-motion/, 'no CSS for the removed toggle');
});

test('collapsed sidebar: the logo is the "Open sidebar" button; the collapse button sits next to the name', () => {
  const html = read('index.html');
  const head = html.slice(html.indexOf('<div class="sb-head">'), html.indexOf('<nav id="sb-nav"'));
  assert.match(head, /<button id="sb-expand"[^>]*aria-controls="sidebar"[^>]*aria-expanded="false"[^>]*aria-label="Open sidebar"/);
  assert.match(head, /<button id="sb-toggle"[^>]*aria-label="Collapse sidebar"/);
  const css = read('styles.css');
  assert.match(css, /\.sb-expand \{ display: none;/, 'hidden while expanded and in the mobile drawer');
  assert.match(css, /\.sb-collapsed \.sb-brand, \.sb-collapsed \.sb-toggle\{ display: none; \}/, 'collapse button disappears in the rail');
  assert.match(css, /\.sb-collapsed \.sb-expand\{ display: inline-grid;/);
});

test('method tabs: the first tab is labelled "Try it" (it shows the form; Visualize opens the steps)', () => {
  assert.match(read('core/app.js'), /TAB_LABEL = \{ visualizer: 'Try it'/);
});

test('Code tab is minimal: language switch, code, Run, output, copy; no args/stdin or manifest sections', async () => {
  const src = read('core/code-tab.js');
  for (const gone of ['runner-args', 'runner-stdin', 'code-meta', "'Dependencies'", "'Expected output'", "'Functions'"]) assert.ok(!src.includes(gone), `${gone} removed`);
  for (const kept of ['code-langs', 'code-editor', 'btn-run-code', 'runner-output', "'Copy code'"]) assert.ok(src.includes(kept), `${kept} kept`);
  // Only languages that run in the browser are offered (the cryptography-based library variant does not).
  const { TAB_LANGS } = await import('../core/code-tab.js');
  assert.deepEqual(TAB_LANGS.map((l) => l.id), ['python', 'cpp']);
});
