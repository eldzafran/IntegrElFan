'use strict';
/* Parsial: ∫ c·x·(ax+b)^n dx. Turunan isi kurung tidak mencoret x, jadi u = c·x dan dv = (ax+b)^n dx. */

const Parsial = {
  nama: 'Parsial',
  berlaku: P => P.s === 1 && P.j === 1,
  selesaikan({ c, a, b, n }) {
    const [, v1, v2] = integralBerulang(a, b, n, 2);
    const uv = { ...v1, c: c.mul(v1.c), k: 1 };            // u·v
    const sisa = { ...v2, c: c.mul(v2.c) };                 // ∫ v du
    const F = [uv, { ...sisa, c: sisa.c.neg() }];
    const dalam = R`\left(${polaTex([{ c: a, p: 1 }, { c: b, p: 0 }])}\right)` + (n === 1 ? '' : `^{${n}}`);
    const V1 = jumlahTex([v1]);
    return {
      F,
      langkah: [
        { judul: 'Misal', teks: 'Turunan isi kurung tidak mencoret x, jadi pakai parsial. Pilih u dan dv ("mis:" artinya misal).', rumus: [R`\text{mis: }\; u = ${kali(c, 'x')}`, R`dv = ${dalam}\,dx`] },
        { judul: 'Cari du dan v', rumus: [`du = ${kali(c, R`\,dx`)}`, R`v = \int ${dalam}\,dx = ${V1}`] },
        { judul: 'Hitung uv', rumus: [R`\int u\,dv = uv - \int v\,du`, R`uv = ${tutup(kali(c, 'x'))}\cdot\left(${V1}\right) = ${jumlahTex([uv])}`] },
        { judul: 'Hitung ∫ v du', rumus: [R`\int v\,du = \int ${kali(c, R`\left(${V1}\right)`, R`\cdot `)}\,dx = ${jumlahTex([sisa])}`] },
        { judul: 'Kurangkan', rumus: [R`F(x) = uv - \int v\,du = ${jumlahTex(F)} + C`] },
      ],
    };
  },
};
