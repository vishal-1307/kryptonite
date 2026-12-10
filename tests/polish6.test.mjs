import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('phones cap the step picture so Back / Play / Next stay reachable; long digests show in full', () => {
  const css = read('styles.css');
  assert.match(css, /@media \(max-width: 480px\) \{\s*\.ws-viz \.stage \{ max-height: max\(300px, calc\(100dvh - var\(--top-h\) - 200px\)\); \}/);
  assert.match(css, /\.out-value\.is-long \{[^}]*max-height: 12rem/);
  assert.match(read('core/app.js'), /classList\.toggle\('is-long'/);
});

test('accessible names start with the visible text; the result and offline chip are live regions', () => {
  const app = read('core/app.js');
  assert.match(app, /'Back', 'Back, previous step'/);
  assert.match(app, /'Next', 'Next, next step'/);
  assert.match(app, /h\('output', \{ class: 'out-value mono', 'aria-live': 'polite'/);
  assert.match(read('index.html'), /id="net-status"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(read('core/code-tab.js'), /'Copy code', `Copy code from /);
});

test('the SHA message-schedule table builds one group per (t, Wₜ) column pair (no crash for 2-pair tables)', () => {
  const src = read('visuals/table.js');
  assert.match(src, /const pairs = d\.headers\.filter\(\(x\) => x === 'Wₜ'\)\.length;/);
  assert.doesNotMatch(src, /\[0, 1, 2, 3\]\.map\(\(g\) =>/);
});
