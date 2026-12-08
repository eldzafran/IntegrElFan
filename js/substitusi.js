'use strict';
/* Substitusi: ∫ c·x^j·(a·x^s + b)^n dx dengan j = s − 1, jadi turunan isi kurung mencoret x. */

const Substitusi = {
  nama: 'Substitusi',
  berlaku: P => P.jenis === 'hasilkali' && P.j === P.s - 1,
  selesaikan({ c, j, a, b, s, n }) {
    const u = polaTex([{ c: a, p: s }, { c: b, p: 0 }]);
    const turun = a.mul(s), kappa = c.div(turun), koef = kappa.div(n + 1), xj = xpow(j);
    const F = [T(koef, 0, n + 1, a, s, b)];
    const integralU = kali(kappa, R`\int u^{${n}}\,du`);
    const biru = s => R`\color{#2563EB}{${s}}`;
    const coret = j ? R`\color{#DC2626}{\cancel{${xj}}}` : '';
    const duTex = kali(turun, xj);
    return {
      F,
      langkah: [
        { judul: 'Misal', teks: 'Pilih u = isi kurung berpangkat.', rumus: [biru(`u = ${u}`)] },
        { judul: 'Cari du dan dx', rumus: [biru(R`du = ${duTex}\,dx`), biru(R`dx = \frac{du}{${duTex}}`)] },
        {
          judul: 'Substitusi', teks: j ? 'Faktor x yang sama di atas dan di bawah dicoret.' : '',
          rumus: [R`\int ${kali(c, coret + R`\,u^{${n}}`)}\cdot\frac{du}{${kali(turun, coret)}}`, R`= ${integralU}`],
        },
        {
          judul: 'Integralkan terhadap u',
          rumus: [R`\int u^{n}\,du = \frac{u^{n+1}}{n+1} + C`,
            R`${integralU} = ${kali(kappa, R`\frac{u^{${n}+1}}{${n}+1}`, R`\cdot `)} + C = ${jumlahTex([T(koef, n + 1)], null, 'u')} + C`],
        },
        { judul: 'Kembalikan ke x', teks: 'u kembali ke bentuk awalnya.', rumus: [R`F(x) = ${jumlahTex(F)} + C`] },
      ],
    };
  },
};
