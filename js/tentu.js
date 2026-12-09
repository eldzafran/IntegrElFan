'use strict';
/* Integral tentu lewat Teorema Dasar Kalkulus: F(b) − F(a). */

// Hitung nilai integral tentu F(hi) - F(lo) beserta rumus langkah dan catatannya
function tentu(P, F) {
  const { lo, hi } = P;
  const Fhi = nilaiJumlah(F, hi); // evaluasi F di batas atas
  const Flo = nilaiJumlah(F, lo); // evaluasi F di batas bawah
  const nilai = Fhi.sub(Flo); // hitung F(b) - F(a)
  const urut = lo.cmp(hi); // cek urutan batas bawah vs atas

  // Kasih tanda kurung di sekitar soal kalau berupa polinomial lebih dari 1 suku
  const fx = (P.jenis === 'polinom' && P.f.length > 1)
    ? R`\left(${P.tex}\right)`
    : P.tex;

  const b = fTex(hi);
  const a = fTex(lo);
  const catatan = [];

  // Tambah catatan edukatif kalau batasnya terbalik atau kembar
  if (urut > 0) {
    catatan.push('Batas atas lebih kecil dari batas bawah. Batas tidak ditukar, jadi hasilnya berlawanan tanda.');
  }
  if (urut === 0) {
    catatan.push('Kedua batas sama, jadi hasilnya 0.');
  }

  return {
    rumus: [
      R`\int_{${a}}^{${b}} ${fx}\,dx = \Big[F(x)\Big]_{${a}}^{${b}} = F(${b}) - F(${a})`,
      R`F(${b}) = ${jumlahTex(F, hi)} = ${fTex(Fhi)}`,
      R`F(${a}) = ${jumlahTex(F, lo)} = ${fTex(Flo)}`,
      R`F(${b}) - F(${a}) = ${fTex(Fhi)} - ${par(Flo)} = ${fTex(nilai)}`,
    ],
    akhir: R`\text{Hasil} = ${fTex(nilai)}`,
    nilai: nilai,
    catatan: catatan,
  };
}
