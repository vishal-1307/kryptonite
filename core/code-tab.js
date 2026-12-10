import { h } from './dom.js';
import { ICON } from './icons.js';
import { LANGS as ALL_LANGS, entriesFor, sourceUrl } from './code-manifest.js';

// The tab shows the two programs that run in the browser: Python 3 and C++17. The optional "library" variants in
// code/ (AES via `cryptography`, SHA-256 via `hashlib`) stay in the repo and in code/verify.sh, but `cryptography`
// is not in the self-hosted Pyodide, so they are not offered here.
export const TAB_LANGS = ALL_LANGS.filter((l) => !l.optional);
const LANGS = TAB_LANGS;
import { copyText } from './clipboard.js';
import { runCode } from './code-runner.js';

// Code tab: Python 3 / C++17 programs for the method, listed in code/manifest.json (schema: docs/code-manifest.md).
// All async work is tied to the view's Scope: leaving the page aborts the fetches and late results are ignored.
// Missing manifest / entry / file → a calm "Code coming soon" state (a 404 shows in the Network panel, no JS error).
// For local testing the base folder can be pointed at the test fixture: localStorage cv-code-base = "tests/fixtures/code/".
const manifestCache = new Map();

export function codeBase(prefs) {
  const b = prefs.get('code-base', 'code/');
  return /^[a-z0-9_\-/]+\/$/i.test(b) && !b.includes('..') && !b.startsWith('/') ? b : 'code/';
}

export async function loadManifest(base, signal) {
  if (!manifestCache.has(base)) {
    manifestCache.set(base, fetch(`${base}manifest.json`, { signal, cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((m) => { if (!m) manifestCache.delete(base); return m; }));
  }
  return manifestCache.get(base);
}

function copyButton(scope, getText, label = 'Copy', aria = label) {
  const text = h('span', {}, label);
  const b = h('button', { type: 'button', class: 'btn btn-sm btn-copy', 'aria-label': aria, html: ICON.copy }, text);
  const status = h('span', { class: 'copy-status', role: 'status', 'aria-live': 'polite' });
  let t = null;
  b.addEventListener('click', async () => {
    const r = await copyText(getText());
    if (!scope.alive) return;
    text.textContent = r.ok ? 'Copied' : 'Copy failed';
    b.classList.toggle('is-ok', r.ok); b.classList.toggle('is-bad', !r.ok);
    status.textContent = r.ok ? 'Copied to the clipboard.' : r.reason || 'Copy failed.';
    status.classList.toggle('is-error', !r.ok);
    scope.clearTimeout(t);
    t = scope.setTimeout(() => { text.textContent = label; b.classList.remove('is-ok', 'is-bad'); if (r.ok) status.textContent = ''; }, r.ok ? 1600 : 4000);
  });
  return [b, status];
}

function statusLabel(lang, status) {
  if (status === 'loading') return lang === 'cpp' ? 'Downloading the C++ compiler…' : 'Loading Python…';
  if (status === 'busy') return lang === 'cpp' ? 'Compiling…' : 'Starting…';
  if (status === 'ready') return 'Running…';
  return 'Running…';
}

// One short line about the first Run: both runtimes are downloaded only then.
const firstRunNote = (lang) => (lang === 'cpp'
  ? 'First Run downloads the C++ compiler (about 26 MB, then cached).'
  : 'First Run loads Python (about 12 MB, then cached).');

export function renderCodeTab(method, { scope, prefs }) {
  const root = h('div', { class: 'code-doc', 'aria-busy': 'true' }, h('p', { class: 'muted' }, 'Loading code…'));
  const base = codeBase(prefs);
  const soon = (why) => root.replaceChildren(h('div', { class: 'code-soon' },
    h('h2', {}, 'Code coming soon'),
    h('p', { class: 'muted' }, `Python 3 and C++17 programs for ${method.name} will appear here.`),
    why ? h('p', { class: 'muted small' }, why) : null));

  loadManifest(base, scope.signal).then(scope.guard((manifest) => {
    root.removeAttribute('aria-busy');
    if (!manifest) { soon(); return; }
    const entries = entriesFor(manifest, method.id);
    const langs = LANGS.filter((l) => entries[l.id]);
    if (!langs.length) { soon(); return; }
    let lang = langs.find((l) => l.id === prefs.get('code-lang', 'python')) || langs[0];
    const tabs = h('div', { class: 'segmented code-langs', role: 'radiogroup', 'aria-label': 'Language' });
    const body = h('div', { class: 'code-body' });
    const buffers = {};
    const pick = (l) => {
      lang = l; prefs.set('code-lang', l.id);
      tabs.querySelectorAll('button').forEach((b) => { const on = b.dataset.lang === l.id; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      show();
    };
    LANGS.filter((l) => !l.optional || entries[l.id]).forEach((l) => tabs.append(h('button', { type: 'button', role: 'radio', 'data-lang': l.id, disabled: !entries[l.id], title: entries[l.id] ? l.label : `${l.label}: coming soon`, onclick: () => pick(l) }, l.label)));
    tabs.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const i = langs.indexOf(lang);
      const n = e.key === 'Home' ? 0 : e.key === 'End' ? langs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + langs.length) % langs.length;
      pick(langs[n]); tabs.querySelector(`[data-lang="${langs[n].id}"]`).focus();
    });
    let gen = 0;
    function show() {
      const my = ++gen;
      const e = entries[lang.id];
      const url = sourceUrl(e.file, base);
      body.replaceChildren(h('p', { class: 'muted' }, 'Loading source…'));
      const fail = () => body.replaceChildren(h('div', { class: 'code-soon' }, h('h2', {}, 'Code coming soon'), h('p', { class: 'muted' }, `${e.file} is not available yet.`)));
      if (!url) { fail(); return; }
      fetch(url, { signal: scope.signal, cache: 'no-cache' }).then((r) => (r.ok ? r.text() : null)).catch(() => null).then(scope.guard((src) => {
        if (my !== gen) return; // a newer language pick won
        if (src == null) { fail(); return; }
        if (buffers[lang.id] == null) buffers[lang.id] = { code: src };
        const buf = buffers[lang.id];
        const [copyBtn, copyStatus] = copyButton(scope, () => editor.value, 'Copy code', `Copy code from ${e.file.split('/').pop()}`);
        const editor = h('textarea', {
          class: 'code-editor mono', spellcheck: 'false', wrap: 'off', 'aria-label': `${lang.label} source code`,
          oninput: () => { buf.code = editor.value; },
        });
        editor.value = buf.code;
        const out = h('pre', { class: 'runner-output mono', tabindex: '0', 'aria-label': 'Program output' }, 'Press Run to see the output.');
        const runLabel = h('span', {}, 'Run');
        const runStatus = h('span', { class: 'runner-status', role: 'status', 'aria-live': 'polite' });
        const runBtn = h('button', { type: 'button', class: 'btn btn-primary btn-run-code', html: ICON.play }, runLabel);
        let running = false;
        runBtn.addEventListener('click', async () => {
          if (running || !scope.alive) return;
          running = true;
          runBtn.disabled = true;
          runLabel.textContent = 'Running…';
          out.textContent = '';
          out.classList.remove('is-error', 'is-ok');
          const chunks = [];
          const append = (stream, text) => {
            chunks.push({ stream, text });
            // Rebuild so stderr can be marked without relying on innerHTML of user output.
            out.replaceChildren();
            for (const c of chunks) {
              if (c.stream === 'system') out.append(h('span', { class: 'out-sys' }, c.text));
              else if (c.stream === 'stderr') out.append(h('span', { class: 'out-err' }, c.text));
              else out.append(c.text);
            }
          };
          // The programs run with their built-in sample input (the same values as the Try it tab's defaults).
          const result = await runCode(lang.id === 'cpp' ? 'cpp' : 'python', {
            code: editor.value,
            signal: scope.signal,
            onOutput: (stream, text) => { if (scope.alive && my === gen) append(stream, text); },
            onStatus: (status) => { if (scope.alive) runStatus.textContent = statusLabel(lang.id, status); },
          });
          if (!scope.alive) return;
          running = false;
          runBtn.disabled = false;
          runLabel.textContent = 'Run';
          if (!result.ok) {
            append('stderr', result.error ? `${result.error}\n` : 'The runner failed.\n');
            out.classList.add('is-error');
            runStatus.textContent = result.error || 'Failed';
          } else if (result.exitCode !== 0) {
            out.classList.add('is-error');
            runStatus.textContent = `Exit code ${result.exitCode}`;
          } else {
            out.classList.add('is-ok');
            runStatus.textContent = 'Finished';
            if (!chunks.length) out.append('(no output)');
          }
        });
        const resetBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => { buf.code = src; editor.value = src; } }, 'Reset');
        resetBtn.title = 'Undo your edits';
        body.replaceChildren(
          h('div', { class: 'code-file' },
            h('div', { class: 'code-file-head' }, h('span', { class: 'code-filename mono' }, e.file.split('/').pop()), h('span', { class: 'spacer' }), resetBtn, copyBtn),
            copyStatus,
            editor),
          h('div', { class: 'code-runner' },
            h('div', { class: 'runner-head' }, runBtn, h('p', { class: 'muted small runner-note' }, firstRunNote(lang.id)), runStatus),
            h('p', { class: 'muted small runner-what' }, 'Run executes the sample code above, including your edits. It does not use the Try it inputs.'),
            h('div', { class: 'runner-out-wrap' }, h('span', { class: 'runner-label', 'aria-hidden': 'true' }, 'Output'), out)));
      }));
    }
    root.replaceChildren(h('div', { class: 'code-top' }, tabs), body);
    pick(lang);
  }));
  return root;
}
