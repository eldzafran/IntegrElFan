'use strict';
/* Antarmuka: membaca input, memanggil jalankan(), menampilkan hasil. Tidak ada perhitungan di sini. */

(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const M = (tex, display = true) => {
    if (window.katex) {
      try { return window.katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore' }); } catch (e) { /* tampilkan teks mentah */ }
    }
    return `<span class="raw">${esc(tex)}</span>`;
  };
  const baris = tex => `<div class="math">${M(tex)}</div>`;

  const KEYS = [
    { l: 'x', v: 'x', a: 'x' }, { l: 'x²', v: 'x^2', a: 'x kuadrat' }, { l: 'xⁿ', v: '^', a: 'pangkat' },
    { l: '(', v: '(', a: 'kurung buka' }, { l: ')', v: ')', a: 'kurung tutup' }, { l: '⁄', v: '/', a: 'bagi, pecahan' },
    { l: '+', v: '+', a: 'tambah' }, { l: '−', v: '-', a: 'kurang' }, { l: '×', v: '*', a: 'kali' },
    { l: '.', v: '.', a: 'titik desimal' }, { l: '⌫', act: 'bs', a: 'hapus satu karakter' }, { l: 'Hapus', act: 'clear', a: 'kosongkan kotak' },
  ];
  const CONTOH = [
    { e: '3x^2+8x+10' }, { e: '(2x-3)^4' }, { e: '3x(3x^2+1)^5' }, { e: 'x/(1-2x^2)^4' },
    { e: 'x(x+1)' }, { e: 'x(x+1)^5' }, { e: '2x^2(4-3x)^3' },
    { e: 'x^2+x-3', lo: '0', hi: '1' }, { e: '(2x+1)^3', lo: '-2', hi: '2' }, { e: '8x^7+5', lo: '1', hi: '0' },
  ].map(c => ({ lo: '', hi: '', ...c, l: c.e + (c.lo || c.hi ? ` · ${c.lo}→${c.hi}` : '') }));
  const TEMPLAT = {
    dasar: {
      hint: 'Bentuk: c₃x³ + c₂x² + c₁x + c₀ (kosong = 0)',
      prioritas: 'Rumus dasar',
      fields: [{ id: 'k3', lbl: 'Koef. x³', def: '0' }, { id: 'k2', lbl: 'Koef. x²', def: '3' }, { id: 'k1', lbl: 'Koef. x', def: '-2' }, { id: 'k0', lbl: 'Konstanta', def: '0' }],
    },
    sub1: {
      hint: 'Bentuk: ∫ c(ax + b)ⁿ dx',
      prioritas: 'Substitusi',
      fields: [{ id: 'c', lbl: 'Koef. c', def: '1' }, { id: 'a', lbl: 'Koef. a', def: '2' }, { id: 'b', lbl: 'Konstanta b', def: '1' }, { id: 'n', lbl: 'Pangkat n', def: '3' }],
    },
    sub2: {
      hint: 'Bentuk: ∫ cx(ax² + b)ⁿ dx',
      prioritas: 'Substitusi',
      fields: [{ id: 'c', lbl: 'Koef. c', def: '1' }, { id: 'a', lbl: 'Koef. a', def: '1' }, { id: 'b', lbl: 'Konstanta b', def: '1' }, { id: 'n', lbl: 'Pangkat n', def: '3' }],
    },
    parsial: {
      hint: 'Bentuk: ∫ cx(ax + b)ⁿ dx',
      prioritas: 'Parsial',
      fields: [{ id: 'c', lbl: 'Koef. c', def: '1' }, { id: 'a', lbl: 'Koef. a', def: '1' }, { id: 'b', lbl: 'Konstanta b', def: '1' }, { id: 'n', lbl: 'Pangkat n', def: '1' }],
    },
  };
  const LABEL = { ok: 'Lulus', bad: 'Gagal', na: 'Tidak dapat dinilai' };
  const cocok = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const coarse = cocok('(pointer: coarse)');
  let aktif = null;

  /* ---------- templat jenis integral ---------- */
  const frRaw = f => (f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`);
  const bacaAngka = (id, bolehKosong) => {
    const val = ($(`#tpl-${id}`)?.value ?? '').trim();
    if (val === '') {
      if (bolehKosong) return ZERO;
      throw new Tolak('Lengkapi semua koefisien dan pangkat n.', 'Isi kotak yang masih kosong dengan bilangan bulat atau pecahan.', id);
    }
    const f = parseFr(val);
    if (!f) throw new Tolak('Nilai koefisien atau pangkat bukan angka yang valid.', 'Gunakan bilangan bulat atau pecahan, mis. 2, -1, atau 1/2.', id);
    return f;
  };

  function rakitTemplat() {
    const jenis = $('#f-jenis').value;
    if (jenis === 'auto') return { teks: $('#f-soal').value, prioritas: null };
    if (jenis === 'dasar') {
      const suku = [['k3', 3], ['k2', 2], ['k1', 1], ['k0', 0]]
        .map(([id, p]) => [bacaAngka(id, true), p]).filter(([f]) => !f.isZero());
      if (!suku.length) throw new Tolak('Minimal satu koefisien polinomial harus tidak nol.', 'Isi minimal satu koefisien dengan bilangan selain 0.', 'k2');
      const teks = suku.map(([f, p], i) => {
        const tanda = f.sign() < 0 ? '-' : i ? '+' : '';
        const abs = f.abs();
        const koef = p === 0 ? frRaw(abs) : abs.isOne() ? '' : abs.isInt() ? frRaw(abs) : `(${frRaw(abs)})*`;
        const varX = p === 0 ? '' : p === 1 ? 'x' : `x^${p}`;
        return `${tanda}${koef}${varX}`;
      }).join('');
      return { teks, prioritas: TEMPLAT.dasar.prioritas };
    }
    const c = bacaAngka('c', false), a = bacaAngka('a', false), b = bacaAngka('b', true), nFr = bacaAngka('n', false);
    if (c.isZero()) throw new Tolak('Koefisien c tidak boleh 0.', 'Isi c dengan bilangan selain 0.', 'c');
    if (a.isZero()) throw new Tolak('Koefisien a tidak boleh 0 untuk metode ini.', 'Isi a dengan bilangan selain 0.', 'a');
    if (!nFr.isInt()) throw new Tolak('Versi ini hanya mendukung pangkat n bilangan bulat.', 'Isi n dengan bilangan bulat, mis. 3 atau -1.', 'n');
    const n = Number(nFr.n);
    const xVar = jenis === 'sub2' ? 'x^2' : 'x';
    const ax = a.isOne() ? xVar : a.eq(-1) ? `-${xVar}` : a.isInt() ? `${a.n}${xVar}` : `(${frRaw(a)})*${xVar}`;
    const bx = b.isZero() ? '' : b.sign() > 0 ? `+${frRaw(b)}` : `-${frRaw(b.abs())}`;
    const exp = n === 1 ? '' : n < 0 ? `^(${n})` : `^${n}`;
    const hasX = jenis === 'sub2' || jenis === 'parsial';
    const depan = hasX
      ? (c.isOne() ? 'x' : c.eq(-1) ? '-x' : c.isInt() ? `${c.n}x` : `(${frRaw(c)})*x`)
      : (c.isOne() ? '' : c.eq(-1) ? '-' : c.isInt() ? `${c.n}` : `(${frRaw(c)})*`);
    return { teks: `${depan}(${ax}${bx})${exp}`, prioritas: TEMPLAT[jenis].prioritas };
  }

  function aturJenis(jenis) {
    const bebas = jenis === 'auto';
    $('#bebas-wrap').hidden = !bebas;
    const tpl = $('#tpl-wrap');
    tpl.hidden = bebas;
    if (bebas) {
      tpl.innerHTML = '';
      aktif = $('#f-soal');
      pratinjau();
      return;
    }
    const cfg = TEMPLAT[jenis];
    tpl.innerHTML = `<p class="tpl-hint">${esc(cfg.hint)}</p><div class="tpl-grid">${cfg.fields.map(f =>
      `<div><label for="tpl-${f.id}">${esc(f.lbl)}</label><input id="tpl-${f.id}" type="text" autocomplete="off" spellcheck="false" value="${esc(f.def)}"></div>`
    ).join('')}</div>`;
    aktif = $(`#tpl-${cfg.fields[0].id}`);
    pratinjau();
  }

  /* ---------- pratinjau soal ---------- */
  function pratinjau() {
    const loS = $('#f-lo').value.trim(), hiS = $('#f-hi').value.trim();
    let isi = null, pesan = '';
    try {
      const { teks } = rakitTemplat();
      if ($('#f-jenis').value !== 'auto') $('#f-soal').value = teks;
      isi = astTex(parse(teks));
    } catch (e) {
      if (!(e instanceof Tolak)) throw e;
      pesan = $('#f-jenis').value !== 'auto' || $('#f-soal').value.trim() ? e.reason : '';
    }
    const kotak = R`\square`, angka = s => (s ? (parseFr(s) ? fTex(parseFr(s)) : kotak) : kotak);
    const tex = loS || hiS ? R`\int_{${angka(loS)}}^{${angka(hiS)}} ${isi ?? kotak}\,dx` : R`\int ${isi ?? kotak}\,dx`;
    $('#soal').innerHTML = `<span class="${isi === null ? 'ph' : ''}">${M(tex)}</span>`;
    $('#mini').textContent = pesan;
  }

  /* ---------- keyboard simbol ---------- */
  function ubahIsi(fn) {
    const el = aktif || $('#f-soal');
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    const [teks, posisi] = fn(el.value, s, e);
    el.value = teks; el.setSelectionRange(posisi, posisi);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (!coarse) el.focus({ preventScroll: true });
  }
  const sisip = txt => ubahIsi((v, s, e) => [v.slice(0, s) + txt + v.slice(e), s + txt.length]);
  const hapusSatu = () => ubahIsi((v, s, e) => { const dari = s === e ? Math.max(0, s - 1) : s; return [v.slice(0, dari) + v.slice(e), dari]; });
  const kosongkan = () => ubahIsi(() => ['', 0]);

  /* ---------- tampilan hasil ---------- */
  const tabelHtml = t => `<div class="table-wrap"><table><thead><tr>${t.kepala.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${t.baris.map((r, i) => `<tr>${r.map((c, k) => {
      const pr = t.pasang ? (k === 1 && i < t.baris.length - 1 ? i : k === 2 && i > 0 ? i - 1 : -1) : -1;
      return `<td${pr >= 0 ? ` class="pr pr${pr % 6}"` : ''}>${M(c, false)}${k === 1 && pr >= 0 ? '<span class="arr" aria-hidden="true">↘</span>' : ''}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;

  const langkahHtml = (s, i) => `<li class="step"><div class="num" aria-hidden="true">${i + 1}</div><div>
    <h3>${esc(s.judul)}</h3>${s.teks ? `<p>${esc(s.teks)}</p>` : ''}${(s.rumus || []).map(baris).join('')}${s.tabel ? tabelHtml(s.tabel) : ''}</div></li>`;

  const tentuHtml = t => `<div class="sub">Integral tentu</div>${t.rumus.map(baris).join('')}
    <div class="final math">${M(t.akhir)}</div>${t.catatan.map(n => `<p class="note">${esc(n)}</p>`).join('')}`;

  const cekHtml = v => `<div class="sub">Verifikasi <span class="tag ${v.status}">${LABEL[v.status]}</span></div>
    <div class="flow"><span class="pill">F(x)</span><span class="gap">↓ turunkan</span></div>
    ${v.turun ? v.turun.map(baris).join('') : ''}
    <p class="note">Bandingkan F′(x) dengan soal:</p><ul class="cek">${v.baris.map(r => `<li>x = ${r.x}: ${r.takTerdefinisi
      ? 'tidak terdefinisi, dilewati' : `F′ = ${fStr(r.turun)}, soal = ${fStr(r.asli)} ${r.sama ? '✓' : '✗'}`}</li>`).join('')}</ul>`;

  const petaHtml = h => `<div class="flow" aria-label="Alur langkah">${h.langkah.map((s, i) =>
    `<span class="pill"><b>${i + 1}</b>${esc(s.judul)}</span><span class="gap" aria-hidden="true">→</span>`).join('')}<span class="pill cek">Cek: turunkan</span></div>`;

  const kartuHtml = h => `<div class="card"><h2>Cara: ${esc(h.nama)}</h2>${petaHtml(h)}
    <ol class="steps">${h.langkah.map(langkahHtml).join('')}</ol>
    <div class="sub">Hasil integral tak tentu</div><div class="final math">${M(h.Ftex)}</div>
    ${h.tentu ? tentuHtml(h.tentu) : ''}${cekHtml(h.verifikasi)}</div>`;

  const KOSONG = '<div class="card empty-state"><p>Masukkan soal di kiri lalu klik <strong>Selesaikan</strong>.</p></div>';
  const infoCara = nama => `Hasil menggunakan <strong>Cara ${esc(nama)}</strong>.`;
  let hasilAktif = [];

  function pilihCara(idx) {
    const h = hasilAktif[idx];
    if (!h) return;
    const info = $('#mode-info');
    if (info) info.innerHTML = infoCara(h.nama);
    $('#results').querySelectorAll('.tab').forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const panel = $('#tab-panel');
    if (panel) panel.innerHTML = kartuHtml(h);
  }

  function tampilkan(r) {
    const hasil = $('#results');
    if (r.ok) {
      hasilAktif = r.hasil;
      const tabs = r.hasil.length > 1
        ? `<div class="tabs" role="tablist" aria-label="Pilih cara">${r.hasil.map((h, i) => `<button type="button" class="tab${i === 0 ? ' active' : ''}" role="tab" aria-selected="${i === 0}" data-i="${i}">Cara ${esc(h.nama)}</button>`).join('')}</div>`
        : '';
      hasil.innerHTML = `<div class="mode-bar"><p class="mode-info" id="mode-info">${infoCara(r.hasil[0].nama)}</p>${tabs}</div><div id="tab-panel"${r.hasil.length > 1 ? ' role="tabpanel"' : ''}>${kartuHtml(r.hasil[0])}</div>`;
      return;
    }
    hasilAktif = [];
    const unik = r.errs.filter((e, i) => r.errs.findIndex(x => x.reason === e.reason) === i);
    hasil.innerHTML = `<div class="card reject" role="alert"><h2>Input ditolak</h2><ul>${unik.map(() => '<li><div class="why"></div><div class="fix"></div></li>').join('')}</ul></div>`;
    hasil.querySelectorAll('li').forEach((li, i) => { li.children[0].textContent = unik[i].reason; li.children[1].textContent = unik[i].saran; });
  }

  const hapusTanda = () => document.querySelectorAll('input').forEach(i => i.removeAttribute('aria-invalid'));

  document.addEventListener('DOMContentLoaded', () => {
    aktif = $('#f-soal');
    $('#kbd').innerHTML = KEYS.map((k, i) => `<button type="button" class="key${k.act ? ' act' : ''}${k.act === 'clear' ? ' clear' : ''}" data-i="${i}" aria-label="${k.a}">${k.l}</button>`).join('');
    $('#chips').innerHTML = '<span class="lbl">Contoh</span>' + CONTOH.map((c, i) => `<button type="button" class="chip" data-i="${i}">${esc(c.l)}</button>`).join('');
    pratinjau();

    $('#kbd').addEventListener('mousedown', e => e.preventDefault());
    $('#kbd').addEventListener('click', e => {
      const b = e.target.closest('.key'); if (!b) return;
      const k = KEYS[+b.dataset.i];
      if (k.act === 'bs') hapusSatu(); else if (k.act === 'clear') kosongkan(); else sisip(k.v);
    });
    $('#results').addEventListener('click', e => {
      const tab = e.target.closest('.tab');
      if (tab) pilihCara(+tab.dataset.i);
    });
    $('#f-jenis').addEventListener('change', e => {
      hapusTanda();
      aturJenis(e.target.value);
    });
    $('#form').addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') aktif = e.target; });
    $('#form').addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); pratinjau(); });
    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const c = CONTOH[+b.dataset.i];
      if ($('#f-jenis').value !== 'auto') { $('#f-jenis').value = 'auto'; aturJenis('auto'); }
      $('#f-soal').value = c.e; $('#f-lo').value = c.lo; $('#f-hi').value = c.hi;
      hapusTanda(); hasilAktif = []; $('#results').innerHTML = KOSONG; pratinjau();
    });
    $('#form').addEventListener('submit', e => {
      e.preventDefault();
      hapusTanda();
      let built;
      try {
        built = rakitTemplat();
        if ($('#f-jenis').value !== 'auto') $('#f-soal').value = built.teks;
      } catch (err) {
        if (!(err instanceof Tolak)) throw err;
        const el = $(`#tpl-${err.field}`);
        if (el) el.setAttribute('aria-invalid', 'true');
        tampilkan({ ok: false, errs: [{ field: err.field || 'soal', reason: err.reason, saran: err.saran }] });
        return;
      }
      const r = jalankan(built.teks, $('#f-lo').value, $('#f-hi').value, built.prioritas);
      if (!r.ok) {
        r.errs.forEach(x => {
          const el = x.field === 'soal' && $('#f-jenis').value !== 'auto'
            ? ($('#tpl-n') || $('#tpl-k2'))
            : $({ soal: '#f-soal', lo: '#f-lo', hi: '#f-hi' }[x.field]);
          if (el) el.setAttribute('aria-invalid', 'true');
        });
      }
      tampilkan(r);
      if (window.innerWidth < 900) {
        $('#results').scrollIntoView({ block: 'start', behavior: cocok('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' });
      }
    });
  });
  /* KaTeX dimuat dengan defer: gambar ulang soal setelah selesai dimuat. */
  window.addEventListener('load', () => { if (window.katex) pratinjau(); });
})();
