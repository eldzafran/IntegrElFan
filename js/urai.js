'use strict';
/* Mengurai pohon soal menjadi salah satu bentuk:
   - polinom   : jumlah suku c·x^p (p >= 0)                        -> P.f
   - hasilkali : c·x^j·(a·x^s + b)^n dengan j >= 0, n bulat        -> P.c, P.j, P.a, P.b, P.s, P.n
   Selain itu, P.tex = soal sesuai ketikan dan P.f = integran sebagai daftar suku. */

const MAXN = 20;
const MAXDEG = 60;
const SARAN_BENTUK = 'Gunakan polinomial, c·x^j(ax+b)^n, atau x^(s−1)(ax^s+b)^n.';

// Helper cepat buat bikin error bentuk belum didukung
function belum() {
  return new Tolak('Bentuk soal ini belum didukung.', SARAN_BENTUK);
}

// Helper cepat buat bikin error pembagian dengan nol
function nol() {
  return new Tolak('Ada pembagian dengan 0.', 'Ubah penyebut agar tidak bernilai 0.');
}

// Helper cepat buat bikin error pangkat melebihi batas aman
function terlaluBesar() {
  return new Tolak(
    `Pangkat terlalu besar. Batasnya dari −${MAXN} sampai ${MAXN}.`,
    `Pakai pangkat bulat antara −${MAXN} dan ${MAXN}.`
  );
}

/* ---------- Polinom sebagai larik koefisien: indeks = pangkat ---------- */

// Buang koefisien 0 di pangkat paling tinggi biar array polinomialnya rapi
function pRapi(p) {
  while (p.length > 0 && p[p.length - 1].isZero()) {
    p.pop();
  }
  return p;
}

// Tambah atau kurang dua polinomial (pakai tanda = -1 buat pengurangan)
function pTambah(A, B, tanda = 1) {
  const panjang = Math.max(A.length, B.length);
  const hasil = [];

  for (let i = 0; i < panjang; i++) {
    const sukuA = A[i] || ZERO;
    const sukuB = (B[i] || ZERO).mul(tanda);
    hasil.push(sukuA.add(sukuB));
  }

  return pRapi(hasil);
}

// Kalikan dua polinomial A dan B dengan cara distribusi tiap suku
function pKali(A, B) {
  if (A.length === 0 || B.length === 0) {
    return []; // dikali 0 hasilnya kosong
  }

  const panjangHasil = A.length + B.length - 1;
  if (panjangHasil > MAXDEG + 1) {
    throw new Tolak('Polinom hasil penjabaran terlalu tinggi.', 'Kecilkan pangkatnya.');
  }

  const hasil = Array(panjangHasil).fill(ZERO);
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B.length; j++) {
      // Suku berpangkat i dikali suku berpangkat j hasilnya masuk ke indeks i + j
      hasil[i + j] = hasil[i + j].add(A[i].mul(B[j]));
    }
  }

  return pRapi(hasil);
}

// Ambil nilai pangkat dari node AST dan pastikan harus bilangan bulat dalam batas aman
function intExp(n) {
  const p = poli(n);
  if (p.length > 1) {
    throw new Tolak('Pangkat harus berupa bilangan, bukan x.', 'Gunakan pangkat bulat, mis. (2x+1)^3.');
  }

  const c = p[0] || ZERO;
  if (!c.isInt()) {
    throw new Tolak('Versi ini hanya mendukung pangkat bilangan bulat.', 'Isi pangkat dengan bilangan bulat, mis. 3.');
  }

  if (babs(c.n) > BigInt(MAXN)) {
    throw terlaluBesar();
  }

  return Number(c.n);
}

// Ubah pohon AST jadi bentuk array polinomial (hanya terima pangkat negatif kalau basisnya konstanta)
function poli(n) {
  switch (n.t) {
    case 'num':
      return pRapi([n.v]); // konstanta di indeks 0
    case 'x':
      return [ZERO, ONE]; // 0 + 1·x
    case 'par':
      return poli(n.a);
    case 'neg':
      return pTambah([], poli(n.a), -1);
    case 'add':
      return pTambah(poli(n.a), poli(n.b));
    case 'sub':
      return pTambah(poli(n.a), poli(n.b), -1);
    case 'mul':
      return pKali(poli(n.a), poli(n.b));
    case 'div': {
      const penyebut = poli(n.b);
      if (penyebut.length === 0) throw nol();
      if (penyebut.length > 1) throw belum(); // pembagi mengandung x nggak bisa jadi polinomial biasa
      return pKali(poli(n.a), [ONE.div(penyebut[0])]);
    }
    case 'pow': {
      const e = intExp(n.e);
      const basis = poli(n.a);

      if (e < 0) {
        if (basis.length === 0) throw nol();
        if (basis.length > 1) throw belum(); // pangkat negatif untuk fungsi x ditolak di sini
        return [basis[0].pow(e)];
      }

      // Kalikan basis berulang sebanyak e kali
      let hasil = [ONE];
      for (let i = 0; i < e; i++) {
        hasil = pKali(hasil, basis);
      }
      return hasil;
    }
  }
}

// Bongkar struktur perkalian/pembagian/pangkat jadi konstanta c, pangkat x (j), dan daftar faktor penjumlahan
function pecah(n, e, out) {
  if (Math.abs(e) > MAXN) {
    throw terlaluBesar();
  }

  switch (n.t) {
    case 'par':
      pecah(n.a, e, out); // buka kurung
      return;
    case 'num':
      out.c = out.c.mul(n.v.pow(e)); // kumpulkan konstanta ke out.c
      return;
    case 'x':
      out.j += e; // kumpulkan pangkat x ke out.j
      return;
    case 'neg':
      if (e % 2 !== 0) {
        out.c = out.c.mul(-1); // minus kena pangkat ganjil tetap minus
      }
      pecah(n.a, e, out);
      return;
    case 'mul':
      pecah(n.a, e, out);
      pecah(n.b, e, out);
      return;
    case 'div':
      pecah(n.a, e, out);
      pecah(n.b, -e, out); // penyebut pangkatnya dibalik tandanya jadi -e
      return;
    case 'pow':
      pecah(n.a, e * intExp(n.e), out); // kalikan pangkat luar dengan pangkat dalam
      return;
    default:
      out.faktor.push({ node: n, e: e }); // faktor tambah/kurang disimpan buat diproses nanti
  }
}

// Ubah AST soal jadi objek paket P ('polinom' atau 'hasilkali') yang siap dipakai metode integral
function urai(ast) {
  const out = { c: ONE, j: 0, faktor: [] };
  const hidup = [];

  pecah(ast, 1, out); // bongkar semua faktor perkalian di level luar

  for (const { node, e } of out.faktor) {
    const L = poli(node); // ubah tiap faktor kurung jadi polinomial
    if (L.length > 1) {
      if (e !== 0) {
        hidup.push({ L: L, e: e }); // simpan faktor kurung yang punya variabel x
      }
    } else {
      // Kalau isinya cuma konstanta, langsung gabung ke out.c
      out.c = out.c.mul((L[0] || ZERO).pow(e));
    }
  }

  const c = out.c;
  const j = out.j;
  const tex = astTex(ast);

  if (c.isZero()) {
    throw new Tolak('Integran bernilai 0, jadi tidak ada yang diintegralkan.', 'Ubah soal agar tidak bernilai 0.');
  }
  if (Math.abs(j) > MAXN) {
    throw terlaluBesar();
  }

  // Fungsi kecil buat ngejabarin semua faktor jadi daftar suku polinomial (pangkat tertinggi di depan)
  function kePolinom() {
    let koefList = [...Array(j).fill(ZERO), c]; // mulai dari c·x^j

    for (const { L, e } of hidup) {
      for (let i = 0; i < e; i++) {
        koefList = pKali(koefList, L);
      }
    }

    return koefList
      .map((koef, pangkat) => T(koef, pangkat))
      .filter(suku => !suku.c.isZero())
      .reverse(); // balik urutan biar pangkat paling tinggi ada di depan
  }

  // Cek apakah soal cocok masuk pola hasilkali c·x^j·(a·x^s + b)^e
  if (hidup.length === 1) {
    const { L, e } = hidup[0];
    const s = L.length - 1;
    // Pastikan suku tengah-tengahnya kosong (cuma ada konstanta dan x^s)
    const bentukAxsB = L.slice(1, -1).every(k => k.isZero());
    const pangkatCocok = e >= 2 || e < 0 || (e === 1 && j >= 1);
    const xLuarCocok = s === 1 ? j >= 0 : j === s - 1;

    if (pangkatCocok && bentukAxsB && xLuarCocok) {
      const P = {
        jenis: 'hasilkali',
        tex: tex,
        c: c,
        j: j,
        s: s,
        a: L[s],
        b: L[0],
        n: e,
        f: [T(c, j, e, L[s], s, L[0])],
      };

      // Kalau pangkat kurungnya 1, siapin juga versi jabarannya buat Rumus dasar
      if (e === 1) {
        P.polinom = kePolinom();
      }
      return P;
    }
  }

  // Kalau masih ada pangkat negatif di luar pola hasilkali, soal nggak didukung
  if (j < 0 || hidup.some(h => h.e < 0)) {
    throw belum();
  }

  return {
    jenis: 'polinom',
    tex: tex,
    f: kePolinom(),
  };
}
