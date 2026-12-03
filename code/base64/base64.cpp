// Kryptonite - Base encodings implemented by hand (C++17, standard library only).
//
// Build & run:
//   g++ -std=c++17 -O2 base64.cpp -o base64 && ./base64
//   ./base64 encode "Hello"
//   ./base64 decode "SGVsbG8="
//   ./base64 encode base32 "foobar"
//   ./base64 decode base58 2NEpo7TZRRrLZSi2U
// Alphabets: base16, base32, base58, base64, base64url, base85.
#include <algorithm>
#include <cstdint>
#include <cctype>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

const std::string A16 = "0123456789ABCDEF";
const std::string A32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const std::string A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const std::string A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const std::string A64U = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const std::string A85 = "!\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstu";

std::string strip(const std::string& in) {
    std::string s;
    for (char c : in) if (!std::isspace(static_cast<unsigned char>(c))) s += c;
    return s;
}
int idx(const std::string& a, char c) {
    auto p = a.find(c);
    return p == std::string::npos ? -1 : int(p);
}

std::string encodeBits(const std::string& data, const std::string& alph, int bits, int groupOut, char pad) {
    if (data.empty()) return "";
    std::string raw;
    raw.reserve(data.size() * 8);
    for (unsigned char b : data) for (int i = 7; i >= 0; i--) raw += ((b >> i) & 1) ? '1' : '0';
    while (raw.size() % bits) raw += '0';
    std::string out;
    for (size_t i = 0; i < raw.size(); i += bits) {
        int v = 0;
        for (int k = 0; k < bits; k++) v = (v << 1) | (raw[i + k] - '0');
        out += alph[v];
    }
    if (pad && groupOut && out.size() % groupOut) out.append(groupOut - (out.size() % groupOut), pad);
    return out;
}

std::vector<uint8_t> decodeBits(std::string s, const std::string& alph, int bits, char pad, const std::string& name) {
    if (name == "base16" || name == "base32") for (char& c : s) c = char(std::toupper(static_cast<unsigned char>(c)));
    if (name == "base16") {
        for (char c : s) if (!std::isxdigit(static_cast<unsigned char>(c))) throw std::runtime_error("Not valid Base16: use 0-9 and A-F.");
        if (s.size() % 2) throw std::runtime_error("Not valid Base16: the length must be even.");
    }
    if (name == "base32") {
        if (!s.empty() && s.find_first_not_of(A32 + "=") != std::string::npos) throw std::runtime_error("Not valid Base32.");
        if (s.find('=') == std::string::npos && s.size() % 8) s.append((8 - s.size() % 8) % 8, '=');
        if (s.size() % 8) throw std::runtime_error("Not valid Base32: length must be a multiple of 8.");
    }
    if (name == "base64url") {
        if (s.find_first_of("+/") != std::string::npos) throw std::runtime_error("This looks like standard Base64 (+ and /). Switch the alphabet to Base64.");
        if (s.find('=') == std::string::npos && s.size() % 4 == 1) throw std::runtime_error("Not valid Base64url: the length cannot be one more than a multiple of 4.");
        if (s.find('=') == std::string::npos && s.size() % 4) s.append(4 - s.size() % 4, '=');
    }
    while (pad && !s.empty() && s.back() == pad) s.pop_back();
    std::string bitsS;
    for (char c : s) {
        int i = idx(alph, c);
        if (i < 0) throw std::runtime_error(std::string("\"") + c + "\" is not in the " + name + " alphabet.");
        for (int k = bits - 1; k >= 0; k--) bitsS += ((i >> k) & 1) ? '1' : '0';
    }
    size_t n = bitsS.size() / 8;
    for (size_t i = n * 8; i < bitsS.size(); i++) if (bitsS[i] == '1') throw std::runtime_error("Non-canonical " + name + ": unused bits must be zero.");
    std::vector<uint8_t> out;
    for (size_t i = 0; i < n; i++) {
        int v = 0;
        for (int k = 0; k < 8; k++) v = (v << 1) | (bitsS[i * 8 + k] - '0');
        out.push_back(uint8_t(v));
    }
    return out;
}

std::string b64encode(const std::string& data) { return encodeBits(data, A64, 6, 4, '='); }

std::string b64normalize(const std::string& in) {
    std::string s; bool url = false, std64 = false;
    for (char c : in) {
        if (std::isspace(static_cast<unsigned char>(c))) continue;
        if (c == '-' || c == '_') url = true;
        if (c == '+' || c == '/') std64 = true;
        s += (c == '-' ? '+' : c == '_' ? '/' : c);
    }
    if (url && std64) throw std::runtime_error("Mixes standard (+ /) and URL-safe (- _) Base64 characters.");
    auto ok = [](char c){ return std::isalnum(static_cast<unsigned char>(c)) || c=='+'||c=='/'||c=='='; };
    int pad = 0; for (char c : s) { if (c=='=') pad++; else if (pad || !ok(c)) throw std::runtime_error("Not valid Base64."); }
    if (s.find('=') == std::string::npos && s.size() % 4) {
        if (s.size() % 4 == 1) throw std::runtime_error("Not valid Base64: the length cannot be one more than a multiple of 4.");
        s.append(4 - s.size() % 4, '=');
    }
    if (s.size() % 4) throw std::runtime_error("Not valid Base64: the length (with '=' padding) must be a multiple of 4.");
    return s;
}

std::vector<uint8_t> b64decode(const std::string& text) {
    std::string s = b64normalize(text);
    std::vector<uint8_t> out;
    for (size_t i = 0; i < s.size(); i += 4) {
        std::string q = s.substr(i, 4);
        uint32_t n = 0;
        for (char ch : q) n = (n << 6) | (ch == '=' ? 0 : uint32_t(idx(A64, ch)));
        if ((q[2] == '=' && (n & 0xFFFF)) || (q[3] == '=' && (n & 0xFF)))
            throw std::runtime_error("\"" + q + "\" is non-canonical Base64: the unused bits before \"=\" must be zero.");
        out.push_back((n >> 16) & 255);
        if (q[2] != '=') out.push_back((n >> 8) & 255);
        if (q[3] != '=') out.push_back(n & 255);
    }
    return out;
}

std::string b58encode(const std::string& data) {
    if (data.empty()) return "";
    size_t zeros = 0; while (zeros < data.size() && (unsigned char)data[zeros] == 0) zeros++;
    std::vector<uint8_t> n(data.begin() + zeros, data.end());
    std::string out;
    while (!n.empty()) {
        uint32_t acc = 0;
        std::vector<uint8_t> q;
        for (uint8_t b : n) {
            acc = (acc << 8) | b;
            uint8_t d = uint8_t(acc / 58);
            acc %= 58;
            if (!q.empty() || d) q.push_back(d);
        }
        out.insert(out.begin(), A58[acc]);
        n.swap(q);
    }
    return std::string(zeros, '1') + out;
}

std::vector<uint8_t> b58decode(const std::string& text) {
    std::string s = strip(text);
    if (s.empty()) return {};
    for (char c : s) if (idx(A58, c) < 0) {
        std::string hint = (std::string("0OIl").find(c) != std::string::npos) ? " Base58 (Bitcoin) omits 0, O, I and l." : "";
        throw std::runtime_error(std::string("\"") + c + "\" is not in the Base58 alphabet." + hint);
    }
    size_t zeros = 0; while (zeros < s.size() && s[zeros] == '1') zeros++;
    std::vector<uint8_t> n;
    for (char c : s) {
        uint32_t acc = uint32_t(idx(A58, c));
        for (size_t i = 0; i < n.size(); i++) {
            acc += uint32_t(n[i]) * 58;
            n[i] = uint8_t(acc & 255);
            acc >>= 8;
        }
        while (acc) { n.push_back(uint8_t(acc & 255)); acc >>= 8; }
    }
    std::reverse(n.begin(), n.end());
    std::vector<uint8_t> out(zeros, 0);
    out.insert(out.end(), n.begin(), n.end());
    return out;
}

std::string a85encode(const std::string& data) {
    std::string out;
    for (size_t i = 0; i < data.size(); i += 4) {
        size_t take = std::min<size_t>(4, data.size() - i);
        if (take == 4 && data[i]==0 && data[i+1]==0 && data[i+2]==0 && data[i+3]==0) { out += 'z'; continue; }
        uint32_t n = 0;
        for (size_t k = 0; k < 4; k++) n = (n << 8) | (k < take ? (unsigned char)data[i+k] : 0);
        char d[5];
        for (int k = 4; k >= 0; k--) { d[k] = A85[n % 85]; n /= 85; }
        out.append(d, take + 1);
    }
    return out;
}

std::vector<uint8_t> a85decode(const std::string& text) {
    std::string s = strip(text);
    if (s.size() >= 2 && s.substr(0,2) == "<~") s = s.substr(2);
    if (s.size() >= 2 && s.substr(s.size()-2) == "~>") s = s.substr(0, s.size()-2);
    std::vector<uint8_t> out;
    std::string buf;
    auto flush = [&](const std::string& t, size_t take) {
        if (t.empty()) return;
        if (t.size() == 1) throw std::runtime_error("Not valid Ascii85: a group cannot be a single character.");
        std::string padded = t + std::string(5 - t.size(), 'u');
        uint64_t n = 0;
        for (char c : padded) {
            int i = idx(A85, c);
            if (i < 0) throw std::runtime_error(std::string("\"") + c + "\" is not in the Ascii85 alphabet.");
            n = n * 85 + uint64_t(i);
        }
        if (n > 0xFFFFFFFFull) throw std::runtime_error("Not valid Ascii85: a group overflows 32 bits.");
        uint8_t b[4] = { uint8_t(n>>24), uint8_t(n>>16), uint8_t(n>>8), uint8_t(n) };
        out.insert(out.end(), b, b + take);
    };
    for (char c : s) {
        if (c == 'z') {
            if (!buf.empty()) throw std::runtime_error("Not valid Ascii85: \"z\" cannot appear inside a group.");
            out.insert(out.end(), 4, 0);
            continue;
        }
        if (c == 'y') throw std::runtime_error("\"y\" is a btoa extension, not standard Ascii85.");
        if (idx(A85, c) < 0) throw std::runtime_error(std::string("\"") + c + "\" is not in the Ascii85 alphabet.");
        buf += c;
        if (buf.size() == 5) { flush(buf, 4); buf.clear(); }
    }
    if (!buf.empty()) flush(buf, buf.size() - 1);
    return out;
}

std::string encode(const std::string& data, const std::string& v) {
    if (v == "base16") return encodeBits(data, A16, 4, 2, 0);
    if (v == "base32") return encodeBits(data, A32, 5, 8, '=');
    if (v == "base58") return b58encode(data);
    if (v == "base64") return b64encode(data);
    if (v == "base64url") return encodeBits(data, A64U, 6, 4, 0);
    if (v == "base85") return a85encode(data);
    throw std::runtime_error("Unknown alphabet: " + v);
}

std::vector<uint8_t> decode(const std::string& text, const std::string& v) {
    std::string s = strip(text);
    if (v == "base16") return decodeBits(s, A16, 4, 0, "base16");
    if (v == "base32") return decodeBits(s, A32, 5, '=', "base32");
    if (v == "base58") return b58decode(s);
    if (v == "base64") {
        if (s.find_first_of("-_") != std::string::npos && s.find_first_of("+/") == std::string::npos)
            throw std::runtime_error("This looks like Base64url (- and _). Switch the alphabet to Base64url.");
        return b64decode(text);
    }
    if (v == "base64url") return decodeBits(s, A64U, 6, '=', "base64url");
    if (v == "base85") return a85decode(s);
    throw std::runtime_error("Unknown alphabet: " + v);
}

bool validUtf8(const std::vector<uint8_t>& s) {
    size_t i = 0;
    while (i < s.size()) {
        uint8_t c = s[i];
        if (c < 0x80) { i++; continue; }
        int n; uint32_t cp, min;
        if ((c & 0xE0) == 0xC0) { n = 1; cp = c & 0x1F; min = 0x80; }
        else if ((c & 0xF0) == 0xE0) { n = 2; cp = c & 0x0F; min = 0x800; }
        else if ((c & 0xF8) == 0xF0) { n = 3; cp = c & 0x07; min = 0x10000; }
        else return false;
        for (int k = 1; k <= n; k++) {
            if (i + k >= s.size() || (s[i + k] & 0xC0) != 0x80) return false;
            cp = (cp << 6) | (s[i + k] & 0x3F);
        }
        if (cp < min || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return false;
        i += n + 1;
    }
    return true;
}

bool isVariant(const std::string& s) {
    return s=="base16"||s=="base32"||s=="base58"||s=="base64"||s=="base64url"||s=="base85";
}

int main(int argc, char** argv) {
    std::string mode = "encode", variant = "base64", text = "Man";
    if (argc > 1) {
        mode = argv[1];
        if (argc >= 4 && isVariant(argv[2])) { variant = argv[2]; text = argv[3]; }
        else if (argc >= 3) text = argv[2];
        else if (argc == 2) text = (mode == "encode" || mode == "decode") ? "" : mode;
    }
    if (mode != "encode" && mode != "decode") { std::cerr << "Usage: base64 encode|decode [alphabet] \"text\"\n"; return 2; }
    try {
        if (mode == "encode") { std::cout << encode(text, variant) << "\n"; return 0; }
        auto bytes = decode(text, variant);
        if (validUtf8(bytes)) std::cout << std::string(bytes.begin(), bytes.end()) << "\n";
        else {
            static const char* d = "0123456789abcdef";
            std::string hex;
            for (auto b : bytes) { hex += d[b >> 4]; hex += d[b & 15]; }
            std::cout << hex << "\n";
        }
    } catch (const std::exception& e) { std::cerr << e.what() << "\n"; return 1; }
    return 0;
}
