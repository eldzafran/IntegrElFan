'use strict';
/* Aturan penolakan input (F5): bentuk yang membuat rumus tidak berlaku. */

/* Rentang nilai x^s pada interval [L, H]. */
function jangkauan(L, H, s) {
  const u = L.pow(s), v = H.pow(s), kecil = u.cmp(v) <= 0 ? u : v, besar = u.cmp(v) <= 0 ? v : u;
  return [s % 2 === 0 && L.sign() <= 0 && H.sign() >= 0 ? ZERO : kecil, besar];
}

function periksa(P) {
  if (P.jenis !== 'hasilkali') return;
  const { j, s, a, b, n, lo, hi } = P;
  const nPembagi = s === 1 && j >= 1 ? j + 1 : 1;   // Tanzalin membagi dengan (n+1) sampai (n+j+1)
  if (n < 0 && n >= -nPembagi) {
    throw nPembagi === 1
      ? new Tolak('Pangkat n = −1 tidak bisa dipakai karena rumusnya membagi dengan n+1 = 0 (hasilnya logaritma).', 'Pilih n selain −1.', 'soal')
      : new Tolak(`Rumus berulang membagi dengan n+1 sampai n+${nPembagi}, jadi n tidak boleh bernilai −1 sampai −${nPembagi}.`, `Pilih n di luar −1 sampai −${nPembagi}.`, 'soal');
  }
  if (n < 0 && lo && hi) {
    const [L, H] = lo.cmp(hi) <= 0 ? [lo, hi] : [hi, lo], g = b.neg().div(a);
    const [dari, sampai] = jangkauan(L, H, s);
    if (dari.cmp(g) <= 0 && g.cmp(sampai) <= 0)
      throw new Tolak(`Dengan n negatif, isi kurung bernilai 0 di dalam interval [${fStr(L)}, ${fStr(H)}], jadi integrannya tidak terdefinisi di sana.`, 'Pilih batas yang tidak memuat titik itu, atau pecah integralnya secara manual.', 'lo');
  }
}
