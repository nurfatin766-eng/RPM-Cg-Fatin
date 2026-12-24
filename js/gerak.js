/* Animasi tindak balas. Hiasan sahaja: tiada fungsi app bergantung pada animasi untuk selesai. */
window.Gerak = (function () {
  'use strict';
  const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Selesai apabila animasi tamat; had masa memastikan app tidak tersekat jika tab tersembunyi. */
  const main = (el, bingkai, o) => {
    if (!el || tenang()) return Promise.resolve();
    const a = el.animate(bingkai, { easing: 'cubic-bezier(.2,.8,.3,1)', ...o });
    return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, o.duration + (o.delay || 0) + 150))]);
  };

  /** Halaman baharu masuk dari kanan (maju) atau kiri (kembali). Bar tetap di bawah tidak digerakkan. */
  function halaman(isi, arah) {
    [...isi.children].flatMap(x => x.querySelector('.bar') ? [...x.children] : [x]).filter(x => !x.matches('.bar')).slice(0, 24)
      .forEach(x => main(x, [{ opacity: 0, transform: `translateX(${arah * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 280 }));
  }
  const goncang = el => main(el, [0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: 'ease-out' });
  const tekan = el => main(el, [{ transform: 'scale(1)' }, { transform: 'scale(.94)', offset: .3 }, { transform: 'scale(1.04)', offset: .7 }, { transform: 'scale(1)' }], { duration: 260 });
  const lompat = el => main(el, [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-8deg)', offset: .4 }, { transform: 'none' }], { duration: 360 });
  const naik = el => main(el, [{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  const hilang = el => main(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 200, fill: 'forwards' });

  /** Kelopak meletup dari kedudukan butang yang baru berjaya. */
  function letup(kotak) {
    if (tenang()) return;
    const x = kotak.left + kotak.width / 2, y = Math.min(kotak.top + kotak.height / 2, innerHeight - 30);
    for (let i = 0; i < 14; i++) {
      const k = document.createElement('i'), sudut = Math.PI * (1.08 + .84 * i / 13), jauh = 70 + Math.random() * 80;
      k.className = 'serpih w' + i % 5; k.style.left = x + 'px'; k.style.top = y + 'px';
      document.body.append(k);
      const dx = Math.cos(sudut) * jauh, dy = Math.sin(sudut) * jauh;
      main(k, [{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(180deg) scale(1)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx * 1.15}px,${dy + 60}px) rotate(320deg) scale(.7)`, opacity: 0 }], { duration: 800 + Math.random() * 300, fill: 'both' }).then(() => k.remove());
    }
  }

  async function tutupDialog(d) {
    if (!d.open || d.dataset.tutup) return;
    d.dataset.tutup = '1';
    if (!tenang()) try { d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards', pseudoElement: '::backdrop' }).finished.then(a => a.cancel()).catch(() => {}); } catch { /* pelayar lama */ }
    await main(d, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(40px) scale(.92)' }], { duration: 180, easing: 'ease-in' });
    delete d.dataset.tutup; d.close();
  }

  /** Tirai bunga: mengembang dari butang Log masuk, kemudian terbuka apabila data sedia. */
  let tirai = null, kembang = null;
  function tutupTirai(kotak, isi) {
    if (tenang() || tirai) return;
    const di = `${kotak.left + kotak.width / 2}px ${kotak.top + kotak.height / 2}px`;
    tirai = document.createElement('div'); tirai.className = 'tirai'; tirai.setAttribute('aria-hidden', 'true'); tirai.innerHTML = isi;
    document.body.append(tirai);
    kembang = main(tirai, [{ clipPath: `circle(0px at ${di})` }, { clipPath: `circle(150vmax at ${di})` }], { duration: 600, easing: 'ease-in-out' });
  }
  async function bukaTirai() {
    const t = tirai; if (!t) return;
    await kembang;
    await main(t, [{ clipPath: 'circle(100vmax at 50% 45%)' }, { clipPath: 'circle(0px at 50% 45%)' }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' });
    t.remove(); if (tirai === t) tirai = null;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.btn, nav button, .senarai button'); if (!b || b.disabled) return;
    if (b.closest('nav')) lompat(b.querySelector('svg')); else tekan(b);
  }, true);

  return { halaman, goncang, naik, hilang, letup, tutupDialog, tutupTirai, bukaTirai };
})();
