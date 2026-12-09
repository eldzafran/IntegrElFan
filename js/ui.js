'use strict';
/* Antarmuka: membaca input, memanggil jalankan(), menampilkan hasil. Tidak ada perhitungan di sini. */

(function () {
  // Shortcut pilih elemen DOM biar ngetiknya pendek
  function $(s) {
    return document.querySelector(s);
  }

  // Amankan karakter HTML (& dan <) sebelum ditempel ke innerHTML
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;');
  }

  // Render teks LaTeX pakai KaTeX; kalau KaTeX belum siap atau error, tampilkan teks mentahnya
  function M(tex, display = true) {
    if (window.katex) {
      try {
        return window.katex.renderToString(tex, {
          displayMode: display,
          throwOnError: false,
          strict: 'ignore',
        });
      } catch (e) {
        // kalau gagal render, lanjut ke fallback teks mentah
      }
    }
    return `<span class="raw">${esc(tex)}</span>`;
  }

  // Bungkus satu rumus LaTeX di dalam blok div.math
  function baris(tex) {
    return `<div class="math">${M(tex)}</div>`;
  }

  // Daftar tombol keyboard matematika virtual di bawah kotak soal
  const KEYS = [
    { l: 'x', v: 'x', a: 'x' },
    { l: 'x²', v: 'x^2', a: 'x kuadrat' },
    { l: 'xⁿ', v: '^', a: 'pangkat' },
    { l: '(', v: '(', a: 'kurung buka' },
    { l: ')', v: ')', a: 'kurung tutup' },
    { l: '⁄', v: '/', a: 'bagi, pecahan' },
    { l: '+', v: '+', a: 'tambah' },
    { l: '−', v: '-', a: 'kurang' },
    { l: '×', v: '*', a: 'kali' },
    { l: '.', v: '.', a: 'titik desimal' },
    { l: '⌫', act: 'bs', a: 'hapus satu karakter' },
    { l: 'Hapus', act: 'clear', a: 'kosongkan kotak' },
  ];

  // Daftar chip soal contoh biar user bisa langsung coba satu klik
  const CONTOH = [
    { e: '3x^2+8x+10' },
    { e: '(2x-3)^4' },
    { e: '3x(3x^2+1)^5' },
    { e: 'x/(1-2x^2)^4' },
    { e: 'x(x+1)' },
    { e: 'x(x+1)^5' },
    { e: '2x^2(4-3x)^3' },
    { e: 'x^2+x-3', lo: '0', hi: '1' },
    { e: '(2x+1)^3', lo: '-2', hi: '2' },
    { e: '8x^7+5', lo: '1', hi: '0' },
  ].map(c => {
    const lo = c.lo || '';
    const hi = c.hi || '';
    const labelBatas = (lo || hi) ? ` · ${lo}→${hi}` : '';
    return { lo: lo, hi: hi, ...c, l: c.e + labelBatas };
  });

  // Konfigurasi kolom isian untuk mode templat (selain ketik bebas)
  const TEMPLAT = {
    dasar: {
      hint: 'Bentuk: c₃x³ + c₂x² + c₁x + c₀ (kosong = 0)',
      prioritas: 'Rumus dasar',
      fields: [
        { id: 'k3', lbl: 'Koef. x³', def: '0' },
        { id: 'k2', lbl: 'Koef. x²', def: '3' },
        { id: 'k1', lbl: 'Koef. x', def: '-2' },
        { id: 'k0', lbl: 'Konstanta', def: '0' },
      ],
    },
    sub1: {
      hint: 'Bentuk: ∫ c(ax + b)ⁿ dx',
      prioritas: 'Substitusi',
      fields: [
        { id: 'c', lbl: 'Koef. c', def: '1' },
        { id: 'a', lbl: 'Koef. a', def: '2' },
        { id: 'b', lbl: 'Konstanta b', def: '1' },
        { id: 'n', lbl: 'Pangkat n', def: '3' },
      ],
    },
    sub2: {
      hint: 'Bentuk: ∫ cx(ax² + b)ⁿ dx',
      prioritas: 'Substitusi',
      fields: [
        { id: 'c', lbl: 'Koef. c', def: '1' },
        { id: 'a', lbl: 'Koef. a', def: '1' },
        { id: 'b', lbl: 'Konstanta b', def: '1' },
        { id: 'n', lbl: 'Pangkat n', def: '3' },
      ],
    },
    parsial: {
      hint: 'Bentuk: ∫ cx(ax + b)ⁿ dx',
      prioritas: 'Parsial',
      fields: [
        { id: 'c', lbl: 'Koef. c', def: '1' },
        { id: 'a', lbl: 'Koef. a', def: '1' },
        { id: 'b', lbl: 'Konstanta b', def: '1' },
        { id: 'n', lbl: 'Pangkat n', def: '1' },
      ],
    },
  };

  // Label status hasil verifikasi turunan
  const LABEL = { ok: 'Lulus', bad: 'Gagal', na: 'Tidak dapat dinilai' };

  // Cek apakah browser memenuhi media query tertentu (misal layar sentuh atau reduced-motion)
  function cocok(q) {
    return Boolean(window.matchMedia && window.matchMedia(q).matches);
  }

  const coarse = cocok('(pointer: coarse)'); // true kalau perangkat pakai layar sentuh
  let aktif = null; // nyimpen input yang terakhir difokuskan buat target keyboard simbol

  /* ---------- templat jenis integral ---------- */

  // Format pecahan Fr jadi string mentah "n/d" atau "n" untuk dirangkai ke teks soal
  function frRaw(f) {
    if (f.d === 1n) {
      return `${f.n}`;
    }
    return `${f.n}/${f.d}`;
  }

  // Ambil dan validasi angka dari satu kotak input templat berdasarkan id-nya
  function bacaAngka(id, bolehKosong) {
    const kotak = $(`#tpl-${id}`);
    const val = (kotak ? kotak.value : '').trim();

    if (val === '') {
      if (bolehKosong) {
        return ZERO;
      }
      throw new Tolak(
        'Lengkapi semua koefisien dan pangkat n.',
        'Isi kotak yang masih kosong dengan bilangan bulat atau pecahan.',
        id
      );
    }

    const f = parseFr(val);
    if (!f) {
      throw new Tolak(
        'Nilai koefisien atau pangkat bukan angka yang valid.',
        'Gunakan bilangan bulat atau pecahan, mis. 2, -1, atau 1/2.',
        id
      );
    }

    return f;
  }

  // Helper buat format koefisien pecahan di depan variabel x (biar rapi dan nggak pakai ternary panjang)
  function formatKoefDepan(f, varTeks) {
    if (f.isOne()) {
      return varTeks;
    }
    if (f.eq(-1)) {
      return '-' + varTeks;
    }
    if (f.isInt()) {
      return `${f.n}${varTeks}`;
    }
    const kali = varTeks ? '*' : '';
    return `(${frRaw(f)})${kali}${varTeks}`;
  }

  // Susun string rumus soal dari kotak templat yang dipilih user (atau langsung ambil ketikan bebas)
  function rakitTemplat() {
    const jenis = $('#f-jenis').value;
    if (jenis === 'auto') {
      return { teks: $('#f-soal').value, prioritas: null };
    }

    // Mode templat polinomial: gabungkan k3, k2, k1, k0 yang tidak nol
    if (jenis === 'dasar') {
      const daftarPangkat = [['k3', 3], ['k2', 2], ['k1', 1], ['k0', 0]];
      const suku = [];

      for (const [id, p] of daftarPangkat) {
        const nilai = bacaAngka(id, true);
        if (!nilai.isZero()) {
          suku.push([nilai, p]);
        }
      }

      if (suku.length === 0) {
        throw new Tolak(
          'Minimal satu koefisien polinomial harus tidak nol.',
          'Isi minimal satu koefisien dengan bilangan selain 0.',
          'k2'
        );
      }

      const potongan = suku.map(([f, p], i) => {
        const tanda = f.sign() < 0 ? '-' : (i > 0 ? '+' : '');
        const abs = f.abs();
        const varX = p === 0 ? '' : (p === 1 ? 'x' : `x^${p}`);

        let koef;
        if (p === 0) {
          koef = frRaw(abs);
        } else if (abs.isOne()) {
          koef = '';
        } else if (abs.isInt()) {
          koef = frRaw(abs);
        } else {
          koef = `(${frRaw(abs)})*`;
        }

        return `${tanda}${koef}${varX}`;
      });

      return { teks: potongan.join(''), prioritas: TEMPLAT.dasar.prioritas };
    }

    // Mode templat substitusi / parsial: baca c, a, b, n lalu rakit bentuk c·x^j·(ax^s + b)^n
    const c = bacaAngka('c', false);
    const a = bacaAngka('a', false);
    const b = bacaAngka('b', true);
    const nFr = bacaAngka('n', false);

    if (c.isZero()) {
      throw new Tolak('Koefisien c tidak boleh 0.', 'Isi c dengan bilangan selain 0.', 'c');
    }
    if (a.isZero()) {
      throw new Tolak('Koefisien a tidak boleh 0 untuk metode ini.', 'Isi a dengan bilangan selain 0.', 'a');
    }
    if (!nFr.isInt()) {
      throw new Tolak('Versi ini hanya mendukung pangkat n bilangan bulat.', 'Isi n dengan bilangan bulat, mis. 3 atau -1.', 'n');
    }

    const n = Number(nFr.n);
    const xVar = jenis === 'sub2' ? 'x^2' : 'x';
    const ax = formatKoefDepan(a, xVar);

    let bx = '';
    if (!b.isZero()) {
      bx = b.sign() > 0 ? `+${frRaw(b)}` : `-${frRaw(b.abs())}`;
    }

    let exp = '';
    if (n !== 1) {
      exp = n < 0 ? `^(${n})` : `^${n}`;
    }

    const punyaX = jenis === 'sub2' || jenis === 'parsial';
    const depan = formatKoefDepan(c, punyaX ? 'x' : '');

    return {
      teks: `${depan}(${ax}${bx})${exp}`,
      prioritas: TEMPLAT[jenis].prioritas,
    };
  }

  // Ganti tampilan form input antara mode ketik bebas dan mode templat berkolom
  function aturJenis(jenis) {
    const bebas = jenis === 'auto';
    $('#bebas-wrap').hidden = !bebas; // sembunyikan kotak ketik bebas kalau lagi mode templat

    const tpl = $('#tpl-wrap');
    tpl.hidden = bebas;

    if (bebas) {
      tpl.innerHTML = ''; // bersihin kotak templat biar nggak nyampah
      aktif = $('#f-soal');
      pratinjau();
      return;
    }

    // Render kotak-kotak input sesuai konfigurasi templat yang dipilih
    const cfg = TEMPLAT[jenis];
    const kolomHtml = cfg.fields.map(f =>
      `<div>`
      + `<label for="tpl-${f.id}">${esc(f.lbl)}</label>`
      + `<input id="tpl-${f.id}" type="text" autocomplete="off" spellcheck="false" value="${esc(f.def)}">`
      + `</div>`
    ).join('');

    tpl.innerHTML = `<p class="tpl-hint">${esc(cfg.hint)}</p><div class="tpl-grid">${kolomHtml}</div>`;
    aktif = $(`#tpl-${cfg.fields[0].id}`); // arahkan target keyboard ke kolom pertama templat
    pratinjau();
  }

  /* ---------- pratinjau soal ---------- */

  // Update pratinjau soal matematika secara live setiap kali user ngetik
  function pratinjau() {
    const loS = $('#f-lo').value.trim();
    const hiS = $('#f-hi').value.trim();
    let isi = null;
    let pesan = '';

    try {
      const built = rakitTemplat();
      if ($('#f-jenis').value !== 'auto') {
        $('#f-soal').value = built.teks;
      }
      isi = astTex(parse(built.teks));
    } catch (e) {
      if (!(e instanceof Tolak)) {
        throw e;
      }
      const sedangMengisi = $('#f-jenis').value !== 'auto' || $('#f-soal').value.trim() !== '';
      if (sedangMengisi) {
        pesan = e.reason;
      }
    }

    const kotak = R`\square`;
    function formatBatas(s) {
      if (!s) return kotak;
      const nilai = parseFr(s);
      return nilai ? fTex(nilai) : kotak;
    }

    const isiSoal = isi !== null ? isi : kotak;
    const tex = (loS || hiS)
      ? R`\int_{${formatBatas(loS)}}^{${formatBatas(hiS)}} ${isiSoal}\,dx`
      : R`\int ${isiSoal}\,dx`;

    const kelasPlaceholder = isi === null ? 'ph' : '';
    $('#soal').innerHTML = `<span class="${kelasPlaceholder}">${M(tex)}</span>`;
    $('#mini').textContent = pesan;
  }

  /* ---------- keyboard simbol ---------- */

  // Jalankan perubahan teks di posisi kursor input yang lagi aktif, lalu picu event 'input'
  function ubahIsi(fn) {
    const el = aktif || $('#f-soal');
    const s = el.selectionStart !== null ? el.selectionStart : el.value.length;
    const e = el.selectionEnd !== null ? el.selectionEnd : s;

    const [teks, posisi] = fn(el.value, s, e);
    el.value = teks;
    el.setSelectionRange(posisi, posisi); // kembalikan posisi kursor
    el.dispatchEvent(new Event('input', { bubbles: true })); // biar pratinjau langsung ikut ke-update

    if (!coarse) {
      el.focus({ preventScroll: true }); // di desktop jaga fokus tetep di input
    }
  }

  // Sisipkan teks/simbol di posisi kursor saat ini
  function sisip(txt) {
    ubahIsi((v, s, e) => [v.slice(0, s) + txt + v.slice(e), s + txt.length]);
  }

  // Hapus satu karakter sebelum kursor (atau hapus teks yang lagi diblok)
  function hapusSatu() {
    ubahIsi((v, s, e) => {
      const dari = s === e ? Math.max(0, s - 1) : s;
      return [v.slice(0, dari) + v.slice(e), dari];
    });
  }

  // Kosongkan seluruh isi kotak input yang aktif
  function kosongkan() {
    ubahIsi(() => ['', 0]);
  }

  /* ---------- tampilan hasil ---------- */

  // Bikin HTML tabel (dipakai di metode Tanzalin lengkap dengan warna pasangan & panah silang ↘)
  function tabelHtml(t) {
    const kepalaHtml = t.kepala.map(h => `<th scope="col">${esc(h)}</th>`).join('');

    const barisHtml = t.baris.map((r, i) => {
      const selHtml = r.map((c, k) => {
        // Cari indeks pasangan warna kalau opsi pasang aktif (kolom u ke kolom dv baris berikutnya)
        let pasangan = -1;
        if (t.pasang) {
          if (k === 1 && i < t.baris.length - 1) {
            pasangan = i;
          } else if (k === 2 && i > 0) {
            pasangan = i - 1;
          }
        }

        const kelasWarna = pasangan >= 0 ? ` class="pr pr${pasangan % 6}"` : '';
        const panah = (k === 1 && pasangan >= 0) ? '<span class="arr" aria-hidden="true">↘</span>' : '';
        return `<td${kelasWarna}>${M(c, false)}${panah}</td>`;
      }).join('');

      return `<tr>${selHtml}</tr>`;
    }).join('');

    return `<div class="table-wrap"><table><thead><tr>${kepalaHtml}</tr></thead><tbody>${barisHtml}</tbody></table></div>`;
  }

  // Bikin HTML satu item langkah pengerjaan (nomor, judul, penjelasan, rumus, opsional tabel)
  function langkahHtml(s, i) {
    const teksHtml = s.teks ? `<p>${esc(s.teks)}</p>` : '';
    const rumusHtml = (s.rumus || []).map(baris).join('');
    const tabel = s.tabel ? tabelHtml(s.tabel) : '';

    return `<li class="step">`
      + `<div class="num" aria-hidden="true">${i + 1}</div>`
      + `<div><h3>${esc(s.judul)}</h3>${teksHtml}${rumusHtml}${tabel}</div>`
      + `</li>`;
  }

  // Bikin HTML bagian hasil integral tentu F(b) - F(a) beserta catatannya
  function tentuHtml(t) {
    const rumusHtml = t.rumus.map(baris).join('');
    const catatanHtml = t.catatan.map(n => `<p class="note">${esc(n)}</p>`).join('');

    return `<div class="sub">Integral tentu</div>`
      + rumusHtml
      + `<div class="final math">${M(t.akhir)}</div>`
      + catatanHtml;
  }

  // Bikin HTML bagian verifikasi turunan F'(x) dan hasil perbandingan titik ujinya
  function cekHtml(v) {
    const turunHtml = v.turun ? v.turun.map(baris).join('') : '';
    const barisUjiHtml = v.baris.map(r => {
      if (r.takTerdefinisi) {
        return `<li>x = ${r.x}: tidak terdefinisi, dilewati</li>`;
      }
      const simbol = r.sama ? '✓' : '✗';
      return `<li>x = ${r.x}: F′ = ${fStr(r.turun)}, soal = ${fStr(r.asli)} ${simbol}</li>`;
    }).join('');

    return `<div class="sub">Verifikasi <span class="tag ${v.status}">${LABEL[v.status]}</span></div>`
      + `<div class="flow"><span class="pill">F(x)</span><span class="gap">↓ turunkan</span></div>`
      + turunHtml
      + `<p class="note">Bandingkan F′(x) dengan soal:</p>`
      + `<ul class="cek">${barisUjiHtml}</ul>`;
  }

  // Bikin HTML diagram alur ringkas di bagian atas kartu hasil
  function petaHtml(h) {
    const langkahPills = h.langkah.map((s, i) =>
      `<span class="pill"><b>${i + 1}</b>${esc(s.judul)}</span><span class="gap" aria-hidden="true">→</span>`
    ).join('');

    return `<div class="flow" aria-label="Alur langkah">${langkahPills}<span class="pill cek">Cek: turunkan</span></div>`;
  }

  // Rangkai satu kartu hasil lengkap untuk satu metode penyelesaian
  function kartuHtml(h) {
    const langkahList = h.langkah.map(langkahHtml).join('');
    const tentuPart = h.tentu ? tentuHtml(h.tentu) : '';

    return `<div class="card">`
      + `<h2>Cara: ${esc(h.nama)}</h2>`
      + petaHtml(h)
      + `<ol class="steps">${langkahList}</ol>`
      + `<div class="sub">Hasil integral tak tentu</div>`
      + `<div class="final math">${M(h.Ftex)}</div>`
      + tentuPart
      + cekHtml(h.verifikasi)
      + `</div>`;
  }

  const KOSONG = '<div class="card empty-state"><p>Masukkan soal di kiri lalu klik <strong>Selesaikan</strong>.</p></div>';

  // Bikin teks info metode yang lagi aktif ditampilkan
  function infoCara(nama) {
    return `Hasil menggunakan <strong>Cara ${esc(nama)}</strong>.`;
  }

  let hasilAktif = []; // nyimpen semua hasil metode yang berlaku buat dipakai pindah tab

  // Ganti tab metode yang sedang ditampilkan di panel hasil
  function pilihCara(idx) {
    const h = hasilAktif[idx];
    if (!h) return;

    const info = $('#mode-info');
    if (info) {
      info.innerHTML = infoCara(h.nama);
    }

    // Nyalakan status aktif cuma di tombol tab yang diklik
    $('#results').querySelectorAll('.tab').forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });

    const panel = $('#tab-panel');
    if (panel) {
      panel.innerHTML = kartuHtml(h); // render ulang isi kartu metode terpilih
    }
  }

  // Tampilkan hasil perhitungan atau pesan penolakan ke area #results
  function tampilkan(r) {
    const hasil = $('#results');

    if (r.ok) {
      hasilAktif = r.hasil;

      // Munculin tab pilihan cara hanya kalau ada lebih dari 1 metode yang berlaku
      let tabs = '';
      if (r.hasil.length > 1) {
        const tombolTabs = r.hasil.map((h, i) => {
          const aktifKelas = i === 0 ? ' active' : '';
          return `<button type="button" class="tab${aktifKelas}" role="tab" aria-selected="${i === 0}" data-i="${i}">Cara ${esc(h.nama)}</button>`;
        }).join('');
        tabs = `<div class="tabs" role="tablist" aria-label="Pilih cara">${tombolTabs}</div>`;
      }

      const rolePanel = r.hasil.length > 1 ? ' role="tabpanel"' : '';
      hasil.innerHTML = `<div class="mode-bar"><p class="mode-info" id="mode-info">${infoCara(r.hasil[0].nama)}</p>${tabs}</div>`
        + `<div id="tab-panel"${rolePanel}>${kartuHtml(r.hasil[0])}</div>`;
      return;
    }

    // Kalau input ditolak, saring alasan duplikat lalu tampilkan daftar alasan & sarannya
    hasilAktif = [];
    const unik = r.errs.filter((e, i) => r.errs.findIndex(x => x.reason === e.reason) === i);
    const listKosong = unik.map(() => '<li><div class="why"></div><div class="fix"></div></li>').join('');

    hasil.innerHTML = `<div class="card reject" role="alert"><h2>Input ditolak</h2><ul>${listKosong}</ul></div>`;
    hasil.querySelectorAll('li').forEach((li, i) => {
      li.children[0].textContent = unik[i].reason;
      li.children[1].textContent = unik[i].saran;
    });
  }

  // Bersihkan tanda error (aria-invalid) dari semua kotak input
  function hapusTanda() {
    document.querySelectorAll('input').forEach(i => i.removeAttribute('aria-invalid'));
  }

  // Inisialisasi halaman & pasang semua event listener setelah DOM siap
  document.addEventListener('DOMContentLoaded', () => {
    aktif = $('#f-soal');

    // Render tombol keyboard simbol dan chip soal contoh
    $('#kbd').innerHTML = KEYS.map((k, i) => {
      const kelasAct = k.act ? ' act' : '';
      const kelasClear = k.act === 'clear' ? ' clear' : '';
      return `<button type="button" class="key${kelasAct}${kelasClear}" data-i="${i}" aria-label="${k.a}">${k.l}</button>`;
    }).join('');

    $('#chips').innerHTML = '<span class="lbl">Contoh</span>' + CONTOH.map((c, i) =>
      `<button type="button" class="chip" data-i="${i}">${esc(c.l)}</button>`
    ).join('');

    pratinjau();

    // Tahan mousedown di keyboard virtual biar fokus kotak input nggak kabur
    $('#kbd').addEventListener('mousedown', e => e.preventDefault());

    // Tangani klik tombol keyboard virtual (backspace, clear, atau sisip simbol)
    $('#kbd').addEventListener('click', e => {
      const b = e.target.closest('.key');
      if (!b) return;

      const k = KEYS[Number(b.dataset.i)];
      if (k.act === 'bs') {
        hapusSatu();
      } else if (k.act === 'clear') {
        kosongkan();
      } else {
        sisip(k.v);
      }
    });

    // Tangani klik perpindahan tab metode penyelesaian
    $('#results').addEventListener('click', e => {
      const tab = e.target.closest('.tab');
      if (tab) {
        pilihCara(Number(tab.dataset.i));
      }
    });

    // Tangani pergantian dropdown jenis templat soal
    $('#f-jenis').addEventListener('change', e => {
      hapusTanda();
      aturJenis(e.target.value);
    });

    // Catat input mana yang terakhir difokuskan user
    $('#form').addEventListener('focusin', e => {
      if (e.target.tagName === 'INPUT') {
        aktif = e.target;
      }
    });

    // Hapus tanda error dan update pratinjau tiap kali isi input berubah
    $('#form').addEventListener('input', e => {
      e.target.removeAttribute('aria-invalid');
      pratinjau();
    });

    // Isi form otomatis pas user ngeklik salah satu chip contoh soal
    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('.chip');
      if (!b) return;

      const c = CONTOH[Number(b.dataset.i)];
      if ($('#f-jenis').value !== 'auto') {
        $('#f-jenis').value = 'auto';
        aturJenis('auto'); // balik ke mode bebas
      }

      $('#f-soal').value = c.e;
      $('#f-lo').value = c.lo;
      $('#f-hi').value = c.hi;

      hapusTanda();
      hasilAktif = [];
      $('#results').innerHTML = KOSONG;
      pratinjau();
    });

    // Tangani submit form saat tombol Selesaikan diklik
    $('#form').addEventListener('submit', e => {
      e.preventDefault();
      hapusTanda();

      let built;
      try {
        built = rakitTemplat(); // susun soal dari mode aktif
        if ($('#f-jenis').value !== 'auto') {
          $('#f-soal').value = built.teks;
        }
      } catch (err) {
        if (!(err instanceof Tolak)) {
          throw err;
        }
        const el = $(`#tpl-${err.field}`);
        if (el) {
          el.setAttribute('aria-invalid', 'true');
        }
        tampilkan({
          ok: false,
          errs: [{ field: err.field || 'soal', reason: err.reason, saran: err.saran }],
        });
        return;
      }

      const r = jalankan(built.teks, $('#f-lo').value, $('#f-hi').value, built.prioritas);

      if (!r.ok) {
        // Tandai kotak input yang bermasalah pakai aria-invalid
        r.errs.forEach(x => {
          let el;
          if (x.field === 'soal' && $('#f-jenis').value !== 'auto') {
            el = $('#tpl-n') || $('#tpl-k2');
          } else {
            const petaInput = { soal: '#f-soal', lo: '#f-lo', hi: '#f-hi' };
            el = $(petaInput[x.field]);
          }
          if (el) {
            el.setAttribute('aria-invalid', 'true');
          }
        });
      }

      tampilkan(r);

      // Di layar kecil (HP/tablet), otomatis scroll ke bagian hasil
      if (window.innerWidth < 900) {
        const gerak = cocok('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth';
        $('#results').scrollIntoView({ block: 'start', behavior: gerak });
      }
    });
  });

  /* KaTeX dimuat dengan defer: gambar ulang soal setelah selesai dimuat. */
  window.addEventListener('load', () => {
    if (window.katex) {
      pratinjau();
    }
  });
})();
