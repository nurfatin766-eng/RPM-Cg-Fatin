/* HTML untuk laporan bercetak dan liputan DSKP. Data datang dari logik.js. */
window.Laporan = (function () {
  'use strict';
  const LEBAR = 10; // lajur SP setiap jadual supaya muat pada A4
  const label = tp => tp === 'TH' ? 'TH' : 'TP' + tp;
  const lencana = tp => `<b class="lencana ${tp === 'TH' ? 'th' : 'tp' + tp}">${label(tp)}</b>`;

  function kertas({ esc, guru, kelas, subjek, tapisan, tarikh, data, taburan, graf }) {
    const nota = data.murid.flatMap(m => data.sp.filter(s => (m.nilai[s.kunci] || {}).catatan).map(s => ({ nama: m.nama, kod: s.kod, teks: m.nilai[s.kunci].catatan })));
    const bahagian = [];
    for (let i = 0; i < data.sp.length; i += LEBAR) bahagian.push(data.sp.slice(i, i + LEBAR));
    const jadual = sp => `<div class="gulung"><table class="jadualTp"><thead><tr><th scope="col">Bil</th><th scope="col">Nama murid</th>${sp.map(s => `<th scope="col">${esc(s.kod)}</th>`).join('')}</tr></thead>
      <tbody>${data.murid.map((m, i) => `<tr><td>${i + 1}</td><th scope="row">${esc(m.nama)}</th>${sp.map(s => `<td>${m.nilai[s.kunci] ? lencana(m.nilai[s.kunci].tp) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<article class="kertas"><header><h1>Rekod Perkembangan Murid</h1>
      <dl><dt>Guru</dt><dd>${esc(guru)}</dd><dt>Kelas</dt><dd>${esc(kelas)}</dd><dt>Subjek</dt><dd>${esc(subjek)}</dd>
      ${[['Tajuk', tapisan.tajuk], ['SK', tapisan.sk], ['SP', tapisan.sp]].filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}<dt>Dicetak</dt><dd>${esc(tarikh)}</dd></dl></header>
      <p class="rumusan">${data.sp.length} SP ditaksir. <b>${taburan.jumlah}</b> ${taburan.unit} ada TP${taburan.th ? `, <b>${taburan.th}</b> masih TH` : ''}.</p>
      ${taburan.jumlah ? `<figure><figcaption>Bilangan ${taburan.unit} mengikut TP</figcaption>${graf}</figure>` : ''}
      <h2>Pencapaian murid</h2>${bahagian.map(jadual).join('')}
      ${nota.length ? `<h2>Catatan</h2><ul class="nota2">${nota.map(n => `<li><b>${esc(n.nama)}</b> (${esc(n.kod)}): ${esc(n.teks)}</li>`).join('')}</ul>` : ''}
      <h2>Standard Pembelajaran</h2><ul class="nota2">${data.sp.map(s => `<li>${s.sp.startsWith(s.kod) ? "" : `<b>${esc(s.kod)}</b> `}${esc(s.sp)}</li>`).join('')}</ul>
      <p class="nota">TP terkini digunakan jika murid ditaksir lebih sekali. TH: tidak hadir. Tanda –: belum ditaksir.</p></article>`;
  }

  function liputan({ esc, data, belumSahaja, tarikhPendek }) {
    const item = belumSahaja ? data.item.filter(x => !x.tp) : data.item, tajuk = [...new Set(item.map(x => x.tajuk))];
    return `<p class="rumusan"><b>${data.siap}</b> daripada <b>${data.item.length}</b> SP sudah ditaksir.</p><progress max="${data.item.length}" value="${data.siap}" aria-label="Liputan SP"></progress>
      ${item.length ? '' : '<p class="kosong">Semua SP sudah ditaksir.</p>'}
      ${tajuk.map(t => `<h2>${esc(t)}</h2><ul class="liput">${item.filter(x => x.tajuk === t).map(x => `<li class="${x.tp ? 'sudah' : ''}"><i aria-hidden="true">${x.tp ? '✓' : ''}</i><div><p>${esc(x.sp)}</p>
        <small>${x.tp ? `${x.tp} murid ada TP${x.th ? `, ${x.th} TH` : ''}, ${tarikhPendek(x.tarikh)}` : x.th ? `Belum ada TP, ${x.th} TH` : 'Belum ditaksir'}</small></div></li>`).join('')}</ul>`).join('')}`;
  }
  return { kertas, liputan };
})();
