const SECP_P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const SECP_N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const SECP_GX = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n;
const SECP_GY = 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n;

const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(data: Uint8Array): Uint8Array {
  const l = data.length;
  const bitLen = l * 8;
  const paddedLen = Math.ceil((l + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[l] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i], false);
  return out;
}

export function sha256d(data: Uint8Array): Uint8Array {
  return sha256(sha256(data));
}

export function ripemd160(data: Uint8Array): Uint8Array {
  const zl = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,7,4,13,1,10,6,15,3,12,0,9,5,2,14,11,8,3,10,14,4,9,15,8,1,2,7,0,6,13,11,5,12,1,9,11,10,0,8,12,4,13,3,7,15,14,5,6,2,4,0,5,9,7,12,2,10,14,1,3,8,11,6,15,13];
  const zr = [5,14,7,0,9,2,11,4,13,6,15,8,1,10,3,12,6,11,3,7,0,13,5,10,14,15,8,12,4,9,1,2,15,5,1,3,7,14,6,9,11,8,12,2,10,0,4,13,8,6,4,1,3,11,15,0,5,12,2,13,9,7,10,14,12,15,10,4,1,5,8,7,6,2,13,14,0,3,9,11];
  const sl = [11,14,15,12,5,8,7,9,11,13,14,15,6,7,9,8,7,6,8,13,11,9,7,15,7,12,15,9,11,7,13,12,11,13,6,7,14,9,13,15,14,8,13,6,5,12,7,5,11,12,14,15,14,15,9,8,9,14,5,6,8,6,5,12,9,15,5,11,6,8,13,12,5,12,13,14,11,8,5,6];
  const sr = [8,9,9,11,13,15,15,5,7,7,8,11,14,14,12,6,9,13,15,7,12,8,9,11,7,7,12,7,6,15,13,11,9,7,15,11,8,6,6,14,12,13,5,14,13,13,7,5,15,5,8,11,14,14,6,14,6,9,12,9,12,5,15,8,8,5,12,9,12,5,14,6,8,13,6,5,15,13,11,11];
  const kl = [0x00000000, 0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xa953fd4e];
  const kr = [0x50a28be6, 0x5c4dd124, 0x6d703ef3, 0x7a6d76e9, 0x00000000];

  const l = data.length;
  const bitLen = l * 8;
  const paddedLen = Math.ceil((l + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[l] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLen >>> 0, true);
  dv.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true);

  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n));
  const f = (j: number, x: number, y: number, z: number) => {
    if (j < 16) return x ^ y ^ z;
    if (j < 32) return (x & y) | (~x & z);
    if (j < 48) return (x | ~y) ^ z;
    if (j < 64) return (x & z) | (y & ~z);
    return x ^ (y | ~z);
  };
  const X = new Uint32Array(16);

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) X[i] = dv.getUint32(off + i * 4, true);
    let al = h0, bl = h1, cl = h2, dl = h3, el = h4;
    let ar = h0, br = h1, cr = h2, dr = h3, er = h4;
    for (let j = 0; j < 80; j++) {
      const r = Math.floor(j / 16);
      let t = (al + f(j, bl, cl, dl) + X[zl[j]] + kl[r]) >>> 0;
      t = (rotl(t, sl[j]) + el) >>> 0;
      al = el; el = dl; dl = rotl(cl, 10) >>> 0; cl = bl; bl = t;

      let tr = (ar + f(79 - j, br, cr, dr) + X[zr[j]] + kr[r]) >>> 0;
      tr = (rotl(tr, sr[j]) + er) >>> 0;
      ar = er; er = dr; dr = rotl(cr, 10) >>> 0; cr = br; br = tr;
    }
    const t = (h1 + cl + dr) >>> 0;
    h1 = (h2 + dl + er) >>> 0;
    h2 = (h3 + el + ar) >>> 0;
    h3 = (h4 + al + br) >>> 0;
    h4 = (h0 + bl + cr) >>> 0;
    h0 = t;
  }

  const out = new Uint8Array(20);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, h0, true);
  odv.setUint32(4, h1, true);
  odv.setUint32(8, h2, true);
  odv.setUint32(12, h3, true);
  odv.setUint32(16, h4, true);
  return out;
}

export function hash160(data: Uint8Array): Uint8Array {
  return ripemd160(sha256(data));
}

function mod(a: bigint, m: bigint): bigint {
  const res = a % m;
  return res >= 0n ? res : res + m;
}

function modInv(a: bigint, m: bigint): bigint {
  let t = 0n, newT = 1n;
  let r = m, newR = mod(a, m);
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) throw new Error('Not invertible');
  return t < 0n ? t + m : t;
}

interface Pt { x: bigint; y: bigint; }

function pointAdd(p1: Pt | null, p2: Pt | null): Pt | null {
  if (!p1) return p2;
  if (!p2) return p1;
  if (p1.x === p2.x) {
    if (mod(p1.y + p2.y, SECP_P) === 0n) return null;
    const lam = mod((3n * p1.x * p1.x) * modInv(2n * p1.y, SECP_P), SECP_P);
    const x3 = mod(lam * lam - 2n * p1.x, SECP_P);
    const y3 = mod(lam * (p1.x - x3) - p1.y, SECP_P);
    return { x: x3, y: y3 };
  }
  const lam = mod((p2.y - p1.y) * modInv(p2.x - p1.x, SECP_P), SECP_P);
  const x3 = mod(lam * lam - p1.x - p2.x, SECP_P);
  const y3 = mod(lam * (p1.x - x3) - p1.y, SECP_P);
  return { x: x3, y: y3 };
}

function pointMul(k: bigint): Pt {
  let n = mod(k, SECP_N);
  let res: Pt | null = null;
  let add: Pt | null = { x: SECP_GX, y: SECP_GY };
  while (n > 0n) {
    if (n & 1n) res = pointAdd(res, add);
    add = pointAdd(add, add);
    n >>= 1n;
  }
  if (!res) throw new Error('Invalid scalar');
  return res;
}

export function bytesToHex(b: Uint8Array): string {
  return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bigIntToBytes32(v: bigint): Uint8Array {
  return hexToBytes(v.toString(16).padStart(64, '0'));
}

function bytesToBigInt(b: Uint8Array): bigint {
  return BigInt('0x' + (bytesToHex(b) || '0'));
}

export function base58Encode(bytes: Uint8Array): string {
  let num = bytesToBigInt(bytes);
  let res = '';
  while (num > 0n) {
    res = BASE58_ALPHABET[Number(num % 58n)] + res;
    num /= 58n;
  }
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) res = '1' + res;
  return res;
}

export function base58Decode(str: string): Uint8Array {
  let num = 0n;
  for (const ch of str) {
    const idx = BASE58_ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('Invalid Base58 character');
    num = num * 58n + BigInt(idx);
  }
  let hex = num === 0n ? '' : num.toString(16);
  if (hex.length % 2) hex = '0' + hex;
  const body = hexToBytes(hex);
  let zeros = 0;
  for (const ch of str) {
    if (ch === '1') zeros++;
    else break;
  }
  const out = new Uint8Array(zeros + body.length);
  out.set(body, zeros);
  return out;
}

export function privKeyToWif(privBytes: Uint8Array): string {
  const payload = new Uint8Array(34);
  payload[0] = 0x80;
  payload.set(privBytes, 1);
  payload[33] = 0x01;
  const chk = sha256d(payload).slice(0, 4);
  const full = new Uint8Array(38);
  full.set(payload);
  full.set(chk, 34);
  return base58Encode(full);
}

export function wifToPrivKey(wif: string): Uint8Array {
  const raw = base58Decode(wif.trim());
  if (raw.length !== 37 && raw.length !== 38) throw new Error('Invalid WIF private key format');
  const payload = raw.slice(0, raw.length - 4);
  const chk = raw.slice(raw.length - 4);
  const exp = sha256d(payload).slice(0, 4);
  for (let i = 0; i < 4; i++) {
    if (chk[i] !== exp[i]) throw new Error('Invalid private key checksum');
  }
  if (payload[0] !== 0x80 && payload[0] !== 0xef) throw new Error('Invalid WIF network prefix');
  return payload.slice(1, 33);
}

function bech32Polymod(values: number[]): number {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) {
      if ((top >>> i) & 1) chk ^= GEN[i];
    }
  }
  return chk;
}

function bech32HrpExpand(hrp: string): number[] {
  const ret: number[] = [];
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) >>> 5);
  ret.push(0);
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) & 31);
  return ret;
}

function convertBits(data: Uint8Array | number[], fromBits: number, toBits: number, pad: boolean): number[] {
  let acc = 0;
  let bits = 0;
  const ret: number[] = [];
  const maxv = (1 << toBits) - 1;
  for (const value of data) {
    acc = (acc << fromBits) | value;
    bits += fromBits;
    while (bits >= toBits) {
      bits -= toBits;
      ret.push((acc >>> bits) & maxv);
    }
  }
  if (pad && bits > 0) ret.push((acc << (toBits - bits)) & maxv);
  else if (!pad && (bits >= fromBits || ((acc << (toBits - bits)) & maxv))) {
    throw new Error('Invalid Bech32 padding');
  }
  return ret;
}

export function encodeBech32Address(program20: Uint8Array, hrp = 'fnx'): string {
  const words = [0, ...convertBits(program20, 8, 5, true)];
  const pm = bech32Polymod([...bech32HrpExpand(hrp), ...words, 0, 0, 0, 0, 0, 0]) ^ 1;
  const chk: number[] = [];
  for (let i = 0; i < 6; i++) chk.push((pm >>> (5 * (5 - i))) & 31);
  return hrp + '1' + [...words, ...chk].map((x) => BECH32_CHARSET[x]).join('');
}

export function decodeBech32Address(addr: string, expectedHrp = 'fnx'): Uint8Array {
  const lower = addr.trim().toLowerCase();
  const pos = lower.lastIndexOf('1');
  if (pos < 1 || pos + 7 > lower.length) throw new Error('Invalid Bech32 address');
  const hrp = lower.slice(0, pos);
  if (hrp !== expectedHrp) throw new Error('Invalid Bech32 prefix');
  const data: number[] = [];
  for (const ch of lower.slice(pos + 1)) {
    const idx = BECH32_CHARSET.indexOf(ch);
    if (idx < 0) throw new Error('Bech32 checksum failed');
    data.push(idx);
  }
  if (bech32Polymod([...bech32HrpExpand(hrp), ...data]) !== 1) {
    throw new Error('Bech32 checksum failed');
  }
  if (data[0] !== 0) throw new Error('Unsupported witness version');
  const prog = new Uint8Array(convertBits(data.slice(1, -6), 5, 8, false));
  if (prog.length !== 20) throw new Error('Invalid witness program');
  return prog;
}

export function deriveWalletFromPrivBytes(privBytes: Uint8Array): {
  address: string;
  wif: string;
  privHex: string;
  pubkeyHex: string;
} {
  const k = bytesToBigInt(privBytes);
  if (k <= 0n || k >= SECP_N) throw new Error('Private key out of range');
  const pt = pointMul(k);
  const pub = new Uint8Array(33);
  pub[0] = pt.y % 2n === 0n ? 0x02 : 0x03;
  pub.set(bigIntToBytes32(pt.x), 1);
  const h160 = hash160(pub);
  const address = encodeBech32Address(h160, 'fnx');
  const wif = privKeyToWif(privBytes);
  return { address, wif, privHex: bytesToHex(privBytes), pubkeyHex: bytesToHex(pub) };
}

export interface AutoWalletData {
  address: string;
  wif: string;
  privHex: string;
  pubkeyHex: string;
  createdAt: number;
}

const AUTO_WALLET_KEY = 'fnx_auto_wallet';

export function generateNewFnxWallet(): AutoWalletData {
  for (;;) {
    const rnd = new Uint8Array(32);
    crypto.getRandomValues(rnd);
    const k = bytesToBigInt(rnd);
    if (k > 0n && k < SECP_N) {
      const derived = deriveWalletFromPrivBytes(rnd);
      return { ...derived, createdAt: Date.now() };
    }
  }
}

export function loadAutoWallet(): AutoWalletData | null {
  try {
    const raw = localStorage.getItem(AUTO_WALLET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AutoWalletData;
    if (
      parsed &&
      typeof parsed.address === 'string' &&
      /^fnx1[ac-hj-np-z02-9]{20,90}$/.test(parsed.address) &&
      typeof parsed.wif === 'string' &&
      typeof parsed.privHex === 'string'
    ) {
      return parsed;
    }
  } catch {}
  return null;
}

export function saveAutoWallet(w: AutoWalletData): void {
  try {
    localStorage.setItem(AUTO_WALLET_KEY, JSON.stringify(w));
    localStorage.setItem('fnx_last_addr', w.address);
    localStorage.setItem('fnx_game_addr', w.address);
    window.dispatchEvent(new CustomEvent('fnx-wallet-key-updated', { detail: { address: w.address } }));
  } catch {}
}

export function getOrCreateAutoWallet(): AutoWalletData {
  const existing = loadAutoWallet();
  if (existing) return existing;
  const created = generateNewFnxWallet();
  saveAutoWallet(created);
  return created;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function u32le(v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, true);
  return b;
}

function u64le(v: bigint): Uint8Array {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, v, true);
  return b;
}

function varInt(n: number): Uint8Array {
  if (n < 0xfd) return new Uint8Array([n]);
  if (n <= 0xffff) {
    const b = new Uint8Array(3);
    b[0] = 0xfd;
    new DataView(b.buffer).setUint16(1, n, true);
    return b;
  }
  const b = new Uint8Array(5);
  b[0] = 0xfe;
  new DataView(b.buffer).setUint32(1, n, true);
  return b;
}

function encodeDerSig(r: bigint, s: bigint): Uint8Array {
  const toDerInt = (x: bigint) => {
    let hex = x.toString(16);
    if (hex.length % 2) hex = '0' + hex;
    let b = hexToBytes(hex);
    if (b[0] & 0x80) b = concatBytes([new Uint8Array([0x00]), b]);
    return concatBytes([new Uint8Array([0x02, b.length]), b]);
  };
  const rb = toDerInt(r);
  const sb = toDerInt(s);
  return concatBytes([new Uint8Array([0x30, rb.length + sb.length]), rb, sb]);
}

function hmacSha256(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const blockSize = 64;
  const k0 = key.length > blockSize ? sha256(key) : key;
  const kPad = new Uint8Array(blockSize);
  kPad.set(k0);
  const iPad = new Uint8Array(blockSize);
  const oPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    iPad[i] = kPad[i] ^ 0x36;
    oPad[i] = kPad[i] ^ 0x5c;
  }
  return sha256(concatBytes([oPad, sha256(concatBytes([iPad, msg]))]));
}

function bigIntTo32Bytes(n: bigint): Uint8Array {
  let hex = mod(n, SECP_N).toString(16);
  if (hex.length < 64) hex = '0'.repeat(64 - hex.length) + hex;
  return hexToBytes(hex.slice(-64));
}

function signDigestRfc6979(digest32: Uint8Array, privBytes: Uint8Array): { r: bigint; s: bigint } {
  const d = bytesToBigInt(privBytes);
  if (d <= 0n || d >= SECP_N) {
    throw new Error('Private key out of secp256k1 range');
  }
  const z = bytesToBigInt(digest32) % SECP_N;
  const bx = concatBytes([bigIntTo32Bytes(d), bigIntTo32Bytes(z)]);

  let v: Uint8Array = new Uint8Array(32).fill(0x01);
  let kHmac: Uint8Array = new Uint8Array(32).fill(0x00);

  kHmac = hmacSha256(kHmac, concatBytes([v, new Uint8Array([0x00]), bx]));
  v = hmacSha256(kHmac, v);
  kHmac = hmacSha256(kHmac, concatBytes([v, new Uint8Array([0x01]), bx]));
  v = hmacSha256(kHmac, v);

  for (let attempt = 0; attempt < 256; attempt++) {
    v = hmacSha256(kHmac, v);
    const k = bytesToBigInt(v);
    if (k > 0n && k < SECP_N) {
      const pt = pointMul(k);
      const r = mod(pt.x, SECP_N);
      if (r !== 0n) {
        let s = mod(modInv(k, SECP_N) * (z + r * d), SECP_N);
        if (s !== 0n) {
          if (s > SECP_N / 2n) s = SECP_N - s;
          return { r, s };
        }
      }
    }
    kHmac = hmacSha256(kHmac, concatBytes([v, new Uint8Array([0x00])]));
    v = hmacSha256(kHmac, v);
  }
  throw new Error('RFC6979 signing failed');
}

function signDigestLowS(digest32: Uint8Array, privBytes: Uint8Array): Uint8Array {
  const { r, s } = signDigestRfc6979(digest32, privBytes);
  return concatBytes([encodeDerSig(r, s), new Uint8Array([0x01])]);
}

export interface FnxUtxo {
  txid: string;
  vout: number;
  amount: number;
  height?: number;
}

export function buildAndSignP2wpkhTx(params: {
  fromAddress: string;
  privHexOrWif: string;
  utxos: FnxUtxo[];
  toAddress: string;
  amountFnx: number;
  feeFnx?: number;
}): { rawHex: string; txid: string; feeFnx: number; inputCount: number } {
  const privBytes = /^[0-9a-fA-F]{64}$/.test(params.privHexOrWif.trim())
    ? hexToBytes(params.privHexOrWif.trim())
    : wifToPrivKey(params.privHexOrWif.trim());

  const derived = deriveWalletFromPrivBytes(privBytes);
  if (derived.address.toLowerCase() !== params.fromAddress.trim().toLowerCase()) {
    throw new Error('Private key does not match sender address');
  }

  const fromProg = decodeBech32Address(params.fromAddress);
  const toProg = decodeBech32Address(params.toAddress);
  const pubBytes = hexToBytes(derived.pubkeyHex);

  if (!Number.isFinite(params.amountFnx) || params.amountFnx <= 0) {
    throw new Error('Invalid amount');
  }
  const amountSat = BigInt(Math.round(params.amountFnx * 1e8));
  const feeSat = BigInt(Math.round((params.feeFnx ?? 0.0001) * 1e8));
  if (amountSat <= 546n) throw new Error('Amount is below dust limit');
  if (feeSat < 100n || feeSat > 100_000_000n) throw new Error('Fee out of safe bounds');

  const seenUtxos = new Set<string>();
  const dedupUtxos: FnxUtxo[] = [];
  for (const u of params.utxos) {
    if (!/^[0-9a-fA-F]{64}$/.test((u.txid || '').trim()) || !Number.isInteger(u.vout) || u.vout < 0) continue;
    if (!(Number(u.amount) > 0)) continue;
    const key = `${u.txid.trim().toLowerCase()}:${u.vout}`;
    if (seenUtxos.has(key)) continue;
    seenUtxos.add(key);
    dedupUtxos.push(u);
  }
  const sorted = dedupUtxos.sort((a, b) => Number(b.amount) - Number(a.amount));

  const chosen: Array<FnxUtxo & { sat: bigint }> = [];
  let totalIn = 0n;
  for (const u of sorted) {
    const sat = BigInt(Math.round(Number(u.amount) * 1e8));
    chosen.push({ ...u, sat });
    totalIn += sat;
    if (totalIn >= amountSat + feeSat) break;
  }
  if (totalIn < amountSat + feeSat) {
    throw new Error('Insufficient funds');
  }

  const changeSat = totalIn - amountSat - feeSat;
  const outputs: Array<{ sat: bigint; spk: Uint8Array }> = [
    { sat: amountSat, spk: concatBytes([new Uint8Array([0x00, 0x14]), toProg]) },
  ];
  if (changeSat >= 546n) {
    outputs.push({ sat: changeSat, spk: concatBytes([new Uint8Array([0x00, 0x14]), fromProg]) });
  }

  const prevouts = concatBytes(
    chosen.map((u) => concatBytes([hexToBytes(u.txid).reverse(), u32le(u.vout)]))
  );
  const sequences = concatBytes(chosen.map(() => u32le(0xfffffffd)));
  const outsBytes = concatBytes(
    outputs.map((o) => concatBytes([u64le(o.sat), varInt(o.spk.length), o.spk]))
  );

  const hashPrevouts = sha256d(prevouts);
  const hashSequence = sha256d(sequences);
  const hashOutputs = sha256d(outsBytes);

  const scriptCode = concatBytes([
    new Uint8Array([0x19, 0x76, 0xa9, 0x14]),
    fromProg,
    new Uint8Array([0x88, 0xac]),
  ]);

  const witnesses: Uint8Array[] = chosen.map((u) => {
    const outpoint = concatBytes([hexToBytes(u.txid).reverse(), u32le(u.vout)]);
    const preimage = concatBytes([
      u32le(2),
      hashPrevouts,
      hashSequence,
      outpoint,
      scriptCode,
      u64le(u.sat),
      u32le(0xfffffffd),
      hashOutputs,
      u32le(0),
      u32le(1),
    ]);
    const sighash = sha256d(preimage);
    const sig = signDigestLowS(sighash, privBytes);
    return concatBytes([
      varInt(2),
      varInt(sig.length),
      sig,
      varInt(pubBytes.length),
      pubBytes,
    ]);
  });

  const inputsSer = concatBytes(
    chosen.map((u) =>
      concatBytes([hexToBytes(u.txid).reverse(), u32le(u.vout), new Uint8Array([0x00]), u32le(0xfffffffd)])
    )
  );

  const rawTx = concatBytes([
    u32le(2),
    new Uint8Array([0x00, 0x01]),
    varInt(chosen.length),
    inputsSer,
    varInt(outputs.length),
    outsBytes,
    ...witnesses,
    u32le(0),
  ]);

  const totalOutSat = outputs.reduce((acc, o) => acc + o.sat, 0n);
  if (totalOutSat + feeSat !== totalIn) {
    throw new Error('Transaction balance invariant check failed');
  }
  const nonWitTx = concatBytes([
    u32le(2),
    varInt(chosen.length),
    inputsSer,
    varInt(outputs.length),
    outsBytes,
    u32le(0),
  ]);
  const txid = bytesToHex(sha256d(nonWitTx).reverse());

  return {
    rawHex: bytesToHex(rawTx),
    txid,
    feeFnx: Number(feeSat) / 1e8,
    inputCount: chosen.length,
  };
}

const SESSION_WIF_MAP_KEY = 'fnx_session_wifs_v1';
const _memWalletKeys: Record<string, string> = {};

export function saveSessionWalletKey(address: string, wifOrHex: string): void {
  const clean = (address || '').trim().toLowerCase();
  const secret = (wifOrHex || '').trim();
  if (!clean || !secret) return;
  _memWalletKeys[clean] = secret;
  try {
    const raw = sessionStorage.getItem(SESSION_WIF_MAP_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[clean] = secret;
    sessionStorage.setItem(SESSION_WIF_MAP_KEY, JSON.stringify(map));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent('fnx-wallet-key-updated', { detail: { address: clean } }));
  } catch {}
}

export function getLocalWalletKey(address: string): string | null {
  const clean = (address || '').trim().toLowerCase();
  if (!clean) return null;
  const aw = loadAutoWallet();
  if (aw && aw.address.toLowerCase() === clean) {
    return aw.wif || aw.privHex;
  }
  if (_memWalletKeys[clean]) return _memWalletKeys[clean];
  try {
    const raw = sessionStorage.getItem(SESSION_WIF_MAP_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, string>;
      if (map && typeof map[clean] === 'string' && map[clean]) {
        return map[clean];
      }
    }
  } catch {}
  return null;
}

export function wifToAddressLocal(wif: string): string {
  const priv = wifToPrivKey(wif);
  return deriveWalletFromPrivBytes(priv).address;
}

export function signWithdrawAuth(
  privHexOrWif: string,
  addr: string,
  toAddr: string,
  amountFnx: number
): { pubkey: string; signature: string } {
  const clean = privHexOrWif.trim();
  const privBytes = /^[0-9a-fA-F]{64}$/.test(clean)
    ? hexToBytes(clean)
    : wifToPrivKey(clean);
  const derived = deriveWalletFromPrivBytes(privBytes);
  const msg = new TextEncoder().encode(
    `FENIXON_WITHDRAW:${addr.trim().toLowerCase()}:${toAddr.trim().toLowerCase()}:${amountFnx.toFixed(4)}`
  );
  const digest = sha256(msg);
  const { r, s } = signDigestRfc6979(digest, privBytes);
  const rHex = r.toString(16).padStart(64, '0');
  const sHex = s.toString(16).padStart(64, '0');
  return { pubkey: derived.pubkeyHex, signature: rHex + sHex };
}

export async function encryptWifKeystore(wifOrHex: string, passphrase: string): Promise<string> {
  if (!passphrase || passphrase.length < 8) throw new Error('Passphrase must be at least 8 characters');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(wifOrHex.trim()));
  return JSON.stringify({
    v: 1,
    kdf: 'pbkdf2-sha256',
    iters: 210000,
    cipher: 'aes-256-gcm',
    salt: bytesToHex(salt),
    iv: bytesToHex(iv),
    ct: bytesToHex(new Uint8Array(ct)),
  });
}

export async function decryptWifKeystore(keystoreJson: string, passphrase: string): Promise<string> {
  const parsed = JSON.parse(keystoreJson) as { iters?: number; salt: string; iv: string; ct: string };
  const salt = hexToBytes(parsed.salt);
  const iv = hexToBytes(parsed.iv);
  const ct = hexToBytes(parsed.ct);
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: Number(parsed.iters || 210000), hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer }, aesKey, ct.buffer as ArrayBuffer);
  return new TextDecoder().decode(pt).trim();
}
