'use strict';
/* Pecahan eksak (BigInt) dan kelas galat. Semua perhitungan memakai pecahan agar tidak ada pembulatan. */

// Kelas error khusus buat nolak input atau kondisi yang nggak valid
class Tolak extends Error {
  // Nyimpen pesan alasan ditolak, saran perbaikan, dan field input yang bermasalah
  constructor(reason, saran, field = null) {
    super(reason);
    this.reason = reason;
    this.saran = saran;
    this.field = field;
  }
}

// Cari nilai mutlak (positif) untuk tipe BigInt
function babs(x) {
  if (x < 0n) {
    return -x;
  }
  return x;
}

// Cari FPB (faktor persekutuan terbesar) dua BigInt pakai algoritma Euclid
function bgcd(a, b) {
  a = babs(a); // pastikan a positif
  b = babs(b); // pastikan b positif

  while (b !== 0n) {
    const sisa = a % b;
    a = b;
    b = sisa;
  }

  return a;
}

// Kelas Fr buat nyimpen & ngitung pecahan (n/d) secara eksak tanpa desimal meleset
class Fr {
  // Bikin pecahan baru n/d sekaligus langsung disederhanakan
  constructor(n, d = 1n) {
    n = BigInt(n); // konversi ke BigInt biar aman buat angka gede
    d = BigInt(d);

    if (d === 0n) {
      throw new Tolak('Ada pembagian dengan 0.', 'Ubah penyebut agar tidak bernilai 0.');
    }

    // Kalau penyebut negatif, pindahin tanda minusnya ke pembilang
    if (d < 0n) {
      n = -n;
      d = -d;
    }

    const g = bgcd(n, d) || 1n; // cari FPB buat nyederhanain pecahan
    this.n = n / g; // pembilang paling sederhana
    this.d = d / g; // penyebut paling sederhana
  }

  // Ubah angka biasa atau Fr jadi objek Fr
  static of(x) {
    if (x instanceof Fr) {
      return x;
    }
    return new Fr(x);
  }

  // Tambah pecahan: a/b + c/d = (ad + bc) / bd
  add(o) {
    const lain = Fr.of(o);
    const pembilang = this.n * lain.d + lain.n * this.d;
    const penyebut = this.d * lain.d;
    return new Fr(pembilang, penyebut);
  }

  // Kurangi pecahan dengan cara nambah lawan negatifnya
  sub(o) {
    return this.add(Fr.of(o).neg());
  }

  // Kali pecahan: pembilang kali pembilang, penyebut kali penyebut
  mul(o) {
    const lain = Fr.of(o);
    return new Fr(this.n * lain.n, this.d * lain.d);
  }

  // Bagi pecahan: dikali kebalikannya
  div(o) {
    const lain = Fr.of(o);
    return new Fr(this.n * lain.d, this.d * lain.n);
  }

  // Ubah tanda pecahan (positif <-> negatif)
  neg() {
    return new Fr(-this.n, this.d);
  }

  // Ambil nilai mutlak pecahan
  abs() {
    return new Fr(babs(this.n), this.d);
  }

  // Pangkatkan pecahan dengan bilangan bulat k (kalau k negatif, hasilnya dibalik)
  pow(k) {
    const pangkat = BigInt(Math.abs(k));
    const hasil = new Fr(this.n ** pangkat, this.d ** pangkat);

    if (k < 0) {
      return new Fr(1).div(hasil);
    }
    return hasil;
  }

  // Cek tanda pecahan: -1 (negatif), 1 (positif), atau 0
  sign() {
    if (this.n < 0n) return -1;
    if (this.n > 0n) return 1;
    return 0;
  }

  // Bandingin pecahan ini sama o (-1 lebih kecil, 0 sama, 1 lebih besar)
  cmp(o) {
    return Fr.of(o).sub(this).sign() * -1;
  }

  // Cek apakah nilainya sama persis dengan o
  eq(o) {
    return this.cmp(o) === 0;
  }

  // Cek apakah nilainya 0
  isZero() {
    return this.n === 0n;
  }

  // Cek apakah nilainya 1
  isOne() {
    return this.eq(1);
  }

  // Cek apakah ini bilangan bulat (penyebutnya 1)
  isInt() {
    return this.d === 1n;
  }
}

// Konstanta 0 dan 1 versi pecahan biar praktis dipakai di mana-mana
const ZERO = new Fr(0);
const ONE = new Fr(1);

// Ubah teks angka (bulat, desimal, atau pecahan kayak "1/2") jadi objek Fr; balikin null kalau nggak valid
function parseFr(str) {
  const s = String(str)
    .replace(/−/g, '-') // ganti tanda minus unicode jadi minus biasa
    .replace(/\s+/g, ''); // hapus semua spasi

  // Cek pola pecahan, misal "1/2" atau "-3/4"
  const cocokPecahan = /^([+-]?)(\d{1,9})\/(\d{1,9})$/.exec(s);
  if (cocokPecahan) {
    const penyebut = BigInt(cocokPecahan[3]);
    if (penyebut === 0n) {
      return null;
    }
    const tanda = cocokPecahan[1] === '-' ? -1n : 1n;
    const pembilang = tanda * BigInt(cocokPecahan[2]);
    return new Fr(pembilang, penyebut);
  }

  // Cek pola bilangan bulat atau desimal (pakai titik atau koma)
  const cocokDesimal = /^([+-]?)(\d{1,9})(?:[.,](\d{1,6}))?$/.exec(s);
  if (!cocokDesimal) {
    return null;
  }

  const tanda = cocokDesimal[1] === '-' ? -1n : 1n;
  const bagianBulat = cocokDesimal[2];
  const bagianDesimal = cocokDesimal[3] || '';

  const pembilang = tanda * BigInt(bagianBulat + bagianDesimal);
  const penyebut = 10n ** BigInt(bagianDesimal.length);
  return new Fr(pembilang, penyebut);
}
