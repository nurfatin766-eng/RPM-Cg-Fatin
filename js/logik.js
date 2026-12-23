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

  function taburan(rekod, tapisan) {
    const terkini = new Map(), sp = new Set();
    const ikutMasa = tapis(rekod, tapisan || {}).sort((a, b) =>
      (a.tarikh + a.masa + (a.kemasKini || '')).localeCompare(b.tarikh + b.masa + (b.kemasKini || '')));
    ikutMasa.forEach(r => {
      const kunciSp = JSON.stringify([r.subjek, r.tingkatan, r.tajuk, r.sk, r.sp]);
      sp.add(kunciSp);
      r.murid.forEach(m => {
        const kunci = JSON.stringify([r.kelas, m.nama, kunciSp]);
        if (m.tp === 'TH' && terkini.has(kunci)) return;
        terkini.set(kunci, { nama: m.nama, kelas: r.kelas, sp: r.sp, tp: m.tp });
      });
    });
    const h = { kiraan: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }, th: 0, jumlah: 0, unit: sp.size > 1 ? 'pentaksiran' : 'murid', senarai: {} };
    terkini.forEach(m => {
      (h.senarai[m.tp] = h.senarai[m.tp] || []).push(m);
      if (m.tp === 'TH') h.th++;
      else if (h.kiraan[m.tp] !== undefined) { h.kiraan[m.tp]++; h.jumlah++; }
    });
    return h;
  }

  return { HARI, tambahHari, nomborHari, namaHari, tarikhPanjang, tarikhPendek, sekarang, awalMinggu, cariCuti, mingguSekolah, teksMinggu, tetapSemua, belumDiisi, tingkatanKelas, tapis, taburan };
});
