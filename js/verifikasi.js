'use strict';
/* Verifikasi (F4): turunkan F(x), tampilkan turunannya, lalu bandingkan dengan soal pada beberapa nilai x. */

/* Baris LaTeX turunan F(x). Polinom: tulis aturan pangkatnya dulu (mis. 3x² + 2·4x + 10). */
function turunTex(F) {
  const ada = F.filter(t => !t.c.isZero());
  const poli = ada.every(t => t.m === 0 && t.k >= 1);
  if (!poli && ada.length !== 1) return null;
  const akhir = jumlahTex(turunan(ada));
  const awal = poli ? gabungTanda(ada.map(t => {
    const c = t.c.abs();
    return { neg: t.c.sign() < 0, isi: t.k === 1 ? fAbs(c) : `${t.k}` + (c.isOne() ? '' : R`\cdot ${fAbs(c)}`) + xpow(t.k - 1) };
  })) : akhir;
  return [R`F'(x) = ${awal}`, ...(awal !== akhir ? [R`= ${akhir}`] : [])];
}

function verifikasi(F, f) {
  const dF = turunan(F);
  const baris = [0, 1, 2].map(x => {
    try {
      const turun = nilaiJumlah(dF, new Fr(x)), asli = nilaiJumlah(f, new Fr(x));
      return { x, turun, asli, sama: turun.eq(asli) };
    } catch (e) {
      if (e instanceof Tolak) return { x, takTerdefinisi: true };
      throw e;
    }
  });
  const dinilai = baris.filter(r => !r.takTerdefinisi);
  return { baris, turun: turunTex(F), status: !dinilai.length ? 'na' : dinilai.every(r => r.sama) ? 'ok' : 'bad' };
}
