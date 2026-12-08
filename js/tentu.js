'use strict';
/* Integral tentu lewat Teorema Dasar Kalkulus: F(b) − F(a). */

function tentu(P, F) {
  const { lo, hi } = P;
  const Fhi = nilaiJumlah(F, hi), Flo = nilaiJumlah(F, lo), nilai = Fhi.sub(Flo), urut = lo.cmp(hi);
  const fx = P.jenis === 'polinom' && P.f.length > 1 ? R`\left(${P.tex}\right)` : P.tex;
  const [b, a] = [fTex(hi), fTex(lo)];
  const catatan = [];
  if (urut > 0) catatan.push('Batas atas lebih kecil dari batas bawah. Batas tidak ditukar, jadi hasilnya berlawanan tanda.');
  if (urut === 0) catatan.push('Kedua batas sama, jadi hasilnya 0.');
  return {
    rumus: [
      R`\int_{${a}}^{${b}} ${fx}\,dx = \Big[F(x)\Big]_{${a}}^{${b}} = F(${b}) - F(${a})`,
      R`F(${b}) = ${jumlahTex(F, hi)} = ${fTex(Fhi)}`,
      R`F(${a}) = ${jumlahTex(F, lo)} = ${fTex(Flo)}`,
      R`F(${b}) - F(${a}) = ${fTex(Fhi)} - ${par(Flo)} = ${fTex(nilai)}`,
    ],
    akhir: R`\text{Hasil} = ${fTex(nilai)}`,
    nilai, catatan,
  };
}
