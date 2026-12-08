'use strict';
/* Substitusi: ∫ c·x^j·(a·x^s + b)^n dx dengan j = s − 1, jadi turunan isi kurung mencoret x. */

const Substitusi = {
  nama: 'Substitusi',
  berlaku: P => P.jenis === 'hasilkali' && P.j === P.s - 1,
  selesaikan({ c, j, a, b, s, n, lo, hi }) {
    const u = polaTex([{ c: a, p: s }, { c: b, p: 0 }]);
    const turun = a.mul(s), kappa = c.div(turun), koef = kappa.div(n + 1), xj = xpow(j);
    const F = [T(koef, 0, n + 1, a, s, b)];
    const uPow = n === 1 ? 'u' : R`u^{${n}}`;
    const integralU = kali(kappa, R`\int ${uPow}\,du`);
    const biru = t => R`\color{#15803D}{${t}}`;
    const coret = j ? R`\color{#DC2626}{\cancel{${xj}}}` : '';
    const duTex = kali(turun, xj);
    const adaBatas = !!(lo && hi);

    const langkah = [
      { judul: 'Misal', teks: 'Pilih u = isi kurung berpangkat.', rumus: [biru(`u = ${u}`)] },
      { judul: 'Cari du dan dx', rumus: [biru(R`du = ${duTex}\,dx`), biru(R`dx = \frac{du}{${duTex}}`)] },
    ];

    let subRumus = [R`\int ${kali(c, coret + R`\,${uPow}`)}\cdot\frac{du}{${kali(turun, coret)}}`, R`= ${integralU}`];
    let intRumus = [
      R`\int u^{n}\,du = \frac{u^{n+1}}{n+1} + C`,
      R`${integralU} = ${kali(kappa, R`\frac{u^{${n}+1}}{${n}+1}`, R`\cdot `)} + C = ${jumlahTex([T(koef, n + 1)], null, 'u')} + C`,
    ];

    if (adaBatas) {
      const uNilai = x => a.mul(x.pow(s)).add(b);
      const uLo = uNilai(lo), uHi = uNilai(hi);
      const subsLo = polaTex([{ c: a, p: s }, { c: b, p: 0 }], lo);
      const subsHi = polaTex([{ c: a, p: s }, { c: b, p: 0 }], hi);
      langkah.push({
        judul: 'Ubah batas',
        teks: 'Substitusi batas x ke u agar integral tentu memakai batas dalam u.',
        rumus: [
          biru(R`x = ${fTex(lo)} \;\Rightarrow\; u = ${subsLo} = ${fTex(uLo)}`),
          biru(R`x = ${fTex(hi)} \;\Rightarrow\; u = ${subsHi} = ${fTex(uHi)}`),
        ],
      });
      subRumus = [
        R`\int_{${fTex(lo)}}^{${fTex(hi)}} ${kali(c, coret + R`\,${uPow}`)}\cdot\frac{du}{${kali(turun, coret)}}`,
        R`= ${kali(kappa, R`\int_{${fTex(uLo)}}^{${fTex(uHi)}} ${uPow}\,du`)}`,
      ];
      const Fu = [T(koef, n + 1)];
      const FuHi = nilaiJumlah(Fu, uHi), FuLo = nilaiJumlah(Fu, uLo), nilaiU = FuHi.sub(FuLo);
      intRumus.push(
        R`\left[${jumlahTex(Fu, null, 'u')}\right]_{${fTex(uLo)}}^{${fTex(uHi)}} = ${jumlahTex(Fu, uHi, 'u')} - ${tutup(jumlahTex(Fu, uLo, 'u'))} = ${fTex(FuHi)} - ${par(FuLo)} = ${fTex(nilaiU)}`
      );
    }

    langkah.push(
      { judul: 'Substitusi', teks: j ? 'Faktor x yang sama di atas dan di bawah dicoret.' : '', rumus: subRumus },
      { judul: 'Integralkan terhadap u', rumus: intRumus },
      { judul: 'Kembalikan ke x', teks: 'u kembali ke bentuk awalnya.', rumus: [R`F(x) = ${jumlahTex(F)} + C`] },
    );
    return { F, langkah };
  },
};
