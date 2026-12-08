'use strict';
/* Pecahan eksak (BigInt) dan kelas galat. Semua perhitungan memakai pecahan agar tidak ada pembulatan. */

class Tolak extends Error {
  constructor(reason, saran, field = null) { super(reason); this.reason = reason; this.saran = saran; this.field = field; }
}
const babs = x => (x < 0n ? -x : x);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };

class Fr {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new Tolak('Ada pembagian dengan 0.', 'Ubah penyebut agar tidak bernilai 0.');
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(x) { return x instanceof Fr ? x : new Fr(x); }
  add(o) { o = Fr.of(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return this.add(Fr.of(o).neg()); }
  mul(o) { o = Fr.of(o); return new Fr(this.n * o.n, this.d * o.d); }
  div(o) { o = Fr.of(o); return new Fr(this.n * o.d, this.d * o.n); }
  neg() { return new Fr(-this.n, this.d); }
  abs() { return new Fr(babs(this.n), this.d); }
  pow(k) {
    const r = new Fr(this.n ** BigInt(Math.abs(k)), this.d ** BigInt(Math.abs(k)));
    return k < 0 ? new Fr(1).div(r) : r;
  }
  sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
  cmp(o) { return Fr.of(o).sub(this).sign() * -1; }
  eq(o) { return this.cmp(o) === 0; }
  isZero() { return this.n === 0n; }
  isOne() { return this.eq(1); }
  isInt() { return this.d === 1n; }
}
const ZERO = new Fr(0), ONE = new Fr(1);

/* Teks angka -> Fr. Menerima 2, -3, 0.5, 0,5, dan 1/2. Hasil null bila tidak valid. */
function parseFr(str) {
  const s = String(str).replace(/−/g, '-').replace(/\s+/g, '');
  let m = /^([+-]?)(\d{1,9})\/(\d{1,9})$/.exec(s);
  if (m) return BigInt(m[3]) === 0n ? null : new Fr((m[1] === '-' ? -1n : 1n) * BigInt(m[2]), BigInt(m[3]));
  m = /^([+-]?)(\d{1,9})(?:[.,](\d{1,6}))?$/.exec(s);
  if (!m) return null;
  const desimal = m[3] || '';
  return new Fr((m[1] === '-' ? -1n : 1n) * BigInt(m[2] + desimal), 10n ** BigInt(desimal.length));
}
