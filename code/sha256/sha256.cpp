// Kryptonite - SHA family implemented by hand (C++17, standard library only).
//
// Build & run:
//   g++ -std=c++17 -O2 sha256.cpp -o sha256 && ./sha256
//   ./sha256 "hello"
//   ./sha256 sha512 "abc"
//   ./sha256 sha1 ""
// Output: the hex digest of the UTF-8 bytes of the text.
#include <array>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>

const uint32_t K256[64] = {
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};
const uint64_t K512[80] = {
    0x428a2f98d728ae22ULL,
    0x7137449123ef65cdULL,
    0xb5c0fbcfec4d3b2fULL,
    0xe9b5dba58189dbbcULL,
    0x3956c25bf348b538ULL,
    0x59f111f1b605d019ULL,
    0x923f82a4af194f9bULL,
    0xab1c5ed5da6d8118ULL,
    0xd807aa98a3030242ULL,
    0x12835b0145706fbeULL,
    0x243185be4ee4b28cULL,
    0x550c7dc3d5ffb4e2ULL,
    0x72be5d74f27b896fULL,
    0x80deb1fe3b1696b1ULL,
    0x9bdc06a725c71235ULL,
    0xc19bf174cf692694ULL,
    0xe49b69c19ef14ad2ULL,
    0xefbe4786384f25e3ULL,
    0x0fc19dc68b8cd5b5ULL,
    0x240ca1cc77ac9c65ULL,
    0x2de92c6f592b0275ULL,
    0x4a7484aa6ea6e483ULL,
    0x5cb0a9dcbd41fbd4ULL,
    0x76f988da831153b5ULL,
    0x983e5152ee66dfabULL,
    0xa831c66d2db43210ULL,
    0xb00327c898fb213fULL,
    0xbf597fc7beef0ee4ULL,
    0xc6e00bf33da88fc2ULL,
    0xd5a79147930aa725ULL,
    0x06ca6351e003826fULL,
    0x142929670a0e6e70ULL,
    0x27b70a8546d22ffcULL,
    0x2e1b21385c26c926ULL,
    0x4d2c6dfc5ac42aedULL,
    0x53380d139d95b3dfULL,
    0x650a73548baf63deULL,
    0x766a0abb3c77b2a8ULL,
    0x81c2c92e47edaee6ULL,
    0x92722c851482353bULL,
    0xa2bfe8a14cf10364ULL,
    0xa81a664bbc423001ULL,
    0xc24b8b70d0f89791ULL,
    0xc76c51a30654be30ULL,
    0xd192e819d6ef5218ULL,
    0xd69906245565a910ULL,
    0xf40e35855771202aULL,
    0x106aa07032bbd1b8ULL,
    0x19a4c116b8d2d0c8ULL,
    0x1e376c085141ab53ULL,
    0x2748774cdf8eeb99ULL,
    0x34b0bcb5e19b48a8ULL,
    0x391c0cb3c5c95a63ULL,
    0x4ed8aa4ae3418acbULL,
    0x5b9cca4f7763e373ULL,
    0x682e6ff3d6b2b8a3ULL,
    0x748f82ee5defb2fcULL,
    0x78a5636f43172f60ULL,
    0x84c87814a1f0ab72ULL,
    0x8cc702081a6439ecULL,
    0x90befffa23631e28ULL,
    0xa4506cebde82bde9ULL,
    0xbef9a3f7b2c67915ULL,
    0xc67178f2e372532bULL,
    0xca273eceea26619cULL,
    0xd186b8c721c0c207ULL,
    0xeada7dd6cde0eb1eULL,
    0xf57d4f7fee6ed178ULL,
    0x06f067aa72176fbaULL,
    0x0a637dc5a2c898a6ULL,
    0x113f9804bef90daeULL,
    0x1b710b35131c471bULL,
    0x28db77f523047d84ULL,
    0x32caab7b40c72493ULL,
    0x3c9ebe0a15c9bebcULL,
    0x431d67c49c100d4cULL,
    0x4cc5d4becb3e42b6ULL,
    0x597f299cfc657e2aULL,
    0x5fcb6fab3ad6faecULL,
    0x6c44198c4a475817ULL
};
const uint32_t H256[8] = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
const uint32_t H224[8] = {0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4};
const uint32_t H1[5] = {0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0};
const uint64_t H512[8] = {0x6a09e667f3bcc908ULL, 0xbb67ae8584caa73bULL, 0x3c6ef372fe94f82bULL, 0xa54ff53a5f1d36f1ULL,
    0x510e527fade682d1ULL, 0x9b05688c2b3e6c1fULL, 0x1f83d9abfb41bd6bULL, 0x5be0cd19137e2179ULL};
const uint64_t H384[8] = {0xcbbb9d5dc1059ed8ULL, 0x629a292a367cd507ULL, 0x9159015a3070dd17ULL, 0x152fecd8f70e5939ULL,
    0x67332667ffc00b31ULL, 0x8eb44a8768581511ULL, 0xdb0c2e0d64f98fa7ULL, 0x47b5481dbefa4fa4ULL};

uint32_t rotr32(uint32_t x, int n) { return (x >> n) | (x << (32 - n)); }
uint32_t rotl32(uint32_t x, int n) { return (x << n) | (x >> (32 - n)); }
uint64_t rotr64(uint64_t x, int n) { return (x >> n) | (x << (64 - n)); }

std::vector<uint8_t> pad_block(const std::string& msg, size_t block, size_t lenBytes) {
    std::vector<uint8_t> out(msg.begin(), msg.end());
    uint64_t bitLen = uint64_t(msg.size()) * 8; // messages on this page are far below 2^64 bits
    out.push_back(0x80);
    size_t keep = block - lenBytes;
    while (out.size() % block != keep) out.push_back(0);
    for (int i = int(lenBytes) - 1; i >= 0; i--) {
        uint64_t b = (i >= 8) ? 0 : (bitLen >> (8 * i));
        out.push_back(uint8_t(b));
    }
    return out;
}

std::string hex32(const uint32_t* H, int n) {
    std::string out; char buf[9];
    for (int i = 0; i < n; i++) { std::snprintf(buf, sizeof buf, "%08x", H[i]); out += buf; }
    return out;
}
std::string hex64(const uint64_t* H, int n) {
    std::string out; char buf[17];
    for (int i = 0; i < n; i++) { std::snprintf(buf, sizeof buf, "%016llx", (unsigned long long)H[i]); out += buf; }
    return out;
}

std::string sha1(const std::string& msg) {
    uint32_t H[5]; for (int i = 0; i < 5; i++) H[i] = H1[i];
    auto p = pad_block(msg, 64, 8);
    for (size_t off = 0; off < p.size(); off += 64) {
        const uint8_t* blk = p.data() + off;
        uint32_t W[80];
        for (int t = 0; t < 16; t++) W[t] = (uint32_t(blk[4*t])<<24)|(uint32_t(blk[4*t+1])<<16)|(uint32_t(blk[4*t+2])<<8)|blk[4*t+3];
        for (int t = 16; t < 80; t++) W[t] = rotl32(W[t-3] ^ W[t-8] ^ W[t-14] ^ W[t-16], 1);
        uint32_t a=H[0],b=H[1],c=H[2],d=H[3],e=H[4];
        for (int t = 0; t < 80; t++) {
            uint32_t f,k;
            if (t < 20) { f = (b & c) ^ (~b & d); k = 0x5A827999; }
            else if (t < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
            else if (t < 60) { f = (b & c) ^ (b & d) ^ (c & d); k = 0x8F1BBCDC; }
            else { f = b ^ c ^ d; k = 0xCA62C1D6; }
            uint32_t temp = rotl32(a,5) + f + e + k + W[t];
            e=d; d=c; c=rotl32(b,30); b=a; a=temp;
        }
        H[0]+=a; H[1]+=b; H[2]+=c; H[3]+=d; H[4]+=e;
    }
    return hex32(H, 5);
}

std::string sha2_32(const std::string& msg, const uint32_t* iv, int words) {
    uint32_t H[8]; for (int i = 0; i < 8; i++) H[i] = iv[i];
    auto p = pad_block(msg, 64, 8);
    for (size_t off = 0; off < p.size(); off += 64) {
        const uint8_t* blk = p.data() + off;
        uint32_t W[64];
        for (int t = 0; t < 16; t++) W[t] = (uint32_t(blk[4*t])<<24)|(uint32_t(blk[4*t+1])<<16)|(uint32_t(blk[4*t+2])<<8)|blk[4*t+3];
        for (int t = 16; t < 64; t++) {
            uint32_t s0 = rotr32(W[t-15],7) ^ rotr32(W[t-15],18) ^ (W[t-15]>>3);
            uint32_t s1 = rotr32(W[t-2],17) ^ rotr32(W[t-2],19) ^ (W[t-2]>>10);
            W[t] = W[t-16] + s0 + W[t-7] + s1;
        }
        uint32_t a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
        for (int t = 0; t < 64; t++) {
            uint32_t S1 = rotr32(e,6) ^ rotr32(e,11) ^ rotr32(e,25);
            uint32_t ch = (e & f) ^ (~e & g);
            uint32_t T1 = h + S1 + ch + K256[t] + W[t];
            uint32_t S0 = rotr32(a,2) ^ rotr32(a,13) ^ rotr32(a,22);
            uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
            uint32_t T2 = S0 + maj;
            h=g; g=f; f=e; e=d+T1; d=c; c=b; b=a; a=T1+T2;
        }
        uint32_t v[8]={a,b,c,d,e,f,g,h};
        for (int i = 0; i < 8; i++) H[i]+=v[i];
    }
    return hex32(H, words);
}

std::string sha2_64(const std::string& msg, const uint64_t* iv, int words) {
    uint64_t H[8]; for (int i = 0; i < 8; i++) H[i] = iv[i];
    auto p = pad_block(msg, 128, 16);
    for (size_t off = 0; off < p.size(); off += 128) {
        const uint8_t* blk = p.data() + off;
        uint64_t W[80];
        for (int t = 0; t < 16; t++) {
            uint64_t x = 0;
            for (int i = 0; i < 8; i++) x = (x << 8) | blk[8*t+i];
            W[t] = x;
        }
        for (int t = 16; t < 80; t++) {
            uint64_t s0 = rotr64(W[t-15],1) ^ rotr64(W[t-15],8) ^ (W[t-15]>>7);
            uint64_t s1 = rotr64(W[t-2],19) ^ rotr64(W[t-2],61) ^ (W[t-2]>>6);
            W[t] = W[t-16] + s0 + W[t-7] + s1;
        }
        uint64_t a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
        for (int t = 0; t < 80; t++) {
            uint64_t S1 = rotr64(e,14) ^ rotr64(e,18) ^ rotr64(e,41);
            uint64_t ch = (e & f) ^ ((~e) & g);
            uint64_t T1 = h + S1 + ch + K512[t] + W[t];
            uint64_t S0 = rotr64(a,28) ^ rotr64(a,34) ^ rotr64(a,39);
            uint64_t maj = (a & b) ^ (a & c) ^ (b & c);
            uint64_t T2 = S0 + maj;
            h=g; g=f; f=e; e=d+T1; d=c; c=b; b=a; a=T1+T2;
        }
        uint64_t v[8]={a,b,c,d,e,f,g,h};
        for (int i = 0; i < 8; i++) H[i]+=v[i];
    }
    return hex64(H, words);
}

std::string digest(const std::string& alg, const std::string& msg) {
    if (alg == "sha1") return sha1(msg);
    if (alg == "sha224") return sha2_32(msg, H224, 7);
    if (alg == "sha256") return sha2_32(msg, H256, 8);
    if (alg == "sha384") return sha2_64(msg, H384, 6);
    if (alg == "sha512") return sha2_64(msg, H512, 8);
    std::cerr << "Unknown algorithm: " << alg << "\n";
    std::exit(2);
}

int main(int argc, char** argv) {
    std::string alg = "sha256", text = "abc";
    if (argc > 1) {
        std::string a = argv[1];
        if (a == "sha1" || a == "sha224" || a == "sha256" || a == "sha384" || a == "sha512") {
            alg = a;
            text = argc > 2 ? argv[2] : "abc";
        } else text = a;
    }
    std::cout << digest(alg, text) << "\n";
    return 0;
}
