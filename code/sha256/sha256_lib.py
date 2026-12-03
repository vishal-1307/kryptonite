#!/usr/bin/env python3
"""
Kryptonite - SHA family, LIBRARY ROUTE (Python's built-in hashlib).

Usage:  python3 sha256_lib.py [sha1|sha224|sha256|sha384|sha512] [text]
        python3 sha256_lib.py [text]          (SHA-256, default "abc")
"""
import hashlib  # library route
import sys

ALGS = ("sha1", "sha224", "sha256", "sha384", "sha512")

if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] in ALGS:
        alg, text = args[0], (args[1] if len(args) > 1 else "abc")
    else:
        alg, text = "sha256", (args[0] if args else "abc")
    print(hashlib.new(alg, text.encode("utf-8")).hexdigest())
