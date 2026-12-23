/* Kiraan tulen tanpa DOM. Tarikh sentiasa teks 'YYYY-MM-DD'. */
(function (akar, bina) {
  if (typeof module === 'object' && module.exports) module.exports = bina();
  else akar.Logik = bina();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  const SEHARI = 86400000;

  const keMs = t => Date.parse(t + 'T00:00:00Z');
  const dariMs = ms => new Date(ms).toISOString().slice(0, 10);
  const tambahHari = (t, n) => dariMs(keMs(t) + n * SEHARI);
  const nomborHari = t => new Date(keMs(t)).getUTCDay();
  const namaHari = t => HARI[nomborHari(t)];
  const tarikhPanjang = t => `${+t.slice(8)} ${BULAN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
  const tarikhPendek = t => `${+t.slice(8)} ${BULAN[+t.slice(5, 7) - 1].slice(0, 3)}`;

  function sekarang(d) {
    const b = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur', hourCycle: 'h23', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(d || new Date()).forEach(p => { b[p.type] = p.value; });
    return { tarikh: `${b.year}-${b.month}-${b.day}`, masa: `${b.hour}:${b.minute}`, saat: b.second };
  }

  const awalMinggu = (t, hariMula) => tambahHari(t, -((nomborHari(t) - hariMula + 7) % 7));
  const cariCuti = (t, cuti) => (cuti || []).find(c => c.mula && t >= c.mula && t <= (c.tamat || c.mula));

  function mingguSekolah(tarikh, tetapan) {
    if (!tetapan || !tetapan.tarikhMula) return { jenis: 'kosong' };
    const { tarikhMula, cuti } = tetapan;
    const hariMula = Number(tetapan.hariMula ?? 1);
    if (tarikh < tarikhMula) return { jenis: 'belum' };
    const cutiPenuh = awal => {
      const c = [0, 1, 2, 3, 4].map(i => cariCuti(tambahHari(awal, i), cuti));
      return c.every(Boolean) ? c[4] : null;
    };
    const akhir = awalMinggu(tarikh, hariMula);
    const c = cariCuti(tarikh, cuti) || cutiPenuh(akhir);
    if (c) return { jenis: 'cuti', nama: c.nama || 'Cuti' };
    let nombor = 0;
    for (let a = awalMinggu(tarikhMula, hariMula); a <= akhir; a = tambahHari(a, 7)) if (!cutiPenuh(a)) nombor++;
    return { jenis: 'minggu', nombor };
  }

  const teksMinggu = m => ({ minggu: `Minggu ${m.nombor}`, cuti: m.nama, belum: 'Sesi belum bermula', kosong: '' })[m.jenis];
  const tetapSemua = (murid, tp) => murid.map(m => m.tp === 'TH' ? m : { ...m, tp });
  const belumDiisi = murid => murid.filter(m => !m.tp).map(m => m.nama);
  const tingkatanKelas = nama => (String(nama).match(/[1-6]/) || [''])[0];

  function tapis(rekod, t) {
    return rekod.filter(r => ['subjek', 'kelas', 'tajuk', 'sk', 'sp'].every(k => !t[k] || r[k] === t[k]));
  }

  const kunciSp = r => JSON.stringify([r.subjek, r.tingkatan, r.tajuk, r.sk, r.sp]);
  const lamaDahulu = rekod => rekod.slice().sort((a, b) =>
    (a.tarikh + a.masa + (a.kemasKini || '')).localeCompare(b.tarikh + b.masa + (b.kemasKini || '')));

  /** Kedudukan terkini setiap murid bagi setiap SP. TH tidak menggantikan TP yang sudah ada. */
  function terkiniSemua(rekod) {
    const terkini = new Map();
    lamaDahulu(rekod).forEach(r => r.murid.forEach(m => {
      const kunci = JSON.stringify([r.kelas, m.nama, kunciSp(r)]);
      if (m.tp === 'TH' && terkini.has(kunci) && terkini.get(kunci).tp !== 'TH') return;
      terkini.set(kunci, { nama: m.nama, kelas: r.kelas, sp: r.sp, tp: m.tp, id: r.id, tarikh: r.tarikh, catatan: m.catatan || '', kunciSp: kunciSp(r) });
    }));
    return terkini;
  }

  /** Rekod yang masih menunggu murid TH, terbaharu dahulu. */
  function thTertunggak(rekod) {
    const ikut = new Map(), murid = new Set();
    terkiniSemua(rekod).forEach(m => {
      if (m.tp !== 'TH') return;
      murid.add(JSON.stringify([m.kelas, m.nama]));
      if (!ikut.has(m.id)) ikut.set(m.id, []);
      ikut.get(m.id).push(m.nama);
    });
    return { bilMurid: murid.size, senarai: lamaDahulu(rekod).reverse().filter(r => ikut.has(r.id)).map(r => ({ rekod: r, nama: ikut.get(r.id) })) };
  }

  /** Kod pendek daripada teks SP: "(PKJR) 1.1.2 Menyatakan..." menjadi "PKJR 1.1.2". */
  function kodSp(sp) {
    const m = String(sp).match(/^\s*(?:\(([^)]*)\)\s*)?(\d+(?:\s*\.\s*\d+)+)/);
    return m ? (m[1] ? m[1].trim() + ' ' : '') + m[2].replace(/\s/g, '') : '';
  }

  /** Setiap SP dalam DSKP bagi satu kelas dan subjek, dengan bilangan murid yang sudah ditaksir. */
  function liputan(dskp, rekod, { kelas, tingkatan, subjek }) {
    const bil = new Map();
    terkiniSemua(rekod.filter(r => r.kelas === kelas && r.subjek === subjek)).forEach(m => {
      const x = bil.get(m.kunciSp) || { tp: 0, th: 0, tarikh: '' };
      if (m.tp === 'TH') x.th++; else { x.tp++; if (m.tarikh > x.tarikh) x.tarikh = m.tarikh; }
      bil.set(m.kunciSp, x);
    });
    const item = dskp.filter(d => d[0] === subjek && d[1] === tingkatan).map(([s, t, tajuk, sk, sp]) =>
      ({ tajuk, sk, sp, ...(bil.get(kunciSp({ subjek: s, tingkatan: t, tajuk, sk, sp })) || { tp: 0, th: 0, tarikh: '' }) }));
    return { item, siap: item.filter(x => x.tp).length };
  }

  /** Jadual murid lawan SP untuk laporan. `senaraiKelas` menentukan susunan dan murid tanpa rekod. */
  function laporan(rekod, tapisan, senaraiKelas) {
    const dipilih = tapis(rekod, tapisan), sp = new Map(), murid = new Map((senaraiKelas || []).map(n => [n, {}])), guna = {};
    dipilih.forEach(r => sp.set(kunciSp(r), { kunci: kunciSp(r), tajuk: r.tajuk, sk: r.sk, sp: r.sp }));
    const senaraiSp = [...sp.values()].sort((a, b) => (a.sp + a.tajuk).localeCompare(b.sp + b.tajuk, 'ms', { numeric: true }));
    senaraiSp.forEach((x, i) => {
      const k = kodSp(x.sp) || 'SP' + (i + 1);
      guna[k] = (guna[k] || 0) + 1;
      x.kod = guna[k] > 1 ? k + String.fromCharCode(95 + guna[k]) : k; // 1.1.1, 1.1.1a, 1.1.1b
    });
    terkiniSemua(dipilih).forEach(m => {
      if (!murid.has(m.nama)) murid.set(m.nama, {});
      murid.get(m.nama)[m.kunciSp] = { tp: m.tp, catatan: m.catatan };
    });
    return { sp: senaraiSp, murid: [...murid].map(([nama, nilai]) => ({ nama, nilai })) };
  }

  /** Semua pentaksiran seorang murid, dikumpulkan mengikut subjek dan SP. */
  function profilMurid(rekod, kelas, nama) {
    const subjek = new Map();
    lamaDahulu(rekod).filter(r => r.kelas === kelas).forEach(r => {
      const m = r.murid.find(x => x.nama === nama);
      if (!m) return;
      if (!subjek.has(r.subjek)) subjek.set(r.subjek, new Map());
      const sp = subjek.get(r.subjek), k = kunciSp(r);
      if (!sp.has(k)) sp.set(k, { tajuk: r.tajuk, sk: r.sk, sp: r.sp, tp: '', sejarah: [] });
      const x = sp.get(k);
      x.sejarah.unshift({ id: r.id, tarikh: r.tarikh, tp: m.tp, evidens: m.evidens || [], catatan: m.catatan || '' });
      if (m.tp !== 'TH' || !x.tp || x.tp === 'TH') { x.tp = m.tp; x.tarikh = r.tarikh; }
    });
    return [...subjek].sort((a, b) => a[0].localeCompare(b[0])).map(([s, sp]) => ({
      subjek: s, item: [...sp.values()].sort((a, b) => a.sp.localeCompare(b.sp, 'ms', { numeric: true }))
    }));
  }

  function taburan(rekod, tapisan) {
    const dipilih = tapis(rekod, tapisan || {}), terkini = terkiniSemua(dipilih), sp = new Set(dipilih.map(kunciSp));
    const h = { kiraan: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }, th: 0, jumlah: 0, unit: sp.size > 1 ? 'pentaksiran' : 'murid', senarai: {} };
    terkini.forEach(m => {
      (h.senarai[m.tp] = h.senarai[m.tp] || []).push(m);
      if (m.tp === 'TH') h.th++;
      else if (h.kiraan[m.tp] !== undefined) { h.kiraan[m.tp]++; h.jumlah++; }
    });
    return h;
  }

  return { HARI, tambahHari, nomborHari, namaHari, tarikhPanjang, tarikhPendek, sekarang, awalMinggu, cariCuti, mingguSekolah, teksMinggu, tetapSemua, belumDiisi, tingkatanKelas, tapis, taburan, thTertunggak, profilMurid, kodSp, liputan, laporan };
});
