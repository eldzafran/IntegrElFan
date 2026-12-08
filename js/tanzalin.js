'use strict';
/* Tanzalin (integrasi tabular): ∫ c·x^j·(ax+b)^n dx. Turunkan u sampai 0, integralkan dv berulang,
   kalikan silang baris ke-i (turunan) dengan baris ke-(i+1) (integral), tanda selang-seling. */

const Tanzalin = {
  nama: 'Tanzalin',
  berlaku: P => P.s === 1 && P.j >= 1,
  selesaikan({ c, j, a, b, n }) {
    const V = integralBerulang(a, b, n, j + 1);
    const U = [];
    for (let i = 0, d = c; i <= j; d = d.mul(j - i), i++) U.push(T(d, j - i));
    const tanda = i => (i % 2 ? '-' : '+');
    const hasilKali = U.map((u, i) => ({ ...u, c: u.c.mul(V[i + 1].c).mul(i % 2 ? -1 : 1), m: n + i + 1, a, s: 1, b }));
    const F = hasilKali;
    const baris = V.map((v, i) => [tanda(i), i <= j ? jumlahTex([U[i]]) : '0', jumlahTex([v])]);
    const dv = R`\left(${polaTex([{ c: a, p: 1 }, { c: b, p: 0 }])}\right)^{${n}}`;
    return {
      F,
      langkah: [
        { judul: 'Ingat rumus dasar', teks: 'Kolom integral dibuat dengan rumus ini, berulang-ulang.', rumus: [R`\int (ax+b)^{n}\,dx = \frac{1}{a(n+1)}(ax+b)^{n+1} + C`] },
        {
          judul: 'Susun tabel',
          teks: 'Turunkan u ke bawah sampai 0, integralkan dv ke bawah sebanyak baris, beri tanda selang-seling.' + (j >= 2 ? ` Parsial biasa perlu diulang ${j} kali; tabel ini merangkumnya sekaligus.` : ''),
          rumus: [`u = ${jumlahTex([U[0]])}`, R`dv = ${dv}\,dx`],
          tabel: { kepala: ['Tanda', 'Turunkan u ↓', 'Integralkan dv ↓'], baris, pasang: true },
        },
        {
          judul: 'Kalikan silang', teks: 'Panah ↘: turunan baris ke-i dikali integral baris ke-(i+1). Warna sama = satu pasangan.',
          rumus: hasilKali.map((t, i) => cat(i, R`(${tanda(i)})\;${tutup(jumlahTex([U[i]]))}\cdot ${tutup(jumlahTex([V[i + 1]]))} = ${jumlahTex([t])}`)),
        },
        { judul: 'Jumlahkan', rumus: [R`F(x) = ${jumlahTex(F)} + C`] },
      ],
    };
  },
};
