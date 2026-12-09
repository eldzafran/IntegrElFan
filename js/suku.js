'use strict';
/* Suku c·x^k·(a·x^s + b)^m. m = 0 berarti tanpa kurung. Dipakai semua metode. */

// Bikin objek suku standar: c·x^k·(a·x^s + b)^m
function T(c, k = 0, m = 0, a = ZERO, s = 1, b = ZERO) {
  return {
    c: Fr.of(c),
    k: k,
    m: m,
    a: Fr.of(a),
    s: s,
    b: Fr.of(b),
  };
}

// Hitung nilai satu suku t kalau x diisi angka tertentu
function nilaiSuku(t, x) {
  let hasil = t.c; // mulai dari koefisien c

  if (t.k !== 0) {
    hasil = hasil.mul(x.pow(t.k)); // kalikan x^k kalau ada x di luar kurung
  }

  if (t.m !== 0) {
    const dalamKurung = t.a.mul(x.pow(t.s)).add(t.b); // hitung isi kurung (a·x^s + b)
    hasil = hasil.mul(dalamKurung.pow(t.m)); // pangkatkan m lalu kalikan
  }

  return hasil;
}

// Jumlahkan nilai semua suku pada daftar terms saat x diisi angka
function nilaiJumlah(terms, x) {
  let total = ZERO;
  for (const suku of terms) {
    total = total.add(nilaiSuku(suku, x));
  }
  return total;
}

// Turunkan daftar suku pakai aturan perkalian & rantai (dipakai buat verifikasi hasil)
function turunan(terms) {
  const hasil = [];

  for (const t of terms) {
    // Turunan dari bagian x^k (jika k tidak 0)
    if (t.k !== 0) {
      hasil.push({
        ...t,
        c: t.c.mul(t.k),
        k: t.k - 1,
      });
    }

    // Turunan dari bagian kurung (a·x^s + b)^m pakai aturan rantai (jika m tidak 0)
    if (t.m !== 0) {
      hasil.push({
        ...t,
        c: t.c.mul(t.m).mul(t.a).mul(t.s),
        k: t.k + t.s - 1,
        m: t.m - 1,
      });
    }
  }

  return hasil;
}

// Gabungkan suku-suku yang bentuknya kembar (pangkat dan isi kurungnya sama)
function gabungSuku(terms) {
  const kelompok = new Map(); // wadah buat ngelompokin suku sejenis

  for (const t of terms) {
    if (t.c.isZero()) {
      continue; // skip suku yang koefisiennya 0
    }

    // Bikin kunci unik berdasarkan bentuk suku (tanpa koefisien)
    let kunci;
    if (t.m === 0) {
      kunci = `${t.k}|0`;
    } else {
      kunci = `${t.k}|${t.m}|${t.a.n}/${t.a.d}|${t.s}|${t.b.n}/${t.b.d}`;
    }

    const sebelumnya = kelompok.get(kunci);
    if (sebelumnya) {
      // Kalau bentuknya udah ada, jumlahkan koefisiennya
      kelompok.set(kunci, {
        ...sebelumnya,
        c: sebelumnya.c.add(t.c),
      });
    } else {
      kelompok.set(kunci, { ...t });
    }
  }

  // Kembalikan hanya suku yang koefisien akhirnya bukan 0
  return [...kelompok.values()].filter(t => !t.c.isZero());
}

// Hitung integral (ax+b)^n secara berulang sampai beberapa kali (buat Parsial & Tanzalin)
function integralBerulang(a, b, n, jumlah) {
  const daftar = [T(1, 0, n, a, 1, b)]; // indeks 0 adalah bentuk aslinya sebelum diintegralkan

  for (let i = 1; i <= jumlah; i++) {
    const sebelumnya = daftar[i - 1];
    const pangkatBaru = n + i;
    const koefBaru = sebelumnya.c.div(a.mul(pangkatBaru)); // bagi koefisien dengan a * pangkat baru

    daftar.push(T(koefBaru, 0, pangkatBaru, a, 1, b));
  }

  return daftar;
}
