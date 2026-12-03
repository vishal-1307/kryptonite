import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import base64, { encodeBytes, decodeText, b58encode, b58decode } from '../methods/base64.js';
import sha256, { shaHex, SHA_IDS } from '../methods/sha256.js';
import { utf8Encode } from '../lib/text.js';
import { nextPrime, prevPrime, nearestPrime, isPrime } from '../lib/math.js';
import rsa from '../methods/rsa.js';
import dh from '../methods/diffiehellman.js';

const MSG_448 = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq';
const FIPS = {
  '': {
    sha1: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
    sha224: 'd14a028c2a3a2bc9476102bb288234c415a2b01f828ea62ac5b3e42f',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    sha384: '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
    sha512: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
  },
  abc: {
    sha1: 'a9993e364706816aba3e25717850c26c9cd0d89d',
    sha224: '23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7',
    sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    sha384: 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    sha512: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
  },
  [MSG_448]: {
    sha1: '84983e441c3bd26ebaae4aa1f95129e5e54670f1',
    sha224: '75388b16512776cc5dba5da1fd890150b0c6455cb4f58b1952522525',
    sha256: '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    sha384: '3391fdddfc8dc7393707a65b1b4709397cf8b1d162af05abfe8f450de5f36bc6b0455a8520bc4e6f5fe95b1fe3c8452b',
    sha512: '204a8fc6dda82f0a0ced7beb8e08a41657c16ef468b228a8279be331a703c33596fd15c13b1b07f9aa1d3bea57789ca031ad85c7a71dd70354ec631238ca3445',
  },
};

test('SHA family keeps #/sha256 and names the page SHA family', () => {
  assert.equal(sha256.id, 'sha256');
  assert.equal(sha256.name, 'SHA family');
  assert.deepEqual(sha256.inputs[0].options.map((o) => o.value), SHA_IDS);
  assert.equal(sha256.inputs[0].place, 'before-actions');
  assert.equal(sha256.inputs[0].default, 'sha256');
});

test('FIPS 180-4 vectors for SHA-1, SHA-224, SHA-256, SHA-384 and SHA-512 (empty, abc, 448-bit)', () => {
  for (const [msg, digests] of Object.entries(FIPS)) {
    for (const [alg, hex] of Object.entries(digests)) {
      assert.equal(shaHex(alg, msg), hex, `${alg} ${msg ? (msg === 'abc' ? 'abc' : '448-bit') : 'empty'}`);
      assert.equal(sha256.hash({ text: msg, variant: alg }).output, hex);
      if (alg !== 'sha1') {
        const node = { sha224: 'sha224', sha256: 'sha256', sha384: 'sha384', sha512: 'sha512' }[alg];
        assert.equal(shaHex(alg, msg), createHash(node).update(msg).digest('hex'));
      }
    }
  }
});

test('SHA steps mention block size, word size, rounds, IV, truncation and digest length', () => {
  const sha1 = sha256.hash({ text: 'abc', variant: 'sha1' });
  assert.ok(sha1.steps.some((s) => /SHA-1 is broken/.test(s.title)));
  assert.match(sha1.steps.find((s) => s.title === 'SHA-1 is broken').explanation, /SHAttered/);
  assert.match(sha1.steps.find((s) => s.title === 'SHA-1 is broken').explanation, /2017/);
  assert.match(sha1.steps.find((s) => s.title === 'SHA-1 is broken').explanation, /must not be used for security/);
  assert.match(sha1.steps.find((s) => s.title === 'Padding').explanation, /512-bit/);
  assert.match(sha1.steps.find((s) => s.title === 'Padding').explanation, /32-bit/);
  assert.match(sha1.steps.find((s) => /All 80 rounds/.test(s.title)).explanation, /80 times/);
  const s224 = sha256.hash({ text: 'abc', variant: 'sha224' });
  assert.match(s224.steps.find((s) => s.title === 'Digest').explanation, /224-bit/);
  assert.match(s224.steps.find((s) => s.title === 'Digest').explanation, /drops H[₇7]/);
  const s384 = sha256.hash({ text: 'abc', variant: 'sha384' });
  assert.match(s384.steps.find((s) => s.title === 'Padding').explanation, /1024-bit/);
  assert.match(s384.steps.find((s) => s.title === 'Padding').explanation, /64-bit/);
  assert.match(s384.steps.find((s) => s.title === 'Digest').explanation, /384-bit/);
  const s512 = sha256.hash({ text: 'abc', variant: 'sha512' });
  assert.equal(s512.output.length, 128);
  assert.match(s512.steps.find((s) => /All 80 rounds/.test(s.title)).explanation, /80 times/);
  assert.equal(s512.outputLabel, 'SHA-512 digest (hex)');
});

test('Base encodings keeps #/base64 and names the page Base Encodings', () => {
  assert.equal(base64.id, 'base64');
  assert.equal(base64.name, 'Base Encodings');
  assert.deepEqual(base64.inputs[0].options.map((o) => o.value), ['base16', 'base32', 'base58', 'base64', 'base64url', 'base85']);
  assert.equal(base64.inputs[0].place, 'before-actions');
});

test('RFC 4648 and published vectors for every alphabet, encode and decode', () => {
  const rfc = { '': '', f: { 16: '66', 32: 'MY======', 64: 'Zg==', url: 'Zg' }, fo: { 16: '666F', 32: 'MZXQ====', 64: 'Zm8=', url: 'Zm8' }, foo: { 16: '666F6F', 32: 'MZXW6===', 64: 'Zm9v', url: 'Zm9v' }, foob: { 16: '666F6F62', 32: 'MZXW6YQ=', 64: 'Zm9vYg==', url: 'Zm9vYg' }, fooba: { 16: '666F6F6261', 32: 'MZXW6YTB', 64: 'Zm9vYmE=', url: 'Zm9vYmE' }, foobar: { 16: '666F6F626172', 32: 'MZXW6YTBOI======', 64: 'Zm9vYmFy', url: 'Zm9vYmFy' } };
  for (const [t, row] of Object.entries(rfc)) {
    if (t === '') {
      for (const v of ['base16', 'base32', 'base64', 'base64url', 'base58', 'base85']) {
        assert.equal(base64.encode({ text: '', variant: v }).output, '');
        assert.equal(base64.decode({ text: '', variant: v }).output, '');
      }
      continue;
    }
    assert.equal(base64.encode({ text: t, variant: 'base16' }).output, row[16]);
    assert.equal(base64.encode({ text: t, variant: 'base32' }).output, row[32]);
    assert.equal(base64.encode({ text: t, variant: 'base64' }).output, row[64]);
    assert.equal(base64.encode({ text: t, variant: 'base64url' }).output, row.url);
    assert.equal(base64.decode({ text: row[16], variant: 'base16' }).output, t);
    assert.equal(base64.decode({ text: row[32], variant: 'base32' }).output, t);
    assert.equal(base64.decode({ text: row[64], variant: 'base64' }).output, t);
    assert.equal(base64.decode({ text: row.url, variant: 'base64url' }).output, t);
  }
  assert.equal(base64.encode({ text: 'Man', variant: 'base64' }).output, 'TWFu');
  assert.equal(base64.encode({ text: 'Hello World!', variant: 'base58' }).output, '2NEpo7TZRRrLZSi2U');
  assert.equal(base64.decode({ text: '2NEpo7TZRRrLZSi2U', variant: 'base58' }).output, 'Hello World!');
  assert.equal(base64.encode({ text: 'Man ', variant: 'base85' }).output, '9jqo^');
  assert.equal(base64.decode({ text: '9jqo^', variant: 'base85' }).output, 'Man ');
  assert.equal(b58encode(utf8Encode('Hello World!')), '2NEpo7TZRRrLZSi2U');
});

test('Each alphabet has its own decode validation errors', () => {
  assert.throws(() => decodeText('F', 'base16'), /even/);
  assert.throws(() => decodeText('zz', 'base16'), /Base16/);
  assert.throws(() => decodeText('10======', 'base32'), /Base32|alphabet/);
  assert.throws(() => decodeText('0xyz', 'base58'), /0.*alphabet|omits 0/);
  assert.throws(() => decodeText('-_8', 'base64'), /Base64url/);
  assert.throws(() => decodeText('+/8=', 'base64url'), /standard Base64/);
  assert.throws(() => decodeText('y!!!!', 'base85'), /btoa/);
});

test('Prime snapping: next, previous, nearest (ties pick the larger)', () => {
  assert.equal(nextPrime(61), 67);
  assert.equal(prevPrime(61), 59);
  assert.equal(nearestPrime(62), 61, '62 is closer to 61 than to 67 (63 is not prime)');
  assert.equal(nearestPrime(64), 67, 'tie between 61 and 67: pick the larger');
  assert.equal(nearestPrime(9), 11, 'tie between 7 and 11: pick the larger');
  assert.equal(nearestPrime(4), 5);
  assert.equal(nearestPrime(1, { min: 2 }), 2);
  assert.equal(nearestPrime(1e7 + 10, { min: 2, max: 1e7 }), 9999991);
  assert.equal(prevPrime(2), null);
  assert.ok(isPrime(nextPrime(61)));
});

test('RSA p and q, and Diffie–Hellman p, are prime-snap fields', () => {
  const p = rsa.inputs.find((i) => i.id === 'p');
  const q = rsa.inputs.find((i) => i.id === 'q');
  const e = rsa.inputs.find((i) => i.id === 'e');
  const dhP = dh.inputs.find((i) => i.id === 'p');
  assert.equal(p.snap, 'prime');
  assert.equal(q.snap, 'prime');
  assert.notEqual(e.snap, 'prime');
  assert.equal(dhP.snap, 'prime');
  assert.equal(p.max, 10_000_000);
  const form = readFileSync(new URL('../core/form.js', import.meta.url), 'utf8');
  assert.match(form, /snap === 'prime'/);
  assert.match(form, /Adjusted \$\{raw\} to \$\{n\} \(nearest prime\)/);
  assert.match(form, /ArrowUp/);
  assert.match(form, /ArrowDown/);
  const app = readFileSync(new URL('../core/app.js', import.meta.url), 'utf8');
  assert.match(app, /do not paint the red error until the field blurs/);
});
