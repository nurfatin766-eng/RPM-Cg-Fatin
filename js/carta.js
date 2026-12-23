/* Graf bar dan carta pai sebagai SVG. Warna datang dari kelas CSS .tp1 hingga .tp6. */
window.Carta = (function () {
  'use strict';
  const TP = [1, 2, 3, 4, 5, 6];
  const peratus = (n, j) => j ? Math.round(n / j * 1000) / 10 : 0;
  const petua = (tp, n, j, unit) => `TP${tp}: ${n} ${unit} (${peratus(n, j)}%)`;

  function bar(t) {
    const maks = Math.max(1, ...TP.map(i => t.kiraan[i])), T = 150, y0 = 176, lebar = 24, jarak = 50;
    const langkah = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(l => maks / l <= 4) || Math.ceil(maks / 4);
    const atas = Math.ceil(maks / langkah) * langkah;
    let s = '';
    for (let v = 0; v <= atas; v += langkah) {
      const y = y0 - v / atas * T;
      s += `<line class="grid" x1="30" x2="330" y1="${y}" y2="${y}"/><text class="paksi" x="24" y="${y + 4}" text-anchor="end">${v}</text>`;
    }
    TP.forEach((tp, i) => {
      const n = t.kiraan[tp], h = n / atas * T, x = 43 + i * jarak, r = Math.min(4, h), y = y0 - h;
      if (n) s += `<path class="tp${tp}" d="M${x} ${y0}V${y + r}q0 ${-r} ${r} ${-r}h${lebar - 2 * r}q${r} 0 ${r} ${r}V${y0}z"/>`;
      s += `<text class="nilai" x="${x + lebar / 2}" y="${y - 6}" text-anchor="middle">${n}</text><text class="label" x="${x + lebar / 2}" y="${y0 + 18}" text-anchor="middle">TP${tp}</text>`;
      s += `<rect class="sasar" tabindex="0" role="img" aria-label="${petua(tp, n, t.jumlah, t.unit)}" data-petua="${petua(tp, n, t.jumlah, t.unit)}" x="${x - 13}" y="10" width="${jarak}" height="${y0 - 10}"/>`;
    });
    return `<svg viewBox="0 0 340 200" role="group" aria-label="Graf bar bilangan ${t.unit} mengikut TP">${s}</svg>`;
  }

  function pai(t) {
    const R = 88, titik = a => `${100 + R * Math.sin(a)} ${100 - R * Math.cos(a)}`;
    let a = 0, s = '';
    TP.forEach(tp => {
      const n = t.kiraan[tp];
      if (!n) return;
      const b = a + n / t.jumlah * 2 * Math.PI, p = petua(tp, n, t.jumlah, t.unit), sifat = `class="hirisan tp${tp}" tabindex="0" role="img" aria-label="${p}" data-petua="${p}"`;
      s += n === t.jumlah ? `<circle ${sifat} cx="100" cy="100" r="${R}"/>` : `<path ${sifat} d="M100 100L${titik(a)}A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${titik(b)}z"/>`;
      a = b;
    });
    const petunjuk = TP.map(tp => `<li><i class="tp${tp}"></i>TP${tp}<b>${peratus(t.kiraan[tp], t.jumlah)}%</b></li>`).join('');
    return `<div class="pai"><svg viewBox="0 0 200 200" role="group" aria-label="Carta pai peratus mengikut TP">${s}</svg><ul>${petunjuk}</ul></div>`;
  }

  function pasangPetua(akar) {
    const kotak = document.createElement('div');
    kotak.className = 'petua'; kotak.hidden = true; akar.append(kotak);
    const tunjuk = e => {
      const s = e.target.closest('[data-petua]');
      if (!s) { kotak.hidden = true; return; }
      const a = akar.getBoundingClientRect(), b = s.getBoundingClientRect();
      kotak.textContent = s.dataset.petua; kotak.hidden = false;
      const x = (e.clientX || b.left + b.width / 2) - a.left, y = (e.clientY || b.top + b.height / 2) - a.top, w = kotak.offsetWidth;
      kotak.style.left = Math.max(0, Math.min(x - w / 2, a.width - w)) + 'px';
      kotak.style.top = Math.max(0, y - kotak.offsetHeight - 14) + 'px';
    };
    ['pointermove', 'pointerdown', 'focusin'].forEach(n => akar.addEventListener(n, tunjuk));
    ['pointerleave', 'focusout'].forEach(n => akar.addEventListener(n, () => { kotak.hidden = true; }));
  }
  return { bar, pai, pasangPetua };
})();
