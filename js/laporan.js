/* HTML untuk laporan bercetak dan liputan DSKP. Data datang dari logik.js. */
window.Laporan = (function () {
  'use strict';
  const LEBAR = 10; // lajur SP setiap jadual supaya muat pada A4
  const label = tp => tp === 'TH' ? 'TH' : 'TP' + tp;
  const lencana = tp => `<b class="lencana ${tp === 'TH' ? 'th' : 'tp' + tp}">${label(tp)}</b>`;

  function kertas({ esc, guru, kelas, subjek, tapisan, tarikh, data, taburan, graf, akhir = {} }) {
    const nota = data.murid.flatMap(m => data.sp.filter(s => (m.nilai[s.kunci] || {}).catatan).map(s => ({ nama: m.nama, kod: s.kod, teks: m.nilai[s.kunci].catatan })));
    const bahagian = [];
    for (let i = 0; i < data.sp.length; i += LEBAR) bahagian.push(data.sp.slice(i, i + LEBAR));
    const adaAkhir = data.murid.some(m => akhir[m.nama]);
    const jadual = (sp, n) => `<div class="gulung"><table class="jadualTp"><thead><tr><th scope="col">Bil</th><th scope="col">Nama murid</th>${sp.map(s => `<th scope="col">${esc(s.kod)}</th>`).join('')}${adaAkhir && !n ? '<th scope="col">Akhir</th>' : ''}</tr></thead>
      <tbody>${data.murid.map((m, i) => `<tr><td>${i + 1}</td><th scope="row">${esc(m.nama)}</th>${sp.map(s => `<td>${m.nilai[s.kunci] ? lencana(m.nilai[s.kunci].tp) : '–'}</td>`).join('')}${adaAkhir && !n ? `<td>${akhir[m.nama] ? lencana(akhir[m.nama]) : '–'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    return `<article class="kertas"><header><h1>Rekod Perkembangan Murid</h1>
      <dl><dt>Guru</dt><dd>${esc(guru)}</dd><dt>Kelas</dt><dd>${esc(kelas)}</dd><dt>Subjek</dt><dd>${esc(subjek)}</dd>
      ${[['Tajuk', tapisan.tajuk], ['SK', tapisan.sk], ['SP', tapisan.sp]].filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}<dt>Dicetak</dt><dd>${esc(tarikh)}</dd></dl></header>
      <p class="rumusan">${data.sp.length} SP ditaksir. <b>${taburan.jumlah}</b> ${taburan.unit} ada TP${taburan.th ? `, <b>${taburan.th}</b> masih TH` : ''}.</p>
      ${taburan.jumlah ? `<figure><figcaption>Bilangan ${taburan.unit} mengikut TP</figcaption>${graf}</figure>` : ''}
      <h2>Pencapaian murid</h2>${bahagian.map(jadual).join('')}
      ${nota.length ? `<h2>Catatan</h2><ul class="nota2">${nota.map(n => `<li><b>${esc(n.nama)}</b> (${esc(n.kod)}): ${esc(n.teks)}</li>`).join('')}</ul>` : ''}
      <h2>Standard Pembelajaran</h2><ul class="nota2">${data.sp.map(s => `<li>${s.sp.startsWith(s.kod) ? "" : `<b>${esc(s.kod)}</b> `}${esc(s.sp)}</li>`).join('')}</ul>
      <p class="nota">TP terkini digunakan jika murid ditaksir lebih sekali. TH: tidak hadir. Tanda –: belum ditaksir.${adaAkhir ? ' Akhir: TP keseluruhan yang ditetapkan guru.' : ''}</p></article>`;
  }

  /** Laporan seorang murid. `gambar` ialah senarai { src, sp, tarikh } yang sudah dimuatkan. */
  function murid({ esc, guru, kelas, nama, tarikh, tarikhPanjang, data, akhir, catatan, gambar }) {
    return `<article class="kertas"><header><h1>Rekod Perkembangan Murid</h1>
      <dl><dt>Nama</dt><dd><b>${esc(nama)}</b></dd><dt>Kelas</dt><dd>${esc(kelas)}</dd><dt>Guru</dt><dd>${esc(guru)}</dd><dt>Dicetak</dt><dd>${esc(tarikh)}</dd></dl></header>
      ${data.map(s => {
        const nota = s.item.flatMap(x => x.sejarah.filter(h => h.catatan).map(h => ({ tarikh: h.tarikh, teks: h.catatan }))).sort((a, b) => b.tarikh.localeCompare(a.tarikh));
        return `<section><h2>${esc(s.subjek)}</h2>${akhir[s.subjek] ? `<p class="akhirMurid">TP keseluruhan ${lencana(akhir[s.subjek])}</p>` : ''}
        <table class="jadualMurid"><thead><tr><th scope="col">Standard Pembelajaran</th><th scope="col">TP</th><th scope="col">Tarikh</th></tr></thead>
        <tbody>${s.item.map(x => `<tr><td>${esc(x.sp)}</td><td>${lencana(x.tp)}</td><td>${tarikhPanjang(x.tarikh)}</td></tr>`).join('')}</tbody></table>
        ${catatan && nota.length ? `<h3>Catatan guru</h3><ul class="nota2">${nota.map(n => `<li>${tarikhPanjang(n.tarikh)}: ${esc(n.teks)}</li>`).join('')}</ul>` : ''}</section>`;
      }).join('')}
      ${gambar.length ? `<h2>Evidens</h2><div class="foto">${gambar.map(g => `<figure><img src="${esc(g.src)}" alt="Evidens ${esc(g.sp)}"><figcaption>${esc(g.sp)}<br>${tarikhPanjang(g.tarikh)}</figcaption></figure>`).join('')}</div>` : ''}
      <p class="nota">TP1 ialah tahap paling rendah dan TP6 paling tinggi. TP terkini digunakan bagi setiap standard. TH: tidak hadir semasa pentaksiran.</p></article>`;
  }

  function liputan({ esc, data, belumSahaja, tarikhPendek }) {
    const item = belumSahaja ? data.item.filter(x => !x.tp) : data.item, tajuk = [...new Set(item.map(x => x.tajuk))];
    return `<p class="rumusan"><b>${data.siap}</b> daripada <b>${data.item.length}</b> SP sudah ditaksir.</p><progress max="${data.item.length}" value="${data.siap}" aria-label="Liputan SP"></progress>
      ${item.length ? '' : '<p class="kosong">Semua SP sudah ditaksir.</p>'}
      ${tajuk.map(t => `<h2>${esc(t)}</h2><ul class="liput">${item.filter(x => x.tajuk === t).map(x => `<li class="${x.tp ? 'sudah' : ''}"><i aria-hidden="true">${x.tp ? '✓' : ''}</i><div><p>${esc(x.sp)}</p>
        <small>${x.tp ? `${x.tp} murid ada TP${x.th ? `, ${x.th} TH` : ''}, ${tarikhPendek(x.tarikh)}` : x.th ? `Belum ada TP, ${x.th} TH` : 'Belum ditaksir'}</small></div></li>`).join('')}</ul>`).join('')}`;
  }
  return { kertas, murid, liputan };
})();
