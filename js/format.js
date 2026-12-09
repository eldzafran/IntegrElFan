'use strict';
/* Pembuat teks LaTeX. */

// Shorthand String.raw biar nggak perlu dobel backslash pas nulis rumus LaTeX
const R = String.raw;

// Ubah pecahan jadi teks biasa kayak "-1/2" (pakai simbol minus asli)
function fStr(f) {
  const teks = f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`;
  return teks.replace('-', '−');
}

// Ambil nilai mutlak pecahan dalam format LaTeX (\frac{a}{b} kalau pecahan)
function fAbs(f) {
  if (f.d === 1n) {
    return `${babs(f.n)}`;
  }
  return R`\frac{${babs(f.n)}}{${f.d}}`;
}

// Format pecahan jadi LaTeX lengkap dengan tanda minus kalau negatif
function fTex(f) {
  const tanda = f.n < 0n ? '-' : '';
  return tanda + fAbs(f);
}

// Bungkus pecahan pakai tanda kurung kalau nilainya negatif
function par(f) {
  if (f.sign() < 0) {
    return R`\left(${fTex(f)}\right)`;
  }
  return fTex(f);
}

// Bungkus teks pakai kurung kalau karakter pertamanya tanda minus
function tutup(s) {
  if (s[0] === '-') {
    return R`\left(${s}\right)`;
  }
  return s;
}

// Pasang koefisien f di depan ekspresi sisa; angka 1 dan -1 disembunyikan
function kali(f, sisa = '', sambung = '') {
  if (sisa === '') {
    return fTex(f);
  }
  if (f.isOne()) {
    return sisa;
  }
  if (f.eq(-1)) {
    return '-' + sisa;
  }
  return fTex(f) + sambung + sisa;
}

// Format x^k jadi LaTeX, atau langsung ganti x jadi angka xv kalau xv diisi
function xpow(k, xv = null, v = 'x') {
  if (k === 0) {
    return ''; // pangkat 0 nggak usah ditulis
  }

  let dasar;
  if (!xv) {
    dasar = v;
  } else if (xv.isInt() && xv.sign() >= 0) {
    dasar = fTex(xv);
  } else {
    // Angka negatif atau pecahan dikasih kurung biar rapi pas dipangkatkan
    dasar = R`\left(${fTex(xv)}\right)`;
  }

  if (k === 1) {
    return dasar; // pangkat 1 cukup tulis variabel atau angkanya aja
  }
  return `${dasar}^{${k}}`;
}

// Gabungkan koefisien mutlak c dengan bagian variabel (misal x atau kurung) jadi satu suku
function suku(c, bagian, angka) {
  const isi = bagian.filter(Boolean); // buang bagian yang kosong
  const k = c.abs();
  const potongan = [];

  // Kalau koefisien = 1 dan masih ada variabel, angka 1-nya nggak usah ditulis
  if (!k.isOne() || isi.length === 0) {
    potongan.push(fAbs(k));
  }
  potongan.push(...isi);

  // Kalau sedang substitusi angka (angka = true), pisahkan faktor pakai titik kali
  const pemisah = angka ? R`\cdot ` : '';
  return potongan.join(pemisah);
}

// Sambungkan daftar suku [{neg, isi}] pakai tanda + atau - di antara mereka
function gabungTanda(items) {
  if (items.length === 0) {
    return '0';
  }

  const hasil = items.map((item, idx) => {
    // Suku paling depan nggak perlu '+' (cukup '-' kalau negatif)
    if (idx === 0) {
      return (item.neg ? '-' : '') + item.isi;
    }
    // Suku berikutnya dikasih pemisah ' + ' atau ' - '
    const operator = item.neg ? ' - ' : ' + ';
    return operator + item.isi;
  });

  return hasil.join('');
}

// Ubah daftar bentuk sederhana [{c, p}] jadi teks LaTeX polinomial
function polaTex(bagian, xv, v) {
  const aktif = bagian.filter(q => !q.c.isZero());
  const daftar = aktif.map(q => ({
    neg: q.c.sign() < 0,
    isi: suku(q.c, [xpow(q.p, xv, v)], Boolean(xv)),
  }));

  return gabungTanda(daftar);
}

// Format satu objek suku t jadi LaTeX (bisa sekaligus substitusi x = xv)
function sukuTex(t, xv, v) {
  let kurung = '';

  if (t.m !== 0) {
    const isiDalam = polaTex([{ c: t.a, p: t.s }, { c: t.b, p: 0 }], xv, v);
    const pangkat = t.m === 1 ? '' : `^{${t.m}}`;
    kurung = R`\left(${isiDalam}\right)` + pangkat;
  }

  return suku(t.c, [xpow(t.k, xv, v), kurung], Boolean(xv));
}

// Format sekumpulan suku jadi ekspresi penjumlahan/pengurangan LaTeX
function jumlahTex(terms, xv = null, v = 'x') {
  const aktif = terms.filter(t => !t.c.isZero());
  const daftar = aktif.map(t => ({
    neg: t.c.sign() < 0,
    isi: sukuTex(t, xv, v),
  }));

  return gabungTanda(daftar);
}

// Palet warna buat nandain suku atau pasangan yang nyambung di langkah penyelesaian
const WARNA = ['#1D4ED8', '#B45309', '#15803D', '#6D28D9', '#BE185D', '#0E7490'];

// Kasih warna LaTeX ke teks s berdasarkan urutan indeks i
function cat(i, s) {
  const warna = WARNA[i % WARNA.length];
  return R`{\color{${warna}}{${s}}}`;
}
