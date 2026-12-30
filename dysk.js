// Dane: pamięć telefonu + skrypt na Dysku Google właściciela. Zmiany działają od razu, także bez internetu,
// a na Dysk idą tylko zmienione wpisy. Pusty lub nowy telefon niczego na Dysku nie skasuje.
const Dysk = (() => {
  const K = 'narzedzia-baza', KC = 'narzedzia-polaczenie';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  let con = load(KC, null), B = load(K, { rev: 0, v: {}, docs: {}, zm: {} }), nr = 0, timer, busy = false, more = false;
  const st = { err: '', konf: [] }, subs = [], state = [];
  const saveCon = () => { try { localStorage.setItem(KC, JSON.stringify(con)); } catch { } };
  const save = () => { try { localStorage.setItem(K, JSON.stringify(B)); } catch { throw { code: 'quota_exceeded' }; } };
  const left = () => Object.keys(B.zm).length;
  const ERR = r => ({ offline: 'Brak internetu.', siec: 'Nie udało się połączyć ze skryptem Google.', klucz: 'Kod połączenia ma zły klucz.', wersja: 'Skrypt Google jest w starszej wersji. Zaktualizuj go.', bezklucza: 'Brak klucza Gemini. Dodaj go w Ustawieniach albo wpisz symbol ręcznie.', limit: 'Limit odczytów Gemini wyczerpany. Spróbuj później albo wpisz symbol ręcznie.', pusto: 'Gemini nic nie odczytał. Zrób zdjęcie bliżej.', brak: 'Nie ma już tej kopii.', stare: 'Dane zmieniły się na innym urządzeniu. Ponów.' })[r.err] || 'Skrypt zgłosił błąd: ' + (r.opis || r.err);
  async function call(op, o = {}, { c = con, signal, ms = 60000 } = {}) {
    if (navigator.onLine === false) return { ok: false, err: 'offline' };
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms), ab = () => ac.abort(); signal?.addEventListener('abort', ab);
    try { const r = await fetch(c.url, { method: 'POST', body: JSON.stringify({ ...o, k: c.key, op }), redirect: 'follow', credentials: 'omit', signal: ac.signal }); return JSON.parse(await r.text()); }
    catch { return { ok: false, err: navigator.onLine === false ? 'offline' : 'siec' }; } finally { clearTimeout(t); signal?.removeEventListener('abort', ab); }
  }
  const tell = () => state.forEach(f => f()), fire = () => subs.forEach(f => f());
  const soon = (ms = 1500) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  const took = r => { for (const k of ['folder', 'folderNazwa', 'gemini', 'wer', 'kopiaErr', 'zest']) if (r[k] !== undefined) con[k] = r[k]; };
  async function sync() {
    if (!con) return; if (busy) { more = true; return; } busy = true; more = false; clearTimeout(timer);
    const sent = { ...B.zm }, r = await call('sync', { od: B.rev, zmiany: Object.keys(sent).map(p => ({ p, d: B.docs[p] || null, b: B.v[p] || 0 })) });
    busy = false; if (!con) return;
    if (!r.ok) { st.err = ERR(r); tell(); return r; }
    const old = { B: JSON.stringify(B) }; let ch = false;
    for (const p of Object.keys(r.v)) {
      const again = B.zm[p] && B.zm[p] !== sent[p] && !r.konf.includes(p); // zmieniony ponownie w trakcie wysyłki
      B.v[p] = r.v[p]; if (again) continue; delete B.zm[p];
      if (JSON.stringify(B.docs[p] || null) !== JSON.stringify(r.docs[p])) { ch = true; if (r.docs[p]) B.docs[p] = r.docs[p]; else delete B.docs[p]; }
    }
    for (const p of Object.keys(sent)) if (!(p in r.v) && B.zm[p] === sent[p]) delete B.zm[p]; // wpis dodany i skasowany, zanim trafił na Dysk
    B.rev = r.rev; try { save(); } catch { B = JSON.parse(old.B); st.err = 'Pamięć telefonu jest pełna.'; tell(); return { ok: false }; }
    r.konf.forEach(p => { const n = B.docs[p]?.sym || (p === 'settings/main' ? 'ustawienia' : p); if (!st.konf.includes(n)) st.konf.push(n); });
    st.err = ''; took(r); con.last = Date.now(); saveCon(); if (ch) fire(); tell(); if (more || left()) soon(300);
    return r;
  }
  function put(p, d) {
    const o = B.docs[p], z = B.zm[p]; if (d) B.docs[p] = JSON.parse(JSON.stringify(d)); else delete B.docs[p]; B.zm[p] = Date.now() + '-' + ++nr;
    try { save(); } catch (e) { if (o) B.docs[p] = o; else delete B.docs[p]; if (z) B.zm[p] = z; else delete B.zm[p]; throw e; }
    fire(); tell(); soon();
  }
  const snap = p => ({ id: p.split('/')[1], exists: p in B.docs, data: () => B.docs[p], metadata: { fromCache: false } });
  const sub = (mk, n) => { const f = () => n(mk()); subs.push(f); setTimeout(f, 0); return () => subs.splice(subs.indexOf(f), 1); };
  const db = {
    doc: p => ({ set: async d => put(p, d), delete: async () => put(p, null), onSnapshot: n => sub(() => snap(p), n) }),
    collection: c => ({ onSnapshot: n => sub(() => ({ docs: Object.keys(B.docs).filter(k => k.startsWith(c + '/')).sort().map(snap), metadata: { fromCache: false } }), n) }),
  };
  // arkusz: zapis dopiero wtedy, gdy zmiany są już na Dysku
  const mcp = {
    async callTool(_, tool, i) {
      if (left()) { const r = await sync(); if (left() || r && !r.ok) throw { code: 'dysk', msg: st.err || 'Zmiany czekają na zapis na Dysku.' }; }
      const m = /^'(.+)'!([A-Z]+)(\d+)/.exec(i.range), r = tool === 'get_values' ? await call('odczyt', { tab: m[1] }) : await call('zapis', { tab: m[1], wiersz: +m[3], values: i.values });
      if (!r.ok) throw { code: 'dysk', msg: ERR(r) }; return { payload: { range: i.range, values: r.values } };
    },
  };
  // zestawienie: mk() liczy zakładki z bieżących danych, skrypt rysuje tylko te, które się zmieniły
  async function zestaw(mk, onKlik) {
    let r = { ok: false, err: 'stare' }; const dys = async () => { const x = await sync(); if (left() || x && !x.ok) throw { msg: st.err || 'Zmiany czekają na zapis na Dysku.' }; };
    for (let i = 0; i < 4 && r.err === 'stare'; i++) {
      if (i || left()) await dys(); let klik = '[]';
      if (con.wer >= 3) { const k = await call('klik'); if (!k.ok) { r = k; break; } klik = JSON.stringify(k.zmiany); if (k.zmiany.length) { await onKlik(k.zmiany); if (left()) await dys(); } }
      const rev = B.rev, tab = mk().map((t, nr) => ({ t, nr, skrot: hash(t) }));
      r = await call('zestaw', { rev, lista: tab.map(x => ({ nazwa: x.t.nazwa, skrot: x.skrot })) });
      if (r.ok) { con.zest = r.zest; saveCon(); const brak = r.brak; for (const x of tab) if (r.ok && brak.includes(x.t.nazwa)) r = await call('zestaw', { rev, klik, ...x }, { ms: 120000 }); }
    }
    if (!r.ok) throw { msg: ERR(r) };
  }
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
  const sample = {
    limits: async () => ({ images: { maxCount: 4 } }),
    czas: null, // ostatni odczyt: ms w Google, model
    async json(polecenie, { images, signal }) {
      const r = await call('etykiety', { polecenie, modele: ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'], namysl: 'minimal', obrazy: await Promise.all(images.map(b64)) }, { signal, ms: 120000 });
      if (signal?.aborted) throw { code: 'cancelled' }; if (!r.ok) throw { code: 'dysk', msg: ERR(r) };
      sample.czas = { ms: r.ms, model: r.model };
      const t = r.tekst, a = t.search(/[[{]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); try { return JSON.parse(t.slice(a, z + 1)); } catch { throw { code: 'invalid_json' }; }
    },
  };
  const downloads = { async save({ filename, data }) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };
  async function connect(code) {
    const x = String(code).trim().match(/^(https:\/\/script\.google\.com\/(?:a\/)?(?:macros\/)(?:[^\/\s|]+\/)?s\/[\w-]+\/exec)\s*\|\s*([\w-]{20,})$/);
    if (!x) return /\/dev/.test(code) ? 'To adres testowy (/dev). Skopiuj ten z końcówką /exec.' : 'Kod powinien wyglądać tak: https://script.google.com/…/exec|klucz';
    const c = { url: x[1], key: x[2] }, r = await call('sync', { od: 0, zmiany: [] }, { c });
    if (!r.ok) return r.err === 'siec' ? 'Nie udało się połączyć ze skryptem. Sprawdź internet, adres i to, czy przy wdrożeniu wybrano dostęp „Każdy”.' : ERR(r);
    const docs = {}; for (const p in r.docs) if (r.docs[p]) docs[p] = r.docs[p];
    B = { rev: r.rev, v: r.v, docs, zm: {} }; try { save(); } catch { return 'Pamięć telefonu jest pełna.'; } con = c; took(r); con.last = Date.now(); saveCon(); navigator.storage?.persist?.().catch(() => { }); return '';
  }
  addEventListener('online', () => soon(200)); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (left()) sync(); } else soon(200); });
  return { get on() { return !!con; }, get con() { return con || {}; }, st, left, sync, call, ERR, connect, zestaw, onState: f => state.push(f),
    off() { con = null; B = { rev: 0, v: {}, docs: {}, zm: {} }; localStorage.removeItem(KC); localStorage.removeItem(K); },
    async gemini(klucz) { const r = await call('gemini', { klucz }); if (r.ok) { con.gemini = r.gemini; saveCon(); } return r; },
    use: async n => con ? ({ db, mcp, sample, downloads })[n] || null : null };
})();
