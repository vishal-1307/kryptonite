import { h } from './dom.js';
import { inputsFor } from './contract.js';

/**
 * Builds the input form from a method's declared inputs.
 * Returns { el, read(), setValues(values), showErrors(fieldErrors), setAction(actionId) }.
 */
export function buildForm(method, { onInput, collapse = [] } = {}) {
  const fields = {};
  const el = h('div', { class: 'form' });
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
    control.addEventListener('input', () => { updateSummary(); if (onInput) onInput(); });
    control.addEventListener('change', updateSummary);
    // Help and error text are tied to the control (aria-describedby); errors also set aria-invalid.
    const helpId = `${id}-help`, errId = `${id}-err`;
    const err = h('div', { class: 'field-error', id: errId, role: 'alert' });
    control.setAttribute('aria-describedby', input.help ? `${helpId} ${errId}` : errId);
    const field = h('div', { class: `field${input.type === 'number' ? '' : ' is-wide'}` },
      h('label', { for: id }, input.label, input.help ? h('span', { class: 'help', id: helpId }, input.help) : null), control, err);
    fields[input.id] = { input, control, err, field };
    (folded.has(input.id) ? custBody : el).append(field);
  }
  if (cust) el.append(cust);
  updateSummary();

  return {
    el,
    read() {
      const values = {};
      for (const [k, { input, control }] of Object.entries(fields)) {
        if (input.type === 'number') values[k] = control.value.trim() === '' ? NaN : Number(control.value);
        else values[k] = control.value;
      }
      return values;
    },
    setValues(values) {
      for (const [k, v] of Object.entries(values)) if (fields[k]) fields[k].control.value = v;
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
