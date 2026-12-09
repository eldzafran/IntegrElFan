'use strict';
/* Ketikan -> pohon (AST), dan pohon -> LaTeX untuk tampilan soal. */

const SARAN_RUMUS = 'Contoh penulisan: x(x^2+1)^3 atau 3x^2-2x.';

// Rapiin teks input user biar seragam sebelum dipecah jadi token
function normalisasi(s) {
  // Peta buat ngubah pangkat unicode (kayak ²) jadi angka biasa
  const sup = {
    '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4,
    '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9,
  };

  return String(s)
    .replace(/[⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => sup[c]).join('')) // ubah ²³ jadi ^23
    .replace(/[−–—]/g, '-') // seragamkan tanda minus
    .replace(/[×·⋅]/g, '*') // seragamkan tanda kali
    .replace(/÷/g, '/') // seragamkan tanda bagi
    .replace(/\*\*/g, '^') // ubah ** jadi ^
    .replace(/[\[{]/g, '(') // kurung siku & kurawal jadi kurung biasa
    .replace(/[\]}]/g, ')')
    .replace(/\s+/g, '') // buang semua spasi
    .toLowerCase()
    .replace(/^∫/, '') // buang simbol integral di awal kalau ada
    .replace(/^f\(x\)=/, '') // buang awalan f(x)= kalau ada
    .replace(/dx$/, '') // buang akhiran dx kalau ada
    .replace(/(\d),(\d)/g, '$1.$2'); // koma desimal jadi titik
}

// Pecah string yang udah rapi jadi daftar token angka atau simbol
function tokens(s) {
  const out = [];

  for (const m of s.matchAll(/(\d+\.?\d*|\.\d+)|([x+\-*/^()])|(.)/g)) {
    // Grup 3: ketemu karakter aneh yang nggak dikenali
    if (m[3]) {
      throw new Tolak(
        `Karakter "${m[3]}" tidak dikenali.`,
        'Gunakan angka, variabel x, dan simbol + − × / ^ ( ).'
      );
    }

    // Grup 2: token variabel x atau simbol operator
    if (m[2]) {
      out.push({ s: m[2] });
      continue;
    }

    // Grup 1: token angka (ubah ke objek Fr)
    const n = parseFr(m[1]);
    if (!n) {
      throw new Tolak(
        'Angka tidak valid atau terlalu panjang.',
        'Pakai angka dengan paling banyak 9 digit, mis. 0.5.'
      );
    }

    out.push({ n: n, s: m[1] });
  }

  return out;
}

// Ubah teks rumus jadi pohon ekspresi (AST) pakai recursive descent parser
function parse(teks) {
  const tk = tokens(normalisasi(teks));
  if (tk.length === 0) {
    throw new Tolak('Soal masih kosong.', SARAN_RUMUS);
  }

  let i = 0; // penunjuk posisi token yang lagi dibaca

  // Cek apakah token sekarang berupa simbol c tertentu
  function is(c) {
    return i < tk.length && !tk[i].n && tk[i].s === c;
  }

  // Cek apakah token sekarang bisa mengawali perkalian implisit (misal 3x atau x(...))
  function awalFaktor() {
    return i < tk.length && (Boolean(tk[i].n) || is('x') || is('('));
  }

  // Bikin error posisi simbol nggak valid
  function salah() {
    return new Tolak(`Simbol "${tk[i].s}" tidak bisa diletakkan di sini.`, SARAN_RUMUS);
  }

  // Urus penjumlahan dan pengurangan (+ dan -)
  function expr() {
    let kiri = term(); // baca suku kiri dulu (prioritas lebih tinggi)

    while (is('+') || is('-')) {
      const op = tk[i].s === '+' ? 'add' : 'sub';
      i++;
      kiri = { t: op, a: kiri, b: term() };
    }

    return kiri;
  }

  // Urus perkalian dan pembagian (*, /, dan kali implisit kayak 2x)
  function term() {
    let kiri = unary();

    while (true) {
      if (is('*') || is('/')) {
        const op = tk[i].s === '*' ? 'mul' : 'div';
        i++;
        kiri = { t: op, a: kiri, b: unary() };
      } else if (awalFaktor()) {
        // imp: true tandanya perkalian implisit tanpa simbol '*'
        kiri = { t: 'mul', a: kiri, b: unary(), imp: true };
      } else {
        return kiri;
      }
    }
  }

  // Urus tanda plus/minus di depan suku (misal -x atau +3)
  function unary() {
    if (is('-')) {
      i++;
      return { t: 'neg', a: unary() };
    }
    if (is('+')) {
      i++; // tanda '+' di depan diabaikan aja
      return unary();
    }
    return power();
  }

  // Urus perpangkatan (^), termasuk pangkat negatif kayak x^-2
  function power() {
    const basis = primary();
    if (!is('^')) {
      return basis;
    }

    i++;
    let negatif = false;
    while (is('-') || is('+')) {
      if (tk[i].s === '-') {
        negatif = !negatif;
      }
      i++;
    }

    const pangkat = primary();
    return {
      t: 'pow',
      a: basis,
      e: negatif ? { t: 'neg', a: pangkat } : pangkat,
    };
  }

  // Urus elemen dasar: angka, x, atau ekspresi di dalam tanda kurung (...)
  function primary() {
    if (i >= tk.length) {
      throw new Tolak('Rumus belum lengkap.', 'Lengkapi bagian yang masih kosong di akhir.');
    }

    if (tk[i].n) {
      const token = tk[i];
      i++;
      return { t: 'num', v: token.n, s: token.s };
    }

    if (is('x')) {
      i++;
      return { t: 'x' };
    }

    if (!is('(')) {
      throw salah();
    }

    i++;
    if (is(')')) {
      throw new Tolak('Ada tanda kurung kosong.', SARAN_RUMUS);
    }

    const isi = expr();
    if (!is(')')) {
      throw new Tolak('Tanda kurung belum ditutup.', 'Tambahkan ")" di tempat yang sesuai.');
    }

    i++;
    return { t: 'par', a: isi };
  }

  const ast = expr();

  // Kalau masih ada sisa token yang nggak kepake berarti ada kesalahan penulisan
  if (i < tk.length) {
    if (is(')')) {
      throw new Tolak(
        'Ada tanda kurung tutup yang berlebih.',
        'Hapus ")" yang tidak berpasangan, atau tambahkan "(" di depannya.'
      );
    }
    throw salah();
  }

  return ast;
}

/* ---------- AST -> LaTeX (tampilan soal sesuai ketikan) ---------- */

// Lepas pembungkus tanda kurung kalau ada (biar pecahan/pangkat nggak dobel kurung)
function buka(n) {
  if (n.t === 'par') {
    return buka(n.a);
  }
  return n;
}

// Cari tipe node paling depan di sisi kiri ekspresi (buat nentuin perlu titik kali atau nggak)
function depan(n) {
  if (n.t === 'pow' || n.t === 'mul') {
    return depan(n.a);
  }
  return n.t;
}

// Ubah pohon AST balik ke string LaTeX persis kayak ketikan user buat pratinjau soal
function astTex(n) {
  switch (n.t) {
    case 'num':
      return n.s; // tampilkan angka sesuai ketikan asli
    case 'x':
      return 'x';
    case 'par':
      return R`\left(${astTex(n.a)}\right)`;
    case 'neg':
      return '-' + astTex(n.a);
    case 'add':
      return `${astTex(n.a)}+${astTex(n.b)}`;
    case 'sub':
      return `${astTex(n.a)}-${astTex(n.b)}`;
    case 'mul': {
      // Tambah titik kali kalau ditulis eksplisit atau sebelah kanannya angka/tanda minus
      const butuhTitik = !n.imp || ['num', 'neg'].includes(depan(n.b));
      const pemisah = butuhTitik ? R`\cdot ` : '';
      return astTex(n.a) + pemisah + astTex(n.b);
    }
    case 'div':
      return R`\frac{${astTex(buka(n.a))}}{${astTex(buka(n.b))}}`;
    case 'pow': {
      const langsung = ['num', 'x', 'par'].includes(n.a.t);
      const basis = langsung ? astTex(n.a) : R`\left(${astTex(n.a)}\right)`;
      const pangkat = astTex(buka(n.e));
      return `${basis}^{${pangkat}}`;
    }
  }
}
