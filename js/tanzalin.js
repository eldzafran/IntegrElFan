'use strict';
/* Tanzalin (integrasi tabular): ∫ c·x^j·(ax+b)^n dx. Turunkan u sampai 0, integralkan dv berulang,
   kalikan silang baris ke-i (turunan) dengan baris ke-(i+1) (integral), tanda selang-seling. */

// Metode Tanzalin (tabel parsial berulang) untuk bentuk c·x^j·(ax+b)^n
const Tanzalin = {
  nama: 'Tanzalin',

  // Berlaku kalau isi kurung linear (s = 1) dan pangkat x di luar minimal 1 (j >= 1)
  berlaku(P) {
    return P.s === 1 && P.j >= 1;
  },

  // Susun tabel turunan u & integral dv, lalu kalikan silang buat dapetin F(x)
  selesaikan({ c, j, a, b, n }) {
    const V = integralBerulang(a, b, n, j + 1); // kolom integral dv sebanyak j+1 langkah ke bawah
    const U = []; // kolom turunan u dari c·x^j turun terus sampai konstanta (sebelum 0)

    let koefTurunan = c;
    for (let i = 0; i <= j; i++) {
      const pangkat = j - i;
      U.push(T(koefTurunan, pangkat));
      koefTurunan = koefTurunan.mul(pangkat);
    }

    // Tanda baris selang-seling: baris genap '+', baris ganjil '-'
    function tanda(i) {
      return i % 2 === 0 ? '+' : '-';
    }

    // Kalikan silang U[i] dengan V[i+1] beserta tanda baris ke-i
    const hasilKali = U.map((u, i) => {
      const pengaliTanda = i % 2 === 0 ? 1 : -1;
      return {
        ...u,
        c: u.c.mul(V[i + 1].c).mul(pengaliTanda),
        m: n + i + 1,
        a: a,
        s: 1,
        b: b,
      };
    });

    const F = hasilKali; // jumlah seluruh hasil kali silang adalah hasil integralnya

    // Siapkan isi baris tabel untuk dirender di UI (baris terakhir kolom u bernilai '0')
    const baris = V.map((v, i) => [
      tanda(i),
      i <= j ? jumlahTex([U[i]]) : '0',
      jumlahTex([v]),
    ]);

    const dv = R`\left(${polaTex([{ c: a, p: 1 }, { c: b, p: 0 }])}\right)^{${n}}`;
    const catatanUlang = j >= 2
      ? ` Parsial biasa perlu diulang ${j} kali; tabel ini merangkumnya sekaligus.`
      : '';

    const rumusSilang = hasilKali.map((t, i) => {
      const teksU = tutup(jumlahTex([U[i]]));
      const teksV = tutup(jumlahTex([V[i + 1]]));
      return cat(i, R`(${tanda(i)})\;${teksU}\cdot ${teksV} = ${jumlahTex([t])}`);
    });

    return {
      F: F,
      langkah: [
        {
          judul: 'Ingat rumus dasar',
          teks: 'Kolom integral dibuat dengan rumus ini, berulang-ulang.',
          rumus: [R`\int (ax+b)^{n}\,dx = \frac{1}{a(n+1)}(ax+b)^{n+1} + C`],
        },
        {
          judul: 'Susun tabel',
          teks: 'Turunkan u ke bawah sampai 0, integralkan dv ke bawah sebanyak baris, beri tanda selang-seling.' + catatanUlang,
          rumus: [`u = ${jumlahTex([U[0]])}`, R`dv = ${dv}\,dx`],
          tabel: {
            kepala: ['Tanda', 'Turunkan u ↓', 'Integralkan dv ↓'],
            baris: baris,
            pasang: true,
          },
        },
        {
          judul: 'Kalikan silang',
          teks: 'Panah ↘: turunan baris ke-i dikali integral baris ke-(i+1). Warna sama = satu pasangan.',
          rumus: rumusSilang,
        },
        {
          judul: 'Jumlahkan',
          rumus: [R`F(x) = ${jumlahTex(F)} + C`],
        },
      ],
    };
  },
};
