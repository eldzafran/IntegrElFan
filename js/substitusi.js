'use strict';
/* Substitusi: ∫ c·x^j·(a·x^s + b)^n dx dengan j = s − 1, jadi turunan isi kurung mencoret x. */

// Metode Substitusi u untuk bentuk c·x^j·(a·x^s + b)^n yang turunan u-nya nyoret x^j
const Substitusi = {
  nama: 'Substitusi',

  // Berlaku kalau bentuknya hasilkali dan pangkat x di luar tepat s - 1
  berlaku(P) {
    return P.jenis === 'hasilkali' && P.j === P.s - 1;
  },

  // Hitung langkah-langkah substitusi u (termasuk ubah batas kalau integral tentu)
  selesaikan({ c, j, a, b, s, n, lo, hi }) {
    const u = polaTex([{ c: a, p: s }, { c: b, p: 0 }]); // isi kurung yang dimisalkan jadi u
    const turun = a.mul(s); // koefisien hasil turunan a·x^s -> a·s·x^(s-1)
    const kappa = c.div(turun); // konstanta sisa setelah x dicoret: c / (a·s)
    const koef = kappa.div(n + 1); // koefisien akhir setelah pangkat u diintegralkan
    const xj = xpow(j); // teks x^j yang bakal kecoret
    const F = [T(koef, 0, n + 1, a, s, b)]; // hasil akhir dalam variabel x

    const uPow = n === 1 ? 'u' : R`u^{${n}}`;
    const integralU = kali(kappa, R`\int ${uPow}\,du`);
    const duTex = kali(turun, xj);
    const adaBatas = Boolean(lo && hi);

    // Helper warna hijau buat langkah pemisalan u, dan merah dicoret buat x yang habis dibagi
    const biru = t => R`\color{#15803D}{${t}}`;
    const coret = j ? R`\color{#DC2626}{\cancel{${xj}}}` : '';

    // Siapkan langkah awal: misal u, cari du dan dx
    const langkah = [
      {
        judul: 'Misal',
        teks: 'Pilih u = isi kurung berpangkat.',
        rumus: [biru(`u = ${u}`)],
      },
      {
        judul: 'Cari du dan dx',
        rumus: [
          biru(R`du = ${duTex}\,dx`),
          biru(R`dx = \frac{du}{${duTex}}`),
        ],
      },
    ];

    // Susun rumus substitusi dan integrasi versi default (integral tak tentu)
    let subRumus = [
      R`\int ${kali(c, coret + R`\,${uPow}`)}\cdot\frac{du}{${kali(turun, coret)}}`,
      R`= ${integralU}`,
    ];

    let intRumus = [
      R`\int u^{n}\,du = \frac{u^{n+1}}{n+1} + C`,
      R`${integralU} = ${kali(kappa, R`\frac{u^{${n}+1}}{${n}+1}`, R`\cdot `)} + C = ${jumlahTex([T(koef, n + 1)], null, 'u')} + C`,
    ];

    // Kalau ada batas lo & hi, sekalian hitung batas baru untuk u dan evaluasi nilainya
    if (adaBatas) {
      // Fungsi pemetaan nilai x -> u = a·x^s + b
      const uNilai = x => a.mul(x.pow(s)).add(b);
      const uLo = uNilai(lo);
      const uHi = uNilai(hi);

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

      // Pakai batas baru di langkah substitusi
      subRumus = [
        R`\int_{${fTex(lo)}}^{${fTex(hi)}} ${kali(c, coret + R`\,${uPow}`)}\cdot\frac{du}{${kali(turun, coret)}}`,
        R`= ${kali(kappa, R`\int_{${fTex(uLo)}}^{${fTex(uHi)}} ${uPow}\,du`)}`,
      ];

      // Tambahkan evaluasi batas u di langkah integrasi
      const Fu = [T(koef, n + 1)];
      const FuHi = nilaiJumlah(Fu, uHi);
      const FuLo = nilaiJumlah(Fu, uLo);
      const nilaiU = FuHi.sub(FuLo);

      intRumus.push(
        R`\left[${jumlahTex(Fu, null, 'u')}\right]_{${fTex(uLo)}}^{${fTex(uHi)}} = ${jumlahTex(Fu, uHi, 'u')} - ${tutup(jumlahTex(Fu, uLo, 'u'))} = ${fTex(FuHi)} - ${par(FuLo)} = ${fTex(nilaiU)}`
      );
    }

    // Gabungkan sisa langkah: substitusi, integralkan u, dan kembalikan ke x
    langkah.push(
      {
        judul: 'Substitusi',
        teks: j ? 'Faktor x yang sama di atas dan di bawah dicoret.' : '',
        rumus: subRumus,
      },
      {
        judul: 'Integralkan terhadap u',
        rumus: intRumus,
      },
      {
        judul: 'Kembalikan ke x',
        teks: 'u kembali ke bentuk awalnya.',
        rumus: [R`F(x) = ${jumlahTex(F)} + C`],
      }
    );

    return { F, langkah };
  },
};
