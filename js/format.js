'use strict';
/* Pembuat teks LaTeX. */

const R = String.raw;
const fStr = f => (f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`).replace('-', '−');
const fAbs = f => (f.d === 1n ? `${babs(f.n)}` : R`\frac{${babs(f.n)}}{${f.d}}`);
const fTex = f => (f.n < 0n ? '-' : '') + fAbs(f);
const par = f => (f.sign() < 0 ? R`\left(${fTex(f)}\right)` : fTex(f));
const tutup = s => (s[0] === '-' ? R`\left(${s}\right)` : s);

/* koefisien f di depan "sisa": 1 dan -1 tidak ditulis angkanya */
const kali = (f, sisa = '', sambung = '') =>
  sisa === '' ? fTex(f) : f.isOne() ? sisa : f.eq(-1) ? '-' + sisa : fTex(f) + sambung + sisa;

/* x^k, atau nilai xv^k bila x diganti angka. v = nama variabel. */
function xpow(k, xv = null, v = 'x') {
  if (k === 0) return '';
  const dasar = !xv ? v : xv.isInt() && xv.sign() >= 0 ? fTex(xv) : R`\left(${fTex(xv)}\right)`;
  return k === 1 ? dasar : `${dasar}^{${k}}`;
}
function suku(c, bagian, angka) {
  const isi = bagian.filter(Boolean), k = c.abs();
  return [...(k.isOne() && isi.length ? [] : [fAbs(k)]), ...isi].join(angka ? R`\cdot ` : '');
}
const gabungTanda = items => items.length
  ? items.map((t, i) => (i ? (t.neg ? ' - ' : ' + ') : t.neg ? '-' : '') + t.isi).join('')
  : '0';

/* polinom dari [{c, p}] */
const polaTex = (bagian, xv, v) => gabungTanda(bagian.filter(q => !q.c.isZero())
  .map(q => ({ neg: q.c.sign() < 0, isi: suku(q.c, [xpow(q.p, xv, v)], !!xv) })));

function sukuTex(t, xv, v) {
  const kurung = t.m === 0 ? '' : R`\left(${polaTex([{ c: t.a, p: t.s }, { c: t.b, p: 0 }], xv, v)}\right)` + (t.m === 1 ? '' : `^{${t.m}}`);
  return suku(t.c, [xpow(t.k, xv, v), kurung], !!xv);
}
const jumlahTex = (terms, xv = null, v = 'x') =>
  gabungTanda(terms.filter(t => !t.c.isZero()).map(t => ({ neg: t.c.sign() < 0, isi: sukuTex(t, xv, v) })));

/* warna penanda: suku/pasangan yang sama diberi warna yang sama */
const WARNA = ['#1D4ED8', '#B45309', '#15803D', '#6D28D9', '#BE185D', '#0E7490'];
const cat = (i, s) => R`{\color{${WARNA[i % WARNA.length]}}{${s}}}`;
