'use strict';
/* Rumus dasar: polinom (aturan pangkat + sifat linear) dan komposit linear (ax+b)^n. */

const Dasar = {
  nama: 'Rumus dasar',
  berlaku: P => P.jenis === 'polinom' || (P.s === 1 && P.j === 0) || !!P.polinom,
  selesaikan: P => (P.jenis === 'polinom' ? dasarPolinom(P) : P.polinom ? dasarPolinom({ ...P, f: P.polinom }) : dasarLinear(P)),
};

function dasarPolinom(P) {
  const bersih = s => s.replace(/\s|\\left|\\right/g, '');
  const normal = jumlahTex(P.f), langkah = [];
  const F = P.f.map(t => T(t.c.div(t.k + 1), t.k + 1));
  const suk = t => ({ ...t, c: t.c.abs() });
  const awal = t => t.c.isInt() ? R`\frac{${fTex(t.c)}}{${t.k}+1}x^{${t.k}+1}` : kali(t.c, R`\frac{1}{${t.k}+1}x^{${t.k}+1}`, R`\cdot `);
  const tengah = t => t.c.isInt() ? R`\frac{${fTex(t.c)}}{${t.k + 1}}x^{${t.k + 1}}` : kali(t.c, R`\frac{1}{${t.k + 1}}x^{${t.k + 1}}`, R`\cdot `);

  langkah.push({ judul: 'Ingat rumus dasar', rumus: [R`\int x^{n}\,dx = \frac{1}{n+1}x^{n+1} + C`, R`\int k\,dx = kx + C`] });
  if (bersih(P.tex) !== bersih(normal))
    langkah.push({ judul: 'Sederhanakan', teks: 'Jabarkan dan gabungkan suku sejenis.', rumus: [`${P.tex} = ${normal}`] });
  if (P.f.length > 1) {
    const tanda = t => t.c.sign() < 0;
    langkah.push({
      judul: 'Pecah per suku', teks: 'Integral jumlah sama dengan jumlah integral tiap suku. Warna yang sama = suku yang sama.',
      rumus: [R`\int \left(${gabungTanda(P.f.map((t, i) => ({ neg: tanda(t), isi: cat(i, sukuTex(suk(t))) })))}\right)dx = `
        + gabungTanda(P.f.map((t, i) => ({ neg: tanda(t), isi: cat(i, R`\int ${sukuTex(suk(t))}\,dx`) })))],
    });
  }
  langkah.push({
    judul: 'Aturan pangkat', teks: 'Pangkat naik 1, lalu koefisien dibagi pangkat yang baru.',
    rumus: P.f.map((t, i) => cat(i, `${R`\int ${jumlahTex([t])}\,dx`} = ${t.k === 0 ? jumlahTex([F[i]]) : awal(t)}`)),
  });
  const hitung = P.f.map((t, i) => t.k > 0 && cat(i, `${awal(t)} = ${tengah(t)} = ${jumlahTex([F[i]])}`)).filter(Boolean);
  if (hitung.length) langkah.push({ judul: 'Hitung koefisien', teks: 'Bagi koefisien dengan pangkat baru.', rumus: hitung });
  return { langkah, F };
}

function dasarLinear({ tex, c, a, b, n }) {
  const V = integralBerulang(a, b, n, 1)[1];
  const F = [{ ...V, c: c.mul(V.c) }];
  const dalam = polaTex([{ c: a, p: 1 }, { c: b, p: 0 }]);
  const hasil = R`\frac{1}{${par(a)}(${n}+1)}\left(${dalam}\right)^{${n}+1}`;
  return {
    F,
    langkah: [
      { judul: 'Rumus komposit linear', teks: 'Pangkat naik 1, lalu dibagi a(n+1).', rumus: [R`\int (ax+b)^{n}\,dx = \frac{1}{a(n+1)}(ax+b)^{n+1} + C`] },
      { judul: 'Masukkan nilai', teks: `a = ${fStr(a)}, b = ${fStr(b)}, n = ${n}.`, rumus: [R`\int ${tex}\,dx = ${kali(c, hasil, R`\cdot `)} = ${jumlahTex(F)}`] },
    ],
  };
}
