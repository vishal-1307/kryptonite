import { utf8Encode, toHex } from '../lib/text.js';

const K256 = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const K512 = [
  0x428a2f98d728ae22n,
  0x7137449123ef65cdn,
  0xb5c0fbcfec4d3b2fn,
  0xe9b5dba58189dbbcn,
  0x3956c25bf348b538n,
  0x59f111f1b605d019n,
  0x923f82a4af194f9bn,
  0xab1c5ed5da6d8118n,
  0xd807aa98a3030242n,
  0x12835b0145706fben,
  0x243185be4ee4b28cn,
  0x550c7dc3d5ffb4e2n,
  0x72be5d74f27b896fn,
  0x80deb1fe3b1696b1n,
  0x9bdc06a725c71235n,
  0xc19bf174cf692694n,
  0xe49b69c19ef14ad2n,
  0xefbe4786384f25e3n,
  0x0fc19dc68b8cd5b5n,
  0x240ca1cc77ac9c65n,
  0x2de92c6f592b0275n,
  0x4a7484aa6ea6e483n,
  0x5cb0a9dcbd41fbd4n,
  0x76f988da831153b5n,
  0x983e5152ee66dfabn,
  0xa831c66d2db43210n,
  0xb00327c898fb213fn,
  0xbf597fc7beef0ee4n,
  0xc6e00bf33da88fc2n,
  0xd5a79147930aa725n,
  0x06ca6351e003826fn,
  0x142929670a0e6e70n,
  0x27b70a8546d22ffcn,
  0x2e1b21385c26c926n,
  0x4d2c6dfc5ac42aedn,
  0x53380d139d95b3dfn,
  0x650a73548baf63den,
  0x766a0abb3c77b2a8n,
  0x81c2c92e47edaee6n,
  0x92722c851482353bn,
  0xa2bfe8a14cf10364n,
  0xa81a664bbc423001n,
  0xc24b8b70d0f89791n,
  0xc76c51a30654be30n,
  0xd192e819d6ef5218n,
  0xd69906245565a910n,
  0xf40e35855771202an,
  0x106aa07032bbd1b8n,
  0x19a4c116b8d2d0c8n,
  0x1e376c085141ab53n,
  0x2748774cdf8eeb99n,
  0x34b0bcb5e19b48a8n,
  0x391c0cb3c5c95a63n,
  0x4ed8aa4ae3418acbn,
  0x5b9cca4f7763e373n,
  0x682e6ff3d6b2b8a3n,
  0x748f82ee5defb2fcn,
  0x78a5636f43172f60n,
  0x84c87814a1f0ab72n,
  0x8cc702081a6439ecn,
  0x90befffa23631e28n,
  0xa4506cebde82bde9n,
  0xbef9a3f7b2c67915n,
  0xc67178f2e372532bn,
  0xca273eceea26619cn,
  0xd186b8c721c0c207n,
  0xeada7dd6cde0eb1en,
  0xf57d4f7fee6ed178n,
  0x06f067aa72176fban,
  0x0a637dc5a2c898a6n,
  0x113f9804bef90daen,
  0x1b710b35131c471bn,
  0x28db77f523047d84n,
  0x32caab7b40c72493n,
  0x3c9ebe0a15c9bebcn,
  0x431d67c49c100d4cn,
  0x4cc5d4becb3e42b6n,
  0x597f299cfc657e2an,
  0x5fcb6fab3ad6faecn,
  0x6c44198c4a475817n
];

const H = {
  sha1:   [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0],
  sha224: [0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4],
  sha256: [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19],
  sha384: [0xcbbb9d5dc1059ed8n, 0x629a292a367cd507n, 0x9159015a3070dd17n, 0x152fecd8f70e5939n, 0x67332667ffc00b31n, 0x8eb44a8768581511n, 0xdb0c2e0d64f98fa7n, 0x47b5481dbefa4fa4n],
  sha512: [0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n, 0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n],
};

export const SHA = {
  sha1:   { id: 'sha1',   name: 'SHA-1',   bits: 160, wordBits: 32, blockBytes: 64,  rounds: 80, digestWords: 5, truncated: false, ivNote: 'five fixed 32-bit words defined in FIPS 180-4' },
  sha224: { id: 'sha224', name: 'SHA-224', bits: 224, wordBits: 32, blockBytes: 64,  rounds: 64, digestWords: 7, truncated: true,  parent: 'SHA-256', ivNote: 'eight 32-bit words (the square roots of the 9th–16th primes); the digest drops H₇' },
  sha256: { id: 'sha256', name: 'SHA-256', bits: 256, wordBits: 32, blockBytes: 64,  rounds: 64, digestWords: 8, truncated: false, ivNote: 'eight 32-bit words: the first 32 bits of the fractional parts of the square roots of the first 8 primes' },
  sha384: { id: 'sha384', name: 'SHA-384', bits: 384, wordBits: 64, blockBytes: 128, rounds: 80, digestWords: 6, truncated: true,  parent: 'SHA-512', ivNote: 'eight 64-bit words (a different IV from SHA-512); the digest keeps H₀…H₅ (384 bits)' },
  sha512: { id: 'sha512', name: 'SHA-512', bits: 512, wordBits: 64, blockBytes: 128, rounds: 80, digestWords: 8, truncated: false, ivNote: 'eight 64-bit words: the first 64 bits of the fractional parts of the square roots of the first 8 primes' },
};
export const SHA_IDS = Object.keys(SHA);
export const shaInfo = (id) => SHA[id] || SHA.sha256;

const MASK32 = 0xffffffff;
const MASK64 = (1n << 64n) - 1n;
const rotr32 = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
const rotl32 = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
const rotr64 = (x, n) => { const s = BigInt(n); return ((x >> s) | (x << (64n - s))) & MASK64; };
const add32 = (a, b) => (a + b) >>> 0;
const add64 = (...xs) => xs.reduce((s, x) => (s + x) & MASK64, 0n);
const hex32 = (x) => (x >>> 0).toString(16).padStart(8, '0');
const hex64 = (x) => x.toString(16).padStart(16, '0');
const hexWord = (alg, x) => (alg.wordBits === 64 ? hex64(x) : hex32(x));

export function pad(bytes, blockBytes = 64) {
  const lenBytes = blockBytes === 128 ? 16 : 8;
  const keep = blockBytes - lenBytes; // 56 or 112
  const bitLen = BigInt(bytes.length) * 8n;
  const out = bytes.slice();
  out.push(0x80);
  while (out.length % blockBytes !== keep) out.push(0);
  for (let i = lenBytes - 1; i >= 0; i--) out.push(Number((bitLen >> BigInt(8 * i)) & 255n));
  return out;
}

function words32(block) {
  const W = [];
  for (let t = 0; t < 16; t++) W.push(((block[4 * t] << 24) | (block[4 * t + 1] << 16) | (block[4 * t + 2] << 8) | block[4 * t + 3]) >>> 0);
  return W;
}
function words64(block) {
  const W = [];
  for (let t = 0; t < 16; t++) {
    let x = 0n;
    for (let i = 0; i < 8; i++) x = (x << 8n) | BigInt(block[8 * t + i]);
    W.push(x);
  }
  return W;
}

function compressSha1(H0, block) {
  const W = words32(block);
  for (let t = 16; t < 80; t++) W.push(rotl32(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1));
  let [a, b, c, d, e] = H0;
  const rounds = [];
  for (let t = 0; t < 80; t++) {
    let f, k;
    if (t < 20) { f = (b & c) ^ (~b & d); k = 0x5a827999; }
    else if (t < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
    else if (t < 60) { f = (b & c) ^ (b & d) ^ (c & d); k = 0x8f1bbcdc; }
    else { f = b ^ c ^ d; k = 0xca62c1d6; }
    const temp = (rotl32(a, 5) + f + e + k + W[t]) >>> 0;
    e = d; d = c; c = rotl32(b, 30); b = a; a = temp;
    rounds.push({ t, vars: [a, b, c, d, e] });
  }
  const after = [a, b, c, d, e].map((x, i) => (H0[i] + x) >>> 0);
  return { W, rounds, before: H0.slice(), after };
}

function compressSha2_32(H0, block) {
  const W = words32(block);
  for (let t = 16; t < 64; t++) {
    const s0 = rotr32(W[t - 15], 7) ^ rotr32(W[t - 15], 18) ^ (W[t - 15] >>> 3);
    const s1 = rotr32(W[t - 2], 17) ^ rotr32(W[t - 2], 19) ^ (W[t - 2] >>> 10);
    W.push((W[t - 16] + s0 + W[t - 7] + s1) >>> 0);
  }
  let [a, b, c, d, e, f, g, h] = H0;
  const rounds = [];
  for (let t = 0; t < 64; t++) {
    const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
    const ch = (e & f) ^ (~e & g);
    const T1 = (h + S1 + ch + K256[t] + W[t]) >>> 0;
    const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const T2 = (S0 + maj) >>> 0;
    h = g; g = f; f = e; e = (d + T1) >>> 0; d = c; c = b; b = a; a = (T1 + T2) >>> 0;
    rounds.push({ t, T1, T2, vars: [a, b, c, d, e, f, g, h] });
  }
  const after = [a, b, c, d, e, f, g, h].map((x, i) => (H0[i] + x) >>> 0);
  return { W, rounds, before: H0.slice(), after };
}

function compressSha2_64(H0, block) {
  const W = words64(block);
  for (let t = 16; t < 80; t++) {
    const s0 = rotr64(W[t - 15], 1) ^ rotr64(W[t - 15], 8) ^ (W[t - 15] >> 7n);
    const s1 = rotr64(W[t - 2], 19) ^ rotr64(W[t - 2], 61) ^ (W[t - 2] >> 6n);
    W.push(add64(W[t - 16], s0, W[t - 7], s1));
  }
  let [a, b, c, d, e, f, g, h] = H0;
  const rounds = [];
  for (let t = 0; t < 80; t++) {
    const S1 = rotr64(e, 14) ^ rotr64(e, 18) ^ rotr64(e, 41);
    const ch = (e & f) ^ ((~e) & MASK64 & g);
    const T1 = add64(h, S1, ch, K512[t], W[t]);
    const S0 = rotr64(a, 28) ^ rotr64(a, 34) ^ rotr64(a, 39);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const T2 = add64(S0, maj);
    h = g; g = f; f = e; e = add64(d, T1); d = c; c = b; b = a; a = add64(T1, T2);
    rounds.push({ t, T1, T2, vars: [a, b, c, d, e, f, g, h] });
  }
  const after = [a, b, c, d, e, f, g, h].map((x, i) => add64(H0[i], x));
  return { W, rounds, before: H0.slice(), after };
}

/** Full trace for any SHA family member. */
export function shaTrace(algId, bytes) {
  const alg = shaInfo(algId);
  const padded = pad(bytes, alg.blockBytes);
  let state = H[alg.id].slice();
  const blocks = [];
  for (let off = 0; off < padded.length; off += alg.blockBytes) {
    const block = padded.slice(off, off + alg.blockBytes);
    const blk = alg.id === 'sha1' ? compressSha1(state, block)
      : alg.wordBits === 64 ? compressSha2_64(state, block)
        : compressSha2_32(state, block);
    state = blk.after;
    blocks.push(blk);
  }
  const digest = state.slice(0, alg.digestWords).map((w) => hexWord(alg, w)).join('');
  return { alg, padded, blocks, digest, state };
}

export const shaHex = (algId, input) => shaTrace(algId, typeof input === 'string' ? utf8Encode(input) : input).digest;
export const sha256Trace = (bytes) => shaTrace('sha256', bytes);
export const sha256Hex = (input) => shaHex('sha256', input);
const w32 = hex32;

const bitDiff = (h1, h2) => {
  let n = 0;
  const len = Math.max(h1.length, h2.length);
  for (let i = 0; i < len; i += 2) { let x = parseInt((h1[i] + h1[i + 1]) || '00', 16) ^ parseInt((h2[i] + h2[i + 1]) || '00', 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
};

const MAX_BLOCKS_SHOWN = 2;
/** Rounds whose registers are listed in the "selected rounds" step (0-based t) for SHA-256. */
export const SELECTED_ROUNDS = [0, 1, 2, 3, 15, 31, 47, 63];
const selectedRounds = (alg) => (alg.id === 'sha1' ? [0, 1, 2, 3, 19, 39, 59, 79]
  : alg.rounds === 80 ? [0, 1, 2, 3, 16, 39, 63, 79]
    : SELECTED_ROUNDS);
const REG = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const regsFor = (alg) => REG.slice(0, alg.id === 'sha1' ? 5 : 8);

export function bitDiffBytes(x, y) {
  let n = 0;
  for (let i = 0; i < Math.max(x.length, y.length); i++) { let v = (x[i] ?? 0) ^ (y[i] ?? 0); while (v) { n += v & 1; v >>= 1; } }
  return n;
}

export function flipOneBit(bytes) {
  if (!bytes.length) return null;
  const i = bytes.length - 1;
  return { bytes: bytes.slice(0, -1).concat([bytes[i] ^ 1]), byteIndex: i, bitIndex: 0 };
}

function buildSteps(alg, bytes, { padded, blocks, digest }) {
  const L = bytes.length;
  const hx = (w) => hexWord(alg, w);
  const names = regsFor(alg);
  const steps = [{
    title: 'Message → bytes',
    explanation: `The text is converted to ${L} byte${L === 1 ? '' : 's'} (UTF-8), which is ${L * 8} bits. ${alg.name} will turn this into a ${alg.bits}-bit digest.`,
    visual: { type: 'hexDump', data: { bytes, segments: [{ from: 0, to: L, tone: 'msg', label: 'message' }], chars: true } },
  }, {
    title: 'Padding',
    explanation: `${alg.name} processes ${alg.blockBytes * 8}-bit (${alg.blockBytes}-byte) blocks of ${alg.wordBits}-bit words. Append a single 1-bit (the byte 0x80), then zero bytes, then the original length (${L * 8} bits) as a ${alg.blockBytes === 128 ? '128' : '64'}-bit number, so the total is a multiple of ${alg.blockBytes} bytes. Result: ${padded.length / alg.blockBytes} block${padded.length > alg.blockBytes ? 's' : ''}.`,
    visual: { type: 'hexDump', data: { bytes: padded, segments: [
      { from: 0, to: L, tone: 'msg', label: 'message' },
      { from: L, to: L + 1, tone: 'one', label: '1-bit (0x80)' },
      { from: L + 1, to: padded.length - (alg.blockBytes === 128 ? 16 : 8), tone: 'zero', label: 'zeros' },
      { from: padded.length - (alg.blockBytes === 128 ? 16 : 8), to: padded.length, tone: 'len', label: 'length' },
    ] } },
  }, {
    title: `Initial hash values H₀…H${H[alg.id].length - 1}`,
    explanation: `The hash starts from ${H[alg.id].length} fixed ${alg.wordBits}-bit words: ${alg.ivNote}.` + (alg.truncated ? ` ${alg.name} is ${alg.parent} with a different IV, then truncated to ${alg.bits} bits.` : ''),
    visual: { type: 'table', data: { mono: true, headers: ['Word', 'Value'], rows: H[alg.id].map((h, i) => [`H${i}`, hx(h)]) } },
  }];
  if (alg.id === 'sha1') {
    steps.push({
      title: 'SHA-1 is broken',
      explanation: 'SHA-1 has known collisions (the SHAttered attack, 2017) and must not be used for security. Prefer SHA-256 or SHA-512.',
      visual: { type: 'math', data: { lines: [{ expr: 'SHA-1 collisions are practical', note: 'SHAttered, 2017', highlight: true }] } },
    });
  }
  blocks.slice(0, MAX_BLOCKS_SHOWN).forEach((blk, bi) => {
    const tag = blocks.length > 1 ? ` (block ${bi + 1})` : '';
    const lastT = alg.rounds - 1;
    const r0 = blk.rounds[0];
    if (alg.id !== 'sha1') {
      const t16 = 16;
      steps.push({
        title: `Message schedule W₀…W${lastT}${tag}`,
        explanation: alg.wordBits === 64
          ? 'The 16 words of the 1024-bit block become W₀–W₁₅. Each later word mixes four earlier ones with 64-bit σ rotations and shifts, for 80 words in total.'
          : 'The 16 words of the block become W₀–W₁₅. Each later word mixes four earlier ones: Wₜ = σ₁(Wₜ₋₂) + Wₜ₋₇ + σ₀(Wₜ₋₁₅) + Wₜ₋₁₆, where σ uses bit rotations and shifts.',
        visual: [
          { type: 'math', data: { lines: [{ expr: `W16 = σ1(${hx(blk.W[14])}) + ${hx(blk.W[9])} + σ0(${hx(blk.W[1])}) + ${hx(blk.W[0])} = ${hx(blk.W[16])}`, note: `mod 2${alg.wordBits === 64 ? '⁶⁴' : '³²'}`, highlight: true }] } },
          { type: 'table', data: { mono: true, compact: true, scroll: true, headers: ['t', 'Wₜ', 't', 'Wₜ'], rows: Array.from({ length: alg.rounds / 2 }, (_, r) => [r, hx(blk.W[r]), r + alg.rounds / 2, hx(blk.W[r + alg.rounds / 2])]) } },
        ],
      });
    } else {
      steps.push({
        title: `Message schedule W₀…W₇₉${tag}`,
        explanation: 'The 16 words of the 512-bit block become W₀–W₁₅. Each later word is a 1-bit rotation of Wₜ₋₃ ⊕ Wₜ₋₈ ⊕ Wₜ₋₁₄ ⊕ Wₜ₋₁₆, giving 80 words for the 80 rounds.',
        visual: { type: 'table', data: { mono: true, compact: true, scroll: true, headers: ['t', 'Wₜ', 't', 'Wₜ'], rows: Array.from({ length: 40 }, (_, r) => [r, hx(blk.W[r]), r + 40, hx(blk.W[r + 40])]) } },
      });
    }
    if (alg.id !== 'sha1' && r0.T1 != null) {
      steps.push({
        title: `Compression round 0${tag}`,
        explanation: alg.wordBits === 64
          ? 'Each of the 80 rounds computes two temporary words and shifts the eight working variables a…h down by one. The functions are the 64-bit cousins of SHA-256’s Σ, Ch and Maj.'
          : 'Each round computes two temporary words and shifts the eight working variables a…h down by one. Σ are rotations, Ch picks bits from f or g depending on e, Maj takes the majority bit of a, b, c, and Kₜ is a round constant (the first 32 bits of the fractional part of the cube root of the (t+1)-th prime, because t starts at 0).',
        meta: { block: bi, round: 0, before: Object.fromEntries(names.map((r, i) => [r, hx(blk.before[i])])), after: Object.fromEntries(names.map((r, i) => [r, hx(r0.vars[i])])), T1: hx(r0.T1), T2: hx(r0.T2) },
        visual: { type: 'math', data: { lines: [
          { expr: 'T1 = h + Σ1(e) + Ch(e,f,g) + K0 + W0', note: `= ${hx(r0.T1)}` },
          { expr: 'T2 = Σ0(a) + Maj(a,b,c)', note: `= ${hx(r0.T2)}` },
          { expr: 'h←g, g←f, f←e, e←d+T1', note: `e = ${hx(r0.vars[4])}` },
          { expr: 'd←c, c←b, b←a, a←T1+T2', note: `a = ${hx(r0.vars[0])}`, highlight: true },
        ] } },
      });
    } else if (alg.id === 'sha1') {
      steps.push({
        title: `Compression round 0${tag}`,
        explanation: 'Each of the 80 rounds updates a…e. A round is TEMP = ROTL⁵(a) + fₜ(b,c,d) + e + Kₜ + Wₜ, then the registers shift and b is rotated left by 30. fₜ and Kₜ change every 20 rounds (Ch, Parity, Maj, Parity).',
        visual: { type: 'math', data: { lines: [
          { expr: 'TEMP = ROTL5(a) + f(b,c,d) + e + K0 + W0', note: `a ← ${hx(r0.vars[0])}`, highlight: true },
          { expr: 'e←d, d←c, c←ROTL30(b), b←a', note: `c = ${hx(r0.vars[2])}` },
        ] } },
      });
    }
    const regs = (vars) => Object.fromEntries(names.map((r, i) => [r, hx(vars[i])]));
    const selTs = selectedRounds(alg);
    const sel = selTs.map((t) => ({ t, before: t === 0 ? regs(blk.before) : regs(blk.rounds[t - 1].vars), after: regs(blk.rounds[t].vars), T1: blk.rounds[t].T1 != null ? hx(blk.rounds[t].T1) : undefined, T2: blk.rounds[t].T2 != null ? hx(blk.rounds[t].T2) : undefined }));
    steps.push({
      title: `Registers ${names[0]}…${names[names.length - 1]} in selected rounds${tag}`,
      explanation: alg.id === 'sha1'
        ? 'Each row shows a…e after round t. SHA-1 runs 80 rounds on 32-bit words (20 of each of the four f functions).'
        : 'Each row shows the eight working registers after round t. In every round only two registers get brand-new values: a = T1 + T2 and e = d + T1. The other six just move down one place (b←a, c←b, d←c, f←e, g←f, h←g), so the new a and e "flow" diagonally through the table over the next rounds.',
      visual: { type: 'table', data: { mono: true, compact: true, headers: ['t', ...names], rows: sel.map((r) => [r.t, ...names.map((k) => r.after[k])]), highlightRows: [], highlightCols: alg.id === 'sha1' ? [1] : [1, 5] } },
      meta: { block: bi, rounds: sel, newRegisters: alg.id === 'sha1' ? ['a'] : ['a', 'e'], shiftedRegisters: alg.id === 'sha1' ? { b: 'a', c: 'ROTL30(b)', d: 'c', e: 'd' } : { b: 'a', c: 'b', d: 'c', f: 'e', g: 'f', h: 'g' } },
    });
    steps.push({
      title: `All ${alg.rounds} rounds${tag}`,
      explanation: `The same round function runs ${alg.rounds} times, each with its own Wₜ${alg.id === 'sha1' ? ' and Kₜ (which change every 20 rounds)' : ' and Kₜ'}. Every bit of the message ends up affecting every working variable.`,
      visual: { type: 'table', data: { mono: true, compact: true, scroll: true, headers: ['t', ...names], rows: blk.rounds.map((r) => [r.t, ...r.vars.map(hx)]), highlightRows: [lastT] } },
      meta: { block: bi, registers: blk.rounds.map((r) => ({ t: r.t, ...regs(r.vars) })) },
    });
    steps.push({
      title: `Add to the hash${tag}`,
      explanation: `The final ${names.join('…').replace(/….*…/, '…')} are added (mod 2${alg.wordBits === 64 ? '⁶⁴' : '³²'}) to the hash values from before this block. This feed-forward makes the function hard to reverse.`,
      visual: { type: 'table', data: { mono: true, headers: ['Word', 'Before', '+ working var', '= New'], rows: blk.after.map((h, i) => [`H${i}`, hx(blk.before[i]), hx(blk.rounds[lastT].vars[i]), hx(h)]), highlightRows: blk.after.map((_, i) => i) } },
    });
  });
  if (blocks.length > MAX_BLOCKS_SHOWN) steps.push({ title: `Blocks ${MAX_BLOCKS_SHOWN + 1}–${blocks.length}`, explanation: `The remaining ${blocks.length - MAX_BLOCKS_SHOWN} blocks are processed the same way, each starting from the previous hash.`, visual: { type: 'math', data: { lines: [{ expr: `${blocks.length} blocks × ${alg.rounds} rounds`, note: '' }] } } });
  const dropped = alg.truncated ? ` ${alg.name} then drops H${alg.digestWords}…H${H[alg.id].length - 1}, leaving a ${alg.bits}-bit digest.` : '';
  steps.push({
    title: 'Digest',
    explanation: `Concatenate H₀…H${alg.digestWords - 1} to get the ${alg.bits}-bit (${digest.length} hex character) hash.${dropped} There is no key and no way to "decrypt" it back to the message.`,
    visual: { type: 'digest', data: { label: alg.name, hex: digest } },
  });
  const flip = flipOneBit(bytes);
  const altBytes = flip ? flip.bytes : [0x01];
  const alt = shaTrace(alg.id, altBytes).digest;
  const outDiff = bitDiff(digest, alt);
  const bin = (b) => b.toString(2).padStart(8, '0');
  const inDiff = flip ? bitDiffBytes(bytes, altBytes) : null;
  steps.push({
    title: 'Avalanche effect',
    explanation: flip
      ? `Flip exactly one bit of the input: the lowest bit of byte ${flip.byteIndex + 1} (${toHex(bytes[flip.byteIndex])} = ${bin(bytes[flip.byteIndex])} → ${toHex(altBytes[flip.byteIndex])} = ${bin(altBytes[flip.byteIndex])}). Inputs differ in ${inDiff} bit; the digests differ in ${outDiff} of the ${alg.bits} output bits — about half, as a good hash should.`
      : `The input is empty, so there is no bit to flip. Instead compare with the 1-byte input 01 (a different length, not a one-bit change): the digests differ in ${outDiff} of the ${alg.bits} output bits.`,
    visual: [{ type: 'digest', data: { label: 'Original', hex: digest } }, { type: 'digest', data: { label: flip ? '1 input bit flipped' : 'Input = byte 01', hex: alt, compare: digest } }],
    meta: { inputBitsChanged: inDiff, outputBitsChanged: outDiff, flippedByte: flip ? flip.byteIndex : null, flippedBit: flip ? flip.bitIndex : null },
  });
  steps.push({
    title: 'Security notes',
    explanation: alg.id === 'sha1'
      ? 'SHA-1 is broken: practical collisions have been demonstrated (SHAttered, 2017) and it must not be used for security. Migrate to SHA-256 or SHA-512. A hash is also not enough on its own for passwords (use bcrypt, scrypt or Argon2) or for message authentication (use HMAC).'
      : `${alg.name} is a cryptographic hash: it should resist preimage, second-preimage and collision attacks. It is used for file integrity, digital signatures and blockchains. It is NOT enough on its own for passwords (use a salted, deliberately slow function such as bcrypt, scrypt or Argon2) or for message authentication (use HMAC, because a raw hash of key ‖ message is vulnerable to length-extension attacks).`,
    visual: [
      { type: 'table', data: { headers: ['Property', alg.name], rows: [
        ['Preimage resistance', alg.id === 'sha1' ? 'Weakened in practice; do not use' : `✓ (~2${superscript(alg.bits)} work)`],
        ['Second-preimage resistance', alg.id === 'sha1' ? 'Do not use for security' : `✓ (~2${superscript(alg.bits)} work)`],
        ['Collision resistance', alg.id === 'sha1' ? '✗ Broken (SHAttered, 2017)' : `✓ (~2${superscript(Math.floor(alg.bits / 2))} work, birthday bound)`],
        ['Digest length', `${alg.bits} bits (${digest.length} hex characters)`],
        ['Block / word / rounds', `${alg.blockBytes * 8}-bit blocks, ${alg.wordBits}-bit words, ${alg.rounds} rounds`],
      ], highlightRows: alg.id === 'sha1' ? [2] : [] } },
    ],
  });
  return steps;
}

function superscript(n) {
  const map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return [...String(n)].map((c) => map[c] || c).join('');
}

const MSG_448 = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq';

export default {
  id: 'sha256',
  name: 'SHA family',
  category: 'Hashing',
  description: 'One-way hash functions: any message becomes a fixed-length fingerprint. SHA-1 is broken; SHA-256 and SHA-512 are the usual choices. (Passwords need a salted, slow function such as bcrypt or Argon2.)',
  overview: [
    'This page covers the SHA family in FIPS 180-4. SHA-1 (160 bits, 80 rounds, 32-bit words, 512-bit blocks) is broken by practical collisions (SHAttered, 2017) and must not be used for security.',
    'SHA-224 and SHA-256 share the same 32-bit, 64-round, 512-bit-block construction; SHA-224 uses a different starting value and drops the last word, leaving 224 bits. SHA-384 and SHA-512 share a 64-bit, 80-round, 1024-bit-block construction; SHA-384 uses a different starting value and keeps 384 bits.',
    'There is no key and the digest cannot be reversed to the message. For passwords use a slow, salted function (bcrypt, scrypt, Argon2); for a keyed authenticator use HMAC, not a raw hash of key ‖ message.',
  ],
  ioField: 'text',
  inputs: [
    { id: 'variant', label: 'Algorithm', type: 'select', place: 'before-actions', default: 'sha256', options: [
      { value: 'sha1', label: 'SHA-1' },
      { value: 'sha224', label: 'SHA-224' },
      { value: 'sha256', label: 'SHA-256' },
      { value: 'sha384', label: 'SHA-384' },
      { value: 'sha512', label: 'SHA-512' },
    ] },
    { id: 'text', label: 'Message', type: 'textarea', default: 'abc' },
  ],
  actions: [{ id: 'hash', label: 'Hash' }],
  examples: [
    { label: 'FIPS 180-4 · SHA-1 “abc”', values: { variant: 'sha1', text: 'abc' } },
    { label: 'FIPS 180-4 · SHA-256 “abc”', values: { variant: 'sha256', text: 'abc' } },
    { label: 'FIPS 180-4 · SHA-512 “abc”', values: { variant: 'sha512', text: 'abc' } },
    { label: 'SHA-224 empty string', values: { variant: 'sha224', text: '' } },
    { label: 'SHA-384, 448-bit message', values: { variant: 'sha384', text: MSG_448 } },
    { label: 'SHA-256, 448-bit message', values: { variant: 'sha256', text: MSG_448 } },
  ],
  validate: ({ text }) => (utf8Encode(text).length > 1000 ? 'Keep the message under 1000 bytes so the visualization stays fast.' : null),

  hash({ text, variant = 'sha256' }) {
    const alg = shaInfo(variant);
    const bytes = utf8Encode(text);
    const trace = shaTrace(alg.id, bytes);
    return { output: trace.digest, outputLabel: `${alg.name} digest (hex)`, steps: buildSteps(alg, bytes, trace) };
  },
};
