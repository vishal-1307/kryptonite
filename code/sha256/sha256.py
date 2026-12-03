#!/usr/bin/env python3
"""
Kryptonite - SHA family implemented by hand (Python 3, standard library only).

Usage:
    python3 sha256.py                         # sample: SHA-256 of "abc"
    python3 sha256.py "hello"                 # SHA-256
    python3 sha256.py sha512 "abc"            # sha1|sha224|sha256|sha384|sha512
    python3 sha256.py sha1 ""
Output: the hex digest of the UTF-8 bytes of the text.
"""
import sys

K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]
H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
M32 = 0xFFFFFFFF


def rotr(x: int, n: int) -> int:
    """Rotate a 32-bit word right by n bits."""
    return ((x >> n) | (x << (32 - n))) & M32


def pad(msg: bytes) -> bytes:
    """Append 0x80, zeros, and the 64-bit big-endian bit length so the total is a multiple of 64 bytes."""
    bit_len = len(msg) * 8
    out = msg + b"\x80"
    while len(out) % 64 != 56:
        out += b"\x00"
    return out + bit_len.to_bytes(8, "big")


def message_schedule(block: bytes):
    """W0..W15 from the block, then Wt = s1(Wt-2) + Wt-7 + s0(Wt-15) + Wt-16."""
    W = [int.from_bytes(block[4 * t:4 * t + 4], "big") for t in range(16)]
    for t in range(16, 64):
        s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >> 3)
        s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >> 10)
        W.append((W[t - 16] + s0 + W[t - 7] + s1) & M32)
    return W


def compress(H, block: bytes):
    """64 rounds on the working registers a..h, then add them to H (feed-forward)."""
    W = message_schedule(block)
    a, b, c, d, e, f, g, h = H
    for t in range(64):
        S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
        ch = (e & f) ^ (~e & g)
        T1 = (h + S1 + ch + K[t] + W[t]) & M32
        S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
        maj = (a & b) ^ (a & c) ^ (b & c)
        T2 = (S0 + maj) & M32
        h, g, f, e, d, c, b, a = g, f, e, (d + T1) & M32, c, b, a, (T1 + T2) & M32
    return [(x + y) & M32 for x, y in zip(H, [a, b, c, d, e, f, g, h])]


def sha256(msg: bytes) -> str:
    H = H0[:]
    p = pad(msg)
    for off in range(0, len(p), 64):
        H = compress(H, p[off:off + 64])
    return "".join(f"{x:08x}" for x in H)



# ---- SHA-1 / SHA-224 / SHA-384 / SHA-512 (same algorithms as methods/sha256.js) ----
K512 = [
    0x428a2f98d728ae22,
    0x7137449123ef65cd,
    0xb5c0fbcfec4d3b2f,
    0xe9b5dba58189dbbc,
    0x3956c25bf348b538,
    0x59f111f1b605d019,
    0x923f82a4af194f9b,
    0xab1c5ed5da6d8118,
    0xd807aa98a3030242,
    0x12835b0145706fbe,
    0x243185be4ee4b28c,
    0x550c7dc3d5ffb4e2,
    0x72be5d74f27b896f,
    0x80deb1fe3b1696b1,
    0x9bdc06a725c71235,
    0xc19bf174cf692694,
    0xe49b69c19ef14ad2,
    0xefbe4786384f25e3,
    0x0fc19dc68b8cd5b5,
    0x240ca1cc77ac9c65,
    0x2de92c6f592b0275,
    0x4a7484aa6ea6e483,
    0x5cb0a9dcbd41fbd4,
    0x76f988da831153b5,
    0x983e5152ee66dfab,
    0xa831c66d2db43210,
    0xb00327c898fb213f,
    0xbf597fc7beef0ee4,
    0xc6e00bf33da88fc2,
    0xd5a79147930aa725,
    0x06ca6351e003826f,
    0x142929670a0e6e70,
    0x27b70a8546d22ffc,
    0x2e1b21385c26c926,
    0x4d2c6dfc5ac42aed,
    0x53380d139d95b3df,
    0x650a73548baf63de,
    0x766a0abb3c77b2a8,
    0x81c2c92e47edaee6,
    0x92722c851482353b,
    0xa2bfe8a14cf10364,
    0xa81a664bbc423001,
    0xc24b8b70d0f89791,
    0xc76c51a30654be30,
    0xd192e819d6ef5218,
    0xd69906245565a910,
    0xf40e35855771202a,
    0x106aa07032bbd1b8,
    0x19a4c116b8d2d0c8,
    0x1e376c085141ab53,
    0x2748774cdf8eeb99,
    0x34b0bcb5e19b48a8,
    0x391c0cb3c5c95a63,
    0x4ed8aa4ae3418acb,
    0x5b9cca4f7763e373,
    0x682e6ff3d6b2b8a3,
    0x748f82ee5defb2fc,
    0x78a5636f43172f60,
    0x84c87814a1f0ab72,
    0x8cc702081a6439ec,
    0x90befffa23631e28,
    0xa4506cebde82bde9,
    0xbef9a3f7b2c67915,
    0xc67178f2e372532b,
    0xca273eceea26619c,
    0xd186b8c721c0c207,
    0xeada7dd6cde0eb1e,
    0xf57d4f7fee6ed178,
    0x06f067aa72176fba,
    0x0a637dc5a2c898a6,
    0x113f9804bef90dae,
    0x1b710b35131c471b,
    0x28db77f523047d84,
    0x32caab7b40c72493,
    0x3c9ebe0a15c9bebc,
    0x431d67c49c100d4c,
    0x4cc5d4becb3e42b6,
    0x597f299cfc657e2a,
    0x5fcb6fab3ad6faec,
    0x6c44198c4a475817
]
H1 = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
H224 = [0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4]
H384 = [0xcbbb9d5dc1059ed8, 0x629a292a367cd507, 0x9159015a3070dd17, 0x152fecd8f70e5939,
        0x67332667ffc00b31, 0x8eb44a8768581511, 0xdb0c2e0d64f98fa7, 0x47b5481dbefa4fa4]
H512 = [0x6a09e667f3bcc908, 0xbb67ae8584caa73b, 0x3c6ef372fe94f82b, 0xa54ff53a5f1d36f1,
        0x510e527fade682d1, 0x9b05688c2b3e6c1f, 0x1f83d9abfb41bd6b, 0x5be0cd19137e2179]
M64 = (1 << 64) - 1


def rotl32(x, n):
    return ((x << n) | (x >> (32 - n))) & M32


def rotr64(x, n):
    return ((x >> n) | (x << (64 - n))) & M64


def pad_block(msg: bytes, block: int, len_bytes: int) -> bytes:
    keep = block - len_bytes
    out = msg + b"\x80"
    while len(out) % block != keep:
        out += b"\x00"
    return out + (len(msg) * 8).to_bytes(len_bytes, "big")


def sha1(msg: bytes) -> str:
    H = H1[:]
    p = pad_block(msg, 64, 8)
    for off in range(0, len(p), 64):
        blk = p[off:off + 64]
        W = [int.from_bytes(blk[4 * t:4 * t + 4], "big") for t in range(16)]
        for t in range(16, 80):
            W.append(rotl32(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1))
        a, b, c, d, e = H
        for t in range(80):
            if t < 20:
                f, k = (b & c) ^ (~b & d), 0x5A827999
            elif t < 40:
                f, k = b ^ c ^ d, 0x6ED9EBA1
            elif t < 60:
                f, k = (b & c) ^ (b & d) ^ (c & d), 0x8F1BBCDC
            else:
                f, k = b ^ c ^ d, 0xCA62C1D6
            temp = (rotl32(a, 5) + f + e + k + W[t]) & M32
            e, d, c, b, a = d, c, rotl32(b, 30), a, temp
        H = [(x + y) & M32 for x, y in zip(H, [a, b, c, d, e])]
    return "".join(f"{x:08x}" for x in H)


def sha2_32(msg: bytes, iv, words: int) -> str:
    H = iv[:]
    p = pad_block(msg, 64, 8)
    for off in range(0, len(p), 64):
        H = compress(H, p[off:off + 64])
    return "".join(f"{x:08x}" for x in H[:words])


def sha2_64(msg: bytes, iv, words: int) -> str:
    H = iv[:]
    p = pad_block(msg, 128, 16)
    for off in range(0, len(p), 128):
        blk = p[off:off + 128]
        W = [int.from_bytes(blk[8 * t:8 * t + 8], "big") for t in range(16)]
        for t in range(16, 80):
            s0 = rotr64(W[t - 15], 1) ^ rotr64(W[t - 15], 8) ^ (W[t - 15] >> 7)
            s1 = rotr64(W[t - 2], 19) ^ rotr64(W[t - 2], 61) ^ (W[t - 2] >> 6)
            W.append((W[t - 16] + s0 + W[t - 7] + s1) & M64)
        a, b, c, d, e, f, g, h = H
        for t in range(80):
            S1 = rotr64(e, 14) ^ rotr64(e, 18) ^ rotr64(e, 41)
            ch = (e & f) ^ (((~e) & M64) & g)
            T1 = (h + S1 + ch + K512[t] + W[t]) & M64
            S0 = rotr64(a, 28) ^ rotr64(a, 34) ^ rotr64(a, 39)
            maj = (a & b) ^ (a & c) ^ (b & c)
            T2 = (S0 + maj) & M64
            h, g, f, e, d, c, b, a = g, f, e, (d + T1) & M64, c, b, a, (T1 + T2) & M64
        H = [(x + y) & M64 for x, y in zip(H, [a, b, c, d, e, f, g, h])]
    return "".join(f"{x:016x}" for x in H[:words])


def digest(alg: str, msg: bytes) -> str:
    if alg == "sha1":
        return sha1(msg)
    if alg == "sha224":
        return sha2_32(msg, H224, 7)
    if alg == "sha256":
        return sha256(msg)
    if alg == "sha384":
        return sha2_64(msg, H384, 6)
    if alg == "sha512":
        return sha2_64(msg, H512, 8)
    raise SystemExit(f"Unknown algorithm: {alg} (use sha1, sha224, sha256, sha384 or sha512)")


ALGS = ("sha1", "sha224", "sha256", "sha384", "sha512")

if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] in ALGS:
        alg, text = args[0], (args[1] if len(args) > 1 else "abc")
    else:
        alg, text = "sha256", (args[0] if args else "abc")
    print(digest(alg, text.encode("utf-8")))
