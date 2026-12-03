#!/usr/bin/env python3
"""
Kryptonite - Base encodings implemented by hand (Python 3, standard library only).

Usage:
    python3 base64_demo.py                            # sample: encode "Man" as Base64 -> TWFu
    python3 base64_demo.py encode "Hello"
    python3 base64_demo.py decode "SGVsbG8="
    python3 base64_demo.py encode base32 "foobar"
    python3 base64_demo.py decode base58 2NEpo7TZRRrLZSi2U
Alphabets: base16, base32, base58, base64, base64url, base85.

Output matches Kryptonite: encoding prints the encoded text; decoding prints the
decoded text (a UTF-8 BOM is kept) or, if the bytes are not valid UTF-8, their hex.
"""
import re
import sys

VARIANTS = ("base16", "base32", "base58", "base64", "base64url", "base85")
A16 = "0123456789ABCDEF"
A32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
A64U = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
A85 = "".join(chr(33 + i) for i in range(85))


def encode_bits(data: bytes, alphabet: str, bits: int, group_out: int, pad: str) -> str:
    if not data:
        return ""
    raw = "".join(f"{b:08b}" for b in data)
    if len(raw) % bits:
        raw += "0" * (bits - (len(raw) % bits))
    out = "".join(alphabet[int(raw[i:i + bits], 2)] for i in range(0, len(raw), bits))
    if pad and group_out and len(out) % group_out:
        out += pad * (group_out - (len(out) % group_out))
    return out


def decode_bits(text: str, alphabet: str, bits: int, pad: str, name: str) -> bytes:
    s = re.sub(r"\s+", "", text)
    if name in ("base16", "base32"):
        s = s.upper()
    if name == "base16":
        if not re.fullmatch(r"[0-9A-F]*", s):
            raise ValueError("Not valid Base16: use 0-9 and A-F (case does not matter).")
        if len(s) % 2:
            raise ValueError("Not valid Base16: the length must be even (two hex digits per byte).")
    if name == "base32":
        if not re.fullmatch(r"[A-Z2-7]*={0,6}", s):
            raise ValueError("Not valid Base32: use A-Z and 2-7, with '=' only at the end.")
        if "=" not in s and len(s) % 8:
            s += "=" * ((8 - len(s) % 8) % 8)
        if len(s) % 8:
            raise ValueError("Not valid Base32: the length (with '=' padding) must be a multiple of 8.")
    if name == "base64url":
        if re.search(r"[+/]", s):
            raise ValueError("This looks like standard Base64 (+ and /). Switch the alphabet to Base64.")
        if not re.fullmatch(r"[A-Za-z0-9_-]*={0,2}", s):
            raise ValueError("Not valid Base64url.")
        if "=" not in s and len(s) % 4 == 1:
            raise ValueError("Not valid Base64url: the length cannot be one more than a multiple of 4.")
        if "=" not in s and len(s) % 4:
            s += "=" * (4 - len(s) % 4)
    body = s.rstrip(pad) if pad else s
    bits_s = ""
    for ch in body:
        i = alphabet.find(ch)
        if i < 0:
            raise ValueError(f'"{ch}" is not in the {name} alphabet.')
        bits_s += f"{i:0{bits}b}"
    n = len(bits_s) // 8
    leftover = bits_s[n * 8:]
    if "1" in leftover:
        raise ValueError(f"Non-canonical {name}: the unused bits at the end must be zero.")
    return bytes(int(bits_s[i:i + 8], 2) for i in range(0, n * 8, 8))


def b64_encode(data: bytes) -> str:
    return encode_bits(data, A64, 6, 4, "=")


def b64_normalize(s: str) -> str:
    s = re.sub(r"\s+", "", s)
    if re.search(r"[-_]", s) and re.search(r"[+/]", s):
        raise ValueError("Mixes standard (+ /) and URL-safe (- _) Base64 characters.")
    s = s.replace("-", "+").replace("_", "/")
    if not re.fullmatch(r"[A-Za-z0-9+/]*={0,2}", s):
        raise ValueError("Not valid Base64.")
    if "=" not in s and len(s) % 4:
        if len(s) % 4 == 1:
            raise ValueError("Not valid Base64: the length cannot be one more than a multiple of 4.")
        s += "=" * (4 - len(s) % 4)
    if len(s) % 4:
        raise ValueError("Not valid Base64: the length (with '=' padding) must be a multiple of 4.")
    return s


def b64_decode(text: str) -> bytes:
    s = b64_normalize(text)
    out = bytearray()
    for i in range(0, len(s), 4):
        q = s[i:i + 4]
        n = 0
        for ch in q:
            n = (n << 6) | (0 if ch == "=" else A64.index(ch))
        if (q[2] == "=" and n & 0xFFFF) or (q[3] == "=" and n & 0xFF):
            raise ValueError(f'"{q}" is non-canonical Base64: the unused bits before "=" must be zero.')
        out.append((n >> 16) & 255)
        if q[2] != "=":
            out.append((n >> 8) & 255)
        if q[3] != "=":
            out.append(n & 255)
    return bytes(out)


def b58_encode(data: bytes) -> str:
    if not data:
        return ""
    zeros = 0
    while zeros < len(data) and data[zeros] == 0:
        zeros += 1
    n = int.from_bytes(data, "big")
    out = ""
    while n:
        n, r = divmod(n, 58)
        out = A58[r] + out
    return "1" * zeros + out


def b58_decode(text: str) -> bytes:
    s = re.sub(r"\s+", "", text)
    if not s:
        return b""
    for ch in s:
        if ch not in A58:
            hint = " Base58 (Bitcoin) omits 0, O, I and l." if ch in "0OIl" else ""
            raise ValueError(f'"{ch}" is not in the Base58 alphabet.{hint}')
    zeros = 0
    while zeros < len(s) and s[zeros] == "1":
        zeros += 1
    n = 0
    for ch in s:
        n = n * 58 + A58.index(ch)
    body = n.to_bytes((n.bit_length() + 7) // 8, "big") if n else b""
    return b"\x00" * zeros + body


def a85_encode(data: bytes) -> str:
    out = []
    for i in range(0, len(data), 4):
        chunk = data[i:i + 4]
        if len(chunk) == 4 and chunk == b"\x00\x00\x00\x00":
            out.append("z")
            continue
        padded = chunk + b"\x00" * (4 - len(chunk))
        n = int.from_bytes(padded, "big")
        digits = []
        for _ in range(5):
            n, r = divmod(n, 85)
            digits.append(A85[r])
        take = len(chunk) + 1
        out.append("".join(reversed(digits))[:take])
    return "".join(out)


def a85_decode(text: str) -> bytes:
    s = re.sub(r"\s+", "", text)
    if s.startswith("<~"):
        s = s[2:]
    if s.endswith("~>"):
        s = s[:-2]
    out = bytearray()
    buf = ""

    def flush(tuple_, take):
        if not tuple_:
            return
        if len(tuple_) == 1:
            raise ValueError("Not valid Ascii85: a group cannot be a single character.")
        padded = tuple_ + "u" * (5 - len(tuple_))
        n = 0
        for ch in padded:
            i = A85.find(ch)
            if i < 0:
                raise ValueError(f'"{ch}" is not in the Ascii85 alphabet.')
            n = n * 85 + i
        if n > 0xFFFFFFFF:
            raise ValueError("Not valid Ascii85: a group overflows 32 bits.")
        out.extend(n.to_bytes(4, "big")[:take])

    for ch in s:
        if ch == "z":
            if buf:
                raise ValueError('Not valid Ascii85: "z" cannot appear inside a 5-character group.')
            out.extend(b"\x00\x00\x00\x00")
            continue
        if ch == "y":
            raise ValueError('"y" is a btoa extension, not standard Ascii85.')
        if ch not in A85:
            raise ValueError(f'"{ch}" is not in the Ascii85 alphabet.')
        buf += ch
        if len(buf) == 5:
            flush(buf, 4)
            buf = ""
    if buf:
        flush(buf, len(buf) - 1)
    return bytes(out)


def encode(data: bytes, variant: str = "base64") -> str:
    if variant == "base16":
        return encode_bits(data, A16, 4, 2, "")
    if variant == "base32":
        return encode_bits(data, A32, 5, 8, "=")
    if variant == "base58":
        return b58_encode(data)
    if variant == "base64":
        return b64_encode(data)
    if variant == "base64url":
        return encode_bits(data, A64U, 6, 4, "")
    if variant == "base85":
        return a85_encode(data)
    raise SystemExit(f"Unknown alphabet: {variant}")


def decode(text: str, variant: str = "base64") -> bytes:
    if variant == "base16":
        return decode_bits(text, A16, 4, "", "base16")
    if variant == "base32":
        return decode_bits(text, A32, 5, "=", "base32")
    if variant == "base58":
        return b58_decode(text)
    if variant == "base64":
        s = re.sub(r"\s+", "", text)
        if re.search(r"[-_]", s) and not re.search(r"[+/]", s):
            raise ValueError("This looks like Base64url (- and _). Switch the alphabet to Base64url.")
        return b64_decode(text)
    if variant == "base64url":
        return decode_bits(text, A64U, 6, "=", "base64url")
    if variant == "base85":
        return a85_decode(text)
    raise SystemExit(f"Unknown alphabet: {variant}")


def decode_to_display(text: str, variant: str = "base64") -> str:
    data = decode(text, variant)
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return data.hex()


def main(argv):
    if not argv:
        mode, variant, text = "encode", "base64", "Man"
    elif argv[0] not in ("encode", "decode"):
        raise SystemExit("Usage: base64_demo.py encode|decode [alphabet] \"text\"")
    else:
        mode = argv[0]
        if len(argv) >= 3 and argv[1] in VARIANTS:
            variant, text = argv[1], argv[2]
        else:
            variant, text = "base64", (argv[1] if len(argv) > 1 else "")
    try:
        if mode == "encode":
            print(encode(text.encode("utf-8"), variant))
        else:
            print(decode_to_display(text, variant))
    except ValueError as e:
        print(e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1:])
