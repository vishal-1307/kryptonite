import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHash, methodHash } from '../core/router.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ids = ['caesar', 'aes', 'rsa'];

test('home hero: HELLO → KHOOR example, "Try the Caesar demo" opens Caesar with the steps, "Browse all methods" jumps to the catalog', () => {
  const app = read('core/app.js');
  assert.match(app, /See how encryption works, one step at a time/);
  assert.match(app, /'HELLO'\).*'KHOOR'\)/s);
  assert.match(app, /Caesar cipher · shift by 3/);
  assert.match(app, /href: '#\/caesar\?in=HELLO&viz=1' \}, 'Try the Caesar demo'/);
  assert.match(app, /href: '#catalog'.*'Browse all methods'/s);
  assert.doesNotMatch(app, /press Run/i, 'home text no longer tells people to press Run');
  assert.match(app, /and the key, if it has one/, 'SHA-256 and Base64 have no key');
  assert.doesNotMatch(read('index.html') + app, /educational demo|real data/i, 'no "educational demo" notice');
});

test('router: ?viz=1 and ?in= deep links; plain hashes keep their exact shape', () => {
  assert.deepEqual(parseHash('#/caesar?in=HELLO&viz=1', ids), { view: 'method', id: 'caesar', tab: 'visualizer', action: null, viz: true, input: 'HELLO' });
  assert.deepEqual(parseHash('#/aes/code', ids), { view: 'method', id: 'aes', tab: 'code', action: null });
  assert.equal(parseHash('#/caesar?viz=0', ids).viz, undefined);
  assert.equal(parseHash(`#/caesar?in=${'A'.repeat(5000)}`, ids).input.length, 2000, 'input is capped');
  assert.equal(methodHash('caesar'), '#/caesar');
});

test('Try it: no Run button; live label; "Show steps" under the result; Reset restores values and mode', () => {
  const app = read('core/app.js');
  assert.doesNotMatch(app, /btn-run'|'Run'\)|runBtn/, 'no Run button in Try it');
  assert.match(app, /'Show steps'/);
  assert.match(app, /'Hide steps'/);
  assert.doesNotMatch(app, /'Visualize'/);
  assert.match(app, /Updates as you type/);
  assert.match(app, /Sample · updates as you type/);
  assert.match(app, /h\('div', \{ class: 'result-actions' \}, vizBtn, chainBtn\)/, 'Show steps sits in the result block');
  const reset = app.slice(app.indexOf('function resetExample'), app.indexOf('function resetExample') + 300);
  assert.match(reset, /setValues\(defaultValues\(method\)\)/);
  assert.match(reset, /setAction\(actions\[0\]\.id/, 'Reset goes back to the first mode (Encrypt)');
  assert.doesNotMatch(read('styles.css'), /\.btn-run \{|\.kbd-hint/, 'old Run / hint styles removed');
});

test('Customize inputs: methods with more than two inputs fold the secondary ones; errors open the fold', () => {
  const app = read('core/app.js');
  assert.match(app, /method\.inputs\.length > 2 \? method\.inputs\.filter\(\(i\) => i\.id !== method\.ioField && i\.place !== 'before-actions' && i.snap !== 'prime'\)/);
  const form = read('core/form.js');
  assert.match(form, /'Customize inputs'/);
  assert.match(form, /cust\.open = true/);
});

test('step controls: Back / Play / Next sit beside the step title; first/last are on the secondary timeline row', () => {
  const app = read('core/app.js');
  assert.match(app, /h\('div', \{ class: 'step-bar' \}, stepTitle,/);
  assert.match(app, /h\('div', \{ class: 'ctrl-main' \}, prevBtn, playBtn, nextBtn\)/);
  assert.match(app, /class: 'timeline' \}, firstBtn,/);
  const css = read('styles.css');
  const narrow = css.slice(css.indexOf('@media (max-width: 480px)'), css.indexOf('@media (max-width: 480px)') + 500);
  assert.doesNotMatch(narrow, /ctrl-label \{ display: none/, 'labels stay visible on phones');
  assert.match(css, /@media \(max-height: 500px\) and \(orientation: landscape\)/);
});

test('drawer: background inert while open, document-level Escape, focus retried into the drawer, heading focus after a pick', () => {
  const sb = read('core/sidebar.js');
  assert.match(sb, /setBackgroundInert\(true\)/);
  assert.match(sb, /setBackgroundInert\(false\)/);
  assert.match(sb, /document\.addEventListener\('keydown'[\s\S]*?e\.key === 'Escape'[\s\S]*?closeDrawer\(\)/);
  assert.match(sb, /setTimeout\(attempt, 16\)/);
  assert.match(sb, /takeNavFocus/);
  const app = read('core/app.js');
  assert.match(app, /sidebar\.takeNavFocus\(\)/);
  assert.match(app, /h\('a', \{ href: '#\/', class: 'mh-all' \}, 'All methods'\)/);
  assert.match(app, /h\('h1', \{ tabindex: '-1' \}, method\.name\)/);
});

test('Rail Fence hint and Code tab notes', () => {
  assert.match(read('visuals/railFence.js'), /Swipe to see more/);
  assert.match(read('core/scrollers.js'), /tabindex/);
  const code = read('core/code-tab.js');
  assert.match(code, /'runner-head' \}, runBtn, h\('p', \{ class: 'muted small runner-note' \}/, 'download note right next to Run');
  assert.match(code, /does not use the Try it inputs/);
});
