// Zakładki arkusza „Stan narzędzi - zestawienie”: treść i wygląd liczy aplikacja, skrypt Google tylko je rysuje.
// Czyste funkcje: w = wartości, s = nazwa stylu każdej komórki, style = opis stylów, scal/linie/wykresy = zakresy.
const Z = typeof module !== 'undefined' ? require('./logic.js') : { norm, yearOf, orderRows, dostOf, sheetTables, isGone, place, statusOf, serial, hash, SHELVES, PREP, SHARP };
const zestawienie = (() => {
  const { norm, yearOf, orderRows, dostOf, sheetTables, isGone, place, serial, SHELVES, PREP, SHARP } = Z;
  const MC = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
  const KOL = { glowny: '#1f3a4d', magazyn: '#2f6b5e', zamow: '#b3541e', ostrz: '#7a6412', zuzycie: '#a3262c', oper: '#55606b' };
  const MASZ = { AXYZ: '#2f5fa8', Seron: '#2f7d22', Kimla: '#5f6368', Mecal: '#a8620a', Makita: '#1d7570', Felder: '#83409b' }, INNE = ['#3f51a3', '#8a4b2d', '#2d6e8a', '#6b6b1f', '#8a2d5f'];
  const PC = { 'S0-5': '#e3effa', 'S6-9': '#e4f3e8', 'S10': '#fdf3d8', 'S11-12': '#fbe7dc', szafka: '#ece7f6' };
  const mix = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join('');
  const add = (a, f) => Math.round(a.reduce((s, x) => s + (f(x) || 0), 0) * 100) / 100, val = a => add(a, t => t.price);
  const ZL = '#,##0.00 "zł"', ZP = '#,##0.00 "zł  "', D = 'dd.mm.yyyy', N = '#,##0', W = '0.###';
  const szt = n => n + ' szt.', bezCeny = a => { const n = a.filter(t => t.price == null).length; return n ? `, w tym ${szt(n)} bez ceny` : ''; };
  const zl = n => new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0).replace(/\s/g, ' ') + ' zł';

  function karta(nazwa, k, szer) {
    const n = szer.length, j = mix(k, .1), T = {
      ty: { b: k, c: '#ffffff', g: 1, r: 18 }, ps: { b: k, c: mix(k, .22) }, p: {}, se: { c: k, g: 1, r: 13 }, mu: { c: '#80868b' },
      nl: { b: mix(k, .2), c: k, g: 1 }, np: { b: mix(k, .2), c: k, g: 1, h: 'right' }, nc: { b: mix(k, .2), c: k, g: 1, h: 'center' },
      kl: { b: j, c: '#5f6368', r: 9, h: 'center' }, kn: { b: j, c: k, g: 1, r: 20, h: 'center', f: N }, kz: { b: j, c: k, g: 1, r: 16, h: 'center', f: ZL },
      t: {}, b: { g: 1 }, l: { h: 'right', f: N }, lg: { h: 'right', f: N, g: 1 }, w: { h: 'right', f: W }, z: { h: 'right', f: ZP }, d: { h: 'left', f: D }, x: { h: 'center' },
      rt: { b: k, c: '#ffffff', g: 1 }, rl: { b: k, c: '#ffffff', g: 1, h: 'right', f: N }, rz: { b: k, c: '#ffffff', g: 1, h: 'right', f: ZP },
      zk: { h: 'center', f: '0', b: '#fff8db' }, zi: { h: 'right', f: N, b: '#fff8db', g: 1 }, ok: { b: '#e4f3e8', g: 1 }, okl: { b: '#e4f3e8', g: 1, h: 'right', f: N }, okz: { b: '#e4f3e8', h: 'center', f: '0' }, okd: { b: '#e4f3e8', f: D }, okt: { b: '#e4f3e8' },
      al: { b: '#fde8e4', c: '#b3261e', g: 1, h: 'right', f: N },
    };
    const o = { nazwa, kolor: k, szer, w: [], s: [], style: T, scal: [], linie: [], wys: [], wykresy: [], mroz: 0 };
    const wiersz = (v, st) => { o.w.push([...v, ...Array(n - v.length).fill('')].map(x => x ?? '')); o.s.push(typeof st === 'string' ? Array(n).fill(st) : [...st, ...Array(n - st.length).fill('p')]); return o.w.length; };
    const A = {
      o, T, n, wiersz, tint: (nm, b, x) => { T[nm] = { ...x, b }; return nm; },
      tytul(a, b) { wiersz([a], 'ty'); wiersz([b], 'ps'); o.scal.push([1, 1, 1, n], [2, 1, 1, n]); o.wys.push([1, 44], [2, 26]); },
      pusty() { const r = wiersz([], 'p'); o.wys.push([r, 14]); },
      // kafelki: [opis, liczba, 'z' gdy kwota], każdy na `ile` kolumn
      kafle(a, ile) {
        const l = [], s1 = [], v = [], s2 = []; a.forEach(([t, x, z]) => { for (let i = 0; i < ile; i++) { l.push(i ? '' : t); v.push(i ? '' : x); s1.push('kl'); s2.push(z ? 'kz' : 'kn'); } });
        const r = wiersz(l, s1); wiersz(v, s2); o.wys.push([r, 26], [r + 1, 42]); a.forEach((_, i) => { if (ile > 1) o.scal.push([r, 1 + i * ile, 1, ile], [r + 1, 1 + i * ile, 1, ile]); }); (o.ramki ??= []).push(...a.map((_, i) => [r, 1 + i * ile, 2, ile]));
      },
      sekcja(t) { const r = wiersz([t], 'se'); o.scal.push([r, 1, 1, n]); o.wys.push([r, 30]); },
      info(t) { const r = wiersz([t], 'mu'); o.scal.push([r, 1, 1, n]); o.wys.push([r, 26]); },
      // kol: [nagłówek, styl, ile kolumn scalić]; wiersze: tablice wartości, opcjonalnie r.st = nadpisane style; razem: wiersz sumy
      tabela(kol, rows, { razem, mroz, filtr } = {}) {
        const wide = kol.some(k => k[2] > 1), ro = (v, f) => { const a = [], st = []; kol.forEach((k, i) => { for (let j = 0; j < (k[2] || 1); j++) { a.push(j ? '' : v[i]); st.push(f(k, i)); } }); const r = wiersz(a, st); if (wide) { let c = 1; kol.forEach(k => { if (k[2] > 1) o.scal.push([r, c, 1, k[2]]); c += k[2] || 1; }); } return r; };
        const num = k => /^(l|lg|w|z|al|zi)$/.test(k[1]), h = ro(kol.map(k => k[1] === 'z' ? k[0] + '  ' : k[0]), k => /^(x|zk)$/.test(k[1]) ? 'nc' : num(k) ? 'np' : 'nl'), sz = kol.reduce((a, k) => a + (k[2] || 1), 0); o.wys.push([h, 30]);
        rows.forEach(r => ro(r, (k, i) => r.st?.[i] || k[1])); if (rows.length) o.linie.push([h + 1, 1, rows.length, sz]);
        if (razem) ro(razem, k => k[1] === 'z' ? 'rz' : num(k) ? 'rl' : 'rt');
        if (mroz) o.mroz = h; if (filtr && rows.length) o.filtr = [h, 1, rows.length + 1, sz]; return h;
      },
    };
    return A;
  }

  const wym = t => ({ D: t.Dact ?? t.D, l: t.lact ?? t.l, L: t.Lact ?? t.L }), poNazwie = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const poTypie = (a, b) => poNazwie(a.type || '', b.type || '') || (wym(a).D ?? 999) - (wym(b).D ?? 999) || poNazwie(norm(a.sym), norm(b.sym)) || poNazwie(a.id, b.id);
  const mat = m => (m || '').replace(/ \(.*/, ''), policz = (a, f) => { const m = new Map(); a.forEach(t => { const k = f(t); if (!m.has(k)) m.set(k, []); m.get(k).push(t); }); return m; };
  const NARZ = [['Symbol', 'b'], ['Rodzaj', 't'], ['D', 'w'], ['Trzpień', 'w'], ['l', 'w'], ['L', 'w'], ['z', 'x'], ['Materiał', 't']], narz = (t, sym) => { const x = wym(t); return [sym(t), t.type, x.D, t.d, x.l, x.L, t.z, mat(t.mat)]; };

  return function (tools, svcs, cfg, rok, klik) {
    const canon = new Map(); [...tools].sort((a, b) => poNazwie(a.id, b.id)).forEach(t => { if (!canon.has(norm(t.sym))) canon.set(norm(t.sym), t.sym); });
    const sym = t => canon.get(norm(t.sym)), G = { stock: [], mach: [], sharp: [], gone: [] }; tools.forEach(t => G[place(t, cfg)].push(t));
    // dziennik: [data, operacja, symbol, rodzaj, maszyna, opis, wartość, id]
    const ops = [...sheetTables(tools, cfg).Operacje.values()].map((r, i) => ({ r, i })).sort((a, b) => b.r[0] - a.r[0] || b.i - a.i).map(x => x.r), rokOp = r => String(new Date((r[0] - 25569) * 864e5).getUTCFullYear());
    const ostrz = tools.flatMap(t => (t.sharps || []).map(x => ({ t: x.t || '', c: x.c || 0, tool: t }))), naM = m => G.mach.filter(t => t.loc === m), zuzR = y => G.gone.filter(t => yearOf(t) === y);
    const zuz = zuzR(rok), zamR = orderRows(tools, cfg), low = zamR.filter(r => r.left), out = [];
    const dziennik = (A, lista, ile) => A.tabela([['Data', 'd'], ['Operacja', 'b'], ['Symbol', 't', ile[0]], ['Maszyna', 't'], ['Opis', 't', ile[1]]], lista.map(r => [r[0], r[1], r[2], r[4], r[5]]));
    const miesiace = (a, y) => { const m = MC.map((n, i) => { const u = a.filter(t => t.end?.slice(0, 7) === `${y}-${String(i + 1).padStart(2, '0')}`); return [n, u.length, val(u)]; }), b = a.filter(t => !t.end); return { m, b: b.length ? ['Bez daty dziennej', b.length, val(b)] : null }; };

    { // ---------- Podsumowanie ----------
      const A = karta('Podsumowanie', KOL.glowny, Array(8).fill(118)), all = [...G.stock, ...G.mach, ...G.sharp];
      A.tytul('Stan narzędzi CNC', [cfg.company, 'arkusz uzupełnia aplikacja po każdej zmianie, wpisy ręczne zostaną nadpisane'].filter(Boolean).join(' · ')); A.o.czas = [3, 1]; A.info('');
      A.kafle([['W magazynie', G.stock.length], ['Na maszynach', G.mach.length], ['Ostrzenie i serwis', G.sharp.length], ['Do zamówienia', low.length]], 2); A.pusty();
      A.kafle([['Wartość magazynu', val(G.stock), 1], ['Wartość na maszynach', val(G.mach), 1], [`Zużyte w ${rok} (szt.)`, zuz.length], [`Koszt zużycia ${rok}`, val(zuz), 1]], 2);
      const nb = all.filter(t => t.price == null).length; if (nb) A.info(`${nb} z ${all.length} sztuk w użyciu nie ma wpisanej ceny, więc ich wartość nie jest wliczona.`);
      A.pusty(); A.sekcja('Maszyny');
      A.tabela([['Maszyna', 'b'], ['Na maszynie', 'l'], ['Wartość', 'z', 2], [`Zużyte w ${rok}`, 'l', 2], ['Koszt zużycia', 'z', 2]], cfg.machines.map((m, i) => { const a = naM(m), z = zuz.filter(t => t.mach === m), k = kolM(m, i), r = [m, a.length, val(a), z.length, val(z)]; r.st = [A.tint('m' + i, mix(k, .16), { c: k, g: 1 })]; return r; }), { razem: ['Razem', G.mach.length, val(G.mach), zuz.filter(t => cfg.machines.includes(t.mach)).length, val(zuz.filter(t => cfg.machines.includes(t.mach)))] });
      const nz = zuz.filter(t => !cfg.machines.includes(t.mach)).length; if (nz) A.info(`${nz} z ${zuz.length} sztuk zużytych w ${rok} nie ma przypisanej maszyny.`);
      A.pusty(); A.sekcja('Magazyn według półek');
      const pol = policz(G.stock, t => t.loc), kp = [...SHELVES.filter(x => pol.has(x)), ...[...pol.keys()].filter(x => !SHELVES.includes(x)).sort()];
      const h1 = A.tabela([['Półka', 'b', 2], ['Symboli', 'l', 2], ['Sztuk', 'l', 2], ['Wartość', 'z', 2]], kp.map((p, i) => { const a = pol.get(p), r = [p, new Set(a.map(t => norm(t.sym))).size, a.length, val(a)]; r.st = [A.tint('p' + i, PC[p] || '#f1f3f4', { g: 1 })]; return r; }), { razem: ['Razem', new Set(G.stock.map(t => norm(t.sym))).size, G.stock.length, val(G.stock)] });
      A.pusty(); A.sekcja('Magazyn według rodzaju');
      const ro = [...policz(G.stock, t => t.type || 'nieokreślony')].sort((a, b) => b[1].length - a[1].length || poNazwie(a[0], b[0]));
      A.tabela([['Rodzaj', 't', 4], ['Sztuk', 'l', 2], ['Wartość', 'z', 2]], ro.map(([k, a]) => [k, a.length, val(a)]));
      A.pusty(); A.sekcja(`Zużycie w ${rok} według miesięcy`);
      const M = miesiace(zuz, rok), h2 = A.tabela([['Miesiąc', 't', 4], ['Sztuk', 'l', 2], ['Koszt', 'z', 2]], [...M.m, ...(M.b ? [M.b] : [])], { razem: ['Razem', zuz.length, val(zuz)] });
      A.pusty(); A.sekcja('Ostatnie operacje'); ops.length ? dziennik(A, ops.slice(0, 12), [2, 3]) : A.info('Brak operacji.');
      A.o.wykresy.push({ typ: 'kolumny', tytul: 'Sztuki w magazynie według półek', zakresy: [[h1, 1, kp.length + 1, 1], [h1, 5, kp.length + 1, 1]], kolory: [KOL.magazyn], szer: 560, wys: 300, poz: [4, 10] });
      if (zuz.length) A.o.wykresy.push({ typ: 'kolumny', tytul: `Koszt zużycia w ${rok} (zł), pozycje z datą`, zakresy: [[h2, 1, 13, 1], [h2, 7, 13, 1]], kolory: [KOL.zuzycie], szer: 560, wys: 300, poz: [17, 10] });
      out.push(A.o);
    }
    { // ---------- Magazyn ----------
      const A = karta('Magazyn', KOL.magazyn, [78, 210, 220, 58, 66, 58, 58, 50, 120, 62, 72, 82, 62, 104, 110, 150, 260]);
      A.tytul('Magazyn', `${szt(G.stock.length)} · ${new Set(G.stock.map(t => norm(t.sym))).size} symboli · wartość ${zl(val(G.stock))}${bezCeny(G.stock)}`);
      const g = [...policz(G.stock, t => { const x = wym(t); return [norm(t.sym), t.loc, x.D, x.l, x.L].join('|'); }).values()], nr = l => { const i = SHELVES.indexOf(l); return i < 0 ? 99 : i; };
      g.sort((a, b) => nr(a[0].loc) - nr(b[0].loc) || poNazwie(a[0].loc, b[0].loc) || poTypie(a[0], b[0]));
      A.tabela([['Półka', 'b'], ...NARZ, ['Nowe', 'l'], ['Używane', 'l'], ['Inny stan', 'l'], ['Razem', 'lg'], ['Cena śr.', 'z'], ['Wartość', 'z'], ['Dostawca', 't'], ['Uwagi', 't']], g.map(a => {
        const t = a[0], c = x => a.filter(u => u.cond === x).length || '', nw = c('nowy'), uz = c('używany'), cen = a.filter(u => u.price != null), po = t.Dact != null || t.lact != null || t.Lact != null, uw = [...new Set(a.map(u => u.note).filter(Boolean))];
        const r = [t.loc, ...narz(t, sym), nw, uz, a.length - (nw || 0) - (uz || 0) || '', a.length, cen.length ? Math.round(val(cen) / cen.length * 100) / 100 : '', cen.length ? val(cen) : '', dostOf(cfg, norm(t.sym)), [po && 'po ostrzeniu', ...uw].filter(Boolean).join('; ')];
        r.st = [A.tint('p' + nr(t.loc), PC[t.loc] || '#f1f3f4', { g: 1 })]; return r;
      }), { mroz: 1, filtr: 1 }); out.push(A.o);
    }
    { // ---------- Do zamówienia ----------
      // kolumna „Zamówione” to pola wyboru; ukryta ostatnia kolumna pamięta stan narysowany, po różnicy widać kliknięcie
      const A = karta('Do zamówienia', KOL.zamow, [220, 215, 150, 100, 90, 90, 110, 100, 110, 140, 40]), ma = new Set([...G.stock.map(t => norm(t.sym)), ...zamR.map(r => r.k)]), rz = [];
      const wz = zamR.filter(r => r.ord), H = (a, b) => [['Symbol', 'b'], ['Rodzaj', 't'], ['Dostawca', 't'], [a, 'l'], [b, 'l'], ['Ilość', 'zi'], ['Cena', 'z'], ['Zamówione', klik ? 'zk' : 't'], ['Data', 'd'], ['Nr zamówienia', 't'], ['', 't']];
      const tab = (kol, w) => { const h = A.tabela(kol, w); if (klik) rz.push([h + 1, w.length]); }, pole = x => klik ? x : x ? 'tak' : 'nie', stan = x => klik ? x : '';
      A.tytul('Do zamówienia', `Do zamówienia: ${low.length} symboli · zamówione, czekają na dostawę: ${wz.length}`);
      A.info(klik ? 'Zaznacz „Zamówione”, a aplikacja zapisze pozycję jako zamówioną. Przed zaznaczeniem możesz zmienić ilość w żółtym polu. Odznaczenie cofa.' : 'Zaznaczanie zamówionych pozycji zadziała po aktualizacji skryptu Google.');
      A.pusty(); A.sekcja('Do zamówienia'); const po = (a, b) => (a.dost ? 0 : 1) - (b.dost ? 0 : 1) || poNazwie(a.dost, b.dost) || poNazwie(a.sym, b.sym);
      if (low.length) tab(H('W magazynie', 'Minimum'), [...low].sort(po).map(r => [r.sym, r.t?.type, r.dost, r.have, r.min || '', r.left, cena(tools, r.k), pole(false), '', '', stan('0')]));
      else A.info(cfg.mins.length ? 'Wszystkie pozycje z ustawionym minimum są na stanie albo zamówione.' : 'Ustaw minimum w karcie narzędzia w aplikacji albo dodaj tam pozycję ręcznie.');
      A.pusty(); A.sekcja('Zamówione, czekają na dostawę');
      if (wz.length) tab(H('W magazynie', 'Minimum'), [...wz].sort(po).map(r => { const z = r.z.at(-1), w = [r.sym, r.t?.type, z.dost || r.dost, r.have, r.min || '', r.ord, cena(tools, r.k), pole(true), serial(z.d), [...new Set(r.z.map(x => x.nr).filter(Boolean))].join(', '), stan('1')]; w.st = ['ok', 'okt', 'okt', 'okl', 'okl', 'okl', null, klik ? 'okz' : 'okt', 'okd', 'okt']; return w; })); else A.info('Nic nie czeka na dostawę.');
      A.pusty(); A.sekcja('Brak w magazynie, a w użyciu');
      const br = [...policz([...G.mach, ...G.sharp, ...zuz], t => norm(t.sym))].filter(([k]) => !ma.has(k)).map(([k, a]) => [sym(a[0]), a[0].type, dostOf(cfg, k), a.filter(t => !isGone(t)).length, a.filter(isGone).length, 1, cena(tools, k), pole(false), '', '', stan('0')]).sort((a, b) => b[4] - a[4] || b[3] - a[3] || poNazwie(a[0], b[0]));
      if (br.length) { A.info(`Symbole bez zapasu na półkach, które są teraz na maszynach albo zużyły się w ${rok}. Lista pomocnicza, nie uwzględnia zamienników.`); tab(H('Na maszynach', `Zużyte ${rok}`), br); } else A.info('Brak takich pozycji.');
      if (klik) A.o.klik = { rzedy: rz, sym: 1, ile: 6, znak: 8, stan: 11 }; A.o.ukryj = [11];
      out.push(A.o);
    }
    cfg.machines.forEach((m, i) => { // ---------- maszyny ----------
      const A = karta(m, kolM(m, i), [210, 220, 64, 66, 64, 64, 56, 130, 92, 96, 104, 240]), a = naM(m).sort(poTypie), z = zuz.filter(t => t.mach === m).sort((x, y) => poNazwie(y.end || '', x.end || ''));
      A.tytul(m, `Na maszynie: ${szt(a.length)} · wartość ${zl(val(a))}${bezCeny(a)} · zużyte w ${rok}: ${szt(z.length)}, ${zl(val(z))}`); A.pusty(); A.sekcja('Narzędzia na maszynie');
      a.length ? A.tabela([...NARZ, ['Stan', 't'], ['Wydano', 'd'], ['Wartość', 'z'], ['Uwagi', 't']], a.map(t => [...narz(t, sym), t.cond, serial(t.iss), t.price, t.note])) : A.info('Na tej maszynie nie ma teraz narzędzi z ewidencji.');
      A.pusty(); A.sekcja(`Zużyte w ${rok}`);
      z.length ? A.tabela([...NARZ, ['Powód', 't'], ['Data', 'd'], ['Wartość', 'z'], ['Uwagi', 't']], z.map(t => [...narz(t, sym), t.why, serial(t.end), t.price, t.note])) : A.info(`Brak sztuk zużytych w ${rok} z przypisaną tą maszyną.`);
      const l = ops.filter(r => r[4] === m).slice(0, 30); A.pusty(); A.sekcja('Ostatnie operacje');
      l.length ? A.tabela([['Symbol', 'b'], ['Operacja', 't'], ['Data', 'd', 2], ['Opis', 't', 5]], l.map(r => [r[2], r[1], r[0], r[5]])) : A.info('Brak zapisanych operacji.');
      out.push(A.o);
    });
    { // ---------- Ostrzenie ----------
      const A = karta('Ostrzenie', KOL.ostrz, [210, 220, 100, 180, 100, 110]), cz = G.sharp.filter(t => t.loc === PREP).sort(poTypie), se = G.sharp.filter(t => t.loc === SHARP).sort(poTypie), S = new Map(svcs.map(s => [s.id, s])), y = ostrz.filter(x => x.t.startsWith(rok));
      A.tytul('Ostrzenie', `Czeka na wydanie: ${cz.length} · w serwisie: ${se.length} · wróciło w ${rok}: ${y.length}, koszt ${zl(add(y, x => x.c))}`); A.pusty();
      A.sekcja('Czeka na wydanie'); cz.length ? A.tabela([['Symbol', 'b'], ['Rodzaj', 't'], ['D', 'w'], ['Z maszyny', 't'], ['Odłożono', 'd']], cz.map(t => [sym(t), t.type, wym(t).D, t.mach, serial((t.hist || []).filter(e => /^Odłożony/.test(e.x || '')).at(-1)?.t)])) : A.info('Nic nie czeka.');
      A.pusty(); A.sekcja('W serwisie'); se.length ? A.tabela([['Symbol', 'b'], ['Rodzaj', 't'], ['D', 'w'], ['Serwis', 't'], ['Wydano', 'd']], se.map(t => [sym(t), t.type, wym(t).D, S.get(t.svc)?.name, serial(S.get(t.svc)?.date)])) : A.info('Nic nie jest w serwisie.');
      A.pusty(); A.sekcja('Wróciło z ostrzenia'); const os = [...ostrz].sort((a, b) => poNazwie(b.t, a.t) || poNazwie(a.tool.id, b.tool.id)); os.length ? A.tabela([['Symbol', 'b'], ['Rodzaj', 't'], ['D teraz', 'w'], ['Miejsce', 't'], ['Data', 'd'], ['Koszt', 'z']], os.map(x => [sym(x.tool), x.tool.type, wym(x.tool).D, x.tool.loc, serial(x.t), x.c])) : A.info('Brak zapisanych powrotów.');
      A.pusty(); A.sekcja('Protokoły'); const sv = [...svcs].sort((a, b) => poNazwie(b.date, a.date) || poNazwie(a.id, b.id)); sv.length ? A.tabela([['Serwis', 'b'], ['Odebrał', 't'], ['Sztuk', 'l'], ['Status', 't'], ['Wydano', 'd'], ['Zamknięto', 'd']], sv.map(s => [s.name, s.who, s.items.length, s.closed ? 'zamknięty' : 'w toku', serial(s.date), serial(s.closed)])) : A.info('Brak protokołów.');
      out.push(A.o);
    }
    [...new Set([rok, ...G.gone.map(yearOf).filter(Boolean)])].sort().reverse().forEach(y => { // ---------- Zużycie ----------
      const A = karta('Zużycie ' + y, KOL.zuzycie, [210, 220, 64, 130, 130, 110, 110, 110]), a = zuzR(y), M = miesiace(a, y), ko = add(ostrz.filter(x => x.t.startsWith(y)), x => x.c), grupa = f => [...policz(a, f)].map(([k, u]) => [k, u.length, val(u)]).sort((p, q) => q[2] - p[2] || q[1] - p[1] || poNazwie(p[0], q[0]));
      A.tytul('Zużycie ' + y, `${szt(a.length)} · koszt ${zl(val(a))}${bezCeny(a)} · ostrzenie ${zl(ko)}`); A.pusty(); A.sekcja('Według miesięcy');
      const h = A.tabela([['Miesiąc', 't'], ['Sztuk', 'l'], ['Koszt', 'z', 2]], [...M.m, ...(M.b ? [M.b] : [])], { razem: ['Razem', a.length, val(a)] });
      if (a.length) {
        A.o.wykresy.push({ typ: 'kolumny', tytul: `Koszt zużycia w ${y} (zł), pozycje z datą`, zakresy: [[h, 1, 13, 1], [h, 3, 13, 1]], kolory: [KOL.zuzycie], szer: 560, wys: 320, poz: [h, 10] });
        for (const [t, f] of [['Maszyna', x => x.mach || 'nieprzypisana'], ['Powód', x => x.why || 'nieokreślony'], ['Rodzaj', x => x.type || 'nieokreślony']]) { A.pusty(); A.sekcja({ Maszyna: 'Według maszyn', Powód: 'Według powodu', Rodzaj: 'Według rodzaju' }[t]); A.tabela([[t, 't'], ['Sztuk', 'l'], ['Koszt', 'z', 2]], grupa(f)); }
        A.pusty(); A.sekcja('Najdroższe w zużyciu'); A.tabela([['Symbol', 'b'], ['Sztuk', 'l'], ['Koszt', 'z', 2]], grupa(sym).slice(0, 15));
        A.pusty(); A.sekcja('Wszystkie zużyte sztuki'); A.tabela([['Symbol', 'b'], ['Rodzaj', 't'], ['D', 'w'], ['Materiał', 't'], ['Maszyna', 't'], ['Powód', 't'], ['Data', 'd'], ['Wartość', 'z']], [...a].sort((p, q) => poNazwie(q.end || '', p.end || '') || poTypie(p, q)).map(t => [sym(t), t.type, wym(t).D, mat(t.mat), t.mach, t.why, serial(t.end), t.price]), { filtr: 1 });
      }
      out.push(A.o);
    });
    [...new Set([rok, ...ops.map(rokOp)])].sort().reverse().forEach(y => { // ---------- Operacje ----------
      const A = karta('Operacje ' + y, KOL.oper, [96, 170, 210, 220, 96, 340, 110]), a = ops.filter(r => rokOp(r) === y);
      A.tytul('Operacje ' + y, `Zapisanych operacji: ${a.length}, od najnowszych`);
      if (a.length) { const OC = { Przyjęcie: '#e4f3e8', Wydanie: '#e3effa', Wycofanie: '#fde8e4', Zwrot: '#ece7f6' }; A.tabela([['Data', 'd'], ['Operacja', 'b'], ['Symbol', 'b'], ['Rodzaj', 't'], ['Maszyna', 't'], ['Opis', 't'], ['Wartość', 'z']], a.map(r => { const w = r.slice(0, 7), c = OC[r[1]] || (/^O/.test(r[1]) ? '#fdf3d8' : '#f1f3f4'); w.st = ['d', A.tint('o' + c.slice(1), c, { g: 1 })]; return w; }), { mroz: 1, filtr: 1 }); } else A.info('Brak operacji w tym roku.');
      out.push(A.o);
    });
    // nazwy zakładek: bez znaków zabronionych i bez powtórzeń
    const byly = new Set(); out.forEach(t => { const b = t.nazwa.replace(/[[\]*?:/\\']/g, ' ').trim().slice(0, 80) || 'Zakładka'; let n = b, i = 2; while (byly.has(n.toLowerCase())) n = b + ' ' + i++; byly.add(n.toLowerCase()); t.nazwa = n; t.style = Object.fromEntries(Object.entries(t.style).filter(([k]) => t.s.some(r => r.includes(k)))); });
    return out;
  };
  function kolM(m, i) { return MASZ[m] || INNE[i % INNE.length]; }
  function cena(tools, k) { const a = tools.filter(t => norm(t.sym) === k && t.price != null); return a.length ? a.reduce((x, y) => (y.rec || '') >= (x.rec || '') ? y : x).price : ''; }
})();
if (typeof module !== 'undefined') module.exports = { zestawienie };
