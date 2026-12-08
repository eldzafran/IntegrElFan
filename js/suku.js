'use strict';
/* Suku c·x^k·(a·x^s + b)^m. m = 0 berarti tanpa kurung. Dipakai semua metode. */

const T = (c, k = 0, m = 0, a = ZERO, s = 1, b = ZERO) => ({ c: Fr.of(c), k, m, a: Fr.of(a), s, b: Fr.of(b) });

function nilaiSuku(t, x) {
  let v = t.c;
  if (t.k) v = v.mul(x.pow(t.k));
  if (t.m) v = v.mul(t.a.mul(x.pow(t.s)).add(t.b).pow(t.m));
  return v;
}
const nilaiJumlah = (terms, x) => terms.reduce((jml, t) => jml.add(nilaiSuku(t, x)), ZERO);

/* Turunan memakai aturan perkalian dan aturan rantai (dipakai untuk verifikasi). */
const turunan = terms => terms.flatMap(t => [
  t.k !== 0 && { ...t, c: t.c.mul(t.k), k: t.k - 1 },
  t.m !== 0 && { ...t, c: t.c.mul(t.m).mul(t.a).mul(t.s), k: t.k + t.s - 1, m: t.m - 1 },
].filter(Boolean));

/* Gabungkan suku-suku sejenis dengan (k, m, a, s, b) yang sama. */
function gabungSuku(terms) {
  const map = new Map();
  for (const t of terms) {
    if (t.c.isZero()) continue;
    const key = t.m === 0 ? `${t.k}|0` : `${t.k}|${t.m}|${t.a.n}/${t.a.d}|${t.s}|${t.b.n}/${t.b.d}`;
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, c: prev.c.add(t.c) } : { ...t });
  }
  return [...map.values()].filter(t => !t.c.isZero());
}

/* Antiturunan berulang dari (ax+b)^n: V[0] = (ax+b)^n, V[i] = antiturunan dari V[i-1]. */
function integralBerulang(a, b, n, jumlah) {
  const V = [T(1, 0, n, a, 1, b)];
  for (let i = 1; i <= jumlah; i++) V.push(T(V[i - 1].c.div(a.mul(n + i)), 0, n + i, a, 1, b));
  return V;
}
