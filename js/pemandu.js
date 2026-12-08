'use strict';
/* Penghubung: soal -> semua cara yang berlaku -> langkah, hasil, integral tentu, verifikasi. */

const METODE = [Dasar, Substitusi, Parsial, Tanzalin];
const SARAN_ANGKA = 'Isi dengan bilangan bulat atau pecahan, mis. 2 atau 1/2.';

function batas(teks, nama, lain) {
  if (teks.trim() === '') {
    if (lain.trim() === '') return null;
    throw new Tolak(`Batas ${nama} masih kosong, padahal batas yang lain terisi.`, 'Isi kedua batas, atau kosongkan keduanya untuk integral tak tentu.');
  }
  const v = parseFr(teks);
  if (!v) throw new Tolak(`Batas ${nama} bukan angka.`, SARAN_ANGKA);
  return v;
}

function jalankan(teks, loS, hiS, prioritas = null) {
  const errs = [];
  const coba = (field, fn) => {
    try { return fn(); } catch (e) {
      if (!(e instanceof Tolak)) throw e;
      errs.push({ field: e.field || field, reason: e.reason, saran: e.saran });
      return null;
    }
  };
  const ast = coba('soal', () => parse(teks));
  const P = ast && coba('soal', () => urai(ast));
  const lo = coba('lo', () => batas(loS, 'bawah', hiS)), hi = coba('hi', () => batas(hiS, 'atas', loS));
  if (P) { P.lo = lo; P.hi = hi; coba('soal', () => periksa(P)); }
  if (errs.length) return { ok: false, errs };

  const urut = METODE.filter(m => m.berlaku(P)).sort((x, y) => (y.nama === prioritas) - (x.nama === prioritas));
  const hasil = urut.map(m => {
    const { langkah, F } = m.selesaikan(P);
    return { nama: m.nama, langkah, F, Ftex: R`F(x) = ${jumlahTex(F)} + C`, tentu: lo ? tentu(P, F) : null, verifikasi: verifikasi(F, P.f) };
  });
  return { ok: true, P, hasil };
}
