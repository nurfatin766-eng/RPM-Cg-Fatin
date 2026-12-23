/* Login Supabase dan panggilan ke backend Apps Script. */
window.Api = (function () {
  'use strict';
  const C = window.RPM_CONFIG, KUNCI = 'rpm.sesi';
  let sesi = null, segar = null;
  try { sesi = JSON.parse(localStorage.getItem(KUNCI)); } catch { sesi = null; }

  const ralat = (kod, mesej) => Object.assign(new Error(mesej), { kod });
  const talian = () => ralat('TALIAN', 'Tiada sambungan internet. Isian anda masih ada; cuba lagi apabila talian pulih.');

  function simpan(d) {
    sesi = d && { token: d.access_token, segar: d.refresh_token, tamat: Date.now() + d.expires_in * 1000, email: d.user.email.toLowerCase() };
    if (sesi) localStorage.setItem(KUNCI, JSON.stringify(sesi)); else localStorage.removeItem(KUNCI);
  }
  async function auth(laluan, badan, token, kaedah = 'POST') {
    let r;
    try {
      r = await fetch(C.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/' + laluan, {
        method: kaedah, headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
        body: JSON.stringify(badan)
      });
    } catch { throw talian(); }
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    if (r.status === 429) throw ralat('HAD', 'Terlalu banyak cubaan. Tunggu sebentar.');
    if (r.status >= 500) throw ralat('PELAYAN', 'Sistem login tidak dapat dihubungi. Pentadbir perlu menyemak projek Supabase.');
    throw Object.assign(ralat('LOGIN', 'Email atau kata laluan tidak betul.'), { punca: d.error_code });
  }
  async function token() {
    if (!sesi) throw ralat('LOGIN', 'Sila log masuk.');
    if (Date.now() < sesi.tamat - 60000) return sesi.token;
    segar = segar || auth('token?grant_type=refresh_token', { refresh_token: sesi.segar }).then(simpan).finally(() => { segar = null; });
    try { await segar; } catch (e) {
      if (e.kod === 'LOGIN') { simpan(null); throw ralat('LOGIN', 'Sesi tamat. Sila log masuk semula.'); }
      throw e;
    }
    return sesi.token;
  }
  /** Kata laluan sekarang disahkan dengan log masuk semula sebelum ditukar. */
  async function tukarKata(lama, baharu) {
    const email = sesi && sesi.email;
    if (!email) throw ralat('LOGIN', 'Sila log masuk semula.');
    try { simpan(await auth('token?grant_type=password', { email, password: lama })); }
    catch (e) { throw e.kod === 'LOGIN' ? ralat('KATA', 'Kata laluan sekarang tidak betul.') : e; }
    try { await auth('user', { password: baharu }, sesi.token, 'PUT'); }
    catch (e) {
      if (e.kod !== 'LOGIN') throw e;
      throw ralat('KATA', { weak_password: 'Kata laluan baharu terlalu lemah. Guna yang lebih panjang, dengan huruf dan nombor.', same_password: 'Kata laluan baharu mesti berbeza daripada yang sekarang.' }[e.punca] || 'Kata laluan tidak dapat ditukar. Hubungi pentadbir.');
    }
  }
  async function panggil(aksi, data) {
    const t = await token();
    let r, d;
    try { r = await fetch(C.BACKEND_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi, token: t, data }) }); }
    catch { throw talian(); }
    try { d = await r.json(); } catch { throw ralat('PELAYAN', 'Backend tidak memberi jawapan yang betul. Semak BACKEND_URL dan tetapan Deploy.'); }
    if (d.ok) return d.data;
    if (d.kod === 'LOGIN') simpan(null);
    throw ralat(d.kod, d.ralat);
  }
  return {
    sedia: () => Boolean(C.SUPABASE_URL && C.SUPABASE_KEY && C.BACKEND_URL),
    email: () => sesi && sesi.email,
    login: async (email, password) => simpan(await auth('token?grant_type=password', { email, password })),
    logout() { const t = sesi && sesi.token; simpan(null); if (t) auth('logout', {}, t).catch(() => {}); },
    tukarKata, panggil
  };
})();
