'use strict';
/* Verifikasi (F4): turunkan F(x), tampilkan turunannya, lalu bandingkan dengan soal pada beberapa nilai x. */

// Format turunan F'(x) dalam LaTeX (kalau polinomial, tampilkan proses aturan pangkatnya dulu)
function turunTex(F) {
  const ada = F.filter(t => !t.c.isZero()); // buang suku nol
  if (ada.length === 0) {
    return null;
  }

  const poli = ada.every(t => t.m === 0 && t.k >= 1); // cek apakah polinomial biasa tanpa kurung pangkat
  const dF = turunan(ada); // hitung turunan semua suku
  const ringkas = gabungSuku(dF); // gabungkan suku sejenis biar rapi
  const akhir = jumlahTex(ringkas);

  let awal;
  if (poli) {
    // Tampilkan bentuk awal turunan kayak "2·4x" sebelum koefisiennya dikalikan
    const potongan = ada.map(t => {
      const c = t.c.abs();
      let isi;

      if (t.k === 1) {
        isi = fAbs(c);
      } else {
        const faktorC = c.isOne() ? '' : R`\cdot ${fAbs(c)}`;
        isi = `${t.k}` + faktorC + xpow(t.k - 1);
      }

      return { neg: t.c.sign() < 0, isi: isi };
    });

    awal = gabungTanda(potongan);
  } else {
    awal = jumlahTex(dF);
  }

  const hasil = [R`F'(x) = ${awal}`];
  if (awal !== akhir) {
    hasil.push(R`= ${akhir}`);
  }
  return hasil;
}

// Uji kebenaran jawaban F(x) dengan menurunkan F(x) dan membandingkannya dengan soal asli di x = 0, 1, 2
function verifikasi(F, f) {
  const dF = turunan(F); // cari F'(x)

  const baris = [0, 1, 2].map(x => {
    try {
      const titik = new Fr(x);
      const hasilTurun = nilaiJumlah(dF, titik);
      const hasilAsli = nilaiJumlah(f, titik);

      return {
        x: x,
        turun: hasilTurun,
        asli: hasilAsli,
        sama: hasilTurun.eq(hasilAsli),
      };
    } catch (e) {
      // Kalau pas diuji kena pembagian 0 (misal pangkat negatif), tandai dilewati
      if (e instanceof Tolak) {
        return { x: x, takTerdefinisi: true };
      }
      throw e;
    }
  });

  const dinilai = baris.filter(r => !r.takTerdefinisi); // ambil titik uji yang valid aja

  let status;
  if (dinilai.length === 0) {
    status = 'na'; // semua titik uji nggak terdefinisi
  } else if (dinilai.every(r => r.sama)) {
    status = 'ok'; // semua titik cocok
  } else {
    status = 'bad'; // ada titik yang nilainya meleset
  }

  return {
    baris: baris,
    turun: turunTex(F),
    status: status,
  };
}
