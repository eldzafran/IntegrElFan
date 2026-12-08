'use strict';
/* Ketikan -> pohon (AST), dan pohon -> LaTeX untuk tampilan soal. */

const SARAN_RUMUS = 'Contoh penulisan: x(x^2+1)^3 atau 3x^2-2x.';

function normalisasi(s) {
  const sup = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  return String(s)
    .replace(/[⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => sup[c]).join(''))
    .replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
    .replace(/[\[{]/g, '(').replace(/[\]}]/g, ')').replace(/\s+/g, '').toLowerCase()
    .replace(/^∫/, '').replace(/^f\(x\)=/, '').replace(/dx$/, '').replace(/(\d),(\d)/g, '$1.$2');
}

/* Token angka: {n: Fr, s}. Token lain (x, + - * / ^ ( )): {s}. */
function tokens(s) {
  const out = [];
  for (const m of s.matchAll(/(\d+\.?\d*|\.\d+)|([x+\-*/^()])|(.)/g)) {
    if (m[3]) throw new Tolak(`Karakter "${m[3]}" tidak dikenali.`, 'Gunakan angka, variabel x, dan simbol + − × / ^ ( ).');
    if (m[2]) { out.push({ s: m[2] }); continue; }
    const n = parseFr(m[1]);
    if (!n) throw new Tolak('Angka tidak valid atau terlalu panjang.', 'Pakai angka dengan paling banyak 9 digit, mis. 0.5.');
    out.push({ n, s: m[1] });
  }
  return out;
}

function parse(teks) {
  const tk = tokens(normalisasi(teks));
  if (!tk.length) throw new Tolak('Soal masih kosong.', SARAN_RUMUS);
  let i = 0;
  const is = c => i < tk.length && !tk[i].n && tk[i].s === c;
  const awalFaktor = () => i < tk.length && (tk[i].n || is('x') || is('('));
  const salah = () => new Tolak(`Simbol "${tk[i].s}" tidak bisa diletakkan di sini.`, SARAN_RUMUS);

  function expr() {
    let l = term();
    while (is('+') || is('-')) l = { t: tk[i++].s === '+' ? 'add' : 'sub', a: l, b: term() };
    return l;
  }
  function term() {
    let l = unary();
    for (;;) {
      if (is('*') || is('/')) l = { t: tk[i++].s === '*' ? 'mul' : 'div', a: l, b: unary() };
      else if (awalFaktor()) l = { t: 'mul', a: l, b: unary(), imp: true };
      else return l;
    }
  }
  function unary() {
    if (is('-')) { i++; return { t: 'neg', a: unary() }; }
    if (is('+')) { i++; return unary(); }
    return power();
  }
  function power() {
    const a = primary();
    if (!is('^')) return a;
    i++;
    let neg = false;
    while (is('-') || is('+')) neg = tk[i++].s === '-' ? !neg : neg;
    const e = primary();
    return { t: 'pow', a, e: neg ? { t: 'neg', a: e } : e };
  }
  function primary() {
    if (i >= tk.length) throw new Tolak('Rumus belum lengkap.', 'Lengkapi bagian yang masih kosong di akhir.');
    if (tk[i].n) { const t = tk[i++]; return { t: 'num', v: t.n, s: t.s }; }
    if (is('x')) { i++; return { t: 'x' }; }
    if (!is('(')) throw salah();
    i++;
    if (is(')')) throw new Tolak('Ada tanda kurung kosong.', SARAN_RUMUS);
    const a = expr();
    if (!is(')')) throw new Tolak('Tanda kurung belum ditutup.', 'Tambahkan ")" di tempat yang sesuai.');
    i++;
    return { t: 'par', a };
  }

  const ast = expr();
  if (i < tk.length) {
    if (is(')')) throw new Tolak('Ada tanda kurung tutup yang berlebih.', 'Hapus ")" yang tidak berpasangan, atau tambahkan "(" di depannya.');
    throw salah();
  }
  return ast;
}

/* ---------- AST -> LaTeX (tampilan soal sesuai ketikan) ---------- */
const buka = n => (n.t === 'par' ? buka(n.a) : n);
const depan = n => (['pow', 'mul'].includes(n.t) ? depan(n.a) : n.t);
function astTex(n) {
  switch (n.t) {
    case 'num': return n.s;
    case 'x': return 'x';
    case 'par': return R`\left(${astTex(n.a)}\right)`;
    case 'neg': return '-' + astTex(n.a);
    case 'add': return `${astTex(n.a)}+${astTex(n.b)}`;
    case 'sub': return `${astTex(n.a)}-${astTex(n.b)}`;
    case 'mul': return astTex(n.a) + (!n.imp || ['num', 'neg'].includes(depan(n.b)) ? R`\cdot ` : '') + astTex(n.b);
    case 'div': return R`\frac{${astTex(buka(n.a))}}{${astTex(buka(n.b))}}`;
    case 'pow': return `${['num', 'x', 'par'].includes(n.a.t) ? astTex(n.a) : R`\left(${astTex(n.a)}\right)`}^{${astTex(buka(n.e))}}`;
  }
}
