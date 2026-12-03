import { h } from './dom.js';
import { inputsFor } from './contract.js';
import { nextPrime, prevPrime, nearestPrime, isPrime } from '../lib/math.js';

/**
 * Builds the input form from a method's declared inputs.
 * Returns { el, read(), setValues(values), showErrors(fieldErrors), setAction(actionId) }.
 */
export function buildForm(method, { onInput, onCommit, collapse = [] } = {}) {
  const fields = {};
  const el = h('div', { class: 'form' });
  const before = h('div', { class: 'form form-before' });
  // Optional "Customize inputs" fold for secondary inputs: closed by default, with a one-line summary of the values.
  const folded = new Set(collapse);
  const sumText = h('span', { class: 'cust-sum' });
  const custBody = h('div', { class: 'form cust-body' });
  const cust = folded.size ? h('details', { class: 'customize' }, h('summary', {}, h('span', { class: 'cust-title' }, 'Customize inputs'), sumText), custBody) : null;
  const shortVal = (f) => {
    const { input, control } = f;
    const v = input.type === 'select' ? (control.selectedOptions[0]?.textContent || control.value).replace(/\s*\(.*$/, '') : control.value;
    const s = String(v).trim();
    return s.length > 18 ? `${s.slice(0, 16)}…` : s;
  };
  function updateSummary() {
    if (!cust) return;
    const parts = Object.values(fields).filter((f) => folded.has(f.input.id) && !f.field.hidden).map((f) => `${f.input.summary || f.input.label.replace(/\s*\(.*$/, '')}: ${shortVal(f)}`);
    sumText.textContent = parts.join(' · ');
  }

  for (const input of method.inputs) {
    const id = `in-${method.id}-${input.id}`;
    let control;
    if (input.type === 'select') {
      control = h('select', { id }, input.options.map((o) => h('option', { value: o.value }, o.label)));
    } else if (input.type === 'textarea') {
      control = h('textarea', { id, rows: 3, placeholder: input.placeholder || '', spellcheck: 'false' });
    } else {
      control = h('input', { id, type: input.type === 'number' ? 'number' : 'text', placeholder: input.placeholder || '', min: input.min, max: input.max, step: input.type === 'number' ? 1 : undefined, spellcheck: 'false', autocomplete: 'off' });
    }
    control.value = input.default ?? '';
    const note = h('div', { class: 'field-note', id: `${id}-note` });
    const bounds = () => ({ min: input.min ?? 2, max: input.max ?? 1e9 });
    function emit(kind) { updateSummary(); if (kind === 'commit' && onCommit) onCommit(input.id); else if (onInput) onInput(input.id); }
    if (input.snap === 'prime') {
      control.classList.add('prime-snap');
      control.setAttribute('inputmode', 'numeric');
      // Hide the native ±1 stepper; ours jumps to the next or previous prime.
      const bump = (dir) => {
        const cur = Number(control.value);
        const n = dir > 0 ? nextPrime(Number.isFinite(cur) ? cur : bounds().min, bounds()) : prevPrime(Number.isFinite(cur) ? cur : bounds().min, bounds());
        if (n == null) return;
        control.value = n;
        note.textContent = '';
        emit('commit');
      };
      const up = h('button', { type: 'button', class: 'prime-btn prime-up', 'aria-label': `Next prime after ${input.label}`, title: 'Next prime', onclick: () => bump(1) }, '▲');
      const down = h('button', { type: 'button', class: 'prime-btn prime-down', 'aria-label': `Previous prime before ${input.label}`, title: 'Previous prime', onclick: () => bump(-1) }, '▼');
      const stepper = h('div', { class: 'prime-stepper' }, up, down);
      control._primeStepper = stepper;
      control.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { e.preventDefault(); bump(1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); bump(-1); }
      });
      const snapIfNeeded = () => {
        const raw = control.value.trim();
        const cur = raw === '' ? NaN : Number(raw);
        if (!Number.isFinite(cur)) return false;
        // Already a prime in range: leave the existing adjustment note (change
        // often fires before blur, and a second pass would otherwise clear it).
        if (Number.isInteger(cur) && isPrime(cur) && cur >= bounds().min && cur <= bounds().max) return false;
        const n = nearestPrime(cur, bounds());
        if (n == null || n === cur) return false;
        control.value = n;
        note.textContent = `Adjusted ${raw} to ${n} (nearest prime)`;
        return true;
      };
      control.addEventListener('blur', () => { snapIfNeeded(); emit('commit'); });
      control.addEventListener('change', () => { snapIfNeeded(); updateSummary(); });
      control._snapPrime = snapIfNeeded;
    }
    control.addEventListener('input', () => { if (note) note.textContent = ''; updateSummary(); if (onInput) onInput(input.id); });
    if (input.snap !== 'prime') control.addEventListener('change', updateSummary);
    // Help and error text are tied to the control (aria-describedby); errors also set aria-invalid.
    const helpId = `${id}-help`, errId = `${id}-err`, noteId = `${id}-note`;
    const err = h('div', { class: 'field-error', id: errId, role: 'alert' });
    control.setAttribute('aria-describedby', [input.help ? helpId : '', noteId, errId].filter(Boolean).join(' '));
    const field = h('div', { class: `field${input.type === 'number' ? '' : ' is-wide'}${input.place === 'before-actions' ? ' field-before' : ''}` },
      h('label', { for: id }, input.label, input.help ? h('span', { class: 'help', id: helpId }, input.help) : null),
      input.snap === 'prime' ? h('div', { class: 'prime-wrap' }, control, control._primeStepper) : control,
      note, err);
    fields[input.id] = { input, control, err, note, field };
    const host = input.place === 'before-actions' ? before : (folded.has(input.id) ? custBody : el);
    host.append(field);
  }
  if (cust) el.append(cust);
  updateSummary();

  return {
    el,
    fields,
    elBefore: before.childElementCount ? before : null,
    read() {
      const values = {};
      for (const [k, { input, control }] of Object.entries(fields)) {
        if (input.type === 'number') values[k] = control.value.trim() === '' ? NaN : Number(control.value);
        else values[k] = control.value;
      }
      return values;
    },
    setValues(values) {
      for (const [k, v] of Object.entries(values)) if (fields[k]) {
        fields[k].control.value = v;
        if (fields[k].note) fields[k].note.textContent = '';
      }
      updateSummary();
    },
    showErrors(fieldErrors = {}) {
      for (const [k, f] of Object.entries(fields)) {
        f.err.textContent = fieldErrors[k] || '';
        f.field.classList.toggle('has-error', !!fieldErrors[k]);
        if (fieldErrors[k]) f.control.setAttribute('aria-invalid', 'true'); else f.control.removeAttribute('aria-invalid');
        if (fieldErrors[k] && cust && folded.has(k)) cust.open = true; // never hide a problem inside the fold
      }
    },
    setAction(actionId) {
      const visible = new Set(inputsFor(method, actionId).map((i) => i.id));
      for (const [k, f] of Object.entries(fields)) f.field.hidden = !visible.has(k);
      updateSummary();
    },
  };
}
