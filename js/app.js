(function () {
  'use strict';
  const L = window.Logik, Api = window.Api, Carta = window.Carta, Laporan = window.Laporan, Gerak = window.Gerak;
  const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idBaru = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  const unik = a => [...new Set(a)];
  const TP = ['1', '2', '3', '4', '5', '6', 'TH'], labelTp = t => t === 'TH' ? 'TH' : 'TP' + t;
  const app = $('#app');

  const IKON = {
    utama: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', isi: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', rekod: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',
    analisis: 'M5 20v-7M12 20V5M19 20V10', tetapan: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6', kamera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'
  };
  const ikon = n => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[n]}"/></svg>`;
  /** Bunga raya: lima kelopak dan debunga. */
  const bunga = kelas => `<svg class="bunga ${kelas}" viewBox="0 0 100 100" aria-hidden="true">${[0, 72, 144, 216, 288].map(a =>
    `<g transform="rotate(${a} 50 50)"><g class="kelopak"><path d="M50 52C28 40 19 17 35 7c5-3 10 1 15-2 5 3 10-1 15 2 16 10 7 33-15 45z"/><path class="urat" d="M50 46V20M46 40 39 22M54 40l7-18"/></g></g>`).join('')}
    <circle class="tengah" cx="50" cy="50" r="8"/><g class="debunga"><path d="M50 50 67 27"/><circle cx="67" cy="27" r="3.4"/><circle cx="61" cy="28" r="2.6"/><circle cx="68" cy="34" r="2.6"/><circle cx="72" cy="23" r="2.6"/></g></svg>`;
  const TAB = [['utama', 'Utama'], ['isi', 'Pengisian'], ['rekod', 'Rekod'], ['analisis', 'Analisis'], ['tetapan', 'Tetapan']];

  let S;
  const mulaS = () => ({ tab: 'utama', guru: null, tetapan: {}, kelas: [], dskp: [], rekod: [], amaran: '', borang: null, buka: false, detail: null, profil: null, jejak: [], semuaTh: false, versi: 1, sub: '', liput: { kelas: '', tingkatan: '', subjek: '', belum: false },
    akhir: [], akhirPilih: { kelas: '', subjek: '' }, akhirUbah: {}, foto: new Map(),
    tapisRekod: { cari: '', kelas: '', subjek: '', th: false }, tapisan: {}, uji: null, gambar: [], menghantar: false });
  S = mulaS();

  /* ---------- Umum ---------- */
  let pemasa;
  function maklum(t, jenis) {
    const m = $('#makluman');
    m.textContent = t; m.className = 'tunjuk ' + (jenis || '');
    if (jenis === 'ralat') Gerak.goncang(m); else Gerak.naik(m);
    clearTimeout(pemasa); pemasa = setTimeout(() => { m.className = ''; }, jenis === 'ralat' ? 7000 : 3500);
  }
  function tangani(e) {
    if (e.kod === 'LOGIN') return paparLogin(e.message);
    if (!e.kod) console.error(e);
    maklum(e.kod ? e.message : 'Berlaku ralat dalam app. Muat semula halaman.', 'ralat');
  }
  const bekerja = (btn, teks) => { btn.classList.add('kerja'); btn.innerHTML = `${bunga('putar')}<span>${esc(teks)}</span>`; };
  async function sibuk(btn, teks, fn) {
    if (btn.disabled) return;
    const asal = btn.textContent, isi = $('#isi'), kotak = btn.getBoundingClientRect(), m = $('#makluman');
    btn.disabled = true; m.className = ''; bekerja(btn, teks);
    if (isi) isi.inert = true; // elak perubahan yang tidak ikut disimpan
    try {
      await fn();
      if (m.classList.contains('tunjuk') && !m.classList.contains('ralat')) { m.classList.add('siap'); if (btn.id !== 'padam') Gerak.letup(kotak); }
    } catch (e) { tangani(e); Gerak.goncang(btn); }
    finally { btn.disabled = false; btn.classList.remove('kerja'); btn.textContent = asal; if (isi) isi.inert = false; }
  }
  const pilihan = (senarai, nilai, kosong) => `<option value="">${esc(kosong)}</option>` + senarai.map(x => {
    const [v, t] = Array.isArray(x) ? x : [x, x];
    return `<option value="${esc(v)}"${v === nilai ? ' selected' : ''}>${esc(t)}</option>`;
  }).join('');
  const medan = (label, isi, nota) => `<label class="medan"><span>${label}</span>${isi}${nota ? `<small>${nota}</small>` : ''}</label>`;

  /* ---------- Login ---------- */
  function paparLogin(mesej) {
    app.className = 'luar';
    app.innerHTML = `<main class="login">${bunga('b1')}<h1>Rekod Perkembangan Murid</h1>
      ${Api.sedia() ? `<form id="login"><p class="mesej" role="alert">${esc(mesej)}</p>
      ${medan('Email', '<input type="email" name="email" autocomplete="username" required>')}
      ${medan('Kata laluan', '<input type="password" name="kata" autocomplete="current-password" required>')}
      <button class="btn utama">Log masuk</button><p class="nota">Lupa kata laluan? Hubungi pentadbir app anda.</p></form>`
      : '<p>App belum disambungkan. Isi <code>js/config.js</code> mengikut panduan pemasangan.</p>'}</main>`;
    const f = $('#login');
    if (f) f.onsubmit = e => {
      e.preventDefault();
      const btn = $('button', f), kata = f.kata.value;
      if (btn.disabled) return;
      btn.disabled = true; bekerja(btn, 'Log masuk…');
      Api.login(f.email.value.trim(), kata).then(() => {
        Gerak.tutupTirai(btn.getBoundingClientRect(), `${bunga('b1 putar')}<p>Memuatkan data kelas…</p>`);
        return muat().finally(Gerak.bukaTirai);
      }).catch(r => { $('.mesej').textContent = r.message; btn.disabled = false; btn.classList.remove('kerja'); btn.textContent = 'Log masuk'; Gerak.goncang(f); });
    };
  }

  async function muat() {
    // Kekalkan borang dan gambar dalam ingatan jika guru yang sama log masuk semula.
    if (S.guru && S.guru.email !== Api.email()) S = mulaS();
    app.className = 'luar'; app.innerHTML = '<div class="muat">' + bunga('b1 putar') + '<p>Memuatkan data kelas…</p></div>';
    try {
      const [m, rekod, dskp, akhir] = await Promise.all([Api.panggil('mula'), Api.panggil('senaraiRekod').catch(e => { if (['KONGSI', 'TETAPAN'].includes(e.kod)) return { gagal: e.message }; throw e; }),
        Api.panggil('dskp').catch(e => { if (['KONGSI', 'DSKP'].includes(e.kod)) return { gagal: e.message }; throw e; }),
        Api.panggil('senaraiAkhir').catch(e => { if (['AKSI', 'KONGSI', 'TETAPAN'].includes(e.kod)) return []; throw e; })]);
      Object.assign(S, { versi: m.versi || 1, guru: m.guru, tetapan: m.tetapan, kelas: m.kelas, akaunPusat: m.akaunPusat,
        amaran: [m.amaran, rekod.gagal, dskp.gagal, (m.versi || 1) < 3 && 'Backend masih versi lama, jadi sebahagian fungsi baharu belum aktif. Pentadbir perlu kemas kini Kod.gs.'].filter(Boolean).join(' '), rekod: rekod.gagal ? [] : rekod, dskp: dskp.gagal ? [] : dskp, akhir });
      if (!S.borang) S.borang = bacaDraf();
      kerangka();
    } catch (e) {
      if (e.kod === 'LOGIN') return paparLogin(e.message);
      if (!e.kod) console.error(e);
      app.innerHTML = `<main class="login"><h1>Data tidak dapat dimuatkan</h1><p>${esc(e.kod ? e.message : 'Berlaku ralat dalam app.')}</p><button class="btn utama" id="cuba">Cuba lagi</button><button class="btn lut" id="keluar">Log keluar</button></main>`;
      $('#cuba').onclick = muat; $('#keluar').onclick = keluar;
    }
  }
  function keluar() {
    if (Object.keys(S.akhirUbah).length && !confirm('TP keseluruhan yang dipilih belum disimpan. Log keluar juga?')) return;
    if ((S.gambar.length || (S.borang && S.borang.murid.some(m => m.gambar.length))) && !confirm('Ada gambar yang belum dihantar dan akan hilang. Log keluar juga?')) return;
    Api.logout(); S = mulaS(); paparLogin('');
  }

  function kerangka() {
    app.className = 'dalam';
    app.innerHTML = `<nav aria-label="Menu utama">${TAB.map(([k, n]) => `<button type="button" data-tab="${k}">${ikon(k)}<span>${n}</span></button>`).join('')}</nav><div class="badan"><div id="giliran"></div><main id="isi" tabindex="-1"></main></div>`;
    $('nav').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) pergi(b.dataset.tab); };
    halamanLalu = null; papar(); paparGiliran();
  }
  function pergi(tab) { S.tab = tab; S.detail = S.profil = null; S.jejak = []; S.sub = ''; S.buka = false; papar(); scrollTo(0, 0); $('#isi').focus({ preventScroll: true }); }
  /** Kedudukan halaman semasa; perubahan padanya mencetuskan animasi pertukaran halaman. */
  let halamanLalu = null;
  function kedudukan() {
    const p = S.profil, dalam = [S.sub, S.buka, S.detail && S.detail.id, S.detail && S.detail.betul, !S.detail && p && p.kelas + p.nama, !S.detail && p && (p.tukar || p.laporan)];
    return { kunci: JSON.stringify([S.tab, ...dalam.map(x => typeof x === 'object' ? Boolean(x) : x)]), tab: TAB.findIndex(x => x[0] === S.tab), dalam: S.jejak.length * 10 + dalam.filter(Boolean).length };
  }
  function papar() {
    $$('nav [data-tab]').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === S.tab));
    const isi = $('#isi');
    isi.className = 'p-' + S.tab;
    isi.onclick = isi.onkeydown = isi.oninput = isi.onchange = isi.onsubmit = null;
    PAPAR[S.tab](isi);
    const kini = kedudukan(), lalu = halamanLalu; halamanLalu = kini;
    if (lalu && lalu.kunci !== kini.kunci) Gerak.halaman(isi, (kini.dalam - lalu.dalam || kini.tab - lalu.tab) < 0 ? -1 : 1);
  }

  /* ---------- Navigasi rekod dan profil: Kembali membawa ke tempat asal ---------- */
  const salinRekod = id => { const r = S.rekod.find(x => x.id === id); return r && { ...r, murid: r.murid.map(m => ({ ...m, gambar: [] })) }; };
  const simpanJejak = () => S.jejak.push({ tab: S.tab, profil: S.profil, id: S.detail && S.detail.id, y: scrollY });
  function bukaRekod(id) {
    const r = salinRekod(id); if (!r) return;
    simpanJejak(); S.tab = 'rekod'; S.detail = r; papar(); scrollTo(0, 0);
  }
  function bukaProfil(kelas, nama) {
    simpanJejak(); S.tab = 'rekod'; S.detail = null; S.profil = { kelas, nama }; papar(); scrollTo(0, 0);
  }
  function kembali() {
    let j = S.jejak.pop();
    while (j && j.id && !salinRekod(j.id)) j = S.jejak.pop(); // rekod itu sudah dipadam
    S.tab = j ? j.tab : 'rekod'; S.profil = j ? j.profil : null; S.detail = j && j.id ? salinRekod(j.id) : null;
    papar(); scrollTo(0, j ? j.y : 0);
  }
  const butangProfil = (kelas, nama, teks) => `<button type="button" class="nama" data-profil="${esc(nama)}" data-kelas="${esc(kelas)}">${esc(teks || nama)}</button>`;
  function klikProfil(e) {
    const b = e.target.closest('[data-profil]'); if (!b) return false;
    bukaProfil(b.dataset.kelas, b.dataset.profil); return true;
  }

  /* ---------- 1. Utama ---------- */
  function bahagianTh() {
    if (!S.rekod.length) return '';
    const t = L.thTertunggak(S.rekod);
    if (!t.bilMurid) return `<section class="th beres">${bunga('b3')}<div><h2>Tiada TH tertunggak</h2><p>Semua murid yang direkod sudah ada TP.</p></div></section>`;
    const had = S.semuaTh ? t.senarai : t.senarai.slice(0, 3);
    return `<section class="th"><h2>${t.bilMurid} murid belum ditaksir</h2><p>Tekan untuk beri TP kepada murid yang TH.</p><ul class="senarai">${had.map(x =>
      `<li><button type="button" data-buka="${esc(x.rekod.id)}"><span class="kepala"><b>${esc(x.rekod.kelas)}</b> ${esc(x.rekod.subjek)}</span><span class="siapa">${esc(x.nama.join(', '))}</span><span class="bawah sebaris">${L.tarikhPendek(x.rekod.tarikh)}, ${esc(x.rekod.sp)}</span></button></li>`).join('')}</ul>
      ${t.senarai.length > had.length ? `<button type="button" class="btn lut" id="semuaTh">Tunjuk ${t.senarai.length - had.length} rekod lagi</button>` : ''}</section>`;
  }
  function paparUtama(isi) {
    const k = L.sekarang(), t = S.tetapan, m = L.mingguSekolah(k.tarikh, t), awal = L.awalMinggu(k.tarikh, Number(t.hariMula ?? 1));
    const hari = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = L.tambahHari(awal, i), kelas = [d === k.tarikh ? 'kini' : '', i > 4 ? 'hujung' : '', L.cariCuti(d, t.cuti) ? 'cuti' : ''].join(' ');
      return `<li class="${kelas}"${d === k.tarikh ? ' aria-current="date"' : ''}><span>${L.namaHari(d).slice(0, 3)}</span><b>${+d.slice(8)}</b></li>`;
    }).join('');
    isi.innerHTML = `<section class="muka">${bunga('b1')}${bunga('b2')}${bunga('b3')}<h1>Selamat Datang ke Rekod Perkembangan Murid</h1><p class="tag">${esc(S.guru.nama || S.guru.email)}</p>
      <p class="jam"><time id="jam">${k.masa}</time><span id="saat">${k.saat}</span></p>
      <p class="tarikh">${L.namaHari(k.tarikh)}, ${L.tarikhPanjang(k.tarikh)}</p></section>
      <section class="minggu"><h2>${m.jenis === 'kosong' ? 'Minggu persekolahan' : esc(L.teksMinggu(m))}</h2>
      ${m.jenis === 'kosong' ? '<p>Isi tarikh mula sesi untuk melihat minggu persekolahan. <button class="pautan" data-pergi="tetapan">Buka Tetapan</button></p>' : ''}
      <ol>${hari}</ol></section>${bahagianTh()}${S.amaran ? `<p class="amaran">${esc(S.amaran)} <button class="pautan" data-pergi="tetapan">Buka Tetapan</button></p>` : ''}`;
    isi.dataset.tarikh = k.tarikh;
    isi.onclick = e => {
      const b = e.target.closest('[data-pergi]'); if (b) return pergi(b.dataset.pergi);
      if (e.target.id === 'semuaTh') { S.semuaTh = true; const y = scrollY; papar(); scrollTo(0, y); } else bukaKad(e);
    };
  }
  setInterval(() => {
    const j = $('#jam'); if (!j) return;
    const k = L.sekarang();
    if ($('#isi').dataset.tarikh !== k.tarikh) return papar();
    j.textContent = k.masa; $('#saat').textContent = k.saat;
  }, 1000);

  /* ---------- Baris murid, dikongsi oleh borang dan rekod ---------- */
  function barisMurid(m, i) {
    const pautan = (m.evidens || []).filter(u => u.startsWith('https://drive.google.com/')).map((u, n) => `<a href="${esc(u)}" target="_blank" rel="noopener">Evidens ${n + 1}</a>`).join('');
    const baru = m.gambar.map(g => `<span class="kecil"><img src="${g.url}" alt="Gambar evidens baharu"><button type="button" data-buang="${g.id}" aria-label="Buang gambar ${esc(m.nama)}">×</button></span>`).join('');
    return `<li data-i="${i}" class="${m.tp ? '' : 'belum'}"><div class="atas"><p id="nm${i}"><span>${i + 1}.</span> ${S.detail ? butangProfil(S.detail.kelas, m.nama) : esc(m.nama)}</p>${S.versi >= 2 && !m.catatan && !m.bukaNota ? `<button type="button" class="pautan" data-nota aria-label="Tambah catatan ${esc(m.nama)}">+ Catatan</button>` : ''}</div>
      <div class="pilih" role="group" aria-labelledby="nm${i}">${TP.map(t => `<button type="button" data-tp="${t}" class="b-${t === 'TH' ? 'th' : 'tp' + t}" aria-pressed="${m.tp === t}">${labelTp(t)}</button>`).join('')}
      <button type="button" class="kam" data-kamera aria-label="Tambah gambar evidens ${esc(m.nama)}">${ikon('kamera')}</button></div>
      ${m.catatan || m.bukaNota ? `<input class="catat" maxlength="300" aria-label="Catatan ${esc(m.nama)}" placeholder="Contoh: perlu bimbingan" value="${esc(m.catatan)}">` : ''}
      ${pautan || baru ? `<div class="evidens">${pautan}${baru}</div>` : ''}</li>`;
  }
  const semuaTp = () => `<div class="semua">${['3', '4', '5'].map(t => `<button type="button" class="btn" data-semua="${t}">Semua TP${t}</button>`).join('')}</div>`;
  const butangKumpulan = () => S.versi >= 2 ? `<button type="button" class="btn kumpul" data-kumpulan>${ikon('kamera')} Gambar kumpulan</button>` : '';
  const muridHantar = murid => murid.map(({ nama, tp, catatan }) => ({ nama, tp, ...(S.versi >= 2 && { catatan: catatan || '' }) }));
  /** Catatan ditaip terus ke dalam data; Enter tidak menghantar borang. */
  function taipNota(isi, milik, selepas) {
    isi.oninput = e => { if (e.target.matches('.catat')) { milik.murid[+e.target.closest('li').dataset.i].catatan = e.target.value; selepas(); } };
    isi.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.catat')) { e.preventDefault(); e.target.blur(); } };
  }
  /** Mengendalikan klik dalam senarai murid. `selepas` dipanggil apabila data berubah. */
  function klikMurid(e, milik, selepas) {
    const semua = e.target.closest('[data-semua]');
    const lukis = i => { const li = $(`.murid [data-i="${i}"]`); if (li) li.outerHTML = barisMurid(milik.murid[i], i); };
    if (semua) {
      milik.murid = L.tetapSemua(milik.murid, semua.dataset.semua);
      milik.murid.forEach((_, i) => lukis(i)); selepas(); return;
    }
    if (e.target.closest('[data-kumpulan]')) {
      if (!S.tetapan.folder) return maklum('Isi pautan folder evidens dalam Tetapan dahulu.', 'ralat');
      return pilihKumpulan(milik.murid, indeks => ambilGambar(`${indeks.length} murid`, baru => { indeks.forEach(i => { milik.murid[i].gambar.push(...baru); lukis(i); }); selepas(); }));
    }
    const li = e.target.closest('.murid li'); if (!li) return;
    const i = +li.dataset.i, m = milik.murid[i], tp = e.target.closest('[data-tp]'), buang = e.target.closest('[data-buang]');
    if (tp) {
      m.tp = m.tp === tp.dataset.tp ? '' : tp.dataset.tp;
      lukis(i); $(`.murid [data-i="${i}"] [data-tp="${tp.dataset.tp}"]`).focus(); selepas();
    } else if (buang) {
      m.gambar = m.gambar.filter(g => { return g.id !== buang.dataset.buang; }); // URL dikekalkan: gambar kumpulan mungkin masih digunakan murid lain
      lukis(i); selepas();
    } else if (e.target.closest('[data-nota]')) {
      m.bukaNota = true; lukis(i); $(`.murid [data-i="${i}"] .catat`).focus();
    } else if (e.target.closest('[data-kamera]')) {
      if (!S.tetapan.folder) return maklum('Isi pautan folder evidens dalam Tetapan dahulu.', 'ralat');
      ambilGambar(m.nama, baru => { m.gambar.push(...baru); lukis(i); selepas(); });
    }
  }

  /* ---------- Gambar ---------- */
  const dialog = $('#pilihGambar');
  let terima = null;
  function ambilGambar(nama, fn) { terima = fn; $('#namaGambar').textContent = nama; dialog.showModal(); }
  $('#tutupGambar').onclick = () => Gerak.tutupDialog(dialog);
  const kumpulan = $('#kumpulan');
  function pilihKumpulan(murid, fn) {
    $('#senaraiKumpulan').innerHTML = murid.map((m, i) => `<label class="tanda"><input type="checkbox" value="${i}"><span>${esc(m.nama)}</span>${m.tp === 'TH' ? '<em>TH</em>' : ''}</label>`).join('');
    const kotak = () => $$('#senaraiKumpulan input'), kira = () => {
      const n = kotak().filter(k => k.checked).length;
      $('#terusKumpulan').disabled = !n; $('#terusKumpulan').textContent = n ? `Ambil gambar untuk ${n} murid` : 'Pilih murid dahulu';
    };
    $('#senaraiKumpulan').onchange = kira;
    $('#semuaKumpulan').onclick = () => { kotak().forEach((k, i) => { k.checked = murid[i].tp !== 'TH'; }); kira(); };
    $('#batalKumpulan').onclick = () => Gerak.tutupDialog(kumpulan);
    $('#terusKumpulan').onclick = () => { const p = kotak().filter(k => k.checked).map(k => +k.value); kumpulan.close(); fn(p); };
    kira(); kumpulan.showModal(); $('#senaraiKumpulan').scrollTop = 0;
  }
  [$('#inKamera'), $('#inGaleri')].forEach(inp => inp.onchange = async () => {
    const fail = [...inp.files], fn = terima; inp.value = ''; dialog.close();
    if (!fail.length || !fn) return;
    maklum('Memproses gambar…');
    const siap = [];
    for (const f of fail) try { siap.push(await kecilkan(f)); } catch { maklum(`"${f.name}" tidak boleh dibuka sebagai gambar.`, 'ralat'); }
    if (siap.length) { fn(siap); if (siap.length === fail.length) maklum(siap.length + ' gambar ditambah.'); }
  });
  async function kecilkan(fail) {
    const asal = URL.createObjectURL(fail);
    try {
      const img = new Image(); img.src = asal; await img.decode();
      const n = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * n); c.height = Math.round(img.naturalHeight * n);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((ya, tidak) => c.toBlob(b => b ? ya(b) : tidak(Error('kosong')), 'image/jpeg', 0.78));
      return { id: idBaru(), blob, url: URL.createObjectURL(blob) };
    } finally { URL.revokeObjectURL(asal); }
  }
  const base64 = blob => new Promise((ya, tidak) => { const r = new FileReader(); r.onload = () => ya(r.result.split(',')[1]); r.onerror = tidak; r.readAsDataURL(blob); });

  function beratur(id, murid) {
    const ikut = new Map(); // satu gambar kumpulan dihantar sekali sahaja
    murid.forEach(m => m.gambar.forEach(g => { if (!ikut.has(g.id)) ikut.set(g.id, { ...g, rekod: id, murid: [] }); ikut.get(g.id).murid.push(m.nama); }));
    S.gambar.push(...ikut.values());
    hantarGambar();
  }
  async function hantarGambar() {
    const s = S;
    if (s.menghantar || !s.gambar.length) return paparGiliran();
    s.menghantar = true; paparGiliran();
    let ralat = null;
    while (s.gambar.length && !ralat) {
      const g = s.gambar[0];
      try {
        const h = await Api.panggil('muatEvidens', { id: g.rekod, gambarId: g.id, nama: g.murid[0], murid: g.murid, data: await base64(g.blob) });
        s.gambar.shift(); URL.revokeObjectURL(g.url);
        const r = s.rekod.find(x => x.id === g.rekod), d = s === S && s.detail && s.detail.id === g.rekod ? s.detail : null;
        (h.hasil || [h]).forEach(x => {
          const m = r && r.murid.find(y => y.nama === x.nama); if (m) m.evidens = x.evidens;
          const di = d ? d.murid.findIndex(y => y.nama === x.nama) : -1; if (di < 0) return;
          d.murid[di].evidens = x.evidens;
          const li = $(`.murid [data-i="${di}"]`); if (li) li.outerHTML = barisMurid(d.murid[di], di);
        });
      } catch (e) { ralat = e; }
      if (s === S) paparGiliran();
    }
    s.menghantar = false;
    if (s !== S) return;
    paparGiliran();
    if (ralat) tangani(ralat); else maklum('Semua gambar evidens dihantar.');
  }
  function paparGiliran() {
    const g = $('#giliran'); if (!g) return;
    g.innerHTML = !S.gambar.length ? '' : S.menghantar ? `<p>Menghantar gambar, ${S.gambar.length} lagi. Jangan tutup app.</p>`
      : `<p>${S.gambar.length} gambar belum dihantar.</p><button class="btn" id="hantarSemula">Hantar semula</button><button class="btn lut" id="buangGiliran">Buang</button>`;
    const h = $('#hantarSemula'), b = $('#buangGiliran');
    if (h) h.onclick = hantarGambar;
    if (b) b.onclick = () => { if (confirm(`Buang ${S.gambar.length} gambar yang belum dihantar?`)) { S.gambar.splice(0).forEach(x => URL.revokeObjectURL(x.url)); paparGiliran(); } };
  }
  addEventListener('beforeunload', e => {
    if (Object.keys(S.akhirUbah).length || S.gambar.length || (S.borang && S.borang.murid.some(m => m.gambar.length)) || (S.detail && S.detail.murid.some(m => m.gambar.length))) e.preventDefault();
  });

  /* ---------- Popup tahniah ---------- */
  const tahniah = $('#tahniah');
  $('#tutupTahniah').onclick = () => Gerak.tutupDialog(tahniah);
  tahniah.onclick = e => { if (e.target === tahniah) Gerak.tutupDialog(tahniah); };
  tahniah.onclose = () => $$('.tabur').forEach(x => x.remove());
  function raikan(r, gambar) {
    $('#butirTahniah').textContent = `${r.kelas}, ${r.subjek}. ${r.murid.length} murid sudah direkod.${gambar ? ` ${gambar} gambar sedang dihantar, jangan tutup app dahulu.` : ''}`;
    $('#mekar').innerHTML = bunga('besar');
    if (!tahniah.open) tahniah.showModal();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 36; i++) {
      const k = document.createElement('i'), hanyut = (Math.random() - .5) * 160, pusing = 200 + Math.random() * 500;
      k.className = 'tabur w' + i % 5;
      k.style.left = Math.random() * 100 + 'vw';
      tahniah.append(k);
      k.animate([{ transform: 'translate(0,-30px) rotate(0deg)', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${hanyut}px,${innerHeight + 30}px) rotate(${pusing}deg)`, opacity: 0 }],
        { duration: 2400 + Math.random() * 2000, delay: Math.random() * 900, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'both' }).onfinish = () => k.remove();
    }
  }

  /* ---------- 2. Pengisian ---------- */
  const kunciDraf = () => 'rpm.draf.' + Api.email();
  function bacaDraf() {
    try {
      const d = JSON.parse(localStorage.getItem(kunciDraf()));
      if (!d || !Array.isArray(d.murid)) return null;
      d.murid.forEach(m => { m.gambar = []; }); return d;
    } catch { return null; }
  }
  function simpanDraf() {
    try { localStorage.setItem(kunciDraf(), JSON.stringify({ ...S.borang, murid: S.borang.murid.map(({ nama, tp, catatan }) => ({ nama, tp, catatan })) })); } catch { /* storan penuh: isian kekal dalam ingatan */ }
  }
  function buangDraf() {
    if (S.borang) S.borang.murid.forEach(m => m.gambar.forEach(g => { if (!S.gambar.some(x => x.id === g.id)) URL.revokeObjectURL(g.url); }));
    localStorage.removeItem(kunciDraf()); S.borang = null; S.buka = false;
  }

  function paparIsi(isi) {
    if (S.buka && S.borang) return paparBorang(isi);
    const hariIni = L.sekarang().tarikh, rekod = S.rekod.filter(r => r.tarikh === hariIni), b = S.borang;
    isi.innerHTML = `<h1>Pengisian RPM</h1>
      ${b ? `<section class="draf"><h2>Isian belum disimpan</h2><p>${esc([b.kelas, b.subjek].filter(Boolean).join(', ') || 'Kelas belum dipilih')}, ${L.tarikhPanjang(b.tarikh)}</p>
        <button class="btn utama" id="sambung">Sambung isian</button><button class="btn lut" id="buangDraf">Buang isian</button></section>`
      : '<button class="btn utama besar" id="tambah">Tambah RPM</button>'}
      <h2>Direkod hari ini</h2>${rekod.length ? `<ul class="senarai">${rekod.map(kad).join('')}</ul>` : `<div class="kosong">${bunga('b2')}<p>Belum ada RPM untuk hari ini.</p></div>`}`;
    isi.onclick = e => {
      if (e.target.id === 'tambah') {
        const k = L.sekarang();
        if (!S.tetapan.rekod || !S.kelas.length) { maklum(S.amaran || 'Isi pautan senarai murid dan Sheet rekod dalam Tetapan dahulu.', 'ralat'); return pergi('tetapan'); }
        S.borang = { id: idBaru(), tarikh: k.tarikh, masa: k.masa, kelas: '', tingkatan: '', subjek: '', tajuk: '', sk: '', sp: '', murid: [] };
        S.buka = true; papar();
      } else if (e.target.id === 'sambung') { S.buka = true; papar(); scrollTo(0, 0); }
      else if (e.target.id === 'buangDraf') { if (confirm('Buang isian ini? TP dan gambar yang belum disimpan akan hilang.')) { const s = S; Gerak.hilang($('.draf')).then(() => { if (s === S && !S.buka) { buangDraf(); papar(); } }); } }
      else bukaKad(e);
    };
  }

  /** Medan Tajuk, SK dan SP daripada DSKP. Nilai lama yang tiada lagi dalam DSKP tetap ditunjukkan. */
  function medanDskp(b) {
    const ada = (senarai, v) => v && !senarai.includes(v) ? [v, ...senarai] : senarai, mati = x => x ? '' : ' disabled';
    const dalamTing = S.dskp.filter(d => d[1] === b.tingkatan), dalamSubjek = dalamTing.filter(d => d[0] === b.subjek);
    const dalamTajuk = dalamSubjek.filter(d => d[2] === b.tajuk), dalamSk = dalamTajuk.filter(d => d[3] === b.sk);
    const satu = (nama, label, senarai, aktif, kosong, nota) => medan(label, `<select name="${nama}"${mati(aktif)}>${pilihan(ada(unik(senarai), b[nama]), b[nama], kosong)}</select>`, nota);
    return satu('subjek', 'Subjek', dalamTing.map(d => d[0]), b.tingkatan, 'Pilih subjek', b.tingkatan && !dalamTing.length ? `Tiada subjek Tingkatan ${esc(b.tingkatan)} dalam Sheet DSKP.` : '') +
      satu('tajuk', 'Tajuk', dalamSubjek.map(d => d[2]), b.subjek, 'Pilih tajuk', esc(b.tajuk)) +
      satu('sk', 'Standard Kandungan (SK)', dalamTajuk.map(d => d[3]), b.tajuk, 'Pilih SK', esc(b.sk)) +
      satu('sp', 'Standard Pembelajaran (SP)', dalamSk.map(d => d[4]), b.sk, 'Pilih SP', esc(b.sp));
  }
  /** Menukar satu medan mengosongkan medan yang bergantung padanya. */
  function ubahMedan(b, n, v) {
    const turutan = ['tingkatan', 'subjek', 'tajuk', 'sk', 'sp'], i = turutan.indexOf(n);
    b[n] = v; if (i >= 0) turutan.slice(i + 1).forEach(k => { b[k] = ''; });
  }
  const medanMasa = b => `<div class="dua">${medan('Tarikh', `<input type="date" name="tarikh" value="${b.tarikh}" required>`, `<span id="hari">${b.tarikh ? L.namaHari(b.tarikh) : ''}</span>`)}
      ${medan('Masa', `<input type="time" name="masa" value="${b.masa}" required>`)}</div>`;
  function medanKurang(b) {
    const k = [['tarikh', 'tarikh'], ['masa', 'masa'], ['kelas', 'kelas'], ['tingkatan', 'tingkatan'], ['subjek', 'subjek'], ['tajuk', 'tajuk'], ['sk', 'SK'], ['sp', 'SP']].find(([n]) => !b[n]);
    if (k) { maklum(`Isi ${k[1]} dahulu.`, 'ralat'); const f = $(`[name="${k[0]}"]`); if (f) f.focus(); }
    return Boolean(k);
  }
  const lukisSemula = n => { const y = scrollY; papar(); scrollTo(0, y); const f = $(`[name="${n}"]`); if (f) f.focus({ preventScroll: true }); };

  function paparBorang(isi) {
    const b = S.borang, ting = L.tingkatanKelas(b.kelas);
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali</button><h1>Tambah RPM</h1><form id="borang" novalidate>
      ${medanMasa(b)}
      ${medan('Kelas', `<select name="kelas">${pilihan(S.kelas.map(k => k.nama), b.kelas, 'Pilih kelas')}</select>`)}
      ${b.kelas && !ting ? medan('Tingkatan', `<select name="tingkatan">${pilihan(unik(S.dskp.map(d => d[1])).sort().map(t => [t, 'Tingkatan ' + t]), b.tingkatan, 'Pilih tingkatan')}</select>`) : ''}
      ${medanDskp(b)}
      ${b.murid.length ? `<h2>Murid ${esc(b.kelas)}</h2>${semuaTp()}${butangKumpulan()}<ol class="murid">${b.murid.map(barisMurid).join('')}</ol>` : '<p class="kosong">Pilih kelas untuk melihat nama murid.</p>'}
      <div class="bar"><span id="kira"></span><button class="btn utama" id="simpan">Simpan RPM</button></div></form>`;
    const kira = () => { $('#kira').textContent = b.murid.length ? `${b.murid.length - L.belumDiisi(b.murid).length} daripada ${b.murid.length} murid diisi` : ''; };
    kira();
    isi.onchange = e => {
      const n = e.target.name; if (!n) return;
      if (n === 'kelas') {
        if (b.murid.some(m => m.tp || m.catatan || m.gambar.length) && !confirm('Tukar kelas? TP, catatan dan gambar yang sudah diisi akan dikosongkan.')) { e.target.value = b.kelas; return; }
        b.kelas = e.target.value; b.murid = ((S.kelas.find(k => k.nama === b.kelas) || {}).murid || []).map(nama => ({ nama, tp: '', gambar: [] }));
        const t = L.tingkatanKelas(b.kelas); if (t !== b.tingkatan) ubahMedan(b, 'tingkatan', t);
      } else ubahMedan(b, n, e.target.value);
      simpanDraf();
      if (n === 'tarikh') $('#hari').textContent = b.tarikh ? L.namaHari(b.tarikh) : '';
      else if (n !== 'masa') lukisSemula(n);
    };
    taipNota(isi, b, simpanDraf);
    isi.onclick = e => { if (e.target.id === 'balik') { S.buka = false; papar(); } else klikMurid(e, b, () => { kira(); simpanDraf(); }); };
    isi.onsubmit = e => { e.preventDefault(); simpanBorang(); };
  }

  function simpanBorang() {
    const b = S.borang;
    if (medanKurang(b)) return;
    if (tandaBelum(b.murid)) return;
    sibuk($('#simpan'), 'Menyimpan…', async () => {
      const { murid, ...d } = b, s = S;
      const r = await Api.panggil('simpanRekod', { ...d, minggu: L.teksMinggu(L.mingguSekolah(b.tarikh, S.tetapan)), murid: muridHantar(murid) });
      if (s !== S) return;
      gantiRekod(r); beratur(r.id, murid); buangDraf();
      if (S.tab === 'isi') { papar(); scrollTo(0, 0); }
      raikan(r, unik(murid.flatMap(m => m.gambar.map(g => g.id))).length);
    });
  }
  function tandaBelum(murid) {
    const belum = L.belumDiisi(murid); if (!belum.length) return false;
    $('.murid').classList.add('semak');
    $('.murid .belum').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    maklum(`${belum.length} murid belum ada TP atau TH: ${belum.slice(0, 3).join(', ')}${belum.length > 3 ? '…' : ''}`, 'ralat');
    return true;
  }
  function gantiRekod(r) {
    S.rekod = [r, ...S.rekod.filter(x => x.id !== r.id)].sort((a, b) => (b.tarikh + b.masa).localeCompare(a.tarikh + a.masa));
  }

  /** Senarai pilihan bertapis: setiap medan hanya menunjukkan nilai yang ada dalam pilihan sebelumnya. */
  function tapisan(t) {
    const nama = { subjek: ['Subjek', 'Semua subjek'], kelas: ['Kelas', 'Semua kelas'], tajuk: ['Tajuk', 'Semua tajuk'], sk: ['SK', 'Semua SK'], sp: ['SP', 'Semua SP'] }, had = {};
    return Object.keys(nama).map(k => {
      const opt = unik(L.tapis(S.rekod, had).map(r => r[k])).sort((a, b) => a.localeCompare(b, 'ms', { numeric: true }));
      if (t[k] && !opt.includes(t[k])) t[k] = '';
      had[k] = t[k];
      return medan(nama[k][0], `<select name="${k}">${pilihan(opt, t[k], nama[k][1])}</select>`);
    }).join('');
  }

  /* ---------- 3. Rekod ---------- */
  const bilTh = r => r.murid.filter(m => m.tp === 'TH').length;
  function kad(r) {
    const th = bilTh(r);
    return `<li><button type="button" data-buka="${esc(r.id)}"><span class="kepala"><b>${esc(r.kelas)}</b> ${esc(r.subjek)}</span><span class="sp">${esc(r.sp)}</span>
      <span class="bawah">${esc(r.hari)}, ${L.tarikhPendek(r.tarikh)}, ${esc(r.masa)}${th ? `<em>${th} TH</em>` : ''}</span></button></li>`;
  }
  function bukaKad(e) {
    const k = e.target.closest('[data-buka]'); if (k) bukaRekod(k.dataset.buka);
  }
  function paparRekod(isi) {
    if (S.detail) return paparDetail(isi);
    if (S.profil) return paparProfil(isi);
    const t = S.tapisRekod;
    isi.innerHTML = `<h1>Rekod RPM</h1><div class="tapis">${tapisan(t)}
      ${medan('Nama murid', `<input type="search" name="cari" value="${esc(t.cari)}" placeholder="Cari nama murid">`)}
      <label class="tanda"><input type="checkbox" name="th"${t.th ? ' checked' : ''}> Ada murid TH sahaja</label></div><div id="jumpa"></div><div id="hasil"></div>`;
    const lukis = () => {
      const q = t.cari.trim().toLowerCase();
      const semua = new Map([...S.kelas, ...S.rekod.map(r => ({ nama: r.kelas, murid: r.murid.map(m => m.nama) }))].flatMap(k => k.murid.map(n => [k.nama + '\n' + n, [k.nama, n]])));
      const jumpa = q.length > 1 ? [...semua.values()].filter(([k, n]) => n.toLowerCase().includes(q) && (!t.kelas || k === t.kelas)).slice(0, 8) : [];
      $('#jumpa').innerHTML = jumpa.length ? `<h2>Profil murid</h2><div class="orang">${jumpa.map(([k, n]) => butangProfil(k, n, `${n} (${k})`)).join('')}</div><h2>Rekod</h2>` : '';
      const h = L.tapis(S.rekod, t).filter(r => (!t.th || bilTh(r)) &&
        (!q || r.murid.some(m => m.nama.toLowerCase().includes(q))));
      $('#hasil').innerHTML = h.length ? `<ul class="senarai">${h.map(kad).join('')}</ul>` : `<p class="kosong">${S.rekod.length ? 'Tiada rekod yang sepadan. Kurangkan tapisan.' : 'Belum ada rekod. Mulakan dengan Tambah RPM dalam tab Pengisian.'}</p>`;
    };
    lukis();
    isi.oninput = e => { const n = e.target.name; if (n === 'cari') { t.cari = e.target.value; lukis(); } };
    isi.onchange = e => {
      const n = e.target.name;
      if (n === 'th') { t.th = e.target.checked; lukis(); }
      else if (n && n !== 'cari') { t[n] = e.target.value; papar(); $(`[name="${n}"]`).focus(); }
    };
    isi.onclick = e => { if (!klikProfil(e)) bukaKad(e); };
  }
  function paparBetul(isi) {
    const r = S.detail, b = r.betul;
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Batal</button><h1>Betulkan butiran</h1><p class="nota petunjuk">Kelas ${esc(r.kelas)}. TP, catatan dan gambar murid tidak berubah.</p>
      <form id="borangBetul" novalidate>${medanMasa(b)}${medanDskp(b)}<button class="btn utama besar" id="simpan">Simpan butiran</button></form>
      ${r.murid.some(m => (m.evidens || []).length) ? '<p class="nota">Gambar yang sudah dihantar kekal dalam folder asalnya di Drive.</p>' : ''}`;
    isi.onclick = e => { if (e.target.id === 'balik') { r.betul = null; papar(); scrollTo(0, 0); } };
    isi.onchange = e => {
      const n = e.target.name; if (!n) return;
      ubahMedan(b, n, e.target.value);
      if (n === 'tarikh') $('#hari').textContent = b.tarikh ? L.namaHari(b.tarikh) : ''; else if (n !== 'masa') lukisSemula(n);
    };
    isi.onsubmit = e => {
      e.preventDefault();
      if (medanKurang(b)) return;
      if (S.menghantar || S.gambar.some(g => g.rekod === r.id)) return maklum('Tunggu gambar habis dihantar dahulu.', 'ralat');
      const s = S;
      sibuk($('#simpan'), 'Menyimpan…', async () => {
        const baru = await Api.panggil('simpanRekod', { ...b, id: r.id, kelas: r.kelas, minggu: L.teksMinggu(L.mingguSekolah(b.tarikh, S.tetapan)), murid: muridHantar(r.murid) });
        if (s !== S) return;
        gantiRekod(baru);
        if (S.detail === r) { S.detail = salinRekod(r.id); papar(); scrollTo(0, 0); }
        maklum('Butiran dibetulkan.');
      });
    };
  }
  function paparDetail(isi) {
    const r = S.detail;
    if (r.betul) return paparBetul(isi);
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali</button><h1>${esc(r.kelas)} ${esc(r.subjek)}</h1>
      <dl><dt>Tarikh</dt><dd>${esc(r.hari)}, ${L.tarikhPanjang(r.tarikh)}, ${esc(r.masa)}${r.minggu ? `, ${esc(r.minggu)}` : ''}</dd><dt>Tajuk</dt><dd>${esc(r.tajuk)}</dd><dt>SK</dt><dd>${esc(r.sk)}</dd><dt>SP</dt><dd>${esc(r.sp)}</dd></dl>
      <div class="alat"><button class="btn" id="betul" type="button">Betulkan butiran</button>${butangKumpulan()}</div>
      <ol class="murid tandaTh">${r.murid.map(barisMurid).join('')}</ol><div class="bar"><span id="ubah"></span><button class="btn utama" id="simpan" type="button" disabled>Simpan perubahan</button></div>
      <button class="btn padam" id="padam" type="button">Padam rekod ini</button>`;
    const asal = () => S.rekod.find(x => x.id === r.id);
    const beza = () => { const a = asal(); return r.murid.filter((m, i) => m.tp !== a.murid[i].tp || (m.catatan || '') !== (a.murid[i].catatan || '') || m.gambar.length).length; };
    const semak = () => { const n = beza(); $('#simpan').disabled = !n; $('#ubah').textContent = n ? `${n} murid diubah` : ''; };
    taipNota(isi, r, semak);
    isi.onclick = e => {
      if (e.target.id === 'betul') {
        if (beza()) return maklum('Simpan perubahan TP, catatan atau gambar dahulu.', 'ralat');
        r.betul = { kelas: r.kelas, tarikh: r.tarikh, masa: r.masa, tingkatan: r.tingkatan, subjek: r.subjek, tajuk: r.tajuk, sk: r.sk, sp: r.sp }; papar(); scrollTo(0, 0);
      } else if (e.target.id === 'balik') { if (!beza() || confirm('Tinggalkan rekod ini? Perubahan belum disimpan.')) kembali(); }
      else if (e.target.closest('[data-profil]')) { if (!beza() || confirm('Buka profil murid? Perubahan belum disimpan.')) klikProfil(e); }
      else if (e.target.id === 'padam') padamRekod(e.target, r);
      else if (e.target.id === 'simpan') {
        if (tandaBelum(r.murid)) return;
        const s = S;
        sibuk(e.target, 'Menyimpan…', async () => {
          const baru = await Api.panggil('kemasRekod', { id: r.id, murid: muridHantar(r.murid) });
          if (s !== S) return;
          gantiRekod(baru); beratur(r.id, r.murid);
          if (S.detail === r) kembali();
          maklum('Perubahan disimpan.');
        });
      } else klikMurid(e, r, semak);
    };
  }

  const tpAkhir = (kelas, subjek, nama) => (S.akhir.find(a => a.kelas === kelas && a.subjek === subjek && a.nama === nama) || {}).tp || '';
  const adaDalamSenarai = (kelas, nama) => S.kelas.some(k => k.nama === kelas && k.murid.includes(nama));

  function paparTukar(isi) {
    const p = S.profil, t = p.tukar, murid = (S.kelas.find(k => k.nama === t.kelas) || {}).murid || [];
    const bil = (k, n) => S.rekod.filter(r => r.kelas === k && r.murid.some(m => m.nama === n)).length, asal = bil(p.kelas, p.nama), sasar = t.nama ? bil(t.kelas, t.nama) : 0;
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Batal</button><h1>Pindahkan rekod</h1>
      <p class="petunjuk">${asal} rekod <b>${esc(p.nama)}</b> (${esc(p.kelas)}) akan dipindahkan kepada murid yang dipilih.</p><form id="borangTukar">
      ${medan('Kelas sekarang', `<select name="kelas">${pilihan(S.kelas.map(k => k.nama), t.kelas, 'Pilih kelas')}</select>`)}
      ${medan('Nama dalam senarai murid', `<select name="nama"${t.kelas ? '' : ' disabled'}>${pilihan(murid, t.nama, 'Pilih murid')}</select>`, sasar ? `Murid ini sudah ada ${sasar} rekod sendiri. Pastikan ia orang yang sama.` : '')}
      <button class="btn utama besar" id="simpan">Pindahkan rekod</button></form>`;
    isi.onclick = e => { if (e.target.id === 'balik') { p.tukar = null; papar(); scrollTo(0, 0); } };
    isi.onchange = e => { t[e.target.name] = e.target.value; if (e.target.name === 'kelas') t.nama = ''; lukisSemula(e.target.name); };
    isi.onsubmit = e => {
      e.preventDefault();
      if (!t.kelas || !t.nama) return maklum('Pilih kelas dan nama murid dahulu.', 'ralat');
      if (S.menghantar || S.gambar.length) return maklum('Tunggu gambar habis dihantar dahulu.', 'ralat');
      if (!confirm(`Pindahkan ${asal} rekod daripada ${p.nama} (${p.kelas}) kepada ${t.nama} (${t.kelas})?${sasar ? `\n\n${t.nama} sudah ada ${sasar} rekod. Selepas digabungkan, rekod dua nama ini tidak boleh diasingkan semula dari app.` : ''}`)) return;
      const s = S;
      sibuk($('#simpan'), 'Memindahkan…', async () => {
        const h = await Api.panggil('tukarMurid', { dariKelas: p.kelas, dariNama: p.nama, keKelas: t.kelas, keNama: t.nama });
        if (s !== S) return;
        S.rekod = h.rekod; S.akhir = h.akhir;
        const baru = { kelas: t.kelas, nama: t.nama };
        S.jejak.forEach(j => { if (j.profil && j.profil.kelas === p.kelas && j.profil.nama === p.nama) j.profil = baru; });
        if (S.profil === p) { S.profil = baru; papar(); scrollTo(0, 0); }
        maklum('Rekod dipindahkan.');
      });
    };
  }

  const HAD_FOTO = 6;
  function paparLaporanMurid(isi) {
    const p = S.profil, o = p.laporan, semua = L.profilMurid(S.rekod, p.kelas, p.nama), g = L.gambarSendiri(S.rekod, p.kelas, p.nama);
    const data = semua.filter(s => !o.subjek || s.subjek === o.subjek), foto = g.senarai.filter(x => !o.subjek || x.subjek === o.subjek).slice(0, HAD_FOTO);
    const sedia = o.gambar ? foto.filter(x => S.foto.get(x.url)) : [];
    const nota = [foto.length ? `Paling banyak ${HAD_FOTO} gambar terbaharu.` : 'Tiada gambar milik murid ini sahaja.', g.kumpulan ? 'Gambar kumpulan tidak disertakan kerana ada murid lain di dalamnya.' : ''].filter(Boolean).join(' ');
    isi.innerHTML = `<div class="tanpaCetak"><button class="pautan balik" id="balik" type="button">Kembali ke profil</button><h1>Laporan murid</h1>
      ${semua.length > 1 ? medan('Subjek', `<select name="subjek">${pilihan(semua.map(s => s.subjek), o.subjek, 'Semua subjek')}</select>`) : ''}
      <label class="tanda"><input type="checkbox" name="catatan"${o.catatan ? ' checked' : ''}> Sertakan catatan</label>
      ${S.versi >= 3 ? `<label class="tanda"><input type="checkbox" name="gambar"${o.gambar ? ' checked' : ''}${foto.length ? '' : ' disabled'}> Sertakan gambar evidens</label><p class="nota">${nota}</p>` : ''}
      <button class="btn utama besar" id="cetak" type="button"${o.muat ? ' disabled' : ''}>${o.muat ? 'Memuatkan gambar…' : 'Cetak atau simpan PDF'}</button><p class="nota petunjuk">Untuk PDF, pilih "Save as PDF" sebagai pencetak. Semak catatan dan gambar sebelum memberi laporan kepada ibu bapa.</p></div>
      ${Laporan.murid({ esc, guru: S.guru.nama || S.guru.email, kelas: p.kelas, nama: p.nama, tarikh: L.tarikhPanjang(L.sekarang().tarikh), tarikhPanjang: L.tarikhPanjang, data,
        akhir: Object.fromEntries(data.map(s => [s.subjek, tpAkhir(p.kelas, s.subjek, p.nama)])), catatan: o.catatan, gambar: sedia.map(x => ({ ...x, src: S.foto.get(x.url) })) })}`;
    isi.onclick = e => { if (e.target.id === 'balik') { p.laporan = null; papar(); scrollTo(0, 0); } else if (e.target.id === 'cetak') print(); };
    isi.onchange = async e => {
      const n = e.target.name; o[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; lukisSemula(n);
      if (!o.gambar || o.muat) return;
      const s = S, perlu = L.gambarSendiri(S.rekod, p.kelas, p.nama).senarai.filter(x => !o.subjek || x.subjek === o.subjek).slice(0, HAD_FOTO).filter(x => !S.foto.has(x.url));
      if (!perlu.length) return;
      o.muat = true; lukisSemula(n);
      let gagal = 0;
      for (const x of perlu) {
        try { const h = await Api.panggil('gambarEvidens', { id: x.id, nama: p.nama, url: x.url }); if (/^image\/(jpeg|png|webp)$/.test(h.jenis)) s.foto.set(x.url, `data:${h.jenis};base64,${h.data}`); }
        catch (r) { if (r.kod === 'LOGIN') { o.muat = false; return tangani(r); } gagal++; }
      }
      o.muat = false;
      if (s !== S || S.profil !== p || S.tab !== 'rekod' || S.detail || !p.laporan) return;
      lukisSemula(n);
      if (gagal) maklum(`${gagal} gambar tidak dapat dimuatkan.`, 'ralat');
    };
  }

  function paparProfil(isi) {
    if (S.profil.tukar) return paparTukar(isi);
    if (S.profil.laporan) return paparLaporanMurid(isi);
    const { kelas, nama } = S.profil, data = L.profilMurid(S.rekod, kelas, nama), item = data.flatMap(s => s.item);
    const bil = t => item.filter(x => x.tp === t).length;
    const lencana = tp => `<b class="lencana ${tp === 'TH' ? 'th' : 'tp' + tp}">${labelTp(tp)}</b>`;
    const gambar = x => x.sejarah.flatMap(h => h.evidens).filter(u => pautanGoogle(u)).map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">Evidens ${i + 1}</a>`).join('');
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali</button><section class="profil">${bunga('b1')}<div><h1>${esc(nama)}</h1><p>${esc(kelas)}</p></div></section>
      ${S.versi >= 3 && item.length && S.kelas.length && !adaDalamSenarai(kelas, nama) ? '<div class="amaran"><p>Nama ini tiada dalam senarai murid sekarang. Jika ejaannya dibetulkan atau murid bertukar kelas, pindahkan rekodnya.</p><button class="btn" id="tukar" type="button">Pindahkan rekod</button></div>' : ''}
      ${item.length ? '<div class="alat"><button class="btn" id="laporanMurid" type="button">Cetak laporan murid</button></div>' : ''}
      ${!item.length ? '<p class="kosong">Murid ini belum ada RPM.</p>' : `<p class="rumusan"><b>${item.length - bil('TH')}</b> SP sudah ada TP${bil('TH') ? `, <b>${bil('TH')}</b> masih TH` : ''}.</p>
      <ul class="kira">${TP.filter(bil).map(t => `<li>${lencana(t)} ${bil(t)} SP</li>`).join('')}</ul>
      ${data.map(s => `<h2>${esc(s.subjek)}</h2>${tpAkhir(kelas, s.subjek, nama) ? `<p class="akhirMurid">TP keseluruhan ${lencana(tpAkhir(kelas, s.subjek, nama))}</p>` : ''}<ul class="capai">${s.item.map(x => `<li>${lencana(x.tp)}<div><p>${esc(x.sp)}</p><small>${esc(x.tajuk)}</small>
        <p class="lalu">${x.sejarah.map(h => `<button type="button" class="pautan" data-buka="${esc(h.id)}">${labelTp(h.tp)}, ${L.tarikhPanjang(h.tarikh)}</button>`).join('')}</p>
        ${x.sejarah.filter(h => h.catatan).map(h => `<p class="catatan">${esc(h.catatan)}</p>`).join('')}
        ${gambar(x) ? `<div class="evidens">${gambar(x)}</div>` : ''}</div></li>`).join('')}</ul>`).join('')}
      <p class="nota">Tekan tarikh untuk membuka rekod asal.</p>`}`;
    isi.onclick = e => {
      if (e.target.id === 'balik') return kembali();
      if (e.target.id === 'laporanMurid') S.profil.laporan = { subjek: '', catatan: true, gambar: false, muat: false };
      else if (e.target.id === 'tukar') {
        const lain = S.kelas.find(k => k.nama !== kelas && k.murid.includes(nama)); // nama sama dalam kelas lain: berkemungkinan bertukar kelas
        S.profil.tukar = lain ? { kelas: lain.nama, nama } : { kelas: S.kelas.some(k => k.nama === kelas) ? kelas : '', nama: '' };
      } else return bukaKad(e);
      papar(); scrollTo(0, 0);
    };
  }
  function padamRekod(btn, r) {
    if (S.menghantar) return maklum('Tunggu gambar habis dihantar dahulu.', 'ralat');
    const n = unik(r.murid.flatMap(m => m.evidens || [])).length, s = S;
    if (!confirm(`Padam rekod ${r.kelas} ${r.subjek}, ${L.tarikhPanjang(r.tarikh)}?\n\nTP untuk ${r.murid.length} murid akan dipadam${n ? ` dan ${n} gambar dipindahkan ke Trash Google Drive` : ''}. Rekod ini tidak boleh dikembalikan dari app.`)) return;
    sibuk(btn, 'Memadam…', async () => {
      const h = await Api.panggil('padamRekod', { id: r.id });
      if (s !== S) return;
      S.rekod = S.rekod.filter(x => x.id !== r.id);
      S.gambar = S.gambar.filter(g => g.rekod !== r.id); paparGiliran();
      if (S.detail === r) kembali();
      maklum(h.gambarGagal ? `Rekod dipadam, tetapi ${h.gambarGagal} gambar perlu dibuang sendiri dalam Drive.` : 'Rekod dipadam.', h.gambarGagal ? 'ralat' : '');
    });
  }

  /* ---------- 4. Analisis ---------- */
  function paparLiputan(isi) {
    const t = S.liput, ting = L.tingkatanKelas(t.kelas), semuaKelas = unik([...S.kelas.map(k => k.nama), ...S.rekod.map(r => r.kelas)]).sort();
    if (ting) t.tingkatan = ting;
    const subjek = unik(S.dskp.filter(d => d[1] === t.tingkatan).map(d => d[0])).sort();
    if (!subjek.includes(t.subjek)) t.subjek = subjek.length === 1 ? subjek[0] : '';
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali ke Analisis</button><h1>Liputan DSKP</h1><div class="dua">
      ${medan('Kelas', `<select name="kelas">${pilihan(semuaKelas, t.kelas, 'Pilih kelas')}</select>`)}
      ${t.kelas && !ting ? medan('Tingkatan', `<select name="tingkatan">${pilihan(unik(S.dskp.map(d => d[1])).sort().map(x => [x, 'Tingkatan ' + x]), t.tingkatan, 'Pilih tingkatan')}</select>`) : ''}
      ${medan('Subjek', `<select name="subjek"${subjek.length ? '' : ' disabled'}>${pilihan(subjek, t.subjek, 'Pilih subjek')}</select>`)}</div>
      <label class="tanda"><input type="checkbox" name="belum"${t.belum ? ' checked' : ''}> Belum ditaksir sahaja</label>
      ${t.kelas && t.subjek ? Laporan.liputan({ esc, data: L.liputan(S.dskp, S.rekod, t), belumSahaja: t.belum, tarikhPendek: L.tarikhPendek }) : '<p class="kosong">Pilih kelas dan subjek untuk melihat SP yang sudah dan belum ditaksir.</p>'}`;
    isi.onclick = e => { if (e.target.id === 'balik') { S.sub = ''; papar(); scrollTo(0, 0); } };
    isi.onchange = e => {
      const n = e.target.name; if (n === 'belum') t.belum = e.target.checked; else t[n] = e.target.value;
      if (n === 'kelas') t.tingkatan = L.tingkatanKelas(t.kelas);
      lukisSemula(n);
    };
  }
  function paparAkhir(isi) {
    const t = S.akhirPilih, kelas = unik(S.rekod.map(r => r.kelas)).sort(); if (!kelas.includes(t.kelas)) t.kelas = '';
    const subjek = unik(S.rekod.filter(r => r.kelas === t.kelas).map(r => r.subjek)).sort(); if (!subjek.includes(t.subjek)) t.subjek = subjek.length === 1 ? subjek[0] : '';
    const sedia = t.kelas && t.subjek, murid = sedia ? L.cadangAkhir(S.rekod, t, (S.kelas.find(k => k.nama === t.kelas) || {}).murid) : [];
    const kunci = n => JSON.stringify([t.kelas, t.subjek, n]), pilih = n => S.akhirUbah[kunci(n)] ?? tpAkhir(t.kelas, t.subjek, n);
    const set = (n, tp) => { if (tp === tpAkhir(t.kelas, t.subjek, n)) delete S.akhirUbah[kunci(n)]; else S.akhirUbah[kunci(n)] = tp; };
    const ubahan = () => murid.filter(m => kunci(m.nama) in S.akhirUbah);
    const baris = (m, i) => { const p = pilih(m.nama), kira = TP.filter(x => m.bil[x]).map(x => `TP${x}: ${m.bil[x]}`).concat(m.th ? 'TH: ' + m.th : []).join(', ');
      return `<li data-i="${i}" class="${p ? '' : 'belum'}"><div class="atas"><p id="nm${i}"><span>${i + 1}.</span> ${butangProfil(t.kelas, m.nama)}</p>${m.cadangan ? `<small>Cadangan TP${m.cadangan}</small>` : ''}</div>
        <div class="pilih enam" role="group" aria-labelledby="nm${i}">${TP.slice(0, 6).map(x => `<button type="button" data-tp="${x}" class="b-tp${x}${x === m.cadangan ? ' cadang' : ''}" aria-pressed="${p === x}">TP${x}</button>`).join('')}</div>
        <small>${kira ? 'Bilangan SP. ' + kira : 'Belum ada RPM'}</small></li>`; };
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali ke Analisis</button><h1>TP keseluruhan</h1><div class="dua">
      ${medan('Kelas', `<select name="kelas">${pilihan(kelas, t.kelas, 'Pilih kelas')}</select>`)}${medan('Subjek', `<select name="subjek"${subjek.length ? '' : ' disabled'}>${pilihan(subjek, t.subjek, 'Pilih subjek')}</select>`)}</div>
      ${!sedia ? '<p class="kosong">Pilih kelas dan subjek untuk menetapkan TP akhir setiap murid.</p>' : `<p class="nota petunjuk">Cadangan ialah TP paling kerap antara SP. Jika seri, TP yang lebih baharu dipilih. Keputusan akhir di tangan guru.</p>
      <div class="alat"><button class="btn" id="ikutCadangan" type="button">Guna cadangan</button><button class="btn" id="salin" type="button">Salin senarai</button></div>
      <ol class="murid">${murid.map(baris).join('')}</ol><div class="bar"><span id="ubah"></span><button class="btn utama" id="simpan" type="button">Simpan TP akhir</button></div>`}`;
    if (sedia) murid.forEach(m => { if (kunci(m.nama) in S.akhirUbah && pilih(m.nama) === tpAkhir(t.kelas, t.subjek, m.nama)) delete S.akhirUbah[kunci(m.nama)]; });
    const semak = () => { const n = ubahan().length, ada = murid.filter(m => pilih(m.nama)).length; $('#simpan').disabled = !n; $('#ubah').textContent = `${ada} daripada ${murid.length} murid ditetapkan${n ? `, ${n} belum disimpan` : ''}`; };
    if (sedia) semak();
    isi.onchange = e => { t[e.target.name] = e.target.value; lukisSemula(e.target.name); };
    isi.onclick = async e => {
      const li = e.target.closest('.murid li'), tp = e.target.closest('[data-tp]');
      if (e.target.id === 'balik') { S.sub = ''; papar(); scrollTo(0, 0); }
      else if (tp) {
        const i = +li.dataset.i, n = murid[i].nama; set(n, pilih(n) === tp.dataset.tp ? '' : tp.dataset.tp);
        li.outerHTML = baris(murid[i], i); $(`.murid [data-i="${i}"] [data-tp="${tp.dataset.tp}"]`).focus(); semak();
      } else if (e.target.id === 'ikutCadangan') {
        const kosong = murid.filter(m => !pilih(m.nama) && m.cadangan);
        kosong.forEach(m => set(m.nama, m.cadangan));
        if (kosong.length) lukisSemula('kelas');
        maklum(kosong.length ? `Cadangan diisi untuk ${kosong.length} murid. Semak, kemudian simpan.` : 'Tiada murid yang masih kosong dan ada cadangan.');
      } else if (e.target.id === 'salin') {
        if (ubahan().length) return maklum('Simpan TP akhir dahulu sebelum menyalin.', 'ralat');
        if (!murid.some(m => pilih(m.nama))) return maklum('Belum ada TP akhir untuk disalin.', 'ralat');
        try { await navigator.clipboard.writeText(murid.map(m => m.nama + '\t' + (pilih(m.nama) && 'TP' + pilih(m.nama))).join('\n')); maklum('Senarai disalin. Tampal terus ke dalam Sheet atau Excel.'); }
        catch { maklum('Senarai tidak dapat disalin pada peranti ini.', 'ralat'); }
      } else if (e.target.id === 'simpan') {
        const s = S, hantar = ubahan().map(m => ({ nama: m.nama, tp: pilih(m.nama) }));
        sibuk(e.target, 'Menyimpan…', async () => {
          const h = await Api.panggil('simpanAkhir', { kelas: t.kelas, subjek: t.subjek, murid: hantar });
          if (s !== S) return;
          S.akhir = h; hantar.forEach(m => { delete S.akhirUbah[kunci(m.nama)]; });
          if (S.tab === 'analisis' && S.sub === 'akhir') setTimeout(() => lukisSemula('kelas'));
          maklum('TP keseluruhan disimpan.');
        });
      } else klikProfil(e);
    };
  }

  function paparBimbingan(isi) {
    const t = S.tapisan, medanTapis = tapisan(t), d = L.bimbingan(S.rekod, t);
    isi.innerHTML = `<button class="pautan balik" id="balik" type="button">Kembali ke Analisis</button><h1>Murid perlu bimbingan</h1><div class="tapis">${medanTapis}</div>
      ${!d.bilMurid ? `<p class="kosong">${S.rekod.length ? 'Tiada murid TP1 atau TP2 dalam pilihan ini.' : 'Belum ada rekod. Mulakan dengan Tambah RPM dalam tab Pengisian.'}</p>` : `<p class="rumusan"><b>${d.bilMurid}</b> murid masih TP1 atau TP2 dalam <b>${unik(d.senarai.map(x => x.subjek + x.tajuk + x.sp)).length}</b> SP.</p>
      <ul class="bimbing">${d.senarai.map(x => `<li><p class="kepala"><b>${esc(x.kelas)}</b> ${esc(x.subjek)}</p><p>${esc(x.sp)}</p><ul>${x.murid.map(m => `<li><b class="lencana tp${m.tp}">TP${m.tp}</b><div>${butangProfil(x.kelas, m.nama)}${m.catatan ? `<small>${esc(m.catatan)}</small>` : ''}</div></li>`).join('')}</ul></li>`).join('')}</ul>
      <p class="nota">Berdasarkan TP terkini. Murid keluar dari senarai ini apabila mendapat TP3 atau lebih untuk SP yang sama.</p>`}`;
    isi.onclick = e => { if (e.target.id === 'balik') { S.sub = ''; papar(); scrollTo(0, 0); } else klikProfil(e); };
    isi.onchange = e => { t[e.target.name] = e.target.value; lukisSemula(e.target.name); };
  }

  const tajukAsal = document.title;
  addEventListener('beforeprint', () => { if (S.tab === 'analisis' && S.sub === 'laporan') document.title = `RPM ${S.tapisan.kelas} ${S.tapisan.subjek} ${L.sekarang().tarikh}`; }); // nama fail PDF
  addEventListener('beforeprint', () => { if (S.tab === 'rekod' && S.profil && S.profil.laporan) document.title = `RPM ${S.profil.nama} ${S.profil.kelas} ${L.sekarang().tarikh}`; });
  addEventListener('afterprint', () => { document.title = tajukAsal; });
  function paparLaporan(isi) {
    const t = S.tapisan, medanTapis = tapisan(t), sedia = t.kelas && t.subjek, d = sedia && L.taburan(S.rekod, t);
    isi.innerHTML = `<div class="tanpaCetak"><button class="pautan balik" id="balik" type="button">Kembali ke Analisis</button><h1>Laporan kelas</h1><div class="tapis">${medanTapis}</div>
      ${sedia ? '<button class="btn utama besar" id="cetak" type="button">Cetak atau simpan PDF</button><p class="nota petunjuk">Untuk PDF, pilih "Save as PDF" sebagai pencetak.</p>' : '<p class="kosong">Pilih subjek dan kelas untuk menyediakan laporan.</p>'}</div>
      ${sedia ? Laporan.kertas({ esc, guru: S.guru.nama || S.guru.email, kelas: t.kelas, subjek: t.subjek, tapisan: t, tarikh: L.tarikhPanjang(L.sekarang().tarikh), taburan: d, graf: Carta.bar(d),
        akhir: Object.fromEntries(S.akhir.filter(a => a.kelas === t.kelas && a.subjek === t.subjek).map(a => [a.nama, a.tp])),
        data: L.laporan(S.rekod, t, (S.kelas.find(k => k.nama === t.kelas) || {}).murid) }) : ''}`;
    isi.onclick = e => { if (e.target.id === 'balik') { S.sub = ''; papar(); scrollTo(0, 0); } else if (e.target.id === 'cetak') print(); };
    isi.onchange = e => { t[e.target.name] = e.target.value; lukisSemula(e.target.name); };
  }
  function paparAnalisis(isi) {
    if (S.sub === 'liputan') return paparLiputan(isi);
    if (S.sub === 'laporan') return paparLaporan(isi);
    if (S.sub === 'akhir') return paparAkhir(isi);
    if (S.sub === 'bimbing') return paparBimbingan(isi);
    const t = S.tapisan, medanTapis = tapisan(t);
    const d = L.taburan(S.rekod, t);
    const senarai = [...TP].reverse().filter(x => (d.senarai[x] || []).length).map(x => `<tr><th scope="row"><i class="${x === 'TH' ? 'th' : 'tp' + x}"></i>${labelTp(x)}</th><td>${d.senarai[x].length}</td><td>${d.senarai[x].slice().sort((a, b) => a.nama.localeCompare(b.nama)).map(m => butangProfil(m.kelas, m.nama) + (t.kelas ? '' : ` (${esc(m.kelas)})`) + (d.unit === 'pentaksiran' ? ` ${esc(L.kodSp(m.sp))}` : '')).join('; ')}</td></tr>`).join('');
    isi.innerHTML = `<h1>Analisis RPM</h1><div class="alat"><button class="btn" type="button" data-sub="liputan">Liputan DSKP</button><button class="btn" type="button" data-sub="laporan">Cetak laporan</button>${S.versi >= 3 ? '<button class="btn" type="button" data-sub="akhir">TP keseluruhan</button>' : ''}<button class="btn" type="button" data-sub="bimbing">Perlu bimbingan</button></div><div class="tapis">${medanTapis}</div>
      ${!S.rekod.length ? '<p class="kosong">Belum ada rekod untuk dianalisis. Mulakan dengan Tambah RPM dalam tab Pengisian.</p>' : `
      <p class="rumusan"><b>${d.jumlah}</b> ${d.unit} ada TP${d.th ? `, <b>${d.th}</b> masih TH dan tidak dikira dalam graf` : ''}.</p>
      ${d.jumlah ? `<div class="carta"><figure><figcaption>Bilangan ${d.unit} mengikut TP</figcaption>${Carta.bar(d)}</figure><figure><figcaption>Peratus mengikut TP</figcaption>${Carta.pai(d)}</figure></div>` : ''}
      <h2>Senarai mengikut TP</h2><div class="gulung"><table><thead><tr><th scope="col">TP</th><th scope="col">Bilangan</th><th scope="col">Murid</th></tr></thead><tbody>${senarai}</tbody></table></div>
      <p class="nota">Jika murid ditaksir lebih sekali untuk SP yang sama, TP terkini digunakan.</p>`}`;
    isi.onchange = e => { const n = e.target.name; t[n] = e.target.value; papar(); $(`[name="${n}"]`).focus(); };
    isi.onclick = e => { const b = e.target.closest('[data-sub]'); if (b) { S.sub = b.dataset.sub; papar(); scrollTo(0, 0); } else klikProfil(e); };
    const c = $('.carta', isi); if (c) Carta.pasangPetua(c);
  }

  /* ---------- 5. Tetapan ---------- */
  const barisCuti = c => `<li><input name="cNama" aria-label="Nama cuti" placeholder="Nama cuti" value="${esc(c.nama)}"><input type="date" name="cMula" aria-label="Cuti mula" value="${esc(c.mula)}"><input type="date" name="cTamat" aria-label="Cuti tamat" value="${esc(c.tamat)}"><button type="button" class="pautan" data-buangcuti>Buang</button></li>`;
  const pautanGoogle = u => /^https:\/\/(docs|drive)\.google\.com\//.test(u.trim()) ? u.trim() : '';
  const butangBuka = (medanNama, teks, url) => `<a class="btn buka" data-untuk="${medanNama}" target="_blank" rel="noopener"${pautanGoogle(url || '') ? ` href="${esc(pautanGoogle(url))}"` : ' hidden'}>${teks}</a>`;
  /** Selepas guru membuka senarai murid dan kembali ke app, baca semula nama murid. */
  let semakMurid = false;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !semakMurid || !S.guru) return;
    semakMurid = false;
    const s = S;
    try {
      const m = await Api.panggil('mula');
      if (s !== S) return;
      const berubah = JSON.stringify(m.kelas) !== JSON.stringify(S.kelas);
      S.kelas = m.kelas; S.amaran = m.amaran;
      if (m.amaran) maklum(m.amaran, 'ralat');
      else if (berubah) maklum(`Senarai murid dikemas kini: ${m.kelas.reduce((n, k) => n + k.murid.length, 0)} murid.`);
    } catch (e) { tangani(e); }
  });
  function bahagianTiada() {
    const x = S.versi >= 3 && S.kelas.length ? L.tiadaSenarai(S.rekod, S.kelas) : [];
    return !x.length ? '' : `<details><summary>${x.length} nama dalam rekod tiada dalam senarai murid</summary><p class="nota">Buka nama untuk memindahkan rekodnya kepada ejaan atau kelas baharu. Biarkan jika murid sudah berpindah sekolah.</p><div class="orang">${x.map(m => butangProfil(m.kelas, m.nama, `${m.nama} (${m.kelas})`)).join('')}</div></details>`;
  }
  function paparTetapan(isi) {
    const t = S.tetapan;
    isi.innerHTML = `<h1>Tetapan</h1><form id="tetapan"><section><h2>Google Sheet dan Drive</h2>
      <p>Kongsi setiap Sheet dan folder sebagai <b>Editor</b> dengan <b class="akaun">${esc(S.akaunPusat || 'akaun pusat')}</b>, kemudian tampal pautannya.</p>
      ${medan('Senarai murid (Google Sheet)', `<input name="murid" inputmode="url" value="${esc(t.murid)}">`, 'Perlu ada lajur Nama dan Kelas.')}
      ${butangBuka('murid', 'Buka senarai murid', t.murid)}${bahagianTiada()}
      ${medan('Simpanan rekod (Google Sheet)', `<input name="rekod" inputmode="url" value="${esc(t.rekod)}">`, 'Guna Sheet kosong. Tab Rekod dicipta sendiri.')}
      ${butangBuka('rekod', 'Buka Sheet rekod', t.rekod)}
      ${medan('Folder evidens (Google Drive)', `<input name="folder" inputmode="url" value="${esc(t.folder)}">`, 'Folder subjek, kelas dan hari dicipta sendiri di dalamnya.')}
      ${butangBuka('folder', 'Buka folder evidens', t.folder)}
      <ul id="uji">${(S.uji || []).map(u => `<li class="${u.ok ? 'ok' : 'gagal'}"><b>${esc(u.nama)}: ${u.ok ? 'Berjaya' : 'Gagal'}</b> ${esc(u.mesej)}</li>`).join('')}</ul></section>
      <section><h2>Minggu persekolahan</h2><div class="dua">${medan('Tarikh mula sesi', `<input type="date" name="tarikhMula" value="${esc(t.tarikhMula)}">`)}
      ${medan('Hari persekolahan', `<select name="hariMula"><option value="1">Isnin hingga Jumaat</option><option value="0"${String(t.hariMula) === '0' ? ' selected' : ''}>Ahad hingga Khamis</option></select>`)}</div>
      <h3>Cuti</h3><p class="nota">Minggu yang bercuti penuh tidak dikira.</p><ul id="cuti">${(t.cuti || []).map(barisCuti).join('')}</ul><button type="button" class="btn" id="tambahCuti">Tambah cuti</button></section>
      <button class="btn utama besar" id="simpan">Simpan dan uji sambungan</button></form>
      <section class="akaunSaya"><h2>Akaun</h2><p>${esc(S.guru.nama)}<br>${esc(S.guru.email)}</p>
      <details><summary>Tukar kata laluan</summary><form id="tukarKata"><input type="email" name="email" autocomplete="username" value="${esc(S.guru.email)}" hidden>
      ${medan('Kata laluan sekarang', '<input type="password" name="lama" autocomplete="current-password" required>')}
      ${medan('Kata laluan baharu', '<input type="password" name="baharu" autocomplete="new-password" minlength="8" required>', 'Sekurang-kurangnya 8 aksara.')}
      ${medan('Ulang kata laluan baharu', '<input type="password" name="ulang" autocomplete="new-password" minlength="8" required>')}
      <button class="btn utama">Tukar kata laluan</button></form></details>
      <button class="btn" id="keluar" type="button">Log keluar</button></section>`;
    isi.oninput = e => {
      const a = $(`.buka[data-untuk="${e.target.name}"]`); if (!a) return;
      const u = pautanGoogle(e.target.value);
      a.hidden = !u; if (u) a.href = u; else a.removeAttribute('href');
    };
    isi.onclick = e => {
      if (klikProfil(e)) return;
      if (e.target.closest('.buka[data-untuk="murid"]')) semakMurid = true;
      if (e.target.id === 'tambahCuti') { $('#cuti').insertAdjacentHTML('beforeend', barisCuti({ nama: '', mula: '', tamat: '' })); $('#cuti li:last-child input').focus(); }
      else if (e.target.closest('[data-buangcuti]')) e.target.closest('li').remove();
      else if (e.target.id === 'keluar') keluar();
    };
    isi.onsubmit = e => {
      e.preventDefault(); const f = e.target, s = S;
      if (f.id === 'tukarKata') {
        if (f.baharu.value !== f.ulang.value) { maklum('Kata laluan baharu tidak sama.', 'ralat'); return f.ulang.focus(); }
        return sibuk($('button', f), 'Menukar…', async () => { await Api.tukarKata(f.lama.value, f.baharu.value); f.reset(); f.closest('details').open = false; maklum('Kata laluan ditukar.'); });
      }
      const cuti = $$('#cuti li').map(li => ({ nama: $('[name=cNama]', li).value, mula: $('[name=cMula]', li).value, tamat: $('[name=cTamat]', li).value })).filter(c => c.nama || c.mula);
      const d = { murid: f.murid.value, rekod: f.rekod.value, folder: f.folder.value, tarikhMula: f.tarikhMula.value, hariMula: +f.hariMula.value, cuti };
      sibuk($('#simpan'), 'Menyimpan dan menguji…', async () => {
        const baru = await Api.panggil('simpanTetapan', d), uji = await Api.panggil('uji'), m = await Api.panggil('mula');
        const rekod = uji[1].ok ? await Api.panggil('senaraiRekod') : [], akhir = uji[1].ok && (m.versi || 1) >= 3 ? await Api.panggil('senaraiAkhir') : [];
        if (s !== S) return;
        Object.assign(S, { tetapan: baru, uji, kelas: m.kelas, amaran: m.amaran, rekod, akhir });
        if (S.tab === 'tetapan') { papar(); $('#uji').scrollIntoView({ block: 'center' }); }
        maklum(uji.every(u => u.ok) ? 'Tetapan disimpan. Semua sambungan berjaya.' : 'Tetapan disimpan, tetapi ada sambungan yang gagal.', uji.every(u => u.ok) ? '' : 'ralat');
      });
    };
  }

  const PAPAR = { utama: paparUtama, isi: paparIsi, rekod: paparRekod, analisis: paparAnalisis, tetapan: paparTetapan };
  if (Api.sedia() && Api.email()) muat(); else paparLogin('');
})();
