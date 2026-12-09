'use strict';
/* Aturan penolakan input (F5): bentuk yang membuat rumus tidak berlaku. */

// Cari rentang nilai minimum dan maksimum dari x^s di dalam interval [L, H]
function jangkauan(L, H, s) {
  const u = L.pow(s); // hitung nilai di batas kiri
  const v = H.pow(s); // hitung nilai di batas kanan

  const kecil = u.cmp(v) <= 0 ? u : v;
  const besar = u.cmp(v) <= 0 ? v : u;

  // Kalau pangkat s genap dan interval melewati angka 0, nilai minimumnya pasti 0
  if (s % 2 === 0 && L.sign() <= 0 && H.sign() >= 0) {
    return [ZERO, besar];
  }

  return [kecil, besar];
}

// Periksa aturan pembatas supaya soal nggak bikin pembagian nol pas diintegralkan
function periksa(P) {
  if (P.jenis !== 'hasilkali') {
    return; // aturan ini cuma buat bentuk hasilkali (ax^s + b)^n
  }

  const { j, s, a, b, n, lo, hi } = P;
  // Tanzalin butuh pembagi sampai (n + j + 1), selain itu cukup cek (n + 1)
  const nPembagi = (s === 1 && j >= 1) ? j + 1 : 1;

  // Tolak kalau pangkat n negatifnya bikin salah satu pembagi jadi 0 (kasus logaritma)
  if (n < 0 && n >= -nPembagi) {
    if (nPembagi === 1) {
      throw new Tolak(
        'Pangkat n = −1 tidak bisa dipakai karena rumusnya membagi dengan n+1 = 0 (hasilnya logaritma).',
        'Pilih n selain −1.',
        'soal'
      );
    }
    throw new Tolak(
      `Rumus berulang membagi dengan n+1 sampai n+${nPembagi}, jadi n tidak boleh bernilai −1 sampai −${nPembagi}.`,
      `Pilih n di luar −1 sampai −${nPembagi}.`,
      'soal'
    );
  }

  // Untuk integral tentu dengan pangkat negatif, cek apakah isi kurung bisa jadi 0 di dalam batas [lo, hi]
  if (n < 0 && lo && hi) {
    const [L, H] = lo.cmp(hi) <= 0 ? [lo, hi] : [hi, lo]; // urutkan batas kecil ke besar
    const pembuatNol = b.neg().div(a); // nilai x^s saat a·x^s + b = 0 adalah -b/a
    const [dari, sampai] = jangkauan(L, H, s);

    if (dari.cmp(pembuatNol) <= 0 && pembuatNol.cmp(sampai) <= 0) {
      throw new Tolak(
        `Dengan n negatif, isi kurung bernilai 0 di dalam interval [${fStr(L)}, ${fStr(H)}], jadi integrannya tidak terdefinisi di sana.`,
        'Pilih batas yang tidak memuat titik itu, atau pecah integralnya secara manual.',
        'lo'
      );
    }
  }
}
