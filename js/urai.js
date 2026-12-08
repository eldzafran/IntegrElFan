'use strict';
/* Mengurai pohon soal menjadi salah satu bentuk:
   - polinom   : jumlah suku c·x^p (p >= 0)                        -> P.f
   - hasilkali : c·x^j·(a·x^s + b)^n dengan j >= 0, n bulat        -> P.c, P.j, P.a, P.b, P.s, P.n
   Selain itu, P.tex = soal sesuai ketikan dan P.f = integran sebagai daftar suku. */

const MAXN = 20, MAXDEG = 60;
const SARAN_BENTUK = 'Gunakan polinomial, c·x^j(ax+b)^n, atau x^(s−1)(ax^s+b)^n.';
const belum = () => new Tolak('Bentuk soal ini belum didukung.', SARAN_BENTUK);
const nol = () => new Tolak('Ada pembagian dengan 0.', 'Ubah penyebut agar tidak bernilai 0.');
const terlaluBesar = () => new Tolak(`Pangkat terlalu besar. Batasnya dari −${MAXN} sampai ${MAXN}.`, `Pakai pangkat bulat antara −${MAXN} dan ${MAXN}.`);

/* ---------- Polinom sebagai larik koefisien: indeks = pangkat ---------- */
const pRapi = p => { while (p.length && p[p.length - 1].isZero()) p.pop(); return p; };
const pTambah = (A, B, tanda = 1) =>
  pRapi(Array.from({ length: Math.max(A.length, B.length) }, (_, i) => (A[i] || ZERO).add((B[i] || ZERO).mul(tanda))));
function pKali(A, B) {
  if (!A.length || !B.length) return [];
  if (A.length + B.length - 1 > MAXDEG + 1) throw new Tolak('Polinom hasil penjabaran terlalu tinggi.', 'Kecilkan pangkatnya.');
  const o = Array(A.length + B.length - 1).fill(ZERO);
  A.forEach((a, i) => B.forEach((b, j) => { o[i + j] = o[i + j].add(a.mul(b)); }));
  return pRapi(o);
}

/* Pangkat berupa bilangan bulat. */
function intExp(n) {
  const p = poli(n);
  if (p.length > 1) throw new Tolak('Pangkat harus berupa bilangan, bukan x.', 'Gunakan pangkat bulat, mis. (2x+1)^3.');
  const c = p[0] || ZERO;
  if (!c.isInt()) throw new Tolak('Versi ini hanya mendukung pangkat bilangan bulat.', 'Isi pangkat dengan bilangan bulat, mis. 3.');
  if (babs(c.n) > BigInt(MAXN)) throw terlaluBesar();
  return Number(c.n);
}

/* Pohon -> polinom (pangkat negatif hanya boleh pada bilangan tetap). */
function poli(n) {
  switch (n.t) {
    case 'num': return pRapi([n.v]);
    case 'x': return [ZERO, ONE];
    case 'par': return poli(n.a);
    case 'neg': return pTambah([], poli(n.a), -1);
    case 'add': return pTambah(poli(n.a), poli(n.b));
    case 'sub': return pTambah(poli(n.a), poli(n.b), -1);
    case 'mul': return pKali(poli(n.a), poli(n.b));
    case 'div': {
      const B = poli(n.b);
      if (!B.length) throw nol();
      if (B.length > 1) throw belum();
      return pKali(poli(n.a), [ONE.div(B[0])]);
    }
    case 'pow': {
      const e = intExp(n.e), B = poli(n.a);
      if (e < 0) {
        if (!B.length) throw nol();
        if (B.length > 1) throw belum();
        return [B[0].pow(e)];
      }
      let r = [ONE];
      for (let i = 0; i < e; i++) r = pKali(r, B);
      return r;
    }
  }
}

/* Pecah perkalian: konstanta out.c, pangkat x out.j, dan faktor berbentuk jumlah (node, pangkat). */
function pecah(n, e, out) {
  if (Math.abs(e) > MAXN) throw terlaluBesar();
  switch (n.t) {
    case 'par': return pecah(n.a, e, out);
    case 'num': out.c = out.c.mul(n.v.pow(e)); return;
    case 'x': out.j += e; return;
    case 'neg': out.c = out.c.mul(e % 2 ? -1 : 1); return pecah(n.a, e, out);
    case 'mul': pecah(n.a, e, out); return pecah(n.b, e, out);
    case 'div': pecah(n.a, e, out); return pecah(n.b, -e, out);
    case 'pow': return pecah(n.a, e * intExp(n.e), out);
    default: out.faktor.push({ node: n, e });
  }
}

function urai(ast) {
  const out = { c: ONE, j: 0, faktor: [] }, hidup = [];
  pecah(ast, 1, out);
  for (const { node, e } of out.faktor) {
    const L = poli(node);
    if (L.length > 1) { if (e !== 0) hidup.push({ L, e }); } else out.c = out.c.mul((L[0] || ZERO).pow(e));
  }
  const { c, j } = out, tex = astTex(ast);
  if (c.isZero()) throw new Tolak('Integran bernilai 0, jadi tidak ada yang diintegralkan.', 'Ubah soal agar tidak bernilai 0.');
  if (Math.abs(j) > MAXN) throw terlaluBesar();

  const kePolinom = () => {
    let K = [...Array(j).fill(ZERO), c];
    for (const { L, e } of hidup) for (let i = 0; i < e; i++) K = pKali(K, L);
    return K.map((k, p) => T(k, p)).filter(t => !t.c.isZero()).reverse();
  };

  if (hidup.length === 1) {
    const { L, e } = hidup[0], s = L.length - 1;
    const bentukAxsB = L.slice(1, -1).every(k => k.isZero());   // hanya suku x^s dan konstanta
    if ((e >= 2 || e < 0 || (e === 1 && j >= 1)) && bentukAxsB && (s === 1 ? j >= 0 : j === s - 1)) {
      const P = { jenis: 'hasilkali', tex, c, j, s, a: L[s], b: L[0], n: e, f: [T(c, j, e, L[s], s, L[0])] };
      if (e === 1) P.polinom = kePolinom();
      return P;
    }
  }
  if (j < 0 || hidup.some(h => h.e < 0)) throw belum();
  return { jenis: 'polinom', tex, f: kePolinom() };
}
