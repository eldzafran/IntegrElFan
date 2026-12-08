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
    { e: 'x(x+1)^5' }, { e: '2x^2(4-3x)^3' },
    { e: 'x^2+x-3', lo: '0', hi: '1' }, { e: '(2x+1)^3', lo: '-2', hi: '2' }, { e: '8x^7+5', lo: '1', hi: '0' },
  ].map(c => ({ lo: '', hi: '', ...c, l: c.e + (c.lo || c.hi ? ` · ${c.lo}→${c.hi}` : '') }));
  const LABEL = { ok: 'Lulus', bad: 'Gagal', na: 'Tidak dapat dinilai' };
  const cocok = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const coarse = cocok('(pointer: coarse)');
  let aktif = null;

  /* ---------- pratinjau soal ---------- */
  function pratinjau() {
    const teks = $('#f-soal').value, loS = $('#f-lo').value.trim(), hiS = $('#f-hi').value.trim();
    let isi = null, pesan = '';
    try { isi = astTex(parse(teks)); } catch (e) { if (!(e instanceof Tolak)) throw e; pesan = teks.trim() ? e.reason : ''; }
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
    ['#f-soal', '#f-lo', '#f-hi'].forEach(s => $(s).addEventListener('focus', e => { aktif = e.target; }));
    $('#form').addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); pratinjau(); });
    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const c = CONTOH[+b.dataset.i];
      $('#f-soal').value = c.e; $('#f-lo').value = c.lo; $('#f-hi').value = c.hi;
      hapusTanda(); hasilAktif = []; $('#results').innerHTML = KOSONG; pratinjau();
    });
    $('#form').addEventListener('submit', e => {
      e.preventDefault();
      hapusTanda();
      const r = jalankan($('#f-soal').value, $('#f-lo').value, $('#f-hi').value);
      if (!r.ok) r.errs.forEach(x => $({ soal: '#f-soal', lo: '#f-lo', hi: '#f-hi' }[x.field]).setAttribute('aria-invalid', 'true'));
      tampilkan(r);
      if (window.innerWidth < 900) {
        $('#results').scrollIntoView({ block: 'start', behavior: cocok('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' });
      }
    });
  });
  /* KaTeX dimuat dengan defer: gambar ulang soal setelah selesai dimuat. */
  window.addEventListener('load', () => { if (window.katex) pratinjau(); });
})();
