'use strict';
/* Penghubung: soal -> semua cara yang berlaku -> langkah, hasil, integral tentu, verifikasi. */

const METODE = [Dasar, Substitusi, Parsial, Tanzalin];
const SARAN_ANGKA = 'Isi dengan bilangan bulat atau pecahan, mis. 2 atau 1/2.';

// Validasi dan ubah input batas bawah/atas jadi pecahan Fr (atau null kalau dua-duanya kosong)
function batas(teks, nama, lain) {
  if (teks.trim() === '') {
    if (lain.trim() === '') {
      return null; // dua-duanya kosong -> berarti integral tak tentu
    }
    throw new Tolak(
      `Batas ${nama} masih kosong, padahal batas yang lain terisi.`,
      'Isi kedua batas, atau kosongkan keduanya untuk integral tak tentu.'
    );
  }

  const v = parseFr(teks);
  if (!v) {
    throw new Tolak(`Batas ${nama} bukan angka.`, SARAN_ANGKA);
  }

  return v;
}

// Fungsi utama pemroses soal: parse -> urai -> validasi -> jalankan semua metode yang cocok
function jalankan(teks, loS, hiS, prioritas = null) {
  const errs = [];

  // Helper buat nangkep error Tolak per kolom biar semua pesan salah bisa ditampilin sekaligus
  function coba(field, fn) {
    try {
      return fn();
    } catch (e) {
      if (!(e instanceof Tolak)) {
        throw e; // lempar ulang kalau error sistem beneran
      }
      errs.push({
        field: e.field || field,
        reason: e.reason,
        saran: e.saran,
      });
      return null;
    }
  }

  const ast = coba('soal', () => parse(teks)); // ubah teks soal jadi pohon AST
  const P = ast ? coba('soal', () => urai(ast)) : null; // kenali bentuk polinomial / hasilkali
  const lo = coba('lo', () => batas(loS, 'bawah', hiS)); // cek batas bawah
  const hi = coba('hi', () => batas(hiS, 'atas', loS)); // cek batas atas

  if (P) {
    P.lo = lo;
    P.hi = hi;
    coba('soal', () => periksa(P)); // cek aturan penolakan (pembagi nol, dll.)
  }

  // Kalau ada error, langsung stop dan balikin daftar salahnya
  if (errs.length > 0) {
    return { ok: false, errs: errs };
  }

  // Filter metode yang berlaku, lalu taruh metode prioritas di urutan paling depan
  const berlaku = METODE.filter(m => m.berlaku(P));
  const urut = berlaku.sort((x, y) => {
    const bobotY = y.nama === prioritas ? 1 : 0;
    const bobotX = x.nama === prioritas ? 1 : 0;
    return bobotY - bobotX;
  });

  // Jalankan setiap metode dan lengkapi dengan integral tentu (jika ada batas) serta verifikasi turunan
  const hasil = urut.map(m => {
    const { langkah, F } = m.selesaikan(P);
    return {
      nama: m.nama,
      langkah: langkah,
      F: F,
      Ftex: R`F(x) = ${jumlahTex(F)} + C`,
      tentu: lo ? tentu(P, F) : null,
      verifikasi: verifikasi(F, P.f),
    };
  });

  return { ok: true, P: P, hasil: hasil };
}
