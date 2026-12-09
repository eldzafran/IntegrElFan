'use strict';
/* Rumus dasar: polinom (aturan pangkat + sifat linear) dan komposit linear (ax+b)^n. */

// Metode Rumus Dasar untuk polinomial biasa atau bentuk linear (ax+b)^n tanpa x di luar
const Dasar = {
  nama: 'Rumus dasar',

  // Cek apakah soal bisa diselesaikan pakai rumus dasar langsung
  berlaku(P) {
    return P.jenis === 'polinom' || (P.s === 1 && P.j === 0) || Boolean(P.polinom);
  },

  // Pilih jalur pengerjaan: polinomial biasa atau komposit linear (ax+b)^n
  selesaikan(P) {
    if (P.jenis === 'polinom') {
      return dasarPolinom(P);
    }
    if (P.polinom) {
      return dasarPolinom({ ...P, f: P.polinom });
    }
    return dasarLinear(P);
  },
};

// Selesaikan integral polinomial suku per suku dan susun langkah-langkahnya
function dasarPolinom(P) {
  const normal = jumlahTex(P.f);
  const langkah = [];

  // Hitung antiturunan tiap suku: koefisien dibagi (k + 1), pangkat naik jadi (k + 1)
  const F = P.f.map(t => T(t.c.div(t.k + 1), t.k + 1));

  // Bersihkan spasi & perintah \left/\right biar teks asli dan bentuk rapi gampang dibandingin
  function bersih(s) {
    return s.replace(/\s|\\left|\\right/g, '');
  }

  // Ambil versi suku dengan koefisien positif buat ditampilkan setelah tanda + atau -
  function suk(t) {
    return { ...t, c: t.c.abs() };
  }

  // Format langkah awal aturan pangkat (masih tulis "k+1" sebelum dijumlahkan)
  function awal(t) {
    if (t.c.isInt()) {
      return R`\frac{${fTex(t.c)}}{${t.k}+1}x^{${t.k}+1}`;
    }
    return kali(t.c, R`\frac{1}{${t.k}+1}x^{${t.k}+1}`, R`\cdot `);
  }

  // Format langkah tengah setelah pangkat (k+1) dijumlahkan tapi koefisien belum disederhanakan
  function tengah(t) {
    if (t.c.isInt()) {
      return R`\frac{${fTex(t.c)}}{${t.k + 1}}x^{${t.k + 1}}`;
    }
    return kali(t.c, R`\frac{1}{${t.k + 1}}x^{${t.k + 1}}`, R`\cdot `);
  }

  // Langkah 1: ingatkan rumus dasar pangkat dan konstanta
  langkah.push({
    judul: 'Ingat rumus dasar',
    rumus: [
      R`\int x^{n}\,dx = \frac{1}{n+1}x^{n+1} + C`,
      R`\int k\,dx = kx + C`,
    ],
  });

  // Kalau tampilan ketikan beda sama bentuk rapi, tampilkan langkah penyederhanaan dulu
  if (bersih(P.tex) !== bersih(normal)) {
    langkah.push({
      judul: 'Sederhanakan',
      teks: 'Jabarkan dan gabungkan suku sejenis.',
      rumus: [`${P.tex} = ${normal}`],
    });
  }

  // Kalau sukunya lebih dari 1, tunjukkan cara mecah integral tiap suku dengan warna sama
  if (P.f.length > 1) {
    const kiriList = P.f.map((t, i) => ({
      neg: t.c.sign() < 0,
      isi: cat(i, sukuTex(suk(t))),
    }));

    const kananList = P.f.map((t, i) => ({
      neg: t.c.sign() < 0,
      isi: cat(i, R`\int ${sukuTex(suk(t))}\,dx`),
    }));

    langkah.push({
      judul: 'Pecah per suku',
      teks: 'Integral jumlah sama dengan jumlah integral tiap suku. Warna yang sama = suku yang sama.',
      rumus: [R`\int \left(${gabungTanda(kiriList)}\right)dx = ` + gabungTanda(kananList)],
    });
  }

  // Langkah penerapan aturan pangkat ke masing-masing suku
  const rumusPangkat = P.f.map((t, i) => {
    const kanan = t.k === 0 ? jumlahTex([F[i]]) : awal(t);
    return cat(i, `${R`\int ${jumlahTex([t])}\,dx`} = ${kanan}`);
  });

  langkah.push({
    judul: 'Aturan pangkat',
    teks: 'Pangkat naik 1, lalu koefisien dibagi pangkat yang baru.',
    rumus: rumusPangkat,
  });

  // Langkah penyederhanaan koefisien buat suku yang punya x (k > 0)
  const hitung = [];
  for (let i = 0; i < P.f.length; i++) {
    const t = P.f[i];
    if (t.k > 0) {
      hitung.push(cat(i, `${awal(t)} = ${tengah(t)} = ${jumlahTex([F[i]])}`));
    }
  }

  if (hitung.length > 0) {
    langkah.push({
      judul: 'Hitung koefisien',
      teks: 'Bagi koefisien dengan pangkat baru.',
      rumus: hitung,
    });
  }

  return { langkah, F };
}

// Selesaikan integral bentuk komposit linear c·(ax+b)^n pakai rumus cepat
function dasarLinear({ tex, c, a, b, n }) {
  const V = integralBerulang(a, b, n, 1)[1]; // ambil 1x antiturunan dari (ax+b)^n
  const F = [{ ...V, c: c.mul(V.c) }]; // kalikan dengan koefisien c di depan soal
  const dalam = polaTex([{ c: a, p: 1 }, { c: b, p: 0 }]); // teks isi kurung (ax+b)
  const hasil = R`\frac{1}{${par(a)}(${n}+1)}\left(${dalam}\right)^{${n}+1}`;

  return {
    F: F,
    langkah: [
      {
        judul: 'Rumus komposit linear',
        teks: 'Pangkat naik 1, lalu dibagi a(n+1).',
        rumus: [R`\int (ax+b)^{n}\,dx = \frac{1}{a(n+1)}(ax+b)^{n+1} + C`],
      },
      {
        judul: 'Masukkan nilai',
        teks: `a = ${fStr(a)}, b = ${fStr(b)}, n = ${n}.`,
        rumus: [R`\int ${tex}\,dx = ${kali(c, hasil, R`\cdot `)} = ${jumlahTex(F)}`],
      },
    ],
  };
}
