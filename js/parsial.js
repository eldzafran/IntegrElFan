'use strict';
/* Parsial: ∫ c·x·(ax+b)^n dx. Turunan isi kurung tidak mencoret x, jadi u = c·x dan dv = (ax+b)^n dx. */

// Metode Integral Parsial untuk bentuk c·x·(ax+b)^n (pangkat x di luar = 1)
const Parsial = {
  nama: 'Parsial',

  // Berlaku kalau bentuk dalam kurung linear (s = 1) dan pangkat x di luar = 1 (j = 1)
  berlaku(P) {
    return P.s === 1 && P.j === 1;
  },

  // Terapkan rumus ∫ u dv = uv − ∫ v du dan susun langkah-langkahnya
  selesaikan({ c, a, b, n }) {
    // Butuh 1x dan 2x antiturunan dari (ax+b)^n
    const hasilIntegral = integralBerulang(a, b, n, 2);
    const v1 = hasilIntegral[1];
    const v2 = hasilIntegral[2];

    // Suku u·v = (c·x)·v1, dan suku ∫ v du = c·v2
    const uv = { ...v1, c: c.mul(v1.c), k: 1 };
    const sisa = { ...v2, c: c.mul(v2.c) };
    const F = [uv, { ...sisa, c: sisa.c.neg() }]; // F(x) = uv - ∫ v du

    const isiKurung = polaTex([{ c: a, p: 1 }, { c: b, p: 0 }]);
    const pangkat = n === 1 ? '' : `^{${n}}`;
    const dalam = R`\left(${isiKurung}\right)` + pangkat;
    const V1 = jumlahTex([v1]);

    return {
      F: F,
      langkah: [
        {
          judul: 'Misal',
          teks: 'Turunan isi kurung tidak mencoret x, jadi pakai parsial. Pilih u dan dv ("mis:" artinya misal).',
          rumus: [
            R`\text{mis: }\; u = ${kali(c, 'x')}`,
            R`dv = ${dalam}\,dx`,
          ],
        },
        {
          judul: 'Cari du dan v',
          rumus: [
            `du = ${kali(c, R`\,dx`)}`,
            R`v = \int ${dalam}\,dx = ${V1}`,
          ],
        },
        {
          judul: 'Hitung uv',
          rumus: [
            R`\int u\,dv = uv - \int v\,du`,
            R`uv = ${tutup(kali(c, 'x'))}\cdot\left(${V1}\right) = ${jumlahTex([uv])}`,
          ],
        },
        {
          judul: 'Hitung ∫ v du',
          rumus: [
            R`\int v\,du = \int ${kali(c, R`\left(${V1}\right)`, R`\cdot `)}\,dx = ${jumlahTex([sisa])}`,
          ],
        },
        {
          judul: 'Kurangkan',
          rumus: [R`F(x) = uv - \int v\,du = ${jumlahTex(F)} + C`],
        },
      ],
    };
  },
};
