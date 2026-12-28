// Czyste funkcje: bez DOM i bez bazy. Testowane osobno.
const SHELVES = ['S0-5', 'S6-9', 'S10', 'S11-12', 'szafka'];
const PREP = 'przygotowane do wydania', SHARP = 'w ostrzeniu', GONE = 'zniszczony';
const TYPES = ['frez Palcowy (walcowo-czołowy)', 'frez Kulowy (ball nose)', 'frez Kątowy / V-bit', 'frez Czołowy (płytkowy)', 'frez Profilowy / kopiujący', 'frez Pogłębiacz (countersink)', 'frez Do gwintów (thread mill)', 'frez T-slot (T-rowek)', 'frez Fly cutter', 'frez Pilnikowy', 'frez do grawerowania', 'Wiertło', 'tarcza', 'uchwyt', 'uchwyt do frezu'];
const MATS = ['VHM (węglik spiekany)', 'VHM XB', 'DLC', 'DIA (diament)', 'HSS (stal szybkotnąca)', 'HSS-Co (stal kobaltowa)', 'PM (proszkowa stal szybkotnąca)', 'PKD (diament polikrystaliczny)', 'CBN (borazon)', 'Ceramika', 'Stal narzędziowa', 'TiN', 'TiCN', 'TiAlN / AlTiN', 'nACo / AlCrN', 'ZrN', 'diamentowy (CVD / PVD)', 'Oxynitride', 'CrN'];

const norm = s => String(s ?? '').toUpperCase().replace(/\s+/g, '');
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const pl = iso => iso ? iso.slice(0, 10).split('-').reverse().join('.') : '';
const nf = n => n == null || n === '' ? '' : String(n).replace('.', ',');
const zl = n => new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0) + ' zł';
const zl0 = n => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }).format(n || 0) + ' zł';
const toNum = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);

// Suma kontrolna EAN-13; null = to nie jest EAN-13
function eanOk(c) {
  if (!/^\d{13}$/.test(c || '')) return null;
  const s = [...c].slice(0, 12).reduce((a, x, i) => a + x * (i % 2 ? 3 : 1), 0);
  return (10 - s % 10) % 10 === +c[12];
}

// Wymiary zapisane w samym symbolu
function decode(sym) {
  const s = norm(sym); let m;
  if ((m = s.match(/^WP1\.(\d{3})\.(\d{3})\.(\d{3})/))) return { D: m[1] / 10, l: +m[2], L: +m[3] };
  if ((m = s.match(/^DT[A-Z0-9]\.(\d\d)\.(\d{3})\.(\d\d)\./))) return { D: +m[1], l: +m[2], d: +m[3] };
  if ((m = s.match(/^[A-Z0-9]{2,4}\.(\d\d)\.(\d{2,3})\.(\d{3})\.(\d\d)/))) return { D: +m[1], l: +m[2], L: +m[3], d: +m[4] };
  if ((m = s.match(/^[VX]\w{2,3}\.(\d{3})\.(\d{3})\.(\d{3})/))) return { D: m[1] / 10, l: +m[2], L: +m[3] };
  if ((m = s.match(/^AL\d{3}D?\.(\d{3})\.(\d{3})\.(\d{3})/)) && !s.startsWith('AL099')) return { D: m[1] / 10, l: +m[2], L: +m[3], ...(shank(s) ? { d: shank(s).d } : {}) };
  if ((m = s.match(/^TH[MD]\d{3}(?:LH)?-(\d{4})(?:-L(\d+))?/))) return { D: m[1] / 100, ...(m[2] && +m[2] < 45 ? { l: +m[2] } : {}) };
  return {};
}

function shelfFor(t) {
  if (/uchwyt|tarcza/i.test(t.type) || t.D == null || t.D > 12) return 'szafka';
  return t.D < 6 ? 'S0-5' : t.D < 10 ? 'S6-9' : t.D < 11 ? 'S10' : 'S11-12';
}

const isGone = t => t.loc === GONE;
const isShelf = t => SHELVES.includes(t.loc);
const place = (t, cfg) => isGone(t) ? 'gone' : isShelf(t) ? 'stock' : t.loc === PREP || t.loc === SHARP ? 'sharp' : cfg.machines.includes(t.loc) ? 'mach' : 'stock';

// Wymiary rzeczywiste sztuki: po ostrzeniu, a gdy ich brak, katalogowe. Katalogowe D, l, L zostają bez zmian.
const real = t => ({ ...t, D: t.Dact ?? t.D, l: t.lact ?? t.l, L: t.Lact ?? t.L });
const actTxt = t => { const a = [t.Dact != null && 'Ø' + nf(t.Dact), t.lact != null && 'l ' + nf(t.lact), t.Lact != null && 'L ' + nf(t.Lact)].filter(Boolean); return a.length ? 'po ostrzeniu ' + a.join(' · ') : ''; };
// Data operacji: '' = dziś; null = niepoprawna albo z przyszłości
const dayOk = v => { v = v || today(); return /^20\d\d-\d\d-\d\d$/.test(v) && v <= today() ? v : null; };
const ISSUED = /^Wydany(?! do ostrzenia)/, SERVED = /^Wydany do ostrzenia/, RETURNED = /^Wrócił z ostrzenia/, SCRAPPED = /^Wycofany/;
const lastOf = (hist, re) => hist.reduce((k, e, i) => re.test(e.x || '') ? i : k, -1);
// Zmiana daty wpisu w historii razem z polami, które z niego wynikają
function moveDate(t, i, nd) {
  const e = t.hist[i], old = e.t, x = e.x || '', n = { ...t, hist: t.hist.map((h, k) => k === i ? { ...h, t: nd } : h) };
  if (/^Przyjęcie/.test(x)) n.rec = nd;
  else if (ISSUED.test(x) && t.iss && i === lastOf(t.hist, ISSUED)) n.iss = nd;
  else if (SCRAPPED.test(x) && isGone(t) && i === lastOf(t.hist, SCRAPPED)) { n.end = nd; n.endY = null; }
  else if (RETURNED.test(x)) { const k = (t.sharps || []).findIndex(s => s.t === old); if (k >= 0) n.sharps = t.sharps.map((s, j) => j === k ? { ...s, t: nd } : s); }
  return n;
}
// Jak wyżej, ale z protokołem serwisu: data wydania do ostrzenia jest wspólna dla wszystkich jego sztuk
function moveOps(tools, svcs, id, i, nd) {
  const t = tools.find(x => x.id === id), e = t.hist[i], x = e.x || '', has = s => s.items.some(y => y.id === id);
  if (SERVED.test(x)) {
    const s = svcs.find(s => has(s) && s.date === e.t); if (!s) return [['tools/' + id, moveDate(t, i, nd)]];
    return [['service/' + s.id, { ...s, date: nd }], ...tools.filter(u => s.items.some(y => y.id === u.id)).map(u => [u, u.hist.findIndex(h => SERVED.test(h.x || '') && h.t === e.t)]).filter(([, k]) => k >= 0).map(([u, k]) => ['tools/' + u.id, moveDate(u, k, nd)])];
  }
  const n = moveDate(t, i, nd), ops = [['tools/' + id, n]];
  if (RETURNED.test(x)) { const s = svcs.find(s => has(s) && s.closed === e.t); if (s) { const ds = s.items.flatMap(y => { const u = y.id === id ? n : tools.find(z => z.id === y.id); return (u?.hist || []).filter(h => (RETURNED.test(h.x || '') || SCRAPPED.test(h.x || '')) && h.t >= s.date).map(h => h.t).slice(0, 1); }).sort(); ops.push(['service/' + s.id, { ...s, closed: ds.at(-1) || nd }]); } }
  return ops;
}

function groups(list) {
  const m = new Map();
  for (const t of list) { const k = norm(t.sym); if (!m.has(k)) m.set(k, { k, sym: t.sym, u: [] }); m.get(k).u.push(t); }
  return [...m.values()];
}

// N-POL dopisuje na etykiecie średnicę trzpienia: AL101.100.012.080.10XD = AL101.100.012.080XD, d 10
const shank = s => { const m = /^([A-Z]{1,2}\d{3}[A-Z]?\.\d{3}\.\d{3}\.\d{3})\.(\d\d)([A-Z]*)$/.exec(norm(s)); return m ? { s: m[1] + m[3], d: +m[2] } : null; };
const bare = s => norm(s).replace(/^([A-Z]{1,2}\d{3}[A-Z]?\.\d{3}\.\d{3}\.\d{3})\.([A-Z]+)$/, '$1$2');
// Znajdź narzędzie w kartotece: symbol, potem kod kreskowy
function lookup(list, { code, sym }) {
  const c = norm(code), s = norm(sym), newest = a => a.reduce((x, y) => (y.price != null && (x.price == null || (y.rec || '') >= (x.rec || ''))) ? y : x);
  let a = s ? list.filter(t => norm(t.sym) === s) : [];
  const both = a.filter(t => c && norm(t.code) === c); // tarcze: ten sam opis, różne kody
  if (a.length) return { t: newest(both.length ? both : a), by: 'sym' };
  const k = shank(s); if (k) a = list.filter(t => bare(t.sym) === k.s && (t.d == null || t.d === k.d));
  if (a.length) return { t: newest(a), by: 'sim' };
  if (s) { const f = flat(s), b = list.filter(t => flat(t.sym) === f); if (f.length > 4 && new Set(b.map(t => norm(t.sym))).size === 1) return { t: newest(b), by: 'sim' }; } // inne kropki, myślniki lub odstępy
  if (c) a = list.filter(t => norm(t.code) === c);
  if (a.length) return { t: newest(a), by: 'code' };
  if (s) a = list.filter(t => norm(t.code) === s);
  return a.length ? { t: newest(a), by: 'code' } : null;
}

// Podobne symbole, gdy odczyt ma o znak za dużo, za mało albo pomylony (O/0, I/1, B/8…). Tylko podpowiedź: wybiera człowiek.
const flat = s => norm(s).replace(/[^A-Z0-9]/g, '');
const MYLONE = ['0OQD', '1IL7', '8B3', '5S', '2Z', '6G', 'UV', 'HNM', 'RPA', 'EF', 'CG', 'XK'], CONF = new Set(MYLONE.flatMap(g => [...g].flatMap(a => [...g].map(b => a + b))));
// koszt dopasowania symbolu b do odczytu a; nadmiar i braki na końcach są tańsze niż błędy w środku
function dist(a, b) {
  const n = a.length, m = b.length; let p = Array.from({ length: m + 1 }, (_, j) => j * .6);
  for (let i = 1; i <= n; i++) { const c = [i * .3]; for (let j = 1; j <= m; j++) c[j] = Math.min(p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : CONF.has(a[i - 1] + b[j - 1]) ? .4 : 1), p[j] + (j === m ? .3 : 1), c[j - 1] + (i === n ? .6 : 1)); p = c; }
  return p[m];
}
const HINT = ['D', 'd', 'l', 'L'];
function similar(list, r, max = 5) {
  const tx = [...new Set([r.sym, ...(r.alts || [])].map(flat).filter(x => x.length > 2))], c = norm(r.code);
  return groups(list).map(g => {
    const t = g.u[0], b = flat(g.sym); if (c && g.u.some(x => norm(x.code) === c)) return { ...g, s: -1 };
    let s = tx.length ? Math.min(...tx.map(a => dist(a, b))) : 99; const known = HINT.filter(k => r[k] != null && t[k] != null), ok = known.filter(k => r[k] === t[k]).length;
    if (!tx.length) return { ...g, s: ok >= 3 && ok === known.length ? 1 : 99 };
    if (s > Math.max(1.5, Math.min(b.length, Math.max(...tx.map(a => a.length))) * .3)) return { ...g, s: 99 };
    return { ...g, s: s - ok * .15 + (known.length - ok) * .25 };
  }).filter(g => g.s < 99).sort((x, y) => x.s - y.s || (x.sym < y.sym ? -1 : 1)).slice(0, max);
}

function search(list, q) {
  const w = String(q || '').toUpperCase().trim().split(/\s+/).filter(Boolean);
  if (!w.length) return list;
  return list.filter(t => {
    const hay = [t.sym, t.code, t.type, t.mat, t.note, t.loc].join(' ').toUpperCase();
    return w.every(x => { const d = x.match(/^[ØFD](\d+(?:[.,]\d+)?)$/); return d ? t.D === toNum(d[1]) || t.Dact === toNum(d[1]) : hay.includes(x); });
  });
}

// Filtry: F = { ty, D, dd, l1, l2, L1, L2 }. Średnica pasuje katalogowa albo po ostrzeniu, długości rzeczywiste.
const span = (a, b) => { a = toNum(a); b = toNum(b); if (a == null && b == null) return null; return a != null && b != null && a > b ? [b, a] : [a ?? 0, b ?? Infinity]; };
const TESTS = {
  ty: (t, F) => !F.ty || t.type === F.ty,
  D: (t, F) => !F.D || String(t.D) === F.D || String(t.Dact) === F.D,
  dd: (t, F) => !F.dd || String(t.d) === F.dd,
  l: (t, F) => { const s = span(F.l1, F.l2), v = t.lact ?? t.l; return !s || v != null && v >= s[0] && v <= s[1]; },
  L: (t, F) => { const s = span(F.L1, F.L2), v = t.Lact ?? t.L; return !s || v != null && v >= s[0] && v <= s[1]; },
};
const passF = (t, F, skip) => Object.keys(TESTS).every(k => k === skip || TESTS[k](t, F));
// Sztuki odrzucone tylko dlatego, że w kartotece brakuje filtrowanego wymiaru
const noDim = (t, F) => { const miss = { D: t.D == null && t.Dact == null, dd: t.d == null, l: (t.lact ?? t.l) == null, L: (t.Lact ?? t.L) == null }; return !passF(t, F) && Object.keys(TESTS).every(k => TESTS[k](t, F) || miss[k]); };

function draftFrom(r, list) {
  const code = String(r.barcode ?? '').replace(/\s/g, ''), label = String(r.symbol ?? '').trim();
  const hit = lookup(list, { code: eanOk(code) === false ? '' : code, sym: label }), dec = decode(label), T = hit?.t;
  const v = k => T ? T[k] : toNum(r[k]) ?? dec[k] ?? null;
  const it = {
    code: code || T?.code || '', sym: T ? T.sym : label, type: T?.type || (TYPES.includes(r.type) ? r.type : TYPES[0]),
    D: v('D'), d: v('d'), L: v('L'), l: v('l'), z: T?.z || String(r.z ?? ''), mat: T?.mat || (MATS.includes(r.material) ? r.material : ''),
    price: toNum(r.price) ?? T?.price ?? null, qty: Math.min(200, Math.max(1, Math.round(toNum(r.qty) || 1))), note: String(r.note ?? ''), known: !!T, alts: (Array.isArray(r.alts) ? r.alts : []).filter(s => typeof s === 'string').slice(0, 3), w: [],
  };
  it.loc = shelfFor(it);
  if (hit?.by === 'sim') it.w.push(`Na etykiecie: ${label}. Uznano za ${T.sym} z kartoteki, bo różni się tylko zapisem symbolu.`);
  if (eanOk(code) === false) it.w.push('Kod kreskowy ma błędną sumę kontrolną, prawdopodobnie źle odczytany.');
  if (hit?.by === 'code' && label && norm(label) !== norm(T.sym)) it.w.push(`Na etykiecie: ${label}. Pod tym kodem w kartotece jest ${T.sym}.`);
  if (!T && (!label)) it.w.push('Nie odczytano symbolu.');
  if (r.unsure) it.w.push('Niepewny odczyt: ' + String(r.unsure));
  return it;
}

// Rok zużycia: z daty albo sam rok, gdy dzień jest nieznany (import z arkusza)
const yearOf = t => t.end ? t.end.slice(0, 4) : t.endY || '';
// Raport zużycia: per = 'all', rok 'RRRR' albo data początkowa 'RRRR-MM-DD'
function usage(list, per) {
  const g = list.filter(isGone), yr = /^\d{4}$/.test(per), inP = g.filter(t => per === 'all' || (yr ? yearOf(t) === per : t.end && t.end >= per)), und = g.filter(t => !t.end && !inP.includes(t));
  const by = f => { const m = new Map(); for (const t of inP) { const k = f(t); const e = m.get(k) || { k, n: 0, v: 0 }; e.n++; e.v += t.price || 0; m.set(k, e); } return [...m.values()]; };
  return { n: inP.length, v: sum(inP, t => t.price), nop: inP.filter(t => t.price == null).length, und: und.length, undV: sum(und, t => t.price),
    mach: by(t => t.mach || 'Maszyna nieznana').sort((a, b) => b.v - a.v), month: by(t => t.end ? t.end.slice(0, 7) : (yearOf(t) || '0000') + '-99').sort((a, b) => a.k < b.k ? -1 : 1),
    sym: by(t => t.sym).sort((a, b) => b.v - a.v).slice(0, 8), why: by(t => t.why || 'nieokreślony').sort((a, b) => b.n - a.n) };
}

function lowStock(list, mins) {
  const G = new Map(groups(list).map(g => [g.k, g]));
  return (mins || []).map(m => { const g = G.get(m.k), have = g ? g.u.filter(isShelf).length : 0; return { k: m.k, sym: g?.sym || m.sym, min: m.n, have, need: m.n - have }; }).filter(x => x.need > 0);
}

// ---------- zamówienia: w ustawieniach dost {symbol: dostawca}, lista [ręcznie dodane], zam [zamówione pozycje] ----------
const openZ = (cfg, k) => (cfg.zam || []).filter(z => !z.c && (!k || z.k === k));
const dostOf = (cfg, k) => (cfg.dost || {})[k] || '';
// left = ile jeszcze zamówić, ord = ile już zamówiono i nie przyszło
function orderRows(list, cfg) {
  const G = new Map(groups(list).map(g => [g.k, g])), mins = new Map((cfg.mins || []).map(m => [m.k, m])), man = new Map((cfg.lista || []).map(x => [x.k, x])), op = new Map();
  for (const z of openZ(cfg)) { if (!op.has(z.k)) op.set(z.k, []); op.get(z.k).push(z); }
  return [...new Set([...mins.keys(), ...man.keys(), ...op.keys()])].map(k => {
    const g = G.get(k), have = g ? g.u.filter(isShelf).length : 0, min = mins.get(k)?.n || 0, z = op.get(k) || [], ord = sum(z, x => x.n - x.got), m = man.get(k)?.n || 0;
    return { k, sym: g?.sym || (mins.get(k) || man.get(k) || z[0]).sym, t: g?.u[0], have, min, ord, left: Math.max(0, min - have - ord) + m, man: m, z, dost: dostOf(cfg, k) };
  }).filter(r => r.left || r.ord).sort((a, b) => a.sym < b.sym ? -1 : 1);
}
const trimZ = zam => { const c = zam.filter(z => z.c).slice(-200); return zam.filter(z => !z.c || c.includes(z)); };
// items: [{k, sym, n}]; pozycja dodana ręcznie znika z listy, a jej ilość zostaje w zamówieniu na wypadek cofnięcia
function orderAdd(cfg, items, d, nr = '', u = '') {
  const man = new Map((cfg.lista || []).map(x => [x.k, x.n])), ks = new Set(items.map(x => x.k));
  return { zam: trimZ([...(cfg.zam || []), ...items.map(x => ({ k: x.k, sym: x.sym, n: x.n, got: 0, d, nr, u, dost: dostOf(cfg, x.k), man: man.get(x.k) || 0, c: null }))]), lista: (cfg.lista || []).filter(x => !ks.has(x.k)) };
}
function orderCancel(cfg, k, d) {
  const o = openZ(cfg, k), m = sum(o, z => z.man), l = (cfg.lista || []).find(x => x.k === k), rest = (cfg.lista || []).filter(x => x.k !== k);
  return { zam: (cfg.zam || []).flatMap(z => !o.includes(z) ? [z] : z.got ? [{ ...z, n: z.got, c: d }] : []), lista: m || l ? [...rest, { k, sym: l?.sym || o[0].sym, n: m + (l?.n || 0) }] : rest };
}
// Dostawa zmniejsza otwarte zamówienia od najstarszego. items: [{sym, qty}]
function orderGot(cfg, items, d) {
  const zam = (cfg.zam || []).map(z => ({ ...z })); let ch = false;
  for (const x of items) { let n = x.qty; for (const z of zam) if (n && !z.c && z.k === norm(x.sym)) { const g = Math.min(n, z.n - z.got); z.got += g; n -= g; ch = true; if (z.got >= z.n) z.c = d; } }
  return ch ? { zam: trimZ(zam) } : null;
}
// Kliknięcia z arkusza: [{sym, ile, tak}]. Powtórzone kliknięcie niczego nie dubluje.
function orderKlik(list, cfg, zm, d) {
  let c = cfg; const rows = new Map(orderRows(list, cfg).map(r => [r.k, r])), add = [];
  for (const x of zm) { const k = norm(x.sym), r = rows.get(k), n = Math.min(999, Math.max(1, Math.round(+x.ile) || 1)); if (!k) continue;
    if (x.tak) { if ((!r || r.left) && !add.some(a => a.k === k)) add.push({ k, sym: r?.sym || x.sym, n }); } else if (r?.ord && !zm.some(y => y.tak && norm(y.sym) === k)) c = { ...c, ...orderCancel(c, k, d) }; }
  if (add.length) c = { ...c, ...orderAdd(c, add, d) };
  return c === cfg ? null : { zam: c.zam, lista: c.lista };
}
const nextNr = (cfg, d) => { const p = `ZAM/${d.slice(0, 4)}/${d.slice(5, 7)}/`, n = Math.max(0, cfg.zamNr?.p === p ? cfg.zamNr.n : 0) + 1; return { nr: p + pad(n), zamNr: { p, n } }; };

function csv(list) {
  const q = v => { let s = String(v ?? ''); if (/^[=+@\t]/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const H = ['kod kreskowy', 'opis z opakowania/frezu', 'typ', 'D', 'd(S)', 'L', 'l', 'z', 'materiał / powłoka', 'stan frezu', 'lokalizacja', 'uwagi', 'wartość', 'D po ostrzeniu', 'l po ostrzeniu', 'L po ostrzeniu', 'data wydania', 'data wycofania', 'rok zużycia', 'powód', 'maszyna'];
  return '\ufeff' + [H, ...list.map(t => [t.code, t.sym, t.type, nf(t.D), nf(t.d), nf(t.L), nf(t.l), t.z, t.mat, t.cond, t.loc, t.note, nf(t.price), nf(t.Dact), nf(t.lact), nf(t.Lact), pl(t.iss), pl(t.end), isGone(t) ? yearOf(t) : '', t.why, t.mach])].map(r => r.map(q).join(';')).join('\r\n');
}

// ---------- arkusz Google: jednokierunkowa kopia, dopasowanie po ID ----------
const serial = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5 + 25569 : null; };
const hash = a => { let x = 5381; for (const c of JSON.stringify(a)) x = (x * 33 ^ c.codePointAt(0)) >>> 0; return 'h' + x.toString(36); };
const colName = n => (n > 26 ? String.fromCharCode(64 + Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
const HEAD = {
  'Narzędzia': ['Status', 'Symbol', 'Typ', 'D', 'D po ostrzeniu', 'd(S)', 'l', 'L', 'z', 'Materiał / powłoka', 'Stan', 'Lokalizacja', 'Wartość', 'Kod kreskowy', 'Data przyjęcia', 'Data wydania', 'Data wycofania', 'Rok zużycia', 'Powód', 'Maszyna', 'Koszt ostrzenia', 'Uwagi', 'ID', 'Kontrola'],
  'Operacje': ['Data', 'Operacja', 'Symbol', 'Typ', 'Maszyna', 'Opis', 'Wartość', 'ID', 'Kontrola'],
  'Listy': ['Rodzaj', 'Nazwa', 'Wartość', 'ID', 'Kontrola'],
};
const statusOf = (t, cfg) => ({ gone: 'Wycofane', stock: 'W magazynie', mach: 'Na maszynie', sharp: t.loc === SHARP ? 'W serwisie' : 'Do ostrzenia' })[place(t, cfg)];
const OPS = [[/^Przyjęcie/, 'Przyjęcie'], [/^Wydany do ostrzenia/, 'Ostrzenie: wydanie'], [/^Wydany/, 'Wydanie'], [/^Wycofany/, 'Wycofanie'], [/^Zwrócony/, 'Zwrot'], [/^Odłożony/, 'Odłożenie do ostrzenia'], [/^Wrócił/, 'Ostrzenie: powrót'], [/^Przywrócony/, 'Przywrócenie'], [/^Poprawiono/, 'Korekta danych']];
function sheetTables(list, cfg) {
  const canon = new Map(); for (const t of list) if (!canon.has(norm(t.sym))) canon.set(norm(t.sym), t.sym);
  const T = { 'Narzędzia': new Map(), 'Operacje': new Map(), 'Listy': new Map() }, ops = [], put = (tab, id, a) => T[tab].set(id, [...a, id, hash(a)]), S = v => v == null || v === '' ? null : v;
  for (const t of [...list].sort((a, b) => a.id < b.id ? -1 : 1)) {
    const sym = canon.get(norm(t.sym)), gone = isGone(t), m = cfg.machines.includes(t.loc) ? t.loc : S(t.mach), y = gone ? yearOf(t) : '';
    put('Narzędzia', t.id, [statusOf(t, cfg), sym, t.type, S(t.D), S(t.Dact), S(t.d), S(t.lact ?? t.l), S(t.Lact ?? t.L), S(t.z), S(t.mat), S(t.cond), gone ? null : t.loc, S(t.price), S(t.code), serial(t.rec), serial(t.iss), gone ? serial(t.end) : null, y ? +y : null, gone ? S(t.why) : null, m, S(sum(t.sharps || [], x => x.c)) || null, S(t.note)]);
    (t.hist || []).forEach((e, i) => {
      const o = OPS.find(([r]) => r.test(e.x || '')); if (!o || !serial(e.t)) return;
      const c = /koszt ([\d\s\u00a0\u202f.]+,\d\d)/.exec(e.x), mm = cfg.machines.find(k => e.x.includes('na ' + k) || e.x.includes('(' + k + ')')) || null;
      ops.push([t.id + '-' + i, [serial(e.t), o[1], sym, t.type, mm, e.x, o[1] === 'Ostrzenie: powrót' ? (c ? toNum(c[1].replace(/[\u00a0\u202f.]/g, '')) : null) : /^(Przyjęcie|Wycofanie)$/.test(o[1]) ? S(t.price) : null]]);
    });
  }
  ops.sort((a, b) => a[1][0] - b[1][0]).forEach(([id, a]) => put('Operacje', id, a));
  cfg.machines.forEach(m => put('Listy', 'm-' + m, ['Maszyna', m, null]));
  (cfg.mins || []).forEach(x => put('Listy', 'min-' + x.k, ['Minimum', canon.get(x.k) || x.sym, x.n]));
  return T;
}
// have: [[ID, Kontrola], …] od wiersza 2. Wynik: bloki do zapisania; ponowne uruchomienie nic nie dubluje.
function sheetPlan(have, want, width) {
  const w = new Map(), free = [], seen = new Set(), blank = Array(width).fill(null);
  have.forEach((r, i) => { const id = String(r?.[0] ?? '').trim(), n = i + 2; if (id && want.has(id) && !seen.has(id)) { seen.add(id); if (String(r[1] ?? '') !== want.get(id).at(-1)) w.set(n, want.get(id)); } else { free.push(n); if (id) w.set(n, blank); } });
  let next = have.length + 2; for (const [id, row] of want) if (!seen.has(id)) w.set(free.length ? free.shift() : next++, row);
  const out = []; for (const n of [...w.keys()].sort((a, b) => a - b)) { const l = out.at(-1); if (l && l.row + l.values.length === n && l.values.length < 100) l.values.push(w.get(n)); else out.push({ row: n, values: [w.get(n)] }); }
  return out;
}
const sheetCell = v => v == null || v === '' ? '' : typeof v === 'number' ? v : "'" + v;

// PDF z obrazów JPEG, jedna strona A4 na obraz
function pdfFromJpegs(pages) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, f) => { off[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); const N = pages.length;
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => put(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  pages.forEach((p, i) => {
    const a = 3 + i * 3, s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(a, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`));
    obj(a + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.data.length}>>\nstream\n`); put(p.data); put('\nendstream'); });
    obj(a + 2, () => put(`<</Length ${s.length}>>\nstream\n${s}\nendstream`));
  });
  const x = len, n = off.length;
  put(`xref\n0 ${n}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  const out = new Uint8Array(len); let o = 0; for (const b of parts) { out.set(b, o); o += b.length; } return out;
}
if (typeof module !== 'undefined') module.exports = { similar, flat, groups, openZ, dostOf, orderRows, orderAdd, orderCancel, orderGot, orderKlik, nextNr, isGone, place, statusOf, serial, hash, SHELVES, PREP, SHARP, passF, noDim, span, moveDate, moveOps, real, actTxt, dayOk, today, norm, eanOk, decode, shelfFor, lookup, search, draftFrom, usage, yearOf, lowStock, csv, HEAD, sheetTables, sheetPlan, sheetCell, colName, pdfFromJpegs, toNum };
