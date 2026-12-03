import { utf8Encode, toBin } from '../lib/text.js';

const MAX_GROUP_STEPS = 12;

export const BASE = {
  base16:    { id: 'base16',    name: 'Base16',    long: 'Base16 (hex)',        bits: 4,  alphabet: '0123456789ABCDEF', pad: '', groupIn: 1, groupOut: 2 },
  base32:    { id: 'base32',    name: 'Base32',    long: 'Base32 (RFC 4648)',   bits: 5,  alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', pad: '=', groupIn: 5, groupOut: 8 },
  base58:    { id: 'base58',    name: 'Base58',    long: 'Base58 (Bitcoin)',    bits: 0,  alphabet: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', pad: '', groupIn: 0, groupOut: 0 },
  base64:    { id: 'base64',    name: 'Base64',    long: 'Base64',              bits: 6,  alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', pad: '=', groupIn: 3, groupOut: 4 },
  base64url: { id: 'base64url', name: 'Base64url', long: 'Base64url',           bits: 6,  alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', pad: '', groupIn: 3, groupOut: 4 },
  base85:    { id: 'base85',    name: 'Base85',    long: 'Base85 (Ascii85)',    bits: 0,  alphabet: '', pad: '', groupIn: 4, groupOut: 5 },
};
export const BASE_IDS = Object.keys(BASE);
export const baseInfo = (id) => BASE[id] || BASE.base64;

const CHARS = BASE.base64.alphabet; // used by the existing Base64 helpers
const A85 = [...Array(85)].map((_, i) => String.fromCharCode(33 + i)).join(''); // '!' … 'u'

export function b64encode(bytes) { return encodeBits(bytes, BASE.base64); }

export function normalizeB64(str) {
  let s = str.replace(/\s+/g, '');
  const urlSafe = /[-_]/.test(s);
  if (urlSafe && /[+/]/.test(s)) throw new Error('Mixes standard (+ /) and URL-safe (- _) Base64 characters.');
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('Not valid Base64: use A–Z, a–z, 0–9, + and / (or - and _ for base64url), with "=" only at the end.');
  let addedPadding = 0;
  if (!s.includes('=') && s.length % 4) {
    if (s.length % 4 === 1) throw new Error('Not valid Base64: the length cannot be one more than a multiple of 4.');
    addedPadding = 4 - (s.length % 4);
    s += '='.repeat(addedPadding);
  }
  if (s.length % 4) throw new Error('Not valid Base64: the length (with "=" padding) must be a multiple of 4.');
  return { std: s, urlSafe, addedPadding };
}

export function b64decode(str) {
  const s = normalizeB64(str).std;
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const q = s.slice(i, i + 4);
    const n = [...q].reduce((acc, ch) => (acc << 6) | (ch === '=' ? 0 : CHARS.indexOf(ch)), 0);
    if ((q[2] === '=' && (n & 0xffff)) || (q[3] === '=' && (n & 0xff))) {
      throw new Error(`"${q}" is non-canonical Base64: the unused bits before "=" must be zero (did you mean "${b64encode([(n >> 16) & 255].concat(q[2] === '=' ? [] : [(n >> 8) & 255]))}"?).`);
    }
    bytes.push((n >> 16) & 255);
    if (q[2] !== '=') bytes.push((n >> 8) & 255);
    if (q[3] !== '=') bytes.push(n & 255);
  }
  return bytes;
}

/** Strict, byte-exact UTF-8 decode (keeps a leading BOM as U+FEFF). Returns null when the bytes are not valid UTF-8. */
export function strictUtf8(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(new Uint8Array(bytes)); } catch { return null; }
}

export function expansionNote(nBytes, nChars, variant = 'base64') {
  if (!nBytes) return 'Zero bytes encode to zero characters.';
  const pct = Math.round(((nChars - nBytes) / nBytes) * 100);
  const basic = `${nBytes} byte${nBytes === 1 ? '' : 's'} became ${nChars} characters (${pct >= 0 ? '+' : ''}${pct}%).`;
  if (variant === 'base64' || variant === 'base64url') {
    return `${nBytes} byte${nBytes === 1 ? '' : 's'} became ${nChars} characters (+${pct}%). Base64 always writes 4 characters for every 3 bytes (4/3 ≈ 1.33, i.e. about 33% larger), and the last group is rounded up to 4 characters with "=" padding, so short inputs grow by more than 33%: the output length is 4 × ⌈n / 3⌉.`;
  }
  return basic;
}

function encodeBits(bytes, v) {
  if (!bytes.length) return '';
  const bitsPer = v.bits;
  let bits = '';
  for (const b of bytes) bits += toBin(b);
  const rem = bits.length % bitsPer;
  if (rem) bits += '0'.repeat(bitsPer - rem);
  let out = '';
  for (let i = 0; i < bits.length; i += bitsPer) out += v.alphabet[parseInt(bits.slice(i, i + bitsPer), 2)];
  if (v.pad && v.groupOut) {
    const leftover = out.length % v.groupOut;
    if (leftover) out += v.pad.repeat(v.groupOut - leftover);
  }
  return out;
}

function decodeBits(text, v) {
  let s = text.replace(/\s+/g, '');
  if (v.id === 'base16') s = s.toUpperCase();
  if (v.id === 'base32') s = s.toUpperCase();
  const padChar = v.pad || (v.id === 'base64url' ? '=' : '');
  // Base64url: accept optional padding; reject standard +/ characters.
  if (v.id === 'base64url') {
    if (/[+/]/.test(s)) throw new Error('This looks like standard Base64 (+ and /). Switch the alphabet to Base64, or replace them with - and _.');
    if (!/^[A-Za-z0-9_-]*={0,2}$/.test(s)) throw new Error('Not valid Base64url: use A–Z, a–z, 0–9, - and _, with "=" only at the end.');
    if (!s.includes('=') && s.length % 4 === 1) throw new Error('Not valid Base64url: the length cannot be one more than a multiple of 4.');
    if (!s.includes('=') && s.length % 4) s += '='.repeat(4 - (s.length % 4));
    if (s.length % 4) throw new Error('Not valid Base64url: the length (with "=" padding) must be a multiple of 4.');
  }
  if (v.id === 'base64') {
    if (/[-_]/.test(s) && !/[+/]/.test(s)) throw new Error('This looks like Base64url (- and _). Switch the alphabet to Base64url.');
  }
  if (v.id === 'base16') {
    if (!/^[0-9A-F]*$/.test(s)) throw new Error('Not valid Base16: use 0–9 and A–F (case does not matter).');
    if (s.length % 2) throw new Error('Not valid Base16: the length must be even (two hex digits per byte).');
  }
  if (v.id === 'base32') {
    if (!/^[A-Z2-7]*={0,6}$/.test(s)) throw new Error('Not valid Base32: use A–Z and 2–7, with "=" only at the end.');
    if (!s.includes('=') && s.length % 8) s += '='.repeat((8 - (s.length % 8)) % 8);
    if (s.length % 8) throw new Error('Not valid Base32: the length (with "=" padding) must be a multiple of 8.');
  }
  const body = padChar ? s.replace(new RegExp(`${padChar}+$`), '') : s;
  if (padChar && s.slice(body.length).includes(s[0] === padChar ? 'never' : '')) { /* keep */ }
  if ([...s].some((ch, i) => ch !== (padChar || undefined) && !v.alphabet.includes(ch) && !(padChar && ch === padChar && i >= body.length))) {
    const bad = [...s].find((ch) => ch !== padChar && !v.alphabet.includes(ch));
    if (bad) throw new Error(`"${bad}" is not in the ${v.name} alphabet.`);
  }
  let bits = '';
  for (const ch of body) {
    const i = v.alphabet.indexOf(ch);
    if (i < 0) throw new Error(`"${ch}" is not in the ${v.name} alphabet.`);
    bits += toBin(i, v.bits);
  }
  const nBytes = Math.floor(bits.length / 8);
  const leftover = bits.slice(nBytes * 8);
  if (/1/.test(leftover)) throw new Error(`Non-canonical ${v.name}: the unused bits at the end must be zero.`);
  const bytes = [];
  for (let i = 0; i < nBytes; i++) bytes.push(parseInt(bits.slice(i * 8, i * 8 + 8), 2));
  return bytes;
}

export function b58encode(bytes) {
  if (!bytes.length) return '';
  const alph = BASE.base58.alphabet;
  let zeros = 0; while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let n = 0n; for (const b of bytes) n = (n << 8n) + BigInt(b);
  let out = '';
  while (n > 0n) { const r = n % 58n; n = n / 58n; out = alph[Number(r)] + out; }
  return '1'.repeat(zeros) + out;
}

export function b58decode(text) {
  const s = text.replace(/\s+/g, '');
  const alph = BASE.base58.alphabet;
  if (!s) return [];
  for (const ch of s) {
    if (!alph.includes(ch)) {
      const hint = '0OIl'.includes(ch) ? ' Base58 (Bitcoin) omits 0, O, I and l to avoid confusion.' : '';
      throw new Error(`"${ch}" is not in the Base58 alphabet.${hint}`);
    }
  }
  let zeros = 0; while (zeros < s.length && s[zeros] === '1') zeros++;
  let n = 0n;
  for (const ch of s) n = n * 58n + BigInt(alph.indexOf(ch));
  const out = [];
  while (n > 0n) { out.push(Number(n & 255n)); n >>= 8n; }
  out.reverse();
  return Array(zeros).fill(0).concat(out);
}

function a85encode(bytes) {
  if (!bytes.length) return '';
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = bytes.slice(i, i + 4);
    if (chunk.length === 4 && chunk.every((b) => b === 0)) { out += 'z'; continue; }
    const padded = chunk.concat(Array(4 - chunk.length).fill(0));
    let n = 0; for (const b of padded) n = (n * 256) + b;
    const digits = [];
    for (let k = 0; k < 5; k++) { digits.push(n % 85); n = Math.floor(n / 85); }
    digits.reverse();
    const take = chunk.length + 1;
    out += digits.slice(0, take).map((d) => A85[d]).join('');
  }
  return out;
}

function a85decode(text) {
  let s = text.replace(/\s+/g, '');
  if (s.startsWith('<~')) s = s.slice(2);
  if (s.endsWith('~>')) s = s.slice(0, -2);
  const out = [];
  let buf = '';
  const flush = (tuple, takeBytes) => {
    if (!tuple.length) return;
    if (tuple.length === 1) throw new Error('Not valid Ascii85: a group cannot be a single character.');
    const padded = tuple + 'u'.repeat(5 - tuple.length);
    let n = 0;
    for (const ch of padded) {
      const i = A85.indexOf(ch);
      if (i < 0) throw new Error(`"${ch}" is not in the Ascii85 alphabet (! … u, plus z for four zero bytes).`);
      n = n * 85 + i;
    }
    if (n > 0xffffffff) throw new Error('Not valid Ascii85: a group overflows 32 bits.');
    const bytes = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    out.push(...bytes.slice(0, takeBytes));
  };
  for (const ch of s) {
    if (ch === 'z') {
      if (buf) throw new Error('Not valid Ascii85: "z" cannot appear inside a 5-character group.');
      out.push(0, 0, 0, 0);
      continue;
    }
    if (ch === 'y') throw new Error('"y" is a btoa extension, not standard Ascii85. Use z only for four zero bytes.');
    if (!A85.includes(ch)) throw new Error(`"${ch}" is not in the Ascii85 alphabet (! … u, plus z for four zero bytes).`);
    buf += ch;
    if (buf.length === 5) { flush(buf, 4); buf = ''; }
  }
  if (buf) flush(buf, buf.length - 1);
  return out;
}

export function encodeBytes(bytes, variant = 'base64') {
  const v = baseInfo(variant);
  if (v.id === 'base58') return b58encode(bytes);
  if (v.id === 'base85') return a85encode(bytes);
  if (v.id === 'base64') return b64encode(bytes);
  return encodeBits(bytes, v);
}

export function decodeText(text, variant = 'base64') {
  const v = baseInfo(variant);
  if (v.id === 'base58') return b58decode(text);
  if (v.id === 'base85') return a85decode(text);
  if (v.id === 'base64') {
    const s = String(text).replace(/\s+/g, '');
    if (/[-_]/.test(s) && !/[+/]/.test(s)) throw new Error('This looks like Base64url (- and _). Switch the alphabet to Base64url.');
    return b64decode(text);
  }
  return decodeBits(text, v);
}

function bitsVisualEncode(bytes, start, nIn, encoded, v) {
  const chunk = bytes.slice(start, start + nIn);
  const bitsPer = v.bits;
  const rawBits = chunk.map((b) => toBin(b)).join('');
  const need = Math.ceil(rawBits.length / bitsPer) * bitsPer;
  const bits = rawBits.padEnd(need, '0');
  const groups = bits.match(new RegExp(`.{${bitsPer}}`, 'g')) || [];
  const outI = v.groupIn ? (start / v.groupIn) * v.groupOut : 0;
  const outChars = encoded.slice(outI, outI + (v.groupOut || groups.length));
  const charItems = [...outChars].map((c, k) => ({ top: c, bottom: c === (v.pad || '=') && c ? 'padding' : `index ${groups[k] ? parseInt(groups[k], 2) : ''}`, accent: true }));
  return { type: 'bits', data: { groups: [
    { label: 'Bytes (8 bits)', items: chunk.map((b) => ({ top: toBin(b), bottom: `${b} ${b >= 32 && b < 127 ? `'${String.fromCharCode(b)}'` : ''}` })) },
    { label: `Groups of ${bitsPer} bits`, items: groups.map((s) => ({ top: s, bottom: `${parseInt(s, 2)}` })) },
    { label: `${v.name} characters`, items: charItems },
  ] } };
}

function bitsVisualDecode(chars, bytes, v) {
  const padChar = v.pad || (v.id === 'base64url' ? '=' : '');
  const dataChars = chars.filter((c) => c !== padChar);
  const groups = dataChars.map((c) => toBin(v.alphabet.indexOf(v.id === 'base16' || v.id === 'base32' ? c.toUpperCase() : c), v.bits));
  const bits = groups.join('');
  return { type: 'bits', data: { direction: 'decode', groups: [
    { label: `${v.name} characters`, items: chars.map((c) => ({ top: c, bottom: c === padChar ? 'padding' : `index ${v.alphabet.indexOf(v.id === 'base16' || v.id === 'base32' ? c.toUpperCase() : c)}`, accent: true })) },
    { label: `Groups of ${v.bits} bits`, items: groups.map((x) => ({ top: x, bottom: `${parseInt(x, 2)}` })) },
    { label: 'Bytes (8 bits)', items: bytes.map((b) => ({ top: toBin(b), bottom: `${b} (0x${b.toString(16).padStart(2, '0')})${b >= 32 && b < 127 ? ` '${String.fromCharCode(b)}'` : ''}` })) },
  ] } };
}

/** Decoding visual for a Base64 quartet (kept for existing tests). */
export function decodeGroup(quad, bytes) {
  const chars = [...quad];
  const sextets = chars.filter((c) => c !== '=').map((c) => toBin(CHARS.indexOf(c), 6));
  const bits = sextets.join('');
  const used = bytes.length * 8;
  return {
    chars,
    sextets: chars.map((c) => (c === '=' ? null : { char: c, index: CHARS.indexOf(c), bits: toBin(CHARS.indexOf(c), 6) })),
    bytes: bytes.map((b, k) => ({ value: b, hex: b.toString(16).padStart(2, '0'), bits: bits.slice(k * 8, k * 8 + 8) })),
    droppedBits: bits.slice(used),
    visual: bitsVisualDecode(chars, bytes, BASE.base64),
  };
}

function alphabetVisual(v) {
  const alph = v.id === 'base85' ? A85 : v.alphabet;
  const shown = alph.length > 64 ? alph.slice(0, 64) : alph;
  return { type: 'letterStrip', data: { top: [...shown], bottom: [...shown].map((_, i) => String(i)), labelTop: 'Char', labelBottom: 'Index', small: true } };
}

function encodeSteps(v, bytes, out) {
  const NOTE = `${v.long} is an ENCODING, not encryption: there is no key and anyone can decode it.`;
  if (!bytes.length) {
    return [
      { title: 'Not encryption!', explanation: NOTE, visual: { type: 'digest', data: { label: 'Input', hex: '(empty)' } } },
      { title: 'Empty in, empty out', explanation: `Encoding zero bytes gives an empty string.`, visual: { type: 'digest', data: { label: v.name, hex: '(empty)' } } },
    ];
  }
  const steps = [{ title: 'Not encryption!', explanation: NOTE + ' ' + alphabetNote(v), visual: alphabetVisual(v) }];
  if (v.id === 'base58') {
    const divs = b58division(bytes, out);
    steps.push({
      title: 'Bytes as a big number, then divide by 58',
      explanation: 'Base58 (the Bitcoin alphabet) treats the bytes as one big-endian integer, then repeatedly divides by 58. Each remainder (0–57) is a character. Leading 0x00 bytes become leading "1"s. There is no padding and no 0, O, I or l, so characters are harder to mix up.',
      visual: { type: 'table', data: { mono: true, compact: true, scroll: true, headers: ['n', 'n ÷ 58', 'remainder', 'character'], rows: divs } },
    });
  } else if (v.id === 'base85') {
    for (let i = 0, n = 0; i < bytes.length && n < MAX_GROUP_STEPS; i += 4, n++) {
      const chunk = bytes.slice(i, i + 4);
      const take = chunk.length === 4 && chunk.every((b) => b === 0) ? 'z' : out.slice(/* approximate */ 0);
      // recompute this group's output
      const piece = a85encode(chunk);
      let n32 = 0; const padded = chunk.concat(Array(4 - chunk.length).fill(0));
      for (const b of padded) n32 = (n32 * 256) + b;
      steps.push({
        title: chunk.length === 4 && chunk.every((b) => b === 0)
          ? `Bytes ${i + 1}–${i + 4} are zero → z`
          : `Bytes ${i + 1}–${i + chunk.length} → ${piece}`,
        explanation: chunk.length === 4 && chunk.every((b) => b === 0)
          ? 'Four zero bytes are the shorthand z (an Ascii85 special case).'
          : `Take ${chunk.length} byte${chunk.length === 1 ? '' : 's'} as a 32-bit number${chunk.length < 4 ? ' (missing bytes written as 0)' : ''} = ${n32}, write it in base 85, and add 33 to each digit to get a character from ! to u. ${chunk.length < 4 ? `Only ${chunk.length + 1} of the 5 characters are kept.` : 'Five characters represent four bytes.'}`,
        visual: { type: 'table', data: { mono: true, headers: ['32-bit value', 'base-85 digits', 'characters'], rows: [[String(n32), [...piece].map((c) => A85.indexOf(c) >= 0 ? String(A85.indexOf(c)) : 'z').join(', '), piece]] } },
      });
    }
  } else {
    const nIn = v.groupIn || 1;
    for (let i = 0, n = 0; i < bytes.length && n < MAX_GROUP_STEPS; i += nIn, n++) {
      const chunk = bytes.slice(i, i + nIn);
      const outI = v.groupOut ? (i / nIn) * v.groupOut : 0;
      const piece = v.groupOut ? out.slice(outI, outI + v.groupOut) : out;
      steps.push({
        title: `Bytes ${i + 1}–${i + chunk.length} → ${piece}`,
        explanation: `Take ${chunk.length} byte${chunk.length === 1 ? '' : 's'} (${chunk.length * 8} bits), split them into ${v.bits}-bit groups, and look up each group in the ${v.name} alphabet.` + (v.pad && piece.includes(v.pad) ? ` "=" marks the missing bits in the last group.` : v.id === 'base64url' && chunk.length < 3 ? ' Base64url omits the "=" padding characters.' : ''),
        visual: bitsVisualEncode(bytes, i, nIn, out, v),
      });
    }
  }
  steps.push({ title: 'Result', explanation: `${expansionNote(bytes.length, out.length, v.id)} ${NOTE}`, visual: { type: 'digest', data: { label: v.name, hex: out || '(empty)' } }, meta: { inputBytes: bytes.length, outputChars: out.length } });
  return steps;
}

function b58division(bytes, encoded) {
  // Rebuild the division rows from the number down to 0 (then reverse so we show first remainder last, matching writing order).
  let n = 0n; for (const b of bytes) n = (n << 8n) + BigInt(b);
  const rows = [];
  const alph = BASE.base58.alphabet;
  if (n === 0n) return [['0', '0', '0', '1']];
  while (n > 0n) {
    const r = n % 58n;
    const q = n / 58n;
    rows.push([n.toString(), q.toString(), r.toString(), alph[Number(r)]]);
    n = q;
  }
  const leading = encoded.match(/^1*/)[0].length;
  const leadRows = Array.from({ length: leading }, () => ['leading 0x00', '', '0', '1']);
  return leadRows.concat(rows);
}

function alphabetNote(v) {
  if (v.id === 'base16') return 'The 16 characters are 0–9 and A–F (two characters per byte).';
  if (v.id === 'base32') return 'The 32 characters are A–Z and 2–7 (RFC 4648). "=" pads the last group to 8 characters.';
  if (v.id === 'base58') return 'The Bitcoin alphabet has 58 characters and omits 0, O, I and l.';
  if (v.id === 'base64url') return 'Same 6-bit grouping as Base64, but + and / become - and _, and padding is omitted.';
  if (v.id === 'base85') return 'Ascii85 writes 4 bytes as 5 characters in the range ! … u; z is shorthand for four zero bytes.';
  return 'The 64 characters are A–Z (0–25), a–z (26–51), 0–9 (52–61), + (62) and / (63).';
}

function decodeSteps(v, text, bytes) {
  const NOTE = `${v.long} is an ENCODING, not encryption: there is no key and anyone can decode it.`;
  const decoded = strictUtf8(bytes);
  const badUtf8 = decoded === null;
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const bom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const steps = [{ title: 'Decoding needs no key', explanation: `${NOTE} Decoding runs the encoding backwards.`, visual: { type: 'digest', data: { label: 'Input', hex: text.replace(/\s+/g, '') || '(empty)' } } }];
  if (v.id === 'base58') {
    steps.push({
      title: 'Characters → remainders → a big number → bytes',
      explanation: 'Each character is an index 0–57. Those digits form a base-58 integer; writing it in 256 gives the bytes. Leading "1"s become leading 0x00 bytes.',
      visual: { type: 'table', data: { mono: true, headers: ['character', 'value'], rows: [...text.replace(/\s+/g, '')].slice(0, 24).map((c) => [c, String(BASE.base58.alphabet.indexOf(c))]) } },
    });
  } else if (v.id === 'base85') {
    steps.push({
      title: 'Characters → base-85 number → 4 bytes',
      explanation: 'Each group of 5 characters (from ! to u) is a base-85 number in 0…2³²−1, written as 4 bytes. A leftover 2, 3 or 4 characters decode to 1, 2 or 3 bytes. z means four zero bytes.',
      visual: alphabetVisual(v),
    });
  } else if (v.bits) {
    const gIn = v.groupOut || 1;
    const gOut = v.groupIn || 1;
    let s = text.replace(/\s+/g, '');
    if (v.id === 'base16' || v.id === 'base32') s = s.toUpperCase();
    if (v.id === 'base64url' && !s.includes('=') && s.length % 4) s += '='.repeat(4 - (s.length % 4));
    if (v.id === 'base32' && !s.includes('=') && s.length % 8) s += '='.repeat((8 - (s.length % 8)) % 8);
    for (let q = 0, n = 0, bo = 0; q < s.length && n < MAX_GROUP_STEPS; q += gIn, n++) {
      const quad = s.slice(q, q + gIn);
      const dataLen = [...quad].filter((c) => c !== '=' && c !== (v.pad || '')).length;
      // number of bytes this group produces
      const nbytes = v.id === 'base16' ? quad.length / 2 : Math.floor((dataLen * v.bits) / 8);
      const groupBytes = bytes.slice(bo, bo + nbytes);
      bo += nbytes;
      const gp = v.id === 'base64' ? decodeGroup(quad, groupBytes) : {
        chars: [...quad],
        visual: bitsVisualDecode([...quad], groupBytes, v),
        droppedBits: '',
        sextets: null,
        bytes: groupBytes.map((b) => ({ value: b, hex: b.toString(16).padStart(2, '0') })),
      };
      steps.push({
        title: `${quad} → bytes ${bo - nbytes + 1}–${bo}`,
        explanation: `Look up each character in the ${v.name} alphabet, write the index as ${v.bits} bits, and cut the bits into bytes.`,
        visual: gp.visual,
        meta: v.id === 'base64' ? { groupIndex: n, chars: gp.chars, sextets: gp.sextets, bytes: gp.bytes, droppedBits: gp.droppedBits, order: ['chars', 'sextets', 'bytes'] } : { groupIndex: n, chars: gp.chars, bytes: gp.bytes },
      });
    }
  }
  if (bom && !badUtf8) {
    steps.push({ title: 'Starts with a UTF-8 byte-order mark', explanation: 'The first three bytes are EF BB BF, the UTF-8 byte-order mark (BOM, U+FEFF). It is kept in the output so the decoded data is byte-for-byte identical; it is invisible when displayed.', visual: { type: 'digest', data: { label: 'Decoded bytes (hex)', hex } }, meta: { bom: true } });
  }
  if (badUtf8) {
    steps.push({ title: 'Decoded bytes are not valid UTF-8 text', explanation: `⚠ These ${bytes.length} bytes are not valid UTF-8 text (probably binary data such as an image or a key), so the output is the exact bytes written in hex instead of garbled characters.`, visual: { type: 'digest', data: { label: 'Decoded bytes (hex)', hex } } });
  }
  steps.push({ title: 'Result', explanation: `Decoded to ${bytes.length} byte${bytes.length === 1 ? '' : 's'}. Anyone can do this — so never use ${v.name} to "hide" passwords or secrets.`, visual: badUtf8 ? { type: 'digest', data: { label: 'Decoded bytes (hex)', hex } } : { type: 'digest', data: { label: 'Decoded text', hex: decoded || '(empty)' } }, meta: { bytes: bytes.length, hex: hex.replace(/ /g, ''), utf8: !badUtf8, bom } });
  return { steps, output: badUtf8 ? hex.replace(/ /g, '') : decoded, outputLabel: badUtf8 ? `Decoded bytes are not valid UTF-8 text (hex: ${hex})` : (bom ? 'Decoded text (starts with a UTF-8 BOM, kept)' : 'Decoded text') };
}

export default {
  id: 'base64',
  name: 'Base Encodings',
  category: 'Encoding',
  description: 'Turns bytes into text using a chosen alphabet (hex, Base32, Base58, Base64, Base64url or Ascii85). Encoding, not encryption — there is no key.',
  overview: [
    'These are encodings, not ciphers: there is no key and anyone can reverse them. They exist to carry binary data through text-only channels.',
    'Base16 is hexadecimal (2 characters per byte). Base32 (RFC 4648) uses A–Z and 2–7, with "=" padding. Base58 is the Bitcoin alphabet: it treats the bytes as a big integer and divides by 58, and it omits 0, O, I and l.',
    'Base64 is the common 6-bit encoding (A–Z, a–z, 0–9, + / and "=" padding). Base64url uses - and _ instead and drops the padding, which is safer in URLs. Ascii85 (Base85) packs 4 bytes into 5 characters from ! to u; z stands for four zero bytes.',
  ],
  ioField: 'text',
  inputs: [
    { id: 'variant', label: 'Alphabet', type: 'select', place: 'before-actions', default: 'base64', options: [
      { value: 'base16', label: 'Base16 (hex)' },
      { value: 'base32', label: 'Base32 (RFC 4648)' },
      { value: 'base58', label: 'Base58 (Bitcoin alphabet)' },
      { value: 'base64', label: 'Base64' },
      { value: 'base64url', label: 'Base64url' },
      { value: 'base85', label: 'Base85 (Ascii85)' },
    ] },
    { id: 'text', label: 'Text', type: 'textarea', default: 'Man', help: 'Plain text to encode, or encoded text to decode' },
  ],
  actions: [{ id: 'encode', label: 'Encode' }, { id: 'decode', label: 'Decode' }],
  examples: [
    { label: 'RFC 4648 · Base16 “foobar”', action: 'encode', values: { variant: 'base16', text: 'foobar' } },
    { label: 'RFC 4648 · Base32 “foobar”', action: 'encode', values: { variant: 'base32', text: 'foobar' } },
    { label: 'RFC 4648 · Base64 “Man”', action: 'encode', values: { variant: 'base64', text: 'Man' } },
    { label: 'Base64url “Man”', action: 'encode', values: { variant: 'base64url', text: 'Man' } },
    { label: 'Base58 “Hello World!”', action: 'encode', values: { variant: 'base58', text: 'Hello World!' } },
    { label: 'Ascii85 “Man ”', action: 'encode', values: { variant: 'base85', text: 'Man ' } },
  ],

  encode({ text, variant = 'base64' }) {
    const v = baseInfo(variant);
    const bytes = utf8Encode(text);
    const out = encodeBytes(bytes, v.id);
    return { output: out, outputLabel: v.name, steps: encodeSteps(v, bytes, out) };
  },

  decode({ text, variant = 'base64' }) {
    const v = baseInfo(variant);
    const bytes = decodeText(text, v.id);
    return decodeSteps(v, text, bytes);
  },
};
