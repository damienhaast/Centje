'use strict';
/* =========================================================
   Centje — inkomsten, uitgaven, vaste lasten en loon
   Ontwerp: Volt (zie app.css)
   ========================================================= */
const L1 = 16.59, L2 = 19.96;
const KEY = 'geld-v1';
const MAAND = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
const FREQ = { week: 'Wekelijks', maand: 'Maandelijks', jaar: 'Jaarlijks' };

/* Iconen: Flaticon UIcons, Regular Rounded (https://www.flaticon.com/uicons).
   Naam in de app → naam bij Flaticon. Zo hoeft de rest van de code alleen icon('naam') te kennen. */
const ICONS = {
  // onderbalk: elk tabblad een eigen vorm, zonder overlap met de categorieën
  home: 'house-blank', list: 'exchange', cal: 'calendar-lines', clock: 'clock',
  plus: 'plus', repeat: 'arrows-repeat',
  up: 'arrow-small-up', down: 'arrow-small-down', sliders: 'settings-sliders',
  right: 'angle-small-right', left: 'angle-small-left', chev: 'angle-small-down', more: 'menu-dots',
  x: 'cross-small', back: 'delete', trash: 'trash', pause: 'pause', play: 'play',
  dl: 'download', ul: 'upload', wallet: 'wallet', piggy: 'piggy-bank', transfer: 'exchange',
  // categorieën
  cart: 'basket-shopping-simple', food: 'utensils', car: 'car-side', heart: 'stethoscope', shirt: 'tshirt',
  party: 'glass-cheers', book: 'book-alt', cap: 'graduation-cap', brief: 'briefcase', euro: 'euro',
  lock: 'lock', fingerprint: 'fingerprint',
  gift: 'gift', phone: 'mobile-notch', fuel: 'gas-pump', laptop: 'laptop', dumbbell: 'gym', building: 'apartment', cloud: 'cloud', search: 'search', eye: 'eye', eyeOff: 'eye-crossed',
  // extra keuze voor eigen categorieën
  plane: 'plane-alt', bus: 'bus', bike: 'bike', coffee: 'coffee', pizza: 'pizza-slice', paw: 'paw', baby: 'baby', bed: 'bed',
  game: 'gamepad', music: 'music-alt', film: 'film', ticket: 'ticket', camera: 'camera', palette: 'palette', scissors: 'scissors',
  tools: 'tools', bolt: 'bolt', leaf: 'leaf', shield: 'shield-check', bank: 'bank', receipt: 'receipt', chart: 'chart-line-up', charity: 'hand-holding-heart', star: 'star'
};
/* Iconen waaruit je voor een categorie kunt kiezen, met hun naam voor schermlezers */
const CAT_ICONS = {
  more: 'Overig', cart: 'Boodschappen', food: 'Bestek', pizza: 'Pizza', coffee: 'Koffie', party: 'Proosten', car: 'Auto', fuel: 'Benzine', bus: 'Bus', bike: 'Fiets', plane: 'Vliegtuig',
  building: 'Gebouw', bed: 'Bed', bolt: 'Energie', tools: 'Gereedschap', leaf: 'Blad', shirt: 'Kleding', scissors: 'Schaar', heart: 'Zorg', dumbbell: 'Sport', baby: 'Baby', paw: 'Huisdier',
  repeat: 'Herhaling', phone: 'Telefoon', laptop: 'Laptop', game: 'Gamen', music: 'Muziek', film: 'Film', ticket: 'Kaartje', camera: 'Camera', palette: 'Hobby', book: 'Boek', cap: 'Opleiding',
  brief: 'Werk', euro: 'Euro', bank: 'Bank', receipt: 'Bon', chart: 'Beleggen', shield: 'Verzekering', gift: 'Cadeau', charity: 'Goed doel', star: 'Ster'
};
const icon = (n, cls = 'i') => `<i class="fi fi-rr-${ICONS[n] || ICONS.more} ${cls}" aria-hidden="true"></i>`;

/* Standaardcategorieën. Wat je zelf toevoegt, aanpast of verwijdert staat in S.cats. */
const OUT = {
  eten: ['Eten & drinken', 'food'], auto: ['Auto', 'car'], benzine: ['Benzine', 'fuel'],
  kleding: ['Kleding', 'shirt'], abonnement: ['Abonnementen', 'repeat'], tech: ['Technologie', 'laptop'],
  sport: ['Sport', 'dumbbell'], zorg: ['Zorg', 'heart'], overig: ['Overig', 'more']
};
/* Oude categorieën: niet meer te kiezen, maar oude transacties houden hun naam */
const OUT_OUD = {
  boodschappen: ['Boodschappen', 'cart'], vervoer: ['Vervoer', 'car'], wonen: ['Wonen', 'building'],
  telefoon: ['Telefoon', 'phone'], uitgaan: ['Uitgaan', 'party'], studie: ['Studie', 'book']
};
const IN = {
  salaris: ['Salaris', 'brief'], studiefinanciering: ['Studiefinanciering', 'cap'], toeslag: ['Toeslag', 'euro'],
  cadeau: ['Cadeau', 'gift'], overig_in: ['Overig', 'more']
};
/* Hier valt alles zonder categorie onder; deze twee kun je daarom niet verwijderen */
const REST = { in: 'overig_in', out: 'overig' };
const DEF_CATS = [['out', OUT], ['in', IN]].flatMap(([type, o]) => Object.entries(o).map(([id, [name, ic]]) => ({ id, type, name, icon: ic })));
/* Een verwijderde categorie blijft bestaan met del: true. Zo houden oude transacties hun naam
   en komt hij bij het synchroniseren niet terug vanaf een ander apparaat. */
function normCats(list) {
  const out = new Map(DEF_CATS.map(c => [c.id, c]));
  (Array.isArray(list) ? list : []).forEach(c => {
    if (!c || typeof c.id !== 'string' || !/^[\w-]+$/.test(c.id) || c.id === 'overboeking' || (c.type !== 'in' && c.type !== 'out')) return;
    const name = String(c.name || '').trim().slice(0, 24); if (!name) return;
    out.set(c.id, { id: c.id, type: c.type, name, icon: CAT_ICONS[c.icon] ? c.icon : 'more', ...(c.del && c.id !== REST[c.type] ? { del: true } : {}) });
  });
  return [...out.values()];
}
const isDefCat = c => { const d = DEF_CATS.find(x => x.id === c.id); return !!d && !c.del && d.name === c.name && d.icon === c.icon; };
const catById = id => S.cats.find(c => c.id === id);
/* Te kiezen categorieën van een soort; "Overig" staat altijd achteraan */
const catsOf = t => S.cats.filter(c => c.type === t && !c.del).sort((a, b) => (a.id === REST[t]) - (b.id === REST[t]));
const hasCat = (t, id) => catsOf(t).some(c => c.id === id);
/* Let op: de naam kan door de gebruiker zijn getypt, dus altijd via esc() in HTML zetten */
const catInfo = id => { if (id === 'overboeking') return ['Overboeking', 'transfer']; const c = catById(id); return c ? [c.name, c.icon] : OUT_OUD[id] || ['Overig', 'more']; };
const ACC = { betaal: ['Betaalrekening', 'wallet'], spaar: ['Spaarrekening', 'piggy'] };

/* ============ Helpers ============ */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n, day) => { const d = parseD(s); const y = d.getFullYear(), m = d.getMonth() + n; return ymd(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()))); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n || 0).toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
const num = n => (+(+n).toFixed(2)).toLocaleString('nl-NL');
const parseAmt = s => parseFloat(String(s).replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDay = s => parseD(s).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
const fmtLong = s => parseD(s).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
// Overboekingen tussen eigen rekeningen zijn geen inkomsten of uitgaven en tellen hier niet mee
const sums = l => l.reduce((a, x) => (x.type === 'in' ? a[0] += x.amount : x.type === 'out' ? a[1] += x.amount : 0, a), [0, 0]);
const sgn = (n, type) => (type === 'in' ? '+' : '−') + eur(n);

/* Groot bedrag: €-teken klein, centen klein en gedempt */
function money(n, { sign = false } = {}) {
  const s = Math.abs(n).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [w, d] = s.split(',');
  const pre = n < -0.004 ? '−' : sign && n > 0.004 ? '+' : '';
  return `${pre ? `<span class="sign">${pre}</span>` : ''}<span class="cur">€</span>${w}<span class="dec">,${d}</span>`;
}

/* Tellende bedragen: lopen op/af van de vorige waarde naar de nieuwe */
const PREV = new Map();
function cnt(n, key, o = {}) {
  return `<span class="count" data-k="${key}" data-v="${n}" data-s="${o.sign ? 1 : 0}" data-small="${o.small ? 1 : 0}">${o.small ? eur(n) : money(n, o)}</span>`;
}
const ease = t => 1 - Math.pow(1 - t, 3);
function animateCounts(root = document) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.count').forEach(el => {
    const to = +el.dataset.v, key = el.dataset.k, from = PREV.has(key) ? PREV.get(key) : 0;
    PREV.set(key, to);
    if (reduce || Math.abs(to - from) < 0.005) return;
    const fmt = v => el.dataset.small === '1' ? eur(v) : money(v, { sign: el.dataset.s === '1' });
    const dur = Math.min(1100, 500 + Math.log10(Math.abs(to - from) + 1) * 180), t0 = performance.now();
    el.classList.add(to > from ? 'up' : 'down');
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.innerHTML = fmt(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(step); else { el.innerHTML = fmt(to); el.classList.remove('up', 'down'); } };
    el.innerHTML = fmt(from); requestAnimationFrame(step);
  });
}

/* Loon */
// b = bruto zoals op de loonstrook (overschrijft uren × uurloon); pd = uitbetaaldatum; ps = hoort bij die loonstrook
const calcL = w => { const b = w.b != null ? w.b : w.u1 * (w.r1 || L1) + w.u2 * L2 + (w.ex || 0); return { b, n: b - w.lb + w.rk }; };
const wnr = s => +s.split('-W')[1];
const jaarL = w => w.j || +w.wk.split('-W')[0];
function isoMonday(wk) { const [y, w] = wk.split('-W').map(Number); const j4 = new Date(y, 0, 4); const dow = (j4.getDay() + 6) % 7; return new Date(y, 0, 4 - dow + (w - 1) * 7); }
const payDate = wk => { const d = isoMonday(wk); d.setDate(d.getDate() + 15); return ymd(d); };
const payOf = w => w.pd || payDate(w.wk);
function weekOf(s) { const [y, m, dd] = s.split('-').map(Number), d = new Date(Date.UTC(y, m - 1, dd)); const day = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - day); const yy = d.getUTCFullYear(); return yy + '-W' + pad(Math.ceil(((d - Date.UTC(yy, 0, 1)) / 864e5 + 1) / 7)); }
function thisWeek() { const t = new Date(), d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); const day = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - day); const y = d.getUTCFullYear(); return y + '-W' + pad(Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)); }

/* ============ Opslag ============ */
function normalize(d) {
  return { tx: Array.isArray(d?.tx) ? d.tx : [], rec: Array.isArray(d?.rec) ? d.rec : [],
    loon: Array.isArray(d?.loon) ? d.loon.map(w => w.id ? w : { ...w, id: uid() }) : [],
    acc: normAcc(d), cats: normCats(d?.cats), ...normExtra(d), set: { bal: d?.set?.bal ?? null, balDate: d?.set?.balDate || '', auto: d?.set?.auto === true, car: normCar(d?.set?.car), home: normHome(d?.set?.home), homeW: normHomeW(d?.set?.homeW) } };
}
/* Rekeningen: precies één betaalrekening (standaard voor inkomsten, uitgaven en loon)
   en nul of meer spaarrekeningen. Een inkomst of uitgave kan ook op een spaarrekening staan (acc). bal = saldo zoals ingevuld op balDate (null = nog niet ingevuld). */
function normAcc(d) {
  const list = (Array.isArray(d?.acc) ? d.acc : []).filter(a => a && a.id && ACC[a.type])
    .map(a => ({ id: a.id, type: a.type, name: a.name || ACC[a.type][0], bal: typeof a.bal === 'number' ? a.bal : null, balDate: a.balDate || today() }));
  const main = list.find(a => a.type === 'betaal'), sp = list.filter(a => a.type === 'spaar');
  // Standaard twee rekeningen: één betaal- en één spaarrekening
  return [main || { id: 'betaal', type: 'betaal', name: 'Betaalrekening', bal: typeof d?.set?.bal === 'number' ? d.set.bal : null, balDate: d?.set?.balDate || today() },
    ...(sp.length ? sp : [{ id: 'spaar', type: 'spaar', name: 'Spaarrekening', bal: null, balDate: today() }])];
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
if (!S || !Array.isArray(S.tx)) {
  S = normalize({});
  try { S.loon = JSON.parse(localStorage.getItem('weken')) || []; } catch (e) { }
}
S = normalize(S);
writeLocal();
/* Thema is per apparaat en wordt niet gesynchroniseerd */
let THEME = 'auto';
try { THEME = localStorage.getItem('geld-theme') || 'light'; } catch (e) { }

function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Opslaan mislukt'); } }
function save() { writeLocal(); Sync.changed(); }

/* ============ Data ============ */
function occ(r, until) {
  const out = []; if (!r.start) return out;
  const day = parseD(r.start).getDate(), stop = r.end && r.end < until ? r.end : until;
  for (let i = 0, d = r.start; d <= stop && i < 3000; i++) {
    out.push(d);
    d = r.freq === 'week' ? addDays(r.start, 7 * (i + 1)) : r.freq === 'jaar' ? addMonths(r.start, 12 * (i + 1), day) : addMonths(r.start, i + 1, day);
  }
  return out;
}
function nextOcc(r) {
  if (r.paused) return null;
  const t = today(), day = parseD(r.start).getDate();
  for (let i = 0; i < 3000; i++) {
    const d = r.freq === 'week' ? addDays(r.start, 7 * i) : r.freq === 'jaar' ? addMonths(r.start, 12 * i, day) : addMonths(r.start, i, day);
    if (r.end && d > r.end) return null;
    if (d >= t) return d;
  }
  return null;
}
/* Bedrag van een vaste post op dag d. r.amount is het eerste bedrag; r.ch = latere bedragen [{ from, amount }], op datum. */
const amtAt = (r, d) => (r.ch || []).reduce((a, c) => c.from <= d ? c.amount : a, r.amount);
const perMonth = (r, a) => r.freq === 'week' ? a * 52 / 12 : r.freq === 'jaar' ? a / 12 : a;
const monthly = r => perMonth(r, amtAt(r, today()));
const activeRec = () => { const t = today(); return S.rec.filter(r => !r.paused && (!r.end || r.end >= t)); };

/* ============ Rekeningen ============ */
const mainAcc = () => S.acc.find(a => a.type === 'betaal');
const accById = id => S.acc.find(a => a.id === id);
const spaarAccs = () => S.acc.filter(a => a.type === 'spaar');
const accIcon = a => ACC[a?.type]?.[1] || 'wallet';
/* Wat een post doet met het saldo van rekening id */
function flow(x, id) {
  if (x.type === 'tr') return x.to === id ? x.amount : x.from === id ? -x.amount : 0;
  return txAcc(x) === id ? (x.type === 'in' ? x.amount : -x.amount) : 0;
}
/* Rekening van een inkomst of uitgave: zonder (of met verwijderde) rekening is het de betaalrekening */
const txAcc = x => (x.acc && accById(x.acc) ? x.acc : mainAcc().id);
/* Transacties-scherm: alles, of alleen wat één rekening raakt */
const txView = () => (V.txa !== 'all' && accById(V.txa) ? V.txa : 'all');
const onAcc = (list, id) => id === 'all' ? list : list.filter(x => Math.abs(flow(x, id)) > 0.004);
const shortAcc = a => (a?.name || '?').replace(/rekening$/i, '') || a?.name || '?';
/* Overboekingen in een periode: bij alle rekeningen of de betaalrekening hoeveel er naar spaar ging,
   bij een spaarrekening hoeveel er netto op die rekening bij kwam */
function trNet(id, from, to, list) {
  const tr = list.filter(x => x.type === 'tr');
  return accById(id)?.type === 'spaar' ? deltaIn(accById(id), from, to, tr) : -deltaIn(mainAcc(), from, to, tr);
}
function accSeg(cls = '') {
  if (S.acc.length < 2) return '';
  return seg('txa', [['all', 'Alle'],...S.acc.map(a => [a.id, esc(shortAcc(a))])], txView(), 'txa', cls);
}
/* Saldo aan het eind van dag D, teruggerekend vanaf het ingevulde saldo */
function balAt(a, D, list) {
  if (a.bal == null) return null;
  let s = a.bal;
  list.forEach(x => { if (x.date > a.balDate && x.date <= D) s += flow(x, a.id); else if (x.date <= a.balDate && x.date > D) s -= flow(x, a.id); });
  return Math.round(s * 100) / 100;
}
/* Hoeveel er in een periode bij is gekomen (of af is gegaan) */
const deltaIn = (a, from, to, list) => Math.round(list.reduce((s, x) => x.date >= from && x.date <= to ? s + flow(x, a.id) : s, 0) * 100) / 100;
const trName = x => { const m = mainAcc();
  return x.to === m.id ? `Van ${accById(x.from)?.name || 'spaarrekening'}` : `Naar ${accById(x.to)?.name || 'spaarrekening'}`; };
/* Alle posten tot en met de laatste datum die nodig is voor saldo's op dag D */
const txForBal = D => allTx([D, ...S.acc.map(a => a.balDate)].sort().pop());

function allTx(until) {
  const list = S.tx.map(t => ({ ...t, src: 'tx', key: 'tx:' + t.id }));
  // Weken van één loonstrook worden samen één inkomst op de uitbetaaldatum
  const strook = new Map();
  S.loon.forEach(w => {
    const c = calcL(w);
    if (w.ps) { const g = strook.get(w.ps) || { n: 0, ws: [] }; g.n += c.n; g.ws.push(w); strook.set(w.ps, g); return; }
    if (Math.abs(c.n) < 0.005) return;
    list.push({ type: 'in', amount: Math.round(c.n * 100) / 100, cat: 'salaris', desc: `Loon week ${wnr(w.wk)}`, date: payOf(w), src: 'loon', key: 'loon:' + w.id });
  });
  strook.forEach(g => {
    if (Math.abs(g.n) < 0.005) return;
    const ws = g.ws.sort((a, b) => a.wk.localeCompare(b.wk)), a = wnr(ws[0].wk), z = wnr(ws[ws.length - 1].wk);
    list.push({ type: 'in', amount: Math.round(g.n * 100) / 100, cat: 'salaris', desc: a === z ? `Loon week ${a}` : `Loon week ${a}–${z}`, date: payOf(ws[0]), src: 'loon', key: 'loon:' + ws[0].id });
  });
  S.rec.forEach(r => {
    if (r.paused) return;
    occ(r, until).forEach(d => list.push({ type: r.type, amount: amtAt(r, d), cat: r.cat, desc: r.name, date: d, src: 'rec', key: 'rec:' + r.id, from: r.from, to: r.to, acc: r.acc, part: r.part }));
  });
  return list.filter(x => x.date <= until).sort((a, b) => b.date.localeCompare(a.date) || (a.src > b.src ? 1 : -1));
}

/* ============ UI-state ============ */
const V = { hide: true, view: 'home', month: today().slice(0, 7), filter: 'all', txa: 'all', ct: 'out', ly: 'alles', period: 'maand', pm: today().slice(0, 7) };
try { const s = JSON.parse(localStorage.getItem('geld-ui')); if (s) { V.view = s.view || 'home'; V.ly = s.ly || 'alles'; V.period = s.period || 'maand'; } } catch (e) { }
const TITLES = { tx: 'Transacties', vast: 'Vaste lasten', loon: 'Loon', auto: 'Auto', set: 'Instellingen' };

/* Tabbladen in de volgorde van de onderbalk; daarmee weten overgang en swipe welke kant op */
const TABS = ['home', 'tx', 'vast', 'loon'];   // 'auto' komt erbij als dat aanstaat, zie syncTabs()
let backTo = 'home';          // waar de ✕ in Instellingen naar teruggaat
let firstPaint = true, entering = true, lastView = null;

/* Bestaande DOM bijwerken naar nieuwe HTML (een klein soort "morphdom").
   Gelijke elementen blijven staan (dus geen herstartende animaties); attributen en tekst worden bijgewerkt;
   wat er echt nieuw bijkomt fadet zacht in. Elementen met een andere tag of sleutel (data-open, of data-k
   bij tellende bedragen) worden vervangen. */
// id hoort bij de sleutel: een element met een ander id is echt iets anders (en heeft eigen klik-acties)
const mKey = el => el.nodeType === 1 ? el.tagName + '|' + el.id + '|' + (el.getAttribute('data-open') || el.getAttribute('data-k') || '') : '#' + el.nodeType;
function morph(root, html) {
  const tpl = document.createElement('template'); tpl.innerHTML = html;
  patchKids(root, tpl.content);
}
function patchKids(cur, next) {
  const a = [...cur.childNodes], b = [...next.childNodes];
  // rijen met een sleutel (data-open) eerst op sleutel koppelen, zodat een lijst die verschuift niet alles herschrijft
  const keyed = new Map(); a.forEach(n => { if (n.nodeType === 1 && n.hasAttribute('data-open')) { const k = n.getAttribute('data-open'); keyed.has(k) ? keyed.get(k).push(n) : keyed.set(k, [n]); } });
  let i = 0;
  b.forEach(nb => {
    let na = a[i];
    if (nb.nodeType === 1 && nb.hasAttribute('data-open')) {
      // dezelfde sleutel kan vaker voorkomen (een vaste post per maand of week): elke rij maar één keer gebruiken
      const hit = keyed.get(nb.getAttribute('data-open'))?.shift();
      if (hit && hit !== na && a.indexOf(hit) > i) { cur.insertBefore(hit, na || null); a.splice(a.indexOf(hit), 1); a.splice(i, 0, hit); na = hit; }
    }
    if (!na) { cur.appendChild(fresh(nb)); i++; return; }
    if (na.nodeType !== nb.nodeType || mKey(na) !== mKey(nb)) { cur.replaceChild(fresh(nb), na); i++; return; }
    if (na.nodeType === 3 || na.nodeType === 8) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; i++; return; }
    patchAttrs(na, nb);
    if (na.classList.contains('count')) { if (na.dataset.v !== nb.dataset.v) na.innerHTML = nb.innerHTML; }
    else patchKids(na, nb);
    i++;
  });
  for (let k = a.length - 1; k >= i; k--) a[k].remove();
}
const KEEP_CLS = ['rv', 'in', 'm-in'];   // door scroll-reveal en infaden gezet, niet door de HTML
function patchAttrs(a, b) {
  const keep = KEEP_CLS.filter(c => a.classList.contains(c) && (c !== 'in' || a.classList.contains('rv'))), styleWas = a.getAttribute('style');
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (keep.length) a.classList.add(...keep);
  // Schakelaar: de schuif-animatie opnieuw starten als de keuze veranderde
  if (a.classList.contains('seg') && a.classList.contains('moved') && styleWas !== a.getAttribute('style')) { a.classList.remove('moved'); void a.offsetWidth; a.classList.add('moved'); }
}
/* Nieuw element: zacht laten infaden (behalve losse tekst en grafiekstaafjes, die hebben hun eigen groei) */
function fresh(n) {
  const c = document.importNode(n, true);
  if (c.nodeType === 1 && !REDUCE_M.matches && !c.matches('i, .dc-b, .seg-thumb')) c.classList.add('m-in');
  return c;
}
const REDUCE_M = matchMedia('(prefers-reduced-motion: reduce)');

function go(v, o = {}) {
  if (!TITLES[v] && v !== 'home') v = 'home';
  const from = V.view;
  if (from === v) { if (!o.fromX) smoothTop(); return; }
  V.q = ''; V.edit = false;
  if (v === 'set') backTo = from;
  // Desktop: rustige crossfade (de zijbalk blijft staan, dus geen schuivende pagina's)
  const kind = isDesk() ? 'fade' : v === 'set' || from === 'set' ? 'push' : 'axis';
  const dir = v === 'set' ? 1 : from === 'set' ? -1 : Math.sign(TABS.indexOf(v) - TABS.indexOf(from)) || 1;
  pageTransition(() => { entering = true; V.view = v; render(); scrollTop(); }, kind, dir, o.fromX || 0);
}
/* Tabblad Auto tonen of weghalen. Zonder auto is Centje gewoon de normale versie. */
function syncTabs() {
  const on = S.set.auto, btn = $('#nav [data-nav="auto"]');
  if (on !== TABS.includes('auto')) on ? TABS.push('auto') : TABS.pop();
  if (on && !btn) $('#nav .nav-foot').insertAdjacentHTML('beforebegin', `<button data-nav="auto" aria-label="Auto">${icon('car')}<span>Auto</span></button>`);
  if (!on && btn) btn.remove();
  if (!on && V.view === 'auto') V.view = 'home';
  if (!on && backTo === 'auto') backTo = 'home';
}
function render() {
  applyTheme();
  syncTabs();
  if (!TITLES[V.view] && V.view !== 'home') V.view = 'home';
  paintTop();
  const html = ({ home: vHome, tx: vTx, vast: vVast, loon: vLoon, auto: vAuto, set: vSettings }[V.view])();
  // Nieuw scherm: alles opnieuw opbouwen. Wijziging binnen hetzelfde scherm (maand, filter, jaar…):
  // alleen aanpassen wat anders is, zodat niets knippert en balken naar hun nieuwe maat glijden.
  if (entering || firstPaint || V.view !== lastView) $('#view').innerHTML = html;
  else morph($('#view'), html);
  lastView = V.view;
  if (V.view === 'set') bindSettings();
  if (isDesk()) { bindDesk(); bindHomeEdit(); } else if (V.view === 'tx') bindTxSearch();
  document.querySelectorAll('#nav [data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === V.view));
  try { localStorage.setItem('geld-ui', JSON.stringify({ view: V.view, ly: V.ly, period: V.period })); } catch (e) { }
  document.querySelectorAll('.scroll').forEach(sc => sc.scrollLeft = sc.scrollWidth);
  const view = $('#view');
  // Alleen bij het openen van de app de trapsgewijze instap; een schermwissel doet de
  // paginaovergang, en een wijziging binnen het scherm laat alleen bedragen en grafieken bewegen.
  view.classList.remove('enter');
  if (firstPaint) { void view.offsetWidth; view.classList.add('enter'); }
  firstPaint = false;
  animateCounts(view);
  if (entering) reveal(view);
  entering = false;
  moveNavPill();
}

/* ============ Header ============
   Eén keer opgebouwd en daarna nooit vervangen: alleen de titel rolt naar een nieuw woord
   en de knop rechtsboven wisselt van icoon (instellingen ⇄ sluiten). */
function buildTop() {
  $('#top').innerHTML = `<div class="ttl-wrap"><h1 class="ttl" id="ttl"><span class="ttl-dot" aria-hidden="true"></span><span class="ttl-t" id="ttlT"></span></h1>
      <span class="ttl-sub" id="ttlSub"></span></div>
    <div class="top-x" id="topX"></div>
    <button class="circle top-btn" id="topBtn" data-act="top-btn" aria-label="Instellingen">
      <span class="ib ib-set">${icon('sliders')}</span><span class="ib ib-x">${icon('x')}</span></button>`;
}
function paintTop() {
  const isSet = V.view === 'set';
  setTitle(V.view === 'home' ? greeting() : TITLES[V.view]);
  const b = $('#topBtn');
  b.classList.toggle('is-x', isSet);
  b.setAttribute('aria-label', isSet ? 'Instellingen sluiten' : 'Instellingen');
  // Desktop: datum onder de titel en de bediening van het scherm rechts in de topbalk
  const desk = isDesk();
  $('#ttlSub').textContent = desk ? new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // Bijwerken in plaats van opnieuw opbouwen: wat gelijk blijft, beweegt ook niet
  morph($('#topX'), desk ? deskTop() : '');
}
/* replay = de letters opnieuw laten binnenkomen (intro na ontgrendelen), ook als de titel gelijk blijft */
function setTitle(text, replay = false) {
  const box = $('#ttlT'), cur = box.querySelector('.w:not(.out)');
  if (cur && cur.dataset.t === text && !replay) return;
  $('#ttl').setAttribute('aria-label', text);
  const w = document.createElement('span');
  w.className = 'w'; w.dataset.t = text; w.setAttribute('aria-hidden', 'true');
  w.innerHTML = [...text].map((ch, i) => `<span class="ch" style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  if (replay && !REDUCE) { box.replaceChildren(w); w.classList.add('in'); setTimeout(() => w.classList.remove('in'), 70 + text.length * 18 + 650); return; }
  if (!cur || REDUCE) { box.replaceChildren(w); return; }
  box.querySelectorAll('.w.out').forEach(x => x.remove());
  [...cur.children].forEach((c, i) => c.style.setProperty('--i', i));
  cur.classList.remove('in'); cur.classList.add('out'); w.classList.add('in');
  box.appendChild(w);
  setTimeout(() => cur.remove(), 700);
  setTimeout(() => w.classList.remove('in'), 70 + text.length * 18 + 650);
}

/* ============ Paginaovergang ============
   axis: tussen tabbladen schuift de oude pagina een stukje weg en komt de nieuwe vanaf de
         andere kant in beeld (richting = volgorde in de onderbalk).
   push: Instellingen schuift er van rechts overheen; sluiten schuift hem terug. */
let ghost = null;
function pageTransition(update, kind, dir, fromX = 0) {
  const view = $('#view');
  if (ghost) { ghost.remove(); ghost = null; }
  view.getAnimations().forEach(a => a.cancel());
  if (REDUCE) { view.style.transform = ''; update(); return; }

  // De oude pagina gaat mee in een "spook"-laag op precies dezelfde plek in beeld
  const y = scrollY, g = document.createElement('div'), inner = document.createElement('div');
  g.className = 'page-out'; g.inert = true; g.setAttribute('aria-hidden', 'true');
  g.style.cssText = `top:${view.offsetTop}px;left:${view.offsetLeft}px;width:${view.offsetWidth}px`;
  inner.style.marginTop = -y + 'px';
  inner.append(...view.childNodes); g.appendChild(inner);
  view.style.transform = '';
  view.parentNode.appendChild(g); ghost = g;

  update();

  const W = view.offsetWidth, E = 'cubic-bezier(.22,1,.36,1)';
  let outA, inA;
  if (kind === 'fade') {
    outA = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'linear', fill: 'forwards' });
    inA = view.animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 560, delay: 100, easing: E, fill: 'backwards' });
  } else if (kind === 'axis') {
    const D = 56;
    outA = g.animate([{ transform: `translateX(${fromX}px)`, opacity: 1 }, { transform: `translateX(${fromX - dir * D}px)`, opacity: 0 }],
      { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    inA = view.animate([{ transform: `translateX(${dir * D}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 420, delay: 70, easing: E, fill: 'backwards' });
  } else if (dir > 0) {   // Instellingen in
    g.style.zIndex = 0; view.style.zIndex = 1;
    outA = g.animate([{ transform: `translateX(${fromX}px)`, opacity: 1 }, { transform: `translateX(${-W * .28}px)`, opacity: 0 }],
      { duration: 460, easing: E, fill: 'forwards' });
    inA = view.animate([{ transform: `translateX(${W}px)` }, { transform: 'none' }], { duration: 460, easing: E });
  } else {                // Instellingen uit
    g.style.zIndex = 2;
    outA = g.animate([{ transform: `translateX(${fromX}px)` }, { transform: `translateX(${W + 24}px)` }],
      { duration: 420, easing: E, fill: 'forwards' });
    inA = view.animate([{ transform: `translateX(${-W * .28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 460, easing: E });
  }
  outA.finished.then(() => { if (ghost === g) { g.remove(); ghost = null; } }).catch(() => { });
  inA.finished.then(() => { view.style.zIndex = ''; }).catch(() => { });
}

/* ============ Swipen tussen tabbladen ============
   Horizontaal vegen: de pagina volgt je vinger (met weerstand aan de randen); ver of snel
   genoeg losgelaten = naar het volgende/vorige tabblad. In Instellingen: naar rechts = terug. */
(function swipe() {
  const view = () => $('#view');
  let sx = 0, sy = 0, t0 = 0, dx = 0, mode = null, id = null;
  const target = d => V.view === 'set' ? (d > 0 ? backTo : null) : TABS[TABS.indexOf(V.view) - Math.sign(d)] || null;
  const busy = () => $('#sheet').classList.contains('open') || $('#dialog').classList.contains('open');
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || busy() || !e.target.closest('#view')) return;
    if (e.target.closest('.scroll, input, textarea, select, .seg, .keys, [data-noswipe]')) return;
    if (e.clientX < 16 || e.clientX > innerWidth - 16) return;   // randen zijn voor de systeem-terugveeg
    id = e.pointerId; sx = e.clientX; sy = e.clientY; t0 = performance.now(); dx = 0; mode = null;
  }, { passive: true });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const x = e.clientX - sx, y = e.clientY - sy;
    if (!mode) { if (Math.hypot(x, y) < 10) return; mode = Math.abs(x) > Math.abs(y) * 1.2 ? 'x' : 'y'; }
    if (mode !== 'x') return;
    dx = target(x) ? x : x * 0.25;   // geen buur aan deze kant: rubberband
    const v = view(); v.style.transition = 'none'; v.style.transform = `translateX(${dx}px)`;
    v.style.opacity = 1 - Math.min(Math.abs(dx) / innerWidth, 1) * 0.5;
  }, { passive: true });
  const end = e => {
    if (e.pointerId !== id) return; id = null;
    if (mode !== 'x') return;
    const v = view(), speed = Math.abs(dx) / (performance.now() - t0), to = target(dx);
    if (to && (Math.abs(dx) > innerWidth * 0.28 || (speed > 0.5 && Math.abs(dx) > 40))) { v.style.opacity = ''; return go(to, { fromX: dx }); }
    v.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1), opacity .3s';
    v.style.transform = ''; v.style.opacity = '';
    setTimeout(() => { v.style.transition = ''; }, 460);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
})();

/* ============ Bouwstenen ============ */
function row(x, o = {}) {
  if (x.type === 'tr') return trRow(x, o);
  const [cname, ic] = catInfo(x.cat), fut = x.date > today();
  const tag = x.src === 'rec' ? '<span class="tag">vast</span>' : '';
  // Niet op de betaalrekening? Dan staat de rekening erbij (behalve in het overzicht van die rekening zelf)
  const acc = !o.acc && txAcc(x) !== mainAcc().id ? ' · ' + esc(accById(txAcc(x)).name) : '';
  return `<button class="row" data-open="${esc(x.key)}">
    <span class="av ${x.type === 'in' ? 'fill' : ''}">${icon(ic, 'i s')}</span>
    <span class="rt"><b>${esc(x.desc || cname)}</b><small>${tag}${o.noDate ? '' : fmtDay(x.date) + ' · '}${esc(cname)}${acc}${fut ? ' · gepland' : ''}</small></span>
    <span class="amt ${x.type}">${sgn(x.amount, x.type)}</span></button>`;
}
/* Overboeking: in een rekeningoverzicht met + of − (o.acc), elders neutraal */
function trRow(x, o = {}) {
  const fut = x.date > today(), tag = x.src === 'rec' ? '<span class="tag">vast</span>' : '';
  const dir = o.acc ? (x.to === o.acc ? 'in' : 'out') : null;
  const path = `${esc(accById(x.from)?.name || '?')} → ${esc(accById(x.to)?.name || '?')}`;
  return `<button class="row" data-open="${esc(x.key)}">
    <span class="av tr">${icon('transfer', 'i s')}</span>
    <span class="rt"><b>${esc(x.desc || trName(x))}</b><small>${tag}${o.noDate ? '' : fmtDay(x.date) + ' · '}${path}${fut ? ' · gepland' : ''}</small></span>
    <span class="amt ${dir || 'tr'}">${dir ? sgn(x.amount, dir) : eur(x.amount)}</span></button>`;
}
function catList(list, type) {
  const c = {}; list.filter(x => x.type === type).forEach(x => { c[x.cat] = c[x.cat] || { v: 0, n: 0 }; c[x.cat].v += x.amount; c[x.cat].n++; });
  return Object.entries(c).sort((a, b) => b[1].v - a[1].v);
}
function period() {
  const [y, m] = V.pm.split('-').map(Number);
  if (V.period === 'jaar') return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y), y, m };
  return { from: `${V.pm}-01`, to: ymd(new Date(y, m, 0)), label: `${MAAND[m - 1]} ${y}`, y, m };
}
const greeting = () => { const h = new Date().getHours(); return h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'; };

/* Barcode-grafiek per dag (maand) */
function dayCode(list, p) {
  const days = new Date(p.y, p.m, 0).getDate(), net = Array(days).fill(0), mov = Array(days).fill(0);
  list.filter(x => x.type !== 'tr').forEach(x => { const d = +x.date.slice(8) - 1; net[d] += x.type === 'in' ? x.amount : -x.amount; mov[d] += x.amount; });
  const max = Math.max(1, ...mov);
  return `<div class="code" aria-hidden="true">${mov.map((v, i) => `<i class="${v === 0 ? 'z' : net[i] > 0 ? 'p' : ''}" style="height:${v === 0 ? 6 : Math.max(12, v / max * 100)}%"></i>`).join('')}</div>
    <div class="axis"><span>1 ${MAAND[p.m - 1]}</span><span>15</span><span>${days} ${MAAND[p.m - 1]}</span></div>
    <div class="legend day"><span>Inkomsten</span><span class="o">Uitgaven</span></div>`;
}
/* Kolommen per maand (jaar) */
function monthCols(all, y, t) {
  const ms = []; for (let i = 0; i < 12; i++) { const k = `${y}-${pad(i + 1)}`; const [a, b] = sums(all.filter(x => x.date.startsWith(k) && x.date <= t)); ms.push({ k, a, b, l: MAAND[i] }); }
  const max = Math.max(1, ...ms.flatMap(x => [x.a, x.b]));
  return `<div class="cols">${ms.map(x => `<button data-act="pick-month" data-v="${x.k}" aria-label="${x.l}: in ${eur(x.a)}, uit ${eur(x.b)}"><span class="pair"><i style="height:${x.a / max * 100}%"></i><i class="o" style="height:${x.b / max * 100}%"></i></span><span>${x.l[0].toUpperCase()}</span></button>`).join('')}</div>
    <div class="legend"><span>Inkomsten</span><span class="o">Uitgaven</span></div>`;
}

/* Schakelaar (segmented control): zwarte balk met een lime schuif die naar de keuze glijdt.
   De vorige keuze per schakelaar wordt onthouden, zodat hij alleen schuift als hij echt wisselt. */
const SEG = new Map();
function seg(key, opts, cur, act, cls = '') {
  const i = Math.max(0, opts.findIndex(([k]) => k === cur)), prev = SEG.get(key); SEG.set(key, cur);
  const from = opts.findIndex(([k]) => k === prev), moved = prev !== undefined && prev !== cur && from > -1;
  return `<div class="seg ${cls} ${moved ? 'moved' : ''}" role="tablist" style="--n:${opts.length};--i:${i};--from:${moved ? from : i}">
    <i class="seg-thumb" aria-hidden="true"></i>${opts.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-act="${act}" data-v="${k}" data-l="${l}">${l}</button>`).join('')}</div>`;
}

/* ============ Dashboard ============ */
function vHome() {
  if (isDesk()) return vDeskHome();
  const t = today(), p = period();
  const inP = allTx(p.to).filter(x => x.date >= p.from && x.type !== 'tr');
  const done = inP.filter(x => x.date <= t), planned = inP.filter(x => x.date > t);
  const [inn, out] = sums(inP), [ri, ro] = sums(inP.filter(x => x.src === 'rec'));
  const pp = prevPeriod(p), [pin, pout] = sums(allTx(pp.to).filter(x => x.date >= pp.from && x.type !== 'tr'));

  const tiles = (type) => {
    const e = catList(inP, type);
    if (!e.length) return `<div class="empty">Nog geen ${type === 'in' ? 'inkomsten' : 'uitgaven'} in deze periode.</div>`;
    return `<div class="tiles">${e.map(([c, { v, n }]) => { const [name, ic] = catInfo(c);
      return `<button class="tile" data-act="cat" data-v="${c}"><span class="tile-i">${icon(ic, 'i')}</span><span class="dot ${type}"></span>
        <small><span class="tn">${esc(name)}</span> · ${n}×</small><b class="tile-v">${eur(v)}</b></button>`; }).join('')}</div>`;
  };
  const hero = `<section class="card">
    <div class="card-h">
      <div class="pnav">
        <button class="circle sm" data-act="p-prev" aria-label="Vorige periode">${icon('left', 'i s')}</button>
        <button class="pn-l" data-act="p-pick" aria-label="Kies een ${V.period === 'jaar' ? 'jaar' : 'maand'}">${p.label}</button>
        <button class="circle sm" data-act="p-next" aria-label="Volgende periode">${icon('right', 'i s')}</button>
      </div>
      ${seg('period', [['maand', 'Maand'], ['jaar', 'Jaar']], V.period, 'period')}
    </div>
    <div class="big">${cnt(inn - out, 'h-res', { sign: true })}</div>
    <div class="hero-tr">${trend(inn - out, pin - pout, pp.label)}</div>
  </section>`;
  const flow = `<section class="card flow">
    <div class="flow-h"><div><b>Cashflow</b><small>${done.length} transacties · ${planned.length} gepland</small></div>
      <div class="flow-v"><small>Vaste posten</small><b>${cnt(ri - ro, 'h-fix', { sign: true, small: true })}</b></div></div>
    ${V.period === 'maand' ? dayCode(done, p) : monthCols(allTx(p.to), p.y, t)}
    <div class="grid">
      <div><div class="v">${cnt(inn, 'h-in')}</div><div class="k">Inkomsten</div><div class="kt">${trend(inn, pin, pp.label)}</div></div>
      <div><div class="v">${cnt(out, 'h-out')}</div><div class="k">Uitgaven</div><div class="kt">${trend(out, pout, pp.label, false)}</div></div>
    </div>
  </section>`;
  return `
  ${hero}
  ${homeCards({ flow: () => flow, acc: () => accCard(p), in: () => `<div class="sec-h"><h3>Inkomsten</h3></div>${tiles('in')}`, out: () => `<div class="sec-h"><h3>Uitgaven</h3></div>${tiles('out')}` }, inP).map(([, h]) => h).join('\n')}
  ${homeEditBtn()}`;
}

/* ============ Desktop ============
   Vanaf 1100px breed krijgt Centje een eigen indeling: zijbalk met labels, topbalk met de bediening
   van het scherm, een rij kerncijfers, echte grafieken met assen en tooltips, en tabellen.
   Dezelfde gegevens en dezelfde sync als op de telefoon. */
const deskMQ = matchMedia('(min-width: 1100px)');
const isDesk = () => deskMQ.matches;
deskMQ.addEventListener?.('change', () => { entering = true; render(); paintSync(); });

/* Maandlabel schuift een klein stukje mee in de richting waarin je bladert */
function nudgeLabel(dir) {
  if (REDUCE || !dir) return;
  document.querySelectorAll('.pn-l').forEach(el => el.animate([{ transform: `translateX(${dir * 10}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }));
}
const cmpDir = (a, b) => Math.sign(a.localeCompare(b));

/* Topbalk rechts: wat je op dit scherm kunt doen */
function deskTop() {
  const nav = (prev, next, label) => `<div class="tb-nav"><button class="tb-ic" data-act="${prev}" aria-label="Vorige">${icon('left', 'i s')}</button><button class="pn-l" data-act="${prev[0]}-pick" aria-label="Kies een periode">${label}</button><button class="tb-ic" data-act="${next}" aria-label="Volgende">${icon('right', 'i s')}</button></div>`;
  const newTx = `<button class="btn pri tb-btn" data-act="tx-new">${icon('plus', 'i s')} Transactie <kbd>N</kbd></button>`;
  if (V.view === 'home') { const p = period(); return nav('p-prev', 'p-next', p.label) + seg('period', [['maand', 'Maand'], ['jaar', 'Jaar']], V.period, 'period', 'tb-seg') + newTx; }
  if (V.view === 'tx') { const [y, m] = V.month.split('-').map(Number); return nav('m-prev', 'm-next', `${MAAND[m - 1]} ${y}`) + `<button class="btn sec tb-btn" data-act="tr-new">${icon('transfer', 'i s')} Overboeken</button>` + newTx; }
  if (V.view === 'vast') return `<button class="btn pri tb-btn" data-act="rec-new">${icon('plus', 'i s')} Vaste post</button>`;
  if (V.view === 'loon') { const yrs = [...new Set(S.loon.map(jaarL))].sort(); return (yrs.length ? seg('ly', ['alles', ...yrs].map(y => [String(y), y === 'alles' ? 'Alles' : y]), String(V.ly), 'ly', 'tb-seg') : '') + `<button class="btn pri tb-btn" data-act="loon-add">${icon('plus', 'i s')} Loonstrook</button>`; }
  return '';
}

/* Kerncijfer met vergelijking met de vorige periode */
function kpi(label, v, key, o = {}) {
  return `<div class="kpi ${o.cls || ''}"><span class="kpi-l">${o.icon ? icon(o.icon, 'i xs') : ''}${label}</span>
    <b class="kpi-v">${v == null ? '<span class="ph">—</span>' : cnt(v, key, { sign: o.sign })}</b>
    <small class="kpi-s">${o.sub || '&nbsp;'}</small></div>`;
}
/* Aandeel als "12%" (onder de 10% met één decimaal) */
const pctS = f => { const p = (f || 0) * 100; return (p > 0 && p < 10 ? p.toLocaleString('nl-NL', { maximumFractionDigits: 1 }) : Math.round(p)) + '%'; };
/* "▲ 12% t.o.v. okt": goed = groen-lime, slecht = gedempt */
function trend(cur, prev, label, upIsGood = true) {
  if (!prev || Math.abs(prev) < 0.005) return '';
  const pct = (cur - prev) / Math.abs(prev) * 100, up = pct >= 0, good = up === upIsGood;
  if (Math.abs(pct) < 0.5) return `<span class="tr-d bad" title="t.o.v. ${label}">gelijk</span>`;
  return `<span class="tr-d ${good ? 'good' : 'bad'}" title="t.o.v. ${label}">${icon(up ? 'up' : 'down', 'i xs')}${Math.abs(pct) >= 1000 ? '999+' : Math.round(Math.abs(pct))}%</span>`;
}
function prevPeriod(p) {
  if (V.period === 'jaar') return { from: `${p.y - 1}-01-01`, to: `${p.y - 1}-12-31`, label: String(p.y - 1) };
  const d = new Date(p.y, p.m - 2, 1), k = ymd(d).slice(0, 7);
  return { from: k + '-01', to: ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), label: MAAND[d.getMonth()] };
}

/* Staafgrafiek met y-as, rasterlijnen en tooltip. bars: [{ a, b, xl, tip, cur, fut, act, v }] (a = in, b = uit) */
const niceMax = v => { if (!(v > 0)) return 100; const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
const axisEur = n => n >= 1000 ? '€' + (n / 1000).toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + 'k' : '€' + Math.round(n);
function deskChart(bars, o = {}) {
  const max = niceMax(Math.max(0, ...bars.flatMap(b => [b.a || 0, b.b || 0])));
  const h = v => `height:${Math.max(v > 0 ? 1.5 : 0, v / max * 100)}%`;
  return `<div class="dchart ${o.cls || ''}" style="--gap:${bars.length > 20 ? 3 : 10}px">
    <div class="dc-grid">${[1, .75, .5, .25, 0].map(t => `<div class="dc-line"><span>${axisEur(max * t)}</span></div>`).join('')}</div>
    <div class="dc-bars">${bars.map((b, i) => `<button class="dc-b ${b.cur ? 'cur' : ''} ${b.fut ? 'fut' : ''}" style="--d:${Math.min(i * 24, 700)}ms"
        ${b.act ? `data-act="${b.act}" data-v="${b.v}"` : 'tabindex="-1"'} data-tip="${esc(b.tip)}" aria-label="${esc(b.tip.replace(/\|/g, ', '))}">
        ${'a' in b ? `<i class="a" style="${h(b.a)}"></i>` : ''}${'b' in b ? `<i class="b" style="${h(b.b)}"></i>` : ''}</button>`).join('')}</div>
    <div class="dc-x">${bars.map(b => `<span>${b.xl ?? ''}</span>`).join('')}</div>
    <div class="dc-tip" role="tooltip"></div>
  </div>`;
}
/* Eén tooltip per grafiek, volgt de staaf waar je muis op staat */
document.addEventListener('pointerover', e => {
  const b = e.target.closest?.('.dc-b'); if (!b) return;
  const ch = b.closest('.dchart'), tip = ch.querySelector('.dc-tip'), [t, ...rest] = b.dataset.tip.split('|');
  tip.innerHTML = `<b>${t}</b>${rest.map(r => `<span>${r}</span>`).join('')}`;
  const cr = ch.getBoundingClientRect(), br = b.getBoundingClientRect();
  tip.style.left = Math.min(Math.max(br.left - cr.left + br.width / 2, 70), cr.width - 70) + 'px';
  tip.style.top = (br.top - cr.top) + 'px';
  tip.classList.add('on');
});
document.addEventListener('pointerout', e => {
  const b = e.target.closest?.('.dc-b'); if (!b || b.contains(e.relatedTarget)) return;
  b.closest('.dchart')?.querySelector('.dc-tip')?.classList.remove('on');
});

/* Transacties als tabel */
function accLabel(x) {
  const short = a => esc(shortAcc(a));
  if (x.type === 'tr') return `${short(accById(x.from))} → ${short(accById(x.to))}`;
  return esc(accById(txAcc(x)).name);
}
function txTable(list, o = {}) {
  if (!list.length) return `<div class="empty tbl-empty">${o.empty || 'Geen transacties.'}</div>`;
  const t = today();
  return `<table class="tbl tx"><colgroup><col class="c-date"><col><col class="c-cat"><col class="c-acc"><col class="c-amt"></colgroup><thead><tr><th>Datum</th><th>Omschrijving</th><th>Categorie</th><th class="th-acc">Rekening</th><th class="r">Bedrag</th></tr></thead><tbody>
    ${list.map(x => {
      const [cname, ic] = catInfo(x.cat), tr = x.type === 'tr', desc = x.desc || (tr ? trName(x) : cname);
      const tags = x.src === 'rec' ? '<span class="tag">vast</span>' : '';
      return `<tr data-open="${esc(x.key)}" tabindex="0" class="${x.date > t ? 'fut' : ''}" data-s="${esc(norm(desc + ' ' + cname + ' ' + x.amount))}">
        <td class="t-date">${fmtDay(x.date)}${x.date > t ? '<small>gepland</small>' : ''}</td>
        <td class="t-desc"><div><span class="t-ic ${tr ? 'tr' : x.type === 'in' ? 'in' : ''}">${icon(tr ? 'transfer' : ic, 'i xs')}</span><span class="t-name">${esc(desc)}</span>${tags}</div></td>
        <td class="t-cat">${esc(cname)}</td>
        <td class="t-acc">${accLabel(x)}</td>
        ${tr && o.acc ? `<td class="r t-amt ${x.to === o.acc ? 'in' : 'out'}">${sgn(x.amount, x.to === o.acc ? 'in' : 'out')}</td>`
          : `<td class="r t-amt ${x.type}">${tr ? eur(x.amount) : sgn(x.amount, x.type)}</td>`}</tr>`;
    }).join('')}</tbody></table>`;
}
/* Enter op een tabelrij opent hem, net als klikken */
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('tr[data-open]')) openItem(e.target.dataset.open); });

/* ---------- Overzicht ---------- */
function vDeskHome() {
  const t = today(), p = period(), pp = prevPeriod(p);
  const all = allTx(p.to), inP = all.filter(x => x.date >= p.from && x.type !== 'tr');
  const [inn, out] = sums(inP), [pin, pout] = sums(allTx(pp.to).filter(x => x.date >= pp.from));

  // Grafiek: per dag (maand) of per maand (jaar)
  let bars;
  if (V.period === 'maand') {
    const days = new Date(p.y, p.m, 0).getDate();
    bars = Array.from({ length: days }, (_, i) => {
      const d = `${V.pm}-${pad(i + 1)}`, [a, b] = sums(inP.filter(x => x.date === d));
      return { a, b, cur: d === t, fut: d > t, xl: [1, 5, 10, 15, 20, 25, days].includes(i + 1) ? i + 1 : '', tip: `${fmtDay(d)}|In ${eur(a)}|Uit ${eur(b)}` };
    });
  } else {
    const yAll = allTx(`${p.y}-12-31`);
    bars = MAAND.map((l, i) => {
      const k = `${p.y}-${pad(i + 1)}`, [a, b] = sums(yAll.filter(x => x.date.startsWith(k)));
      return { a, b, cur: k === t.slice(0, 7), fut: k > t.slice(0, 7), xl: l, tip: `${l} ${p.y}|In ${eur(a)}|Uit ${eur(b)}|Resultaat ${eur(a - b)}`, act: 'pick-month', v: k };
    });
  }
  return `<div class="desk">
    <div class="kpis k3">
      ${kpi('Resultaat', inn - out, 'k-res', { cls: 'dark', sign: true, sub: trend(inn - out, pin - pout, pp.label) })}
      ${kpi('Inkomsten', inn, 'k-in', { icon: 'up', sub: trend(inn, pin, pp.label) })}
      ${kpi('Uitgaven', out, 'k-out', { icon: 'down', sub: trend(out, pout, pp.label, false) })}
    </div>
    ${deskCards(homeCards({
      flow: () => `<section class="card flow dk-chart">
        <div class="dk-h"><div><h3>Cashflow</h3><small>${V.period === 'maand' ? 'per dag in ' + p.label : 'per maand in ' + p.y + ' · klik op een maand'}</small></div>
          <div class="legend"><span>Inkomsten</span><span class="o">Uitgaven</span></div></div>
        ${deskChart(bars)}
      </section>`,
      acc: () => accCard(p, 'dk-card'),
      out: () => `<section class="card dk-card"><div class="dk-h"><div><h3>Uitgaven per categorie</h3><small>${p.label} · klik voor de geschiedenis</small></div><span class="lbl">${eur(out)}</span></div>${catBars(inP, 'out')}</section>`,
      in: () => `<section class="card dk-card"><div class="dk-h"><div><h3>Inkomsten per categorie</h3><small>${p.label} · klik voor de geschiedenis</small></div><span class="lbl">${eur(inn)}</span></div>${catBars(inP, 'in')}</section>`
    }, inP))}
  </div>`;
}

/* ---------- Transacties ---------- */
function vDeskTx() {
  const [y, mo] = V.month.split('-').map(Number), end = ymd(new Date(y, mo, 0));
  const id = txView(), all = onAcc(allTx(end).filter(x => x.date.startsWith(V.month)), id);
  const [a, b] = sums(all), sv = trNet(id, V.month + '-01', end, all);
  const pk = ymd(new Date(y, mo - 2, 1)).slice(0, 7), pEnd = ymd(new Date(y, mo - 1, 0)), [pa, pb] = sums(onAcc(allTx(pEnd).filter(x => x.date.startsWith(pk)), id)), pl = MAAND[(mo + 10) % 12];
  const list = V.filter === 'all' ? all : all.filter(x => x.type === V.filter);
  const sp = accById(id)?.type === 'spaar';
  return `<div class="desk">
    ${S.acc.length > 1 ? `<div class="tb-row dk-acc">${accSeg('tb-seg')}</div>` : ''}
    <div class="kpis">
      ${kpi('Resultaat', a - b, 't-res', { cls: 'dark', sign: true, sub: trend(a - b, pa - pb, pl) })}
      ${kpi('Inkomsten', a, 't-in', { icon: 'up', sub: trend(a, pa, pl) })}
      ${kpi('Uitgaven', b, 't-out', { icon: 'down', sub: trend(b, pb, pl, false) })}
      ${kpi(sp ? 'Overboekingen' : 'Naar spaar', sv, 't-sv', { icon: sp ? 'transfer' : 'piggy', sign: sp, sub: sp ? 'netto erbij deze maand' : 'netto deze maand' })}
    </div>
    <section class="card dk-card">
      <div class="dk-h tb-row">
        ${seg('filter', [['all', 'Alles'], ['in', 'Inkomsten'], ['out', 'Uitgaven'], ['tr', 'Overboekingen']], V.filter, 'filter', 'tb-seg')}
        <label class="search">${icon('search', 'i xs')}<input id="txSearch" type="search" placeholder="Zoeken op titel, categorie of bedrag" autocomplete="off"></label>
        <span class="lbl" id="txCount">${list.length} items</span>
      </div>
      ${txTable(list, { empty: 'Geen transacties in deze maand.', acc: id === 'all' ? null : id })}
    </section>
  </div>`;
}
/* Zoeken filtert de rijen ter plekke (geen nieuwe render, dus je blijft typen) */
function bindDesk() {
  const s = $('#txSearch'); if (!s) return;
  const apply = () => {
    V.q = s.value; const q = norm(s.value); let n = 0;
    s.closest('.card')?.querySelector('.tbl')?.classList.add('q');
    document.querySelectorAll('.tbl tbody tr').forEach(r => { const hit = !q || r.dataset.s.includes(q); r.hidden = !hit; n += hit; });
    $('#txCount').textContent = `${n} ${n === 1 ? 'item' : 'items'}`;
  };
  s.value = V.q || ''; s.oninput = apply; if (V.q) apply();
}

/* ---------- Vaste lasten ---------- */
function vDeskVast() {
  const act = activeRec(), m = mainAcc().id;
  const fi = act.filter(r => r.type === 'in').reduce((s, r) => s + monthly(r), 0);
  const fo = act.filter(r => r.type === 'out').reduce((s, r) => s + monthly(r), 0);
  const fs = act.filter(r => r.type === 'tr').reduce((s, r) => s + (r.from === m ? 1 : r.to === m ? -1 : 0) * monthly(r), 0);
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
  const col = (title, list, empty, sum) => `<section class="card dk-card">
      <div class="dk-h"><div><h3>${title}</h3><small>${list.length} ${list.length === 1 ? 'post' : 'posten'}</small></div><span class="lbl">${eur(sum)} p/m</span></div>
      ${list.length ? `<div class="list">${list.sort(byName).map(recRow).join('')}</div>` : `<div class="empty">${empty}</div>`}</section>`;
  return `<div class="desk">
    <div class="kpis">
      ${kpi('Vrij te besteden', fi - fo - fs, 'v-free', { cls: 'dark', sign: true, sub: 'per maand, na lasten' })}
      ${kpi('Vaste inkomsten', fi, 'v-in', { icon: 'up', sub: 'per maand' })}
      ${kpi('Vaste lasten', fo, 'v-out', { icon: 'down', sub: 'per maand' })}
      ${kpi('Vast sparen', fs, 'v-sv', { icon: 'piggy', sub: 'per maand' })}
    </div>
    <div class="dgrid3">
      ${col('Vaste inkomsten', S.rec.filter(r => r.type === 'in'), 'Bijvoorbeeld studiefinanciering of zorgtoeslag.', fi)}
      ${col('Abonnementen en lasten', S.rec.filter(r => r.type === 'out'), 'Bijvoorbeeld Spotify, telefoon of zorgverzekering.', fo)}
      ${col('Vaste overboekingen', S.rec.filter(r => r.type === 'tr'), 'Bijvoorbeeld elke maand een vast bedrag naar je spaarrekening.', Math.abs(fs))}
    </div>
    <p class="note dk-note">Vaste posten komen automatisch op hun datum in je transacties.</p>
  </div>`;
}

/* ---------- Loon ---------- */
function vDeskLoon() {
  const yrs = [...new Set(S.loon.map(jaarL))].sort();
  if (V.ly !== 'alles' && !yrs.includes(+V.ly)) V.ly = 'alles';
  const L = S.loon.filter(w => V.ly === 'alles' || jaarL(w) === +V.ly).sort((a, b) => b.wk.localeCompare(a.wk));
  let tb = 0, tn = 0, tu = 0, tl = 0, tr = 0;
  L.forEach(w => { const c = calcL(w); tb += c.b; tn += c.n; tu += w.u1 + w.u2; tl += w.lb; tr += w.rk; });
  const perWk = new Map(); L.forEach(w => { const o = perWk.get(w.wk) || { n: 0, u: 0 }; o.n += calcL(w).n; o.u += w.u1 + w.u2; perWk.set(w.wk, o); });
  const weeks = perWk.size, wl = [...perWk].reverse().slice(-40);
  const bars = wl.map(([wk, o]) => ({ a: o.n, xl: wl.length > 20 ? (wnr(wk) % 4 === 1 ? wnr(wk) : '') : wnr(wk), tip: `Week ${wnr(wk)} · ${jaarL({ wk })}|Netto ${eur(o.n)}|${num(o.u)} uur` }));
  // Vergelijking met het jaar ervoor (alleen als er een los jaar gekozen is en dat vorige jaar bestaat)
  const py = V.ly !== 'alles' && yrs.includes(+V.ly - 1) ? +V.ly - 1 : null;
  const P = py ? S.loon.filter(w => jaarL(w) === py) : [], pWeeks = new Set(P.map(w => w.wk)).size;
  const pn = P.reduce((s, w) => s + calcL(w).n, 0), pu = P.reduce((s, w) => s + w.u1 + w.u2, 0);
  return `<div class="desk">
    <div class="kpis">
      ${kpi('Netto loon', tn, 'l-net', { cls: 'dark', sub: V.ly === 'alles' ? 'alle jaren' : 'in ' + V.ly })}
      ${kpi('Bruto', tb, 'l-b', { sub: 'voor inhoudingen' })}
      ${kpi('Gem. per week', weeks ? tn / weeks : 0, 'l-avg', { sub: py && pWeeks && weeks ? trend(tn / weeks, pn / pWeeks, py) : `${weeks} ${weeks === 1 ? 'week' : 'weken'} gewerkt` })}
      <div class="kpi"><span class="kpi-l">${icon('clock', 'i xs')}Gewerkte uren</span><b class="kpi-v">${num(tu)}</b><small class="kpi-s">${weeks ? num(tu / weeks) + ' uur per week' + (py && pWeeks ? ' · ' + trend(tu / weeks, pu / pWeeks, py) : '') : '&nbsp;'}</small></div>
    </div>
    <div class="kpis k2">
      ${kpi('Ingehouden loonheffing', tl, 'l-lb', { icon: 'down', sub: tb > 0 ? `${pctS(tl / tb)} van je bruto` : '&nbsp;' })}
      ${kpi('Reiskosten', tr, 'l-rk', { icon: 'up', sub: weeks ? `${eur(tr / weeks)} per week · ${pctS(tn > 0 ? tr / tn : 0)} van netto` : '&nbsp;' })}
    </div>
    <section class="card flow dk-chart">
      <div class="dk-h"><div><h3>Netto per week</h3><small>${wl.length < weeks ? 'laatste ' + wl.length + ' weken' : 'alle weken'}</small></div></div>
      ${bars.length ? deskChart(bars, { cls: 'single' }) : '<div class="empty">Nog geen weken.</div>'}
    </section>
    <section class="card dk-card">
      <div class="dk-h"><div><h3>Weken</h3><small>klik op een week om te bewerken</small></div></div>
      ${L.length ? `<table class="tbl"><thead><tr><th>Week</th><th>Uitbetaald</th><th class="r">Uren</th><th class="r">Bruto</th><th class="r">Loonheffing</th><th class="r">Reiskosten</th><th class="r">Netto</th></tr></thead>
        ${[...new Set(L.map(jaarL))].sort((a, b) => b - a).map(yr => {
          const LW = L.filter(w => jaarL(w) === yr), nw = new Set(LW.map(w => w.wk)).size;
          const s = LW.reduce((o, w) => { const c = calcL(w); o.u += w.u1 + w.u2; o.b += c.b; o.l += w.lb; o.r += w.rk; o.n += c.n; return o; }, { u: 0, b: 0, l: 0, r: 0, n: 0 });
          return `<tbody class="t-yr"><tr class="t-yh"><th colspan="2"><b>${yr}</b><span>${nw} ${nw === 1 ? 'week' : 'weken'}</span></th>
            <th class="r">${num(s.u)}</th><th class="r">${eur(s.b)}</th><th class="r">${eur(s.l)}</th><th class="r">${eur(s.r)}</th><th class="r">${eur(s.n)}</th></tr>
          ${LW.map(w => { const c = calcL(w); return `<tr data-open="loon:${w.id}" tabindex="0">
            <td><b class="t-wk">${wnr(w.wk)}</b></td><td class="t-date">${fmtDay(payOf(w))}</td>
            <td class="r">${num(w.u1 + w.u2)}</td><td class="r">${eur(c.b)}</td><td class="r t-mut">${eur(w.lb)}</td><td class="r t-mut">${eur(w.rk)}</td><td class="r t-amt in">${eur(c.n)}</td></tr>`; }).join('')}</tbody>`;
        }).join('')}
        </table>` : '<div class="empty tbl-empty">Nog geen weken. Klik rechtsboven op "Loonstrook" om te beginnen.</div>'}
    </section>
  </div>`;
}

/* Categorieën als liggende balken (op desktop is er ruimte voor bedrag én aandeel) */
function catBars(list, type) {
  const e = catList(list, type);
  if (!e.length) return `<div class="empty">Nog geen ${type === 'in' ? 'inkomsten' : 'uitgaven'} in deze periode.</div>`;
  const tot = e.reduce((s, [, x]) => s + x.v, 0), max = e[0][1].v || 1;
  return `<div class="cbars">${e.map(([c, { v, n }]) => { const [name, ic] = catInfo(c);
    return `<button class="cbar" data-act="cat" data-v="${c}">
      <span class="cbar-i">${icon(ic, 'i s')}</span>
      <span class="cbar-m"><span class="cbar-h"><span class="tn">${esc(name)}</span><b>${eur(v)}</b></span>
        <span class="cbar-t"><i class="${type}" style="width:${Math.max(2, v / max * 100)}%"></i></span>
        <small>${Math.round(v / tot * 100)}% · ${n}×</small></span></button>`; }).join('')}</div>`;
}

/* Rekeningen op het overzicht: saldo aan het eind van de periode (of nu) en hoeveel erbij kwam */
function accCard(p, cls = '') {
  const deskCard = cls.includes('dk-card');
  const t = today(), end = p.to <= t || p.from > t ? p.to : t;
  const list = txForBal(end), known = S.acc.every(a => a.bal != null);
  const when = end === t ? 'nu' : p.from > t ? 'verwacht' : 'eind ' + p.label;
  const total = known ? S.acc.reduce((s, a) => s + balAt(a, end, list), 0) : null;
  // Echte bedragen en puntjes staan er allebei; het oogje wisselt alleen de klasse "hid" op de kaart
  return `<section class="card tight acc ${cls} ${V.hide ? 'hid' : ''}">
    <div class="card-h acc-h"><h3>Rekeningen</h3>
      <button class="acc-eye" data-act="acc-eye" aria-pressed="${V.hide}" aria-label="Bedragen verbergen of tonen"><span class="eye-on">${icon('eye', 'i s')}</span><span class="eye-off">${icon('eyeOff', 'i s')}</span></button></div>
    <div class="list">${S.acc.map((a, i) => {
      const b = balAt(a, end, list), d = deltaIn(a, p.from, end, list);
      return `<button class="row" data-act="acc" data-v="${a.id}" style="--r:${i}">
        <span class="av ${a.type === 'spaar' ? 'fill' : ''}">${icon(accIcon(a), 'i s')}</span>
        <span class="rt"><b>${esc(a.name)}</b><small>${hv(`<span class="dlt ${d > 0.004 ? 'p' : d < -0.004 ? 'n' : ''}">${d < -0.004 ? '−' : '+'}${eur(Math.abs(d))}</span> ${d < -0.004 ? 'eraf' : 'erbij'}`, '••••')}</small></span>
        <span class="amt">${b == null ? '<span class="ph">Saldo invullen</span>' : hv(cnt(b, 'acc-' + a.id, { small: true }))}</span></button>`;
    }).join('')}</div>
    ${accFoot(end, list, known, total, when)}
  </section>`;
}
/* Oogje: alleen de klasse "hid" wisselt; de CSS laat bedragen en puntjes rij voor rij in elkaar overvloeien */
function toggleHide() {
  V.hide = !V.hide;
  document.querySelectorAll('.card.acc').forEach(c => c.classList.toggle('hid', V.hide));
  document.querySelectorAll('.acc-eye').forEach(b => b.setAttribute('aria-pressed', V.hide));
}
/* Bedrag dat met het oogje verborgen kan worden: echt bedrag en puntjes liggen op dezelfde plek,
   zodat de breedte niet verandert en ze vloeiend kunnen overvloeien */
const hv = (real, mask = '€ ••••') => `<span class="hv"><span class="hv-real">${real}</span><span class="hv-mask" aria-hidden="true">${mask}</span></span>`;
/* Onderin: hoe je geld verdeeld is (percentages) en groot het totaal */
function accFoot(end, list, known, total, when) {
  const bals = S.acc.map(a => ({ a, b: Math.max(0, balAt(a, end, list) || 0) })), pos = bals.reduce((s, x) => s + x.b, 0);
  const dist = known && pos > 0 ? `<div class="acc-dist"><div class="acc-bar">${bals.map(({ a, b }, i) => `<i class="${a.type} n${i}" style="width:${b / pos * 100}%"></i>`).join('')}</div>
      <div class="acc-leg">${bals.map(({ a, b }, i) => `<span class="${a.type} n${i}">${esc(a.name)}<b>${Math.round(b / pos * 100)}%</b></span>`).join('')}</div></div>` : '';
  return `<div class="acc-foot">${dist}
    <div class="acc-tot" style="--r:${S.acc.length}"><span>Totaal ${when}</span><b>${known ? hv(cnt(total, 'acc-tot'), '<span class="cur">€</span>••••') : '<span class="ph">Vul je saldo in</span>'}</b></div></div>`;
}

/* Klein keuzemenu onder een knop. items: [{ label, icon, run }] */
function menu(anchor, items) {
  closeMenu();
  const r = anchor.getBoundingClientRect(), m = document.createElement('div');
  m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((x, i) => `<button role="menuitem" data-menu="${i}">${icon(x.icon, 'i s')}<span>${x.label}</span></button>`).join('');
  m.style.top = r.bottom + 6 + 'px';
  document.body.appendChild(m);
  m.style.left = Math.max(16, r.right - m.offsetWidth) + 'px';
  requestAnimationFrame(() => m.classList.add('open'));
  m.onclick = e => { const b = e.target.closest('[data-menu]'); if (!b) return; e.stopPropagation(); closeMenu(); items[+b.dataset.menu].run(); };
  setTimeout(() => m.querySelector('button')?.focus({ preventScroll: true }), 50);
}
function closeMenu() {
  const m = document.querySelector('.menu:not(.closing)'); if (!m) return false;
  m.classList.remove('open'); m.classList.add('closing'); setTimeout(() => m.remove(), 180);
  return true;
}
addEventListener('scroll', closeMenu, { passive: true });
addEventListener('resize', closeMenu);

/* ============ Transacties ============ */
function vTx() {
  if (isDesk()) return vDeskTx();
  if (V.filter === 'tr') V.filter = 'all';
  const [y, m] = V.month.split('-').map(Number), end = ymd(new Date(y, m, 0));
  const id = txView(), sp = accById(id)?.type === 'spaar';
  let list = onAcc(allTx(end).filter(x => x.date.startsWith(V.month)), id);
  const [a, b] = sums(list), sv = trNet(id, V.month + '-01', end, list);
  const hasTr = list.some(x => x.type === 'tr');
  const pk = ymd(new Date(y, m - 2, 1)).slice(0, 7), [pa, pb] = sums(onAcc(allTx(ymd(new Date(y, m - 1, 0))).filter(x => x.date.startsWith(pk)), id)), pl = MAAND[(m + 10) % 12];
  if (V.filter !== 'all') list = list.filter(x => x.type === V.filter);
  let html = '', last = '';
  list.forEach(x => { if (x.date !== last) { html += `${last ? '</div>' : ''}<div class="day">${fmtLong(x.date)}</div><div class="list">`; last = x.date; } html += row(x, { noDate: true, acc: id === 'all' ? null : id }); });
  if (last) html += '</div>';
  return `
  <section class="card">
    <div class="card-h">
      <div class="pnav">
        <button class="circle sm" data-act="m-prev" aria-label="Vorige maand">${icon('left', 'i s')}</button>
        <button class="pn-l" data-act="m-pick" aria-label="Kies een maand">${MAAND[m - 1]} ${y}</button>
        <button class="circle sm" data-act="m-next" aria-label="Volgende maand">${icon('right', 'i s')}</button>
      </div>
      <span class="lbl">${list.length} items</span>
    </div>
    <div class="big">${cnt(a - b, 't-res', { sign: true })}</div>
    <div class="hero-tr">${trend(a - b, pa - pb, pl)}</div>
    <div class="pills">
      <span class="pill">In <b>${eur(a)}</b></span>
      <span class="pill">Uit <b>${eur(b)}</b></span>
      ${hasTr ? `<span class="pill">${sp ? 'Overboekingen' : 'Naar spaar'} <b>${sv < -0.004 ? '−' : sp && sv > 0.004 ? '+' : ''}${eur(Math.abs(sv))}</b></span>` : ''}
    </div>
    <div class="actions" style="grid-template-columns:1fr"><button class="btn pri" data-act="tx-new">${icon('plus', 'i s')} Transactie toevoegen</button></div>
  </section>
  ${accSeg('full acc-seg')}
  ${seg('filter', [['all', 'Alles'], ['in', 'Inkomsten'], ['out', 'Uitgaven']], V.filter, 'filter', 'full')}
  <label class="search m">${icon('search', 'i xs')}<input id="txSearchM" type="search" placeholder="Zoek in alle maanden" aria-label="Zoeken in alle transacties" autocomplete="off"></label>
  <section class="card tight">${norm(V.q) ? txFound(norm(V.q)) : html || '<div class="empty" style="padding-top:4px">Geen transacties in deze maand.</div>'}</section>`;
}

/* ============ Vaste lasten ============ */
function recRow(r) {
  const [, ic] = catInfo(r.cat), nx = nextOcc(r);
  const st = r.paused ? 'gepauzeerd' : nx ? fmtDay(nx) : 'beëindigd', tr = r.type === 'tr', t = today(), a = amtAt(r, t), fut = (r.ch || []).find(c => c.from > t);
  return `<button class="row ${r.paused ? 'paused' : ''}" data-open="rec:${r.id}">
    <span class="av ${tr ? 'tr' : r.type === 'in' ? 'fill' : ''}">${icon(tr ? 'transfer' : ic, 'i s')}</span>
    <span class="rt"><b>${esc(r.name || (tr ? trName(r) : ''))}</b><small>${FREQ[r.freq]} · ${st}${fut ? ` · ${eur(fut.amount)} vanaf ${fmtDay(fut.from)}` : ''}</small></span>
    <span class="amt ${r.type}">${tr ? eur(a) : sgn(a, r.type)}${r.freq !== 'maand' ? `<small>${eur(monthly(r))} p/m</small>` : ''}</span></button>`;
}
function vVast() {
  if (isDesk()) return vDeskVast();
  const act = activeRec();
  const fi = act.filter(r => r.type === 'in').reduce((s, r) => s + monthly(r), 0);
  const fo = act.filter(r => r.type === 'out').reduce((s, r) => s + monthly(r), 0);
  const m = mainAcc().id, fs = act.filter(r => r.type === 'tr').reduce((s, r) => s + (r.from === m ? 1 : r.to === m ? -1 : 0) * monthly(r), 0);
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
  const rin = S.rec.filter(r => r.type === 'in').sort(byName), rout = S.rec.filter(r => r.type === 'out').sort(byName), rtr = S.rec.filter(r => r.type === 'tr');
  return `
  <section class="card">
    <div class="lbl">Vrij te besteden per maand</div>
    <div class="big">${cnt(fi - fo - fs, 'v-res', { sign: true })}</div>
    <div class="pills">
      <span class="pill">Vast in <b>${eur(fi)}</b></span>
      <span class="pill">Vast uit <b>${eur(fo)}</b></span>
      ${rtr.length ? `<span class="pill">Sparen <b>${fs < -0.004 ? '−' : ''}${eur(Math.abs(fs))}</b></span>` : ''}
    </div>
    <div class="actions" style="grid-template-columns:1fr"><button class="btn pri" data-act="rec-new">${icon('plus', 'i s')} Vaste post toevoegen</button></div>
  </section>
  <section class="card tight">
    <div class="card-h"><h3>Vaste inkomsten</h3><span class="lbl">${eur(fi)} p/m</span></div>
    ${rin.length ? `<div class="list">${rin.map(recRow).join('')}</div>` : '<div class="empty">Bijvoorbeeld studiefinanciering of zorgtoeslag.</div>'}
  </section>
  <section class="card tight">
    <div class="card-h"><h3>Abonnementen en lasten</h3><span class="lbl">${eur(fo)} p/m</span></div>
    ${rout.length ? `<div class="list">${rout.map(recRow).join('')}</div>` : '<div class="empty">Bijvoorbeeld Spotify, telefoon of zorgverzekering.</div>'}
  </section>
  ${rtr.length ? `<section class="card tight">
    <div class="card-h"><h3>Vaste overboekingen</h3><span class="lbl">${eur(Math.abs(fs))} p/m</span></div>
    <div class="list">${rtr.map(recRow).join('')}</div>
  </section>` : ''}
  <p class="note" style="text-align:center">Vaste posten komen automatisch op hun datum in je transacties.</p>`;
}

/* ============ Loon ============ */
function vLoon() {
  if (isDesk()) return vDeskLoon();
  const yrs = [...new Set(S.loon.map(jaarL))].sort();
  if (V.ly !== 'alles' && !yrs.includes(+V.ly)) V.ly = 'alles';
  const L = S.loon.filter(w => V.ly === 'alles' || jaarL(w) === +V.ly).sort((a, b) => b.wk.localeCompare(a.wk));
  let tb = 0, tn = 0, tu = 0, tl = 0, tr = 0;
  L.forEach(w => { const c = calcL(w); tb += c.b; tn += c.n; tu += w.u1 + w.u2; tl += w.lb; tr += w.rk; });
  // Meerdere regels in dezelfde week tellen samen als één week
  const perWk = new Map(); L.forEach(w => perWk.set(w.wk, (perWk.get(w.wk) || 0) + calcL(w).n));
  const weeks = perWk.size, bars = [...perWk].reverse(), max = Math.max(1, ...bars.map(([, n]) => n));
  const py = V.ly !== 'alles' && yrs.includes(+V.ly - 1) ? +V.ly - 1 : null;
  const P = py ? S.loon.filter(w => jaarL(w) === py) : [], pWeeks = new Set(P.map(w => w.wk)).size, pn = P.reduce((s, w) => s + calcL(w).n, 0);
  return `
  ${seg('ly', ['alles', ...yrs].map(y => [String(y), y === 'alles' ? 'Alles' : y]), String(V.ly), 'ly', 'full')}
  <section class="card">
    <div class="lbl">Netto loon${V.ly === 'alles' ? '' : ' ' + V.ly}</div>
    <div class="big">${cnt(tn, 'l-net')}</div>
    ${py && pWeeks && weeks ? `<div class="hero-tr">Per week ${trend(tn / weeks, pn / pWeeks, py)}</div>` : ''}
    <div class="pills">
      <span class="pill">Weken <b>${weeks}</b></span>
      <span class="pill">Gem. per week <b>${eur(weeks ? tn / weeks : 0)}</b></span>
    </div>
    <div class="actions" style="grid-template-columns:1fr"><button class="btn pri" data-act="loon-add">${icon('plus', 'i s')} Loonstrook invullen</button></div>
  </section>
  <section class="card flow">
    <div class="card-h"><h3>Details</h3><span class="lbl">netto per week</span></div>
    <div class="grid">
      <div><div class="v">${num(tu)}</div><div class="k">Gewerkte uren</div></div>
      <div><div class="v">${cnt(tb, 'l-b')}</div><div class="k">Bruto</div></div>
    </div>
    <div class="scroll"><div class="code wk">${bars.map(([wk, n]) => `<i class="p" title="Week ${wnr(wk)}: ${eur(n)}" style="height:${Math.max(n / max * 100, 6)}%"></i>`).join('')}</div></div>
    <div class="grid">
      <div><div class="v">${cnt(tl, 'l-lb')}</div><div class="k">Ingehouden</div>${tb > 0 ? `<div class="kt"><span class="tr-d bad">${pctS(tl / tb)}</span> van bruto</div>` : ''}</div>
      <div><div class="v">${cnt(tr, 'l-rk')}</div><div class="k">Reiskosten</div>${weeks ? `<div class="kt">${eur(tr / weeks)} per week</div>` : ''}</div>
    </div>
  </section>
  <section class="card tight">
    <div class="card-h"><h3>Weken</h3><span class="lbl">${weeks}</span></div>
    ${L.length ? [...new Set(L.map(jaarL))].sort((a, b) => b - a).map(yr => {
      const LW = L.filter(w => jaarL(w) === yr), net = LW.reduce((s, w) => s + calcL(w).n, 0), nw = new Set(LW.map(w => w.wk)).size;
      return `<div class="yhead"><b>${yr}</b><span>${nw} weken · ${eur(net)}</span></div><div class="list">${LW.map(w => {
        const c = calcL(w), r = w.r1 || L1;
        const det = w.ps ? `loonstrook · uitbetaald ${fmtDay(payOf(w))}` : [w.u1 ? `${num(w.u1)}u × ${num(r)}` : '', w.u2 ? `${num(w.u2)}u × 19,96` : '', w.ex ? `+ ${eur(w.ex)} extra` : ''].filter(Boolean).join(' · ') || 'geen uren';
        return `<button class="row" data-open="loon:${w.id}"><span class="av num">${wnr(w.wk)}</span>
          <span class="rt"><b>${num(w.u1 + w.u2)} uur</b><small>${det}</small></span>
          <span class="amt in">+${eur(c.n)}<small>bruto ${eur(c.b)}</small></span></button>`;
      }).join('')}</div>`;
    }).join('') : '<div class="empty">Nog geen weken.</div>'}
  </section>`;
}

/* ============ Sheets ============ */
/* cls: 'wide' = breed venster met twee kolommen op desktop (op de telefoon gewoon een la) */
function sheet(html, cls = '') {
  const el = $('#sheet');
  el.innerHTML = `<div class="scrim" data-close></div><div class="sheet ${cls}" data-lenis-prevent role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  const s = $('#sheet .sheet');
  splitCols(s);
  requestAnimationFrame(() => el.classList.add('open'));
  // De instap-animatie hoort alleen bij het openen; daarna beweegt alleen wat echt verandert
  setTimeout(() => s.classList.add('settled'), 800);
  document.body.style.overflow = 'hidden'; lenis?.stop();
}
/* Inhoud van een open venster vervangen: net als de pagina bijwerken i.p.v. opnieuw opbouwen,
   zodat gelijke delen blijven staan en alleen nieuwe delen zacht infaden */
function paintSheet(html) {
  const s = $('#sheet .sheet'); if (!s) return;
  const next = s.cloneNode(false); next.innerHTML = `<div class="grab"></div>${html}`; splitCols(next);
  s.classList.toggle('one', next.classList.contains('one'));
  patchKids(s, next);
}
/* Desktop: een breed venster verdeelt zijn inhoud over twee kolommen. Wat .sh-side heet gaat naar rechts,
   de rest blijft links in dezelfde volgorde. De elementen worden verplaatst, niet gekopieerd, dus alle
   knoppen blijven werken. Zonder rechterkolom wordt het venster gewoon smaller. */
function splitCols(s) {
  if (!s || !s.classList.contains('wide')) return;
  const g = s.querySelector('.sh-grid'), side = g ? [...g.children].filter(x => x.classList.contains('sh-side')) : [];
  s.classList.toggle('one', !isDesk() || !side.length);
  if (!isDesk() || !side.length) return;
  const L = document.createElement('div'), R = document.createElement('div');
  L.className = 'sh-col'; R.className = 'sh-col r';
  [...g.children].forEach(x => (side.includes(x) ? R : L).appendChild(x));
  g.append(L, R); g.classList.add('split');
}
function closeSheet() {
  const el = $('#sheet'); el.classList.remove('open'); document.body.style.overflow = ''; lenis?.start(); keyHandler = null;
  setTimeout(() => { if (!el.classList.contains('open')) el.innerHTML = ''; }, 330);
}
const head = (t, left = `<button class="circle sm" data-close aria-label="Sluiten">${icon('x', 'i s')}</button>`) =>
  `<div class="sheet-h">${left}<h3>${t}</h3><span class="spacer"></span></div>`;
function bad(el, msg) { if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } toast(msg); }
let keyHandler = null;

/* Titels die je eerder gebruikte, met hun laatste categorie (nieuwste eerst).
   Zo herkent de app "Spar" de volgende keer meteen als dezelfde categorie. */
const norm = t => String(t || '').trim().toLowerCase();
function knownTitles(type) {
  const seen = new Map();
  [...S.tx].sort((a, b) => b.date.localeCompare(a.date)).forEach(x => { if (x.type === type && x.desc && !seen.has(norm(x.desc))) seen.set(norm(x.desc), { title: x.desc.trim(), cat: x.cat }); });
  S.rec.forEach(x => { if (x.type === type && x.name && !seen.has(norm(x.name))) seen.set(norm(x.name), { title: x.name.trim(), cat: x.cat }); });
  return seen;
}

/* Transactie of vaste post: stap 1 bedrag (toetsenbord), stap 2 titel, categorie en details */
function txSheet({ type = 'out', tx = null, rec = null, forceRep = false, date = null, sp = null, dir = 'save', acc = null, car = false, pre = null, done = null } = {}) {
  const src = tx || rec || pre || {}, cur0 = rec ? amtAt(rec, today()) : 0, m0 = mainAcc().id;
  const st = {
    type: src.type || type, cat: src.cat || null,
    // rekening van een inkomst of uitgave
    acc: src.type && src.type !== 'tr' ? txAcc(src) : (acc && accById(acc) ? acc : m0),
    // overboeking: save = betaal → spaar, take = spaar → betaal; sp = de spaarrekening
    dir: src.type === 'tr' ? (src.to === m0 ? 'take' : 'save') : dir,
    sp: src.type === 'tr' ? (src.from === m0 ? src.to : src.from) : (sp || spaarAccs()[0]?.id || null),
    rep: !!rec || forceRep, freq: rec?.freq || 'maand',
    amt: rec ? cur0.toFixed(2).replace('.', ',') : src.amount ? (+src.amount).toFixed(2).replace('.', ',') : '',
    // vaste post: vanaf wanneer een nieuw bedrag geldt ('van' = vanaf een datum, 'alt' = altijd al), en eerdere wijzigingen
    ch: [...(rec?.ch || [])], base: rec?.amount || 0, cur: cur0, mode: 'van', from: today().slice(0, 8) + '01',
    // auto: onderdeel (interieur, onderhoud…); car = hoort bij het tabblad Auto
    part: src.part || null, car: car || !!src.part,
    desc: src.desc || src.name || '', date: tx?.date || rec?.start || date || today(), end: rec?.end || '',
    // Desktop: meteen het hele formulier (bedrag typ je gewoon in), telefoon: eerst het toetsenblok
    step: tx || rec || pre?.amount || isDesk() ? 'det' : 'amt', catSet: !!src.cat
  };
  const desk = isDesk();
  const val = () => parseAmt(st.amt || '0') || 0;
  const amtHTML = () => {
    if (!st.amt) return `<span class="cur">€</span>0<span class="dec">,00</span>`;
    const [w, d] = st.amt.split(',');
    const wf = (+w || 0).toLocaleString('nl-NL');
    return `<span class="cur">€</span>${wf}${d !== undefined ? `<span class="dec">,${d}</span>` : ''}`;
  };
  const press = k => {
    if (k === 'del') st.amt = st.amt.slice(0, -1);
    else if (k === ',') { if (!st.amt.includes(',')) st.amt = (st.amt || '0') + ','; }
    else { const [w, d] = st.amt.split(','); if (d !== undefined ? d.length >= 2 : (w || '').length >= 7) return; st.amt = st.amt === '0' ? k : st.amt + k; }
    const ab = $('#amtBig'); ab.innerHTML = amtHTML(); ab.classList.remove('bump'); void ab.offsetWidth; ab.classList.add('bump'); $('#amtNext').disabled = !(val() > 0);
  };
  const TT = [['out', 'Uitgave'], ['in', 'Inkomst'], ...(spaarAccs().length || st.type === 'tr' ? [['tr', 'Overboeken']] : [])];
  const ti = () => Math.max(0, TT.findIndex(([k]) => k === st.type));
  // Opnieuw opgebouwd bij elke wissel; de lime schuif glijdt van het vorige naar het nieuwe type
  let tabWas = st.type;
  const typeTabs = () => { const i = ti(), f = TT.findIndex(([k]) => k === tabWas), moved = f > -1 && f !== i; tabWas = st.type;
    return `<div class="seg ${moved ? 'moved' : ''}" id="tType" role="tablist" style="--n:${TT.length};--i:${i};--from:${moved ? f : i}"><i class="seg-thumb" aria-hidden="true"></i>${TT.map(([k, l]) => `<button class="${st.type === k ? 'on' : ''}" data-t="${k}" data-l="${l}">${l}</button>`).join('')}</div>`; };
  const carOn = () => S.set.auto && st.type !== 'tr' && (st.type === 'out' ? st.cat === 'auto' : st.car);
  const changed = () => !!rec && st.rep && val() > 0 && Math.abs(val() - st.cur) > 0.004;
  const whenSub = () => st.mode === 'alt' ? `Alle eerdere keren worden ook ${eur(val())}.` : `Was ${eur(st.cur)}. Eerdere keren blijven zoals ze waren.`;
  const whenBox = () => !rec || !st.rep ? '' : `<div id="fWhen" ${changed() ? '' : 'hidden'}><div class="sec-t" style="margin-top:0">Nieuw bedrag geldt</div>
      <div class="seg full" id="fMode" style="--n:2;--i:${st.mode === 'van' ? 0 : 1}"><i class="seg-thumb" aria-hidden="true"></i><button type="button" class="${st.mode === 'van' ? 'on' : ''}" data-m="van" data-l="Vanaf een datum">Vanaf een datum</button><button type="button" class="${st.mode === 'alt' ? 'on' : ''}" data-m="alt" data-l="Altijd al">Altijd al</button></div>
      <div class="fields" id="fFromBox" ${st.mode === 'van' ? '' : 'hidden'}>${dateField('fFrom', 'Vanaf')}</div><p class="note" id="fWhenSub" style="margin-bottom:18px">${whenSub()}</p></div>
    ${st.ch.length ? `<div class="sec-t" style="margin-top:0">Bedragen</div><div class="fields ch-l"><div class="field"><span>Vanaf begin</span><b>${eur(st.base)}</b></div>${st.ch.map((c, i) => `<div class="field"><span>${dayY(c.from)}</span><b>${eur(c.amount)}</b><button type="button" class="circle sm" data-chdel="${i}" aria-label="Wijziging van ${dayY(c.from)} verwijderen">${icon('x', 'i s')}</button></div>`).join('')}</div>` : ''}`;
  const spAcc = () => accById(st.sp), main = mainAcc();
  const path = () => st.dir === 'save' ? `${esc(main.name)} → ${esc(spAcc()?.name || '?')}` : `${esc(spAcc()?.name || '?')} → ${esc(main.name)}`;

  const stepAmt = () => {
    paintSheet(`<div class="sheet-h"><button class="circle sm" data-close aria-label="Sluiten">${icon('x', 'i s')}</button><h3 style="display:flex;justify-content:center">${typeTabs()}</h3><span class="spacer"></span></div>
      <div class="amount"><div class="big" id="amtBig">${amtHTML()}</div></div>
      <div class="amount-sub" id="amtSub">${st.type === 'tr' ? path() : st.rep ? 'Vast bedrag · ' + FREQ[st.freq].toLowerCase() : fmtLong(st.date)}</div>
      <div class="keys" id="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button data-k="${k}" aria-label="${k === 'del' ? 'Wissen' : k}">${k === 'del' ? icon('back') : k}</button>`).join('')}</div>
      <button class="btn pri full" id="amtNext" ${val() > 0 ? '' : 'disabled'}>Verder</button>`);
    $('#keys').onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
    $('#tType').onclick = e => { const b = e.target.closest('[data-t]'); if (!b || b.dataset.t === st.type) return; st.type = tabWas = b.dataset.t; if (!hasCat(st.type, st.cat)) st.cat = null; document.querySelectorAll('#tType button').forEach(x => x.classList.toggle('on', x === b)); $('#tType').style.setProperty('--i', ti());
      $('#amtSub').innerHTML = st.type === 'tr' ? path() : st.rep ? 'Vast bedrag · ' + FREQ[st.freq].toLowerCase() : fmtLong(st.date); };
    $('#amtNext').onclick = () => { if (val() > 0) { st.step = 'det'; stepDet(); } };
    keyHandler = e => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === ',' || e.key === '.') press(',');
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter' && val() > 0) { st.step = 'det'; stepDet(); }
    };
  };

  const stepDet = () => {
    keyHandler = null;
    const editing = tx || rec;
    const left = editing || desk ? `<button class="circle sm" data-close aria-label="Sluiten">${icon('x', 'i s')}</button>`
      : `<button class="circle sm" id="toAmt" aria-label="Terug naar bedrag">${icon('left', 'i s')}</button>`;
    const isTr = st.type === 'tr', sps = spaarAccs(), sign = isTr ? '' : st.type === 'in' ? '<span class="sign">+</span>' : '<span class="sign">−</span>';
    paintSheet(`${head(editing ? 'Bewerken' : isTr ? 'Overboeking' : st.type === 'in' ? 'Inkomst' : 'Uitgave', left)}
      <div class="sh-grid">
      ${desk ? `<div class="sh-amt">${typeTabs().replace('class="seg ', 'class="seg center ')}
          <label class="amt-in"><span class="big md">${sign}<span class="cur">€</span></span><input id="fAmt" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="Bedrag"></label>
          <div class="amount-sub">${isTr ? path() : 'typ het bedrag'}</div></div>`
      : `<div><button class="amount" id="amtEdit" style="display:block;width:100%" aria-label="Bedrag wijzigen"><div class="big md">${sign}${amtHTML()}</div></button>
      <div class="amount-sub" style="margin-bottom:20px">${isTr ? path() : 'tik om het bedrag te wijzigen'}</div></div>
      ${editing ? `<div style="display:flex;justify-content:center;margin-bottom:20px">${typeTabs().replace('class="seg ', 'class="seg center ')}</div>` : ''}`}
      ${whenBox() ? `<div>${whenBox()}</div>` : ''}
      ${isTr ? `<div class="sh-side"><div class="sec-t" style="margin-top:0">Richting</div>
        <div class="seg full" id="fDir" style="--n:2;--i:${st.dir === 'save' ? 0 : 1}"><i class="seg-thumb" aria-hidden="true"></i><button type="button" class="${st.dir === 'save' ? 'on' : ''}" data-d="save" data-l="Naar spaar">Naar spaar</button><button type="button" class="${st.dir === 'take' ? 'on' : ''}" data-d="take" data-l="Van spaar">Van spaar</button></div>
        ${sps.length > 1 ? `<div class="chips" id="fSp" style="margin-bottom:16px">${sps.map(a => `<button class="chip ${st.sp === a.id ? 'on' : ''}" data-s="${a.id}">${icon('piggy')}${esc(a.name)}</button>`).join('')}</div>` : ''}
        ${sps.length ? '' : '<p class="note">Voeg eerst een spaarrekening toe om te kunnen overboeken.</p>'}
        <p class="note sh-desk">Overboeken kan alleen tussen je betaalrekening en een spaarrekening. Het telt niet mee als inkomst of uitgave.</p></div>` : ''}
      <div class="fields">
        <label class="field"><span>Titel</span><input id="fDesc" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Optioneel" maxlength="40"></label>
      </div>
      ${isTr || S.acc.length < 2 ? '' : `<div class="sh-side"><div class="sec-t">Rekening</div>
      <div class="chips" id="fAcc">${S.acc.map(a => `<button class="chip ${st.acc === a.id ? 'on' : ''}" data-a="${a.id}">${icon(accIcon(a))}${esc(a.name)}</button>`).join('')}</div></div>`}
      ${isTr ? '' : `<div class="sh-side"><div class="sec-t">Categorie</div>
      <div class="chips" id="fCats">${catsOf(st.type).map(c => `<button class="chip ${st.cat === c.id ? 'on' : ''}" data-c="${c.id}">${icon(c.icon)}${esc(c.name)}</button>`).join('')}</div></div>`}
      ${S.set.auto && !isTr ? `<div class="sh-side" id="fPartBox" ${carOn() ? '' : 'hidden'}><div class="sec-t">Interieur of exterieur</div>
      <div class="chips" id="fPart">${partOpts(COST_PARTS).map(([k, n, ic]) => `<button class="chip ${st.part === k ? 'on' : ''}" data-p="${k}">${icon(ic)}${n}</button>`).join('')}</div></div>` : ''}
      <div class="sec-t">Details</div>
      <div class="fields">
        ${dateField('fDate', st.rep ? 'Eerste keer' : 'Datum')}
        <label class="field"><span>Herhalen</span><input type="checkbox" class="sw" id="fRep" ${st.rep ? 'checked' : ''}></label>
        ${st.rep ? `<div class="field freq"><span>Hoe vaak</span><div class="seg" id="fFreqSeg" style="--n:3;--i:${Object.keys(FREQ).indexOf(st.freq)}"><i class="seg-thumb" aria-hidden="true"></i>${Object.keys(FREQ).map(k => `<button type="button" class="${st.freq === k ? 'on' : ''}" data-f="${k}">${{ week: 'Week', maand: 'Maand', jaar: 'Jaar' }[k]}</button>`).join('')}</div><input type="hidden" id="fFreq" value="${st.freq}"></div>
        ${dateField('fEnd', 'Stopt op', { optional: true })}` : ''}
      </div>
      </div>
      <div class="row-actions">
        ${rec ? `<button class="btn sec icon" id="fPause" aria-label="${rec.paused ? 'Hervatten' : 'Pauzeren'}">${icon(rec.paused ? 'play' : 'pause', 'i s')}</button>` : ''}
        ${editing ? `<button class="btn danger icon" id="fDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}
        <button class="btn pri" id="fSave">Opslaan</button>
      </div>
      ${rec ? '<p class="note">Is het bedrag veranderd? Pas het hierboven aan, dan kies je vanaf wanneer het geldt.</p>' : ''}`);
    $('#fDesc').value = st.desc; $('#fDate').value = st.date; if ($('#fEnd')) $('#fEnd').value = st.end; if ($('#fFrom')) $('#fFrom').value = st.from; refreshDates();
    const upWhen = () => { if ($('#fWhen')) { $('#fWhen').hidden = !changed(); $('#fWhenSub').textContent = whenSub(); } };
    const keep = () => { st.desc = $('#fDesc').value; st.date = $('#fDate').value || st.date; if ($('#fEnd')) st.end = $('#fEnd').value; if ($('#fFreq')) st.freq = $('#fFreq').value; if ($('#fAmt')) st.amt = $('#fAmt').value.trim(); if ($('#fFrom')?.value) st.from = $('#fFrom').value; };
    if ($('#toAmt')) $('#toAmt').onclick = () => { keep(); st.step = 'amt'; stepAmt(); };
    if ($('#amtEdit')) $('#amtEdit').onclick = () => { keep(); st.step = 'amt'; stepAmt(); };
    const fa = $('#fAmt');
    if (fa) {
      // Alleen cijfers en één komma; punt wordt komma. Enter in het bedrag = opslaan.
      fa.value = st.amt;
      const fit = () => { fa.style.width = Math.max(4, fa.value.length + .5) + 'ch'; };
      fit();
      fa.oninput = () => { const v = fa.value.replace(/\./g, ',').replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, ''); const [w, d] = v.split(','); fa.value = d !== undefined ? `${w.slice(0, 7)},${d.slice(0, 2)}` : w.slice(0, 7); st.amt = fa.value; fit(); upWhen(); };
      if (!editing) setTimeout(() => fa.focus(), 60);
    }
    if (fa) fa.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#fSave').click(); } };
    if ($('#tType')) $('#tType').onclick = e => { const b = e.target.closest('[data-t]'); if (!b || b.dataset.t === st.type) return; keep(); st.type = b.dataset.t; if (!hasCat(st.type, st.cat)) { st.cat = null; st.catSet = false; } stepDet(); };
    $('#fRep').onchange = e => { keep(); st.rep = e.target.checked; stepDet(); };
    if ($('#fFreqSeg')) $('#fFreqSeg').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; $('#fFreq').value = st.freq = b.dataset.f;
      document.querySelectorAll('#fFreqSeg button').forEach(x => x.classList.toggle('on', x === b)); $('#fFreqSeg').style.setProperty('--i', Object.keys(FREQ).indexOf(st.freq)); };
    if ($('#fMode')) $('#fMode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; $('#fFromBox').hidden = st.mode !== 'van'; upWhen();
      document.querySelectorAll('#fMode button').forEach(x => x.classList.toggle('on', x === b)); $('#fMode').style.setProperty('--i', st.mode === 'van' ? 0 : 1); };
    // Een eerdere wijziging weghalen: het bedrag van nu volgt mee, tenzij je zelf al iets anders had ingevuld
    document.querySelectorAll('#sheet [data-chdel]').forEach(b => b.onclick = () => { keep(); const same = !changed(); st.ch.splice(+b.dataset.chdel, 1);
      st.cur = amtAt({ amount: st.base, ch: st.ch }, today()); if (same) st.amt = st.cur.toFixed(2).replace('.', ','); stepDet(); });
    if ($('#fPart')) $('#fPart').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; st.part = st.part === b.dataset.p ? null : b.dataset.p; document.querySelectorAll('#fPart .chip').forEach(x => x.classList.toggle('on', x.dataset.p === st.part)); };
    const markCat = () => { document.querySelectorAll('#fCats .chip').forEach(x => x.classList.toggle('on', x.dataset.c === st.cat)); if ($('#fPartBox')) $('#fPartBox').hidden = !carOn(); };
    if ($('#fCats')) $('#fCats').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; st.cat = b.dataset.c; st.catSet = true; markCat(); };
    if ($('#fAcc')) $('#fAcc').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; st.acc = b.dataset.a; document.querySelectorAll('#fAcc .chip').forEach(x => x.classList.toggle('on', x === b)); };
    if ($('#fDir')) $('#fDir').onclick = e => { const b = e.target.closest('[data-d]'); if (!b || b.dataset.d === st.dir) return; keep(); st.dir = b.dataset.d; stepDet(); };
    if ($('#fSp')) $('#fSp').onclick = e => { const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === st.sp) return; keep(); st.sp = b.dataset.s; stepDet(); };
    // Bekende titel? Dan dezelfde categorie als de vorige keer (tenzij je zelf al een categorie koos)
    $('#fDesc').oninput = () => { if (st.catSet || isTr) return; const k = knownTitles(st.type).get(norm($('#fDesc').value)); st.cat = k && hasCat(st.type, k.cat) ? k.cat : null; markCat(); };
    $('#fSave').onclick = () => {
      keep();
      const amt = val(); if (!(amt > 0)) { fa?.focus(); return bad(fa?.closest('.amt-in') || $('#amtEdit'), 'Vul een bedrag in'); }
      const desc = st.desc.trim();
      let cat = st.cat || REST[st.type], extra = {};
      if (isTr) {
        // Alleen tussen de betaalrekening en een spaarrekening
        if (!spAcc()) return toast('Voeg eerst een spaarrekening toe');
        cat = 'overboeking';
        extra = st.dir === 'save' ? { from: main.id, to: st.sp } : { from: st.sp, to: main.id };
      } else if (!desc) return bad($('#fDesc'), 'Geef het een titel');
      // Alleen een rekening opslaan als het niet de betaalrekening is
      else if (st.acc !== main.id && accById(st.acc)) extra = { acc: st.acc };
      // Onderdeel bewaren (ook als het tabblad Auto nu uitstaat); een inkomst voor de auto heeft er altijd een
      if (!isTr && (st.type === 'out' ? st.cat === 'auto' && st.part : st.car)) extra.part = st.part || 'ov';
      // Nieuw bedrag van een vaste post: vanaf een datum, of altijd al
      let base = rec ? st.base : amt, ch = st.ch;
      if (changed()) {
        const t = today(), van = st.mode === 'van' && st.from > st.date;
        if (van) ch = [...ch.filter(c => c.from < st.from || (c.from > st.from && c.from > t)), { from: st.from, amount: amt }].sort((a, b) => a.from.localeCompare(b.from));
        else { base = amt; ch = st.mode === 'van' ? ch.filter(c => c.from > t) : []; }
      }
      if (tx) S.tx = S.tx.filter(x => x.id !== tx.id);
      if (rec) S.rec = S.rec.filter(x => x.id !== rec.id);
      if (st.rep) S.rec.push({ id: rec?.id || uid(), type: st.type, amount: base, ...(ch.length ? { ch } : {}), cat, name: isTr ? desc : desc || catInfo(cat)[0], start: st.date, freq: st.freq, end: st.end || '', paused: rec?.paused || false, ...extra });
      else S.tx.push({ id: tx?.id || uid(), type: st.type, amount: amt, cat, desc, date: st.date, ...extra });
      done?.();
      save(); closeSheet(); render(); toast('Opgeslagen');
    };
    if ($('#fDel')) $('#fDel').onclick = async () => {
      if (!await ask(rec ? { title: 'Vaste post verwijderen?', text: `"${esc(rec.name || trName(rec))}" en alle keren ervan verdwijnen uit je transacties.`, ok: 'Verwijderen', danger: true }
        : { title: 'Transactie verwijderen?', text: 'Dit kun je niet ongedaan maken.', ok: 'Verwijderen', danger: true })) return;
      if (tx) S.tx = S.tx.filter(x => x.id !== tx.id);
      if (rec) S.rec = S.rec.filter(x => x.id !== rec.id);
      save(); closeSheet(); render(); toast('Verwijderd');
    };
    if ($('#fPause')) $('#fPause').onclick = () => { const r = S.rec.find(x => x.id === rec.id); if (!r) return; r.paused = !r.paused; save(); closeSheet(); render(); toast(r.paused ? 'Gepauzeerd' : 'Weer actief'); };
  };

  sheet('', desk ? 'wide' : '');
  st.step === 'amt' ? stepAmt() : stepDet();
}

/* Historie van één categorie: per maand (laatste 12) of per jaar */
function catSheet(cat) {
  V.cat = cat; V.cp = V.cp || 'maand';
  const fresh = !($('#sheet').classList.contains('open') && $('#sheet [data-act="catp"]'));
  if (fresh) { SEG.delete('catp'); PREV.delete('c-cur'); }
  const [name] = catInfo(cat), t = today(), perJaar = V.cp === 'jaar';
  const list = allTx(t).filter(x => x.cat === cat), type = list[0]?.type || catById(cat)?.type || 'out';
  const sum = l => l.reduce((s, x) => s + x.amount, 0);
  const key = x => perJaar ? x.date.slice(0, 4) : x.date.slice(0, 7);
  const nowK = perJaar ? t.slice(0, 4) : t.slice(0, 7);
  // staven: 12 maanden, of elk jaar vanaf het eerste jaar met gegevens
  const bars = [];
  if (perJaar) { const first = list.length ? +list[list.length - 1].date.slice(0, 4) : +nowK; for (let yy = first; yy <= +nowK; yy++) bars.push({ k: String(yy), l: String(yy) }); }
  else for (let i = 11; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); bars.push({ k: ymd(d).slice(0, 7), l: MAAND[d.getMonth()][0].toUpperCase() }); }
  bars.forEach(x => x.v = sum(list.filter(y => key(y) === x.k)));
  const max = Math.max(1, ...bars.map(x => x.v)), cur = sum(list.filter(x => key(x) === nowK));
  const filled = bars.filter(x => x.v > 0), avg = filled.length ? filled.reduce((t, x) => t + x.v, 0) / filled.length : 0;
  const groups = {}; list.forEach(x => (groups[key(x)] = groups[key(x)] || []).push(x));
  const label = k => perJaar ? k : new Date(+k.slice(0, 4), +k.slice(5) - 1, 1).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
  const html = `${head(esc(name))}
    <div class="sh-grid">
    ${seg('catp', [['maand', 'Per maand'], ['jaar', 'Per jaar']], V.cp, 'catp', 'full')}
    <section class="card">
      <div class="lbl">${type === 'in' ? 'Ontvangen' : 'Uitgegeven'} ${perJaar ? 'dit jaar' : 'deze maand'}</div>
      <div class="big">${cnt(cur, 'c-cur')}</div>
      <div class="pills"><span class="pill">Gem. per ${perJaar ? 'jaar' : 'maand'} <b>${eur(avg)}</b></span><span class="pill">Totaal <b>${eur(sum(list))}</b></span></div>
    </section>
    <section class="card">
      <div class="card-h"><h3>${perJaar ? 'Per jaar' : 'Laatste 12 maanden'}</h3></div>
      <div class="cols" style="height:100px">${bars.map(x => `<button tabindex="-1" aria-label="${x.k}: ${eur(x.v)}"><span class="pair"><i style="width:${perJaar ? 14 : 8}px;height:${x.v / max * 100}%"></i></span><span>${x.l}</span></button>`).join('')}</div>
    </section>
    <section class="card tight sh-side sh-list">${Object.keys(groups).map(k => `<div class="mhead"><span>${label(k)}</span><span>${eur(sum(groups[k]))}</span></div><div class="list">${groups[k].map(row).join('')}</div>`).join('') || '<div class="empty" style="padding-top:4px">Nog niets in deze categorie.</div>'}</section>
    </div>`;
  fresh ? sheet(html, 'wide') : paintSheet(html);
  setTimeout(() => animateCounts($('#sheet')), 120);
}

/* Eén rekening: saldo nu, wat er per maand bij kwam (laatste 12) en alle bewegingen */
function accSheet(id) {
  const a = accById(id); if (!a) return;
  PREV.delete('a-bal');
  const t = today(), all = txForBal(t), bal = balAt(a, t, all);
  const mine = all.filter(x => x.date <= t && Math.abs(flow(x, a.id)) > 0.004);
  const bars = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const k = ymd(d).slice(0, 7), endM = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    bars.push({ k, l: MAAND[d.getMonth()][0].toUpperCase(), v: deltaIn(a, k + '-01', endM < t ? endM : t, mine) });
  }
  const max = Math.max(1, ...bars.map(x => Math.abs(x.v))), cur = bars[11].v;
  const filled = bars.filter(x => Math.abs(x.v) > 0.004), avg = filled.length ? filled.reduce((s, x) => s + x.v, 0) / filled.length : 0;
  const groups = {}; mine.forEach(x => (groups[x.date.slice(0, 7)] = groups[x.date.slice(0, 7)] || []).push(x));
  const label = k => new Date(+k.slice(0, 4), +k.slice(5) - 1, 1).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
  const signed = v => `${v < -0.004 ? '−' : '+'}${eur(Math.abs(v))}`;
  sheet(`${head(esc(a.name))}
    <div class="sh-grid">
    <section class="card">
      <div class="lbl">Saldo nu</div>
      <div class="big">${bal == null ? '<span class="ph">—</span>' : cnt(bal, 'a-bal')}</div>
      <div class="pills"><span class="pill">Deze maand <b>${signed(cur)}</b></span><span class="pill">Gem. per maand <b>${signed(avg)}</b></span></div>
      ${bal == null ? `<p class="note">Vul je saldo in om te zien hoeveel er op deze rekening staat. Wat er per maand bij komt, zie je ook zonder.</p>` : ''}
      <div class="actions acc-acts">
        <button class="btn sec" data-act="tx-new" data-acc="${a.id}">${icon('plus', 'i s')} Transactie</button>
        <button class="btn sec" data-act="tr-new" data-sp="${a.type === 'spaar' ? a.id : ''}" ${spaarAccs().length ? '' : 'disabled'}>${icon('transfer', 'i s')} Overboeken</button>
        <button class="btn sec" data-act="acc-edit" data-v="${a.id}">${bal == null ? 'Saldo invullen' : 'Bewerken'}</button>
      </div>
    </section>
    <section class="card">
      <div class="card-h"><h3>Erbij per maand</h3><span class="lbl">laatste 12 maanden</span></div>
      <div class="cols acc-cols" style="height:100px">${bars.map(x => `<button tabindex="-1" aria-label="${x.k}: ${signed(x.v)}"><span class="pair"><i class="${x.v < -0.004 ? 'o' : ''}" style="width:8px;height:${Math.abs(x.v) / max * 100}%"></i></span><span>${x.l}</span></button>`).join('')}</div>
      <div class="legend acc-leg"><span>Erbij</span><span class="o">Eraf</span></div>
    </section>
    <section class="card tight sh-side sh-list">${Object.keys(groups).map(k => `<div class="mhead"><span>${label(k)}</span><span>${signed(groups[k].reduce((s, x) => s + flow(x, a.id), 0))}</span></div><div class="list">${groups[k].map(x => row(x, { acc: a.id })).join('')}</div>`).join('')
      || '<div class="empty" style="padding-top:4px">Nog geen transacties op deze rekening.</div>'}</section>
    ${a.type === 'spaar' ? '<p class="note" style="text-align:center">Een spaarrekening verandert door overboekingen en door transacties die je op deze rekening zet, zoals rente.</p>' : '<p class="note" style="text-align:center">Inkomsten, uitgaven en loon lopen standaard via deze rekening.</p>'}
    </div>`, 'wide');
  setTimeout(() => animateCounts($('#sheet')), 120);
}

/* Rekening toevoegen of bewerken. Er is altijd precies één betaalrekening; spaarrekeningen kun je toevoegen. */
function accEditSheet(a = null) {
  const type = a?.type || 'spaar';
  sheet(`${head(a ? 'Rekening bewerken' : 'Rekening toevoegen')}
    ${a ? '' : `<div class="sec-t" style="margin-top:0">Soort</div>
      <div class="chips">${Object.entries(ACC).map(([k, [n, ic]]) => `<button class="chip ${type === k ? 'on' : ''}" ${k === 'betaal' ? 'disabled' : ''}>${icon(ic)}${n}</button>`).join('')}</div>
      <p class="note">Je hebt al een betaalrekening. Daar lopen inkomsten en uitgaven standaard via; bij een transactie kun je ook een spaarrekening kiezen.</p>`}
    <div class="fields">
      <label class="field"><span>Naam</span><input id="aName" maxlength="30" autocomplete="off" placeholder="${ACC[type][0]}"></label>
      <label class="field"><span>Saldo</span><input id="aBal" inputmode="decimal" autocomplete="off" placeholder="€ 0,00"></label>
      ${dateField('aDate', 'Op datum')}
    </div>
    <p class="note">Vul het saldo in zoals het in je bank-app staat aan het eind van deze dag. Alles daarna rekent Centje zelf bij.</p>
    <div class="row-actions">
      ${a?.type === 'spaar' && spaarAccs().length > 1 ? `<button class="btn danger icon" id="aDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}
      <button class="btn pri" id="aSave">Opslaan</button>
    </div>`);
  $('#aName').value = a?.name || ''; $('#aBal').value = a?.bal != null ? num(a.bal).replace(/\./g, '') : '';
  $('#aDate').value = a?.balDate || today(); refreshDates();
  $('#aSave').onclick = () => {
    const raw = $('#aBal').value.trim(), bal = raw === '' ? null : Math.round(parseAmt(raw) * 100) / 100;
    if (raw !== '' && !isFinite(bal)) return bad($('#aBal'), 'Dit bedrag klopt niet');
    const o = { id: a?.id || uid(), type, name: $('#aName').value.trim() || ACC[type][0], bal, balDate: $('#aDate').value || today() };
    if (a) Object.assign(accById(a.id), o); else S.acc.push(o);
    save(); closeSheet(); render(); toast('Opgeslagen');
  };
  if ($('#aDel')) $('#aDel').onclick = async () => {
    const uses = x => x.type === 'tr' ? (x.from === a.id || x.to === a.id) : x.acc === a.id, n = S.tx.filter(uses).length + S.rec.filter(uses).length;
    if (!await ask({ title: 'Rekening verwijderen?', text: `"${esc(a.name)}" wordt verwijderd${n ? `, samen met ${n} ${n === 1 ? 'transactie' : 'transacties'} op deze rekening` : ''}. Dit kun je niet ongedaan maken.`, ok: 'Verwijderen', danger: true })) return;
    S.tx = S.tx.filter(x => !uses(x)); S.rec = S.rec.filter(x => !uses(x)); S.acc = S.acc.filter(x => x.id !== a.id);
    save(); closeSheet(); render(); toast('Verwijderd');
  };
}

/* Categorie toevoegen of aanpassen */
function catEditSheet(c = null) {
  const st = { type: c?.type || V.ct, icon: c?.icon || 'star' };
  sheet(`${head(c ? 'Categorie bewerken' : 'Categorie toevoegen')}
    <div class="fields"><label class="field"><span>Naam</span><input id="cName" maxlength="24" autocomplete="off" placeholder="Bijv. ${st.type === 'in' ? 'Bijbaan' : 'Vakantie'}"></label></div>
    <div class="sec-t">Icoon</div>
    <div class="icon-pick" id="cIcons">${Object.entries(CAT_ICONS).map(([k, l]) => `<button type="button" class="chip ${st.icon === k ? 'on' : ''}" data-i="${k}" aria-label="${l}" aria-pressed="${st.icon === k}">${icon(k)}</button>`).join('')}</div>
    ${c && c.id === REST[c.type] ? '<p class="note">Hier komt alles zonder categorie in. Je kunt deze aanpassen, maar niet verwijderen.</p>' : ''}
    <div class="row-actions">
      ${c && c.id !== REST[c.type] ? `<button class="btn danger icon" id="cDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}
      <button class="btn pri" id="cSave">Opslaan</button>
    </div>`);
  const inp = $('#cName'); inp.value = c?.name || '';
  if (!c) setTimeout(() => inp.focus(), 60);
  $('#cIcons').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; st.icon = b.dataset.i;
    document.querySelectorAll('#cIcons .chip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#cSave').click(); } };
  $('#cSave').onclick = () => {
    const name = inp.value.trim(); if (!name) return bad(inp, 'Geef de categorie een naam');
    const same = S.cats.filter(x => x.type === st.type && x.id !== c?.id && norm(x.name) === norm(name));
    if (same.some(x => !x.del)) return bad(inp, 'Deze categorie bestaat al');
    // Een eerder verwijderde categorie met dezelfde naam komt terug, met haar oude transacties
    const id = c?.id || same[0]?.id || uid(), o = { id, type: st.type, name, icon: st.icon };
    S.cats = normCats(S.cats.some(x => x.id === id) ? S.cats.map(x => x.id === id ? o : x) : [...S.cats, o]);
    save(); closeSheet(); render(); toast('Opgeslagen');
  };
  if ($('#cDel')) $('#cDel').onclick = async () => {
    const n = S.tx.filter(x => x.cat === c.id).length + S.rec.filter(x => x.cat === c.id).length + (c.id === 'salaris' ? S.loon.length : 0);
    if (!await ask({ title: 'Categorie verwijderen?', text: `Je kunt "${esc(c.name)}" daarna niet meer kiezen.${n ? ' Wat er al in staat, blijft bewaard onder deze naam.' : ''}`, ok: 'Verwijderen', danger: true })) return;
    S.cats = normCats(S.cats.map(x => x.id === c.id ? { ...x, del: true } : x));
    save(); closeSheet(); render(); toast('Verwijderd');
  };
}

/* Loonweek */
function loonSheet(w = null) {
  sheet(`${head(w ? 'Week ' + wnr(w.wk) : 'Uren toevoegen')}
    <div class="sh-grid loon">
    <div class="fields">
      ${dateField('lWk', 'Week', { week: true })}
      <label class="field"><span>Uren € 16,59</span><input id="lU1" inputmode="decimal" placeholder="0"></label>
      <label class="field"><span>Uren € 19,96</span><input id="lU2" inputmode="decimal" placeholder="0"></label>
      <label class="field"><span>Reiskosten</span><input id="lRk" inputmode="decimal" placeholder="€ 0,00"></label>
      <label class="field"><span>Loonheffing</span><input id="lLb" inputmode="decimal" placeholder="€ 0,00"></label>
      <label class="field"><span>Extra bruto</span><input id="lEx" inputmode="decimal" placeholder="vakantiegeld e.d."></label>
    </div>
    <div class="sh-side">
    <div class="preview"><span>Bruto <b id="lPB"></b></span><span>Netto <b id="lPN"></b></span></div>
    ${w && w.r1 ? `<p class="note">Deze week is gerekend met een uurloon van € ${num(w.r1)}.</p>` : ''}
    <p class="note sh-desk">Je kunt meerdere keren uren in dezelfde week invullen; ze tellen samen op. Het netto loon komt automatisch als inkomst in je transacties, op de dinsdag twee weken na de loonweek.</p>
    </div>
    </div>
    <div class="row-actions">
      ${w ? `<button class="btn danger icon" id="lDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}
      <button class="btn pri" id="lSave">Opslaan</button>
    </div>
    ${w ? '' : '<button class="btn sec" id="lStrook" style="width:100%;margin-top:8px">Liever een hele loonstrook invullen</button>'}
    <p class="note sh-phone">Je kunt meerdere keren uren in dezelfde week invullen; ze tellen samen op. Het netto loon komt automatisch als inkomst in je transacties, op de dinsdag twee weken na de loonweek.</p>`, 'wide');
  const f = { u1: '#lU1', u2: '#lU2', rk: '#lRk', lb: '#lLb', ex: '#lEx' };
  $('#lWk').value = w?.wk || thisWeek(); refreshDates();
  Object.entries(f).forEach(([k, s]) => { $(s).value = w && w[k] ? num(w[k]).replace(/\./g, '') : ''; });
  const read = () => { const o = {}; Object.entries(f).forEach(([k, s]) => o[k] = parseAmt($(s).value) || 0); return o; };
  const pv = () => { const o = read(); if (w?.r1 && $('#lWk').value === w.wk) o.r1 = w.r1; const c = calcL(o); $('#lPB').textContent = eur(c.b); $('#lPN').textContent = eur(c.n); };
  Object.values(f).forEach(s => $(s).addEventListener('input', pv)); pv();
  $('#lSave').onclick = () => {
    const wk = $('#lWk').value; if (!wk) return bad($('#lWk'), 'Kies een week');
    const o = { id: w?.id || uid(), wk, ...read() };
    if (w && w.wk === wk) { if (w.r1) o.r1 = w.r1; if (w.j) o.j = w.j; }
    S.loon = S.loon.filter(x => x.id !== o.id); S.loon.push(o);
    save(); closeSheet(); render(); toast('Opgeslagen');
  };
  if ($('#lStrook')) $('#lStrook').onclick = () => strookSheet();
  if ($('#lDel')) $('#lDel').onclick = async () => { if (!await ask({ title: 'Uren verwijderen?', text: 'Deze uren in week ' + wnr(w.wk) + ' worden verwijderd.', ok: 'Verwijderen', danger: true })) return; S.loon = S.loon.filter(x => x.id !== w.id); save(); closeSheet(); render(); toast('Verwijderd'); };
}

/* Loonstrook: een hele periode in één keer. Je vult alleen de totalen in die op de strook staan
   (bruto, ingehouden loonheffing, kilometervergoeding) en de uren per week. De app verdeelt de
   bedragen over de weken (naar uren) en zet het netto als één inkomst op de uitbetaaldatum. */
const r2 = n => Math.round(n * 100) / 100;
function weeksBetween(a, z) {
  if (a > z) [a, z] = [z, a];
  const out = [], d = isoMonday(a);
  for (let i = 0; i < 12; i++) { const wk = weekOf(ymd(d)); out.push(wk); if (wk === z) break; d.setDate(d.getDate() + 7); }
  return out;
}
/* Een bedrag verdelen volgens gewichten, op de cent; wat overblijft door afronden gaat naar de laatste */
function spread(tot, ws) {
  const s = ws.reduce((a, b) => a + b, 0), parts = ws.map(x => s > 0 ? r2(tot * x / s) : 0);
  const li = ws.map(x => x > 0).lastIndexOf(true);
  if (li >= 0) parts[li] = r2(parts[li] + tot - parts.reduce((a, b) => a + b, 0));
  return parts;
}
const STROOK_TIP = 'Loonheffing = alles wat eraf gaat (bijv. WHK + loonheffing tabel + bijz). Controleer of "Overgemaakt" gelijk is aan je strook.';
function strookSheet(ps = null) {
  const old = ps ? S.loon.filter(w => w.ps === ps).sort((a, b) => a.wk.localeCompare(b.wk)) : [];
  const sum = k => r2(old.reduce((s, w) => s + (k === 'b' ? calcL(w).b : w[k] || 0), 0));
  // Een nieuwe strook begint na de laatst ingevulde week
  const lastWk = S.loon.map(w => w.wk).sort().pop();
  const next = lastWk ? (() => { const d = isoMonday(lastWk); d.setDate(d.getDate() + 7); return weekOf(ymd(d)); })() : thisWeek();
  const uren = new Map(old.map(w => [w.wk, w.u1 + w.u2]));
  const amt = v => v ? num(v).replace(/\./g, '') : '';
  sheet(`${head(ps ? 'Loonstrook' : 'Loonstrook invullen')}
    <div class="sh-grid loon">
    <div class="fields">
      ${dateField('sA', 'Van week', { week: true })}
      ${dateField('sZ', 'T/m week', { week: true })}
    </div>
    <div class="sec-t">Uren per week</div>
    <div class="fields" id="sWeeks"></div>
    <div class="sh-side">
    <div class="sec-t">Totalen van je loonstrook</div>
    <div class="fields">
      <label class="field"><span>Totaal bruto</span><input id="sB" inputmode="decimal" placeholder="€ 0,00"></label>
      <label class="field"><span>Loonheffing</span><input id="sL" inputmode="decimal" placeholder="alle inhoudingen"></label>
      <label class="field"><span>Reiskosten</span><input id="sK" inputmode="decimal" placeholder="kilometervergoeding"></label>
      ${dateField('sPd', 'Uitbetaald')}
    </div>
    <div class="preview"><span>Totaal netto <b id="sPN"></b></span><span>Overgemaakt <b id="sPT"></b></span></div>
    <p class="note" id="sSum"></p>
    <p class="note">${STROOK_TIP}</p>
    </div>
    </div>
    <div class="row-actions">
      ${ps ? `<button class="btn danger icon" id="sDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}
      <button class="btn pri" id="sSave">Opslaan</button>
    </div>
    ${ps ? '' : '<button class="btn sec" id="sLoose" style="width:100%;margin-top:8px">Losse week met uren invullen</button>'}`, 'wide');
  $('#sA').value = old[0]?.wk || next; $('#sZ').value = old.length ? old[old.length - 1].wk : next;
  $('#sB').value = amt(sum('b')); $('#sL').value = amt(sum('lb')); $('#sK').value = amt(sum('rk'));
  let pdTouched = !!old[0]?.pd;
  const wks = () => weeksBetween($('#sA').value, $('#sZ').value);
  const setPd = () => { if (!pdTouched) $('#sPd').value = payDate(wks().pop()); };
  $('#sPd').value = old[0]?.pd || ''; setPd(); refreshDates();
  const val = s => parseAmt($(s).value) || 0;
  const pv = () => {
    const b = val('#sB'), l = val('#sL'), k = val('#sK'), n = wks().length;
    const h = [...$('#sWeeks').querySelectorAll('input')].reduce((s, i) => s + (parseAmt(i.value) || 0), 0);
    $('#sPN').textContent = eur(b - l); $('#sPT').textContent = eur(b - l + k);
    $('#sSum').textContent = `${n} ${n === 1 ? 'week' : 'weken'} · ${num(h)} uur${h > 0 && b > 0 ? ' · ' + eur(b / h) + ' bruto per uur' : ''}`;
  };
  const paintWeeks = () => {
    $('#sWeeks').querySelectorAll('input').forEach(i => uren.set(i.dataset.wk, parseAmt(i.value) || 0));
    $('#sWeeks').innerHTML = wks().map(wk => { const m = isoMonday(wk), e = new Date(m); e.setDate(m.getDate() + 6);
      return `<label class="field"><span>Week ${wnr(wk)} <small class="wk-d">${m.getDate()} ${MAAND[m.getMonth()]} – ${e.getDate()} ${MAAND[e.getMonth()]}</small></span><input data-wk="${wk}" inputmode="decimal" placeholder="0 uur" value="${uren.get(wk) ? num(uren.get(wk)) : ''}"></label>`; }).join('');
    $('#sWeeks').querySelectorAll('input').forEach(i => i.addEventListener('input', pv));
    pv();
  };
  paintWeeks();
  ['#sA', '#sZ'].forEach(s => $(s).addEventListener('change', () => { setPd(); refreshDates(); paintWeeks(); }));
  $('#sPd').addEventListener('change', () => { pdTouched = true; });
  ['#sB', '#sL', '#sK'].forEach(s => $(s).addEventListener('input', pv));
  $('#sSave').onclick = () => {
    const list = wks(), h = list.map(wk => parseAmt($(`#sWeeks input[data-wk="${wk}"]`).value) || 0);
    const B = r2(val('#sB')), Lb = r2(val('#sL')), K = r2(val('#sK'));
    if (!B && !K) return bad($('#sB'), 'Vul het totaal bruto in');
    // Bruto en loonheffing naar verhouding van de uren; km-vergoeding gelijk over de gewerkte weken
    const any = h.some(x => x > 0), wt = any ? h : list.map(() => 1);
    const bs = spread(B, wt), ls = spread(Lb, wt), ks = spread(K, wt.map(x => x > 0 ? 1 : 0));
    const id = ps || uid(), pd = $('#sPd').value || payDate(list[list.length - 1]);
    S.loon = S.loon.filter(w => w.ps !== id);
    list.forEach((wk, i) => { if (!wt[i]) return; S.loon.push({ id: uid(), wk, u1: 0, u2: h[i], b: bs[i], lb: ls[i], rk: ks[i], ex: 0, pd, ps: id }); });
    save(); closeSheet(); render(); toast('Loonstrook opgeslagen');
  };
  if ($('#sLoose')) $('#sLoose').onclick = () => loonSheet();
  if ($('#sDel')) $('#sDel').onclick = async () => {
    const a = wnr(old[0].wk), z = wnr(old[old.length - 1].wk);
    if (!await ask({ title: 'Loonstrook verwijderen?', text: `De weken ${a === z ? a : a + '–' + z} van deze loonstrook worden verwijderd.`, ok: 'Verwijderen', danger: true })) return;
    S.loon = S.loon.filter(w => w.ps !== ps); save(); closeSheet(); render(); toast('Verwijderd');
  };
}

/* ============ Loonstrook uit PDF ============
   Je kiest (of sleept) de PDF van je loonstrook; de app leest de tekst en haalt eruit:
   per week de uren, het bruto (alles met "W nn" boven "Totaal bruto") en de kilometervergoeding
   (regels met "W nn" onder "Totaal netto"); loonheffing = totaal bruto − totaal netto;
   de uitbetaaldatum en het bedrag komen van de regel "Overgemaakt". De PDF zelf wordt niet bewaard. */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfLib = null;
function loadPdfJs() {
  if (pdfLib) return pdfLib;
  pdfLib = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
    s.onerror = () => { pdfLib = null; no(new Error('offline')); };
    document.head.appendChild(s);
  });
  return pdfLib;
}
/* Tekst van de PDF als regels: stukjes op dezelfde hoogte worden één regel, van links naar rechts */
async function pdfLines(buf) {
  const lib = await loadPdfJs(), doc = await lib.getDocument({ data: buf }).promise, out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const items = (await (await doc.getPage(p)).getTextContent()).items.filter(i => i.str.trim());
    const rows = [];
    items.forEach(i => { const y = i.transform[5], x = i.transform[4];
      let r = rows.find(r => Math.abs(r.y - y) < 3); if (!r) rows.push(r = { y, parts: [] }); r.parts.push({ x, s: i.str }); });
    rows.sort((a, b) => b.y - a.y).forEach(r => out.push(r.parts.sort((a, b) => a.x - b.x).map(q => q.s).join(' ').replace(/\s+/g, ' ').trim()));
  }
  return out;
}
/* "1.234,56", "1,234.56", "364.14", "12.00-" → getal */
function pnum(s) {
  let t = String(s).trim(), neg = /^-|-$/.test(t); t = t.replace(/^-|-$/g, '');
  const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  if (c > d) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
  const n = parseFloat(t); return isNaN(n) ? null : neg ? -n : n;
}
const AMT = '(-?\\d[\\d.,]*\\d-?|-?\\d)';
function parseStrook(lines) {
  const R = { wk: new Map(), bruto: null, netto: null, totaal: null, over: null, pd: null };
  let fase = 'bruto';
  const W = n => { if (!R.wk.has(n)) R.wk.set(n, { u: 0, b: 0, rk: 0 }); return R.wk.get(n); };
  for (const l of lines) {
    let m;
    if ((m = l.match(new RegExp('^Totaal bruto\\b.*?' + AMT + '$', 'i')))) { R.bruto = pnum(m[1]); fase = 'inh'; continue; }
    if ((m = l.match(new RegExp('^Totaal netto\\b.*?' + AMT + '$', 'i')))) { R.netto = pnum(m[1]); fase = 'verg'; continue; }
    if ((m = l.match(/^Overgemaakt:?\s*(\d{1,2})[-./](\d{1,2})[-./](\d{2,4})(?:\s+(\S+))?/i))) {
      const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; R.pd = `${y}-${pad(m[2])}-${pad(m[1])}`; if (m[4]) R.over = pnum(m[4]); continue; }
    if ((m = l.match(new RegExp('^Totaal\\s+' + AMT + '$', 'i')))) { R.totaal = pnum(m[1]); continue; }
    if ((m = l.match(new RegExp('^W\\s*(\\d{1,2})\\s+(.+?)\\s+' + AMT + '$')))) {
      const w = W(+m[1]), desc = m[2], a = pnum(m[3]); if (a == null) continue;
      if (fase === 'bruto') {
        w.b += a;
        const q = desc.match(/(\d[\d.,]*)\s*x\s*\d/i);
        if (q && /uren/i.test(desc) && !/tegemoet|zorg/i.test(desc)) w.u += pnum(q[1]);
      } else if (fase === 'verg') w.rk += a;
    }
  }
  if (!R.wk.size || R.bruto == null) return null;
  return R;
}
/* Van ontlede strook naar loonweken (met jaar, verdeling van de loonheffing en controles) */
function strookFromParse(R, name) {
  const nrs = [...R.wk.keys()];
  const last = Math.max(...nrs);
  const pd = R.pd || null;
  // Jaar: van de uitbetaaldatum. Ligt de week ná de uitbetaalweek, dan hoort ze bij het jaar ervoor.
  const pY = pd ? +pd.slice(0, 4) : new Date().getFullYear(), pW = pd ? wnr(weekOf(pd)) : 53;
  const key = n => (n > pW + 1 ? pY - 1 : pY) + '-W' + pad(n);
  const wks = nrs.map(n => ({ wk: key(n), ...R.wk.get(n) })).sort((a, b) => a.wk.localeCompare(b.wk));
  const netto = R.netto != null ? R.netto : R.bruto;
  const lb = r2(R.bruto - netto);
  // Klopt het bruto per week niet met het totaal (bijv. regels zonder week), dan naar verhouding schalen
  const sumB = r2(wks.reduce((s, w) => s + w.b, 0));
  const bs = Math.abs(sumB - R.bruto) < 0.02 ? wks.map(w => r2(w.b)) : spread(R.bruto, wks.map(w => w.b || w.u || 1));
  const ls = spread(lb, bs);
  const rk = r2(wks.reduce((s, w) => s + w.rk, 0));
  const over = R.over != null ? R.over : R.totaal;
  const calc = r2(netto + rk);
  return { name, pd: pd || payDate(key(last)), weeks: wks.map((w, i) => ({ wk: w.wk, u: r2(w.u), b: bs[i], lb: ls[i], rk: r2(w.rk) })),
    bruto: R.bruto, lb, rk, netto, over: over ?? calc, ok: over == null || Math.abs(over - calc) < 0.02 };
}
function saveStrookPdf(s) {
  const ps = 'pdf:' + s.pd + ':' + s.weeks[0].wk, set = new Set(s.weeks.map(w => w.wk));
  // Dezelfde strook nog eens? Dan vervangen. Handmatig ingevulde uren in deze weken ook (de strook is leidend).
  S.loon = S.loon.filter(w => w.ps !== ps && !(!w.ps && set.has(w.wk)));
  s.weeks.forEach(w => S.loon.push({ id: uid(), wk: w.wk, u1: 0, u2: w.u, b: w.b, lb: w.lb, rk: w.rk, ex: 0, pd: s.pd, ps }));
}
async function readStrookFiles(files) {
  const res = [];
  for (const f of files) {
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { res.push({ name: f.name, err: 'Dit is geen PDF' }); continue; }
    try {
      const R = parseStrook(await pdfLines(await f.arrayBuffer()));
      res.push(R ? strookFromParse(R, f.name) : { name: f.name, err: 'Geen loonstrook herkend in deze PDF' });
    } catch (e) { res.push({ name: f.name, err: e.message === 'offline' ? 'Je bent offline; PDF lezen lukt alleen met internet' : 'Deze PDF kon ik niet lezen' }); }
  }
  return res;
}
function pdfSheet(files = null) {
  const drop = `<label class="drop" id="pDrop"><input type="file" id="pFile" accept="application/pdf,.pdf" multiple hidden>
      ${icon('ul', 'i')}<b>Kies je loonstrook</b><small>PDF · of sleep hem hierheen · meerdere mag ook</small></label>`;
  sheet(`${head('Loonstrook toevoegen')}<div id="pBody">${drop}</div>
    <button class="btn sec" id="pHand" style="width:100%;margin-top:10px">Zelf invullen</button>`);
  const body = $('#pBody');
  const show = async fl => {
    body.innerHTML = `<div class="drop busy">${icon('clock', 'i')}<b>Loonstrook lezen…</b></div>`;
    const res = await readStrookFiles([...fl]), good = res.filter(r => !r.err);
    const yrW = w => wnr(w.wk);
    body.innerHTML = res.map(r => r.err ? `<div class="pdf-r err"><b>${esc(r.name)}</b><small>${r.err}</small></div>` : `
      <div class="pdf-r">
        <div class="pdf-h"><b>Week ${yrW(r.weeks[0])}${r.weeks.length > 1 ? '–' + yrW(r.weeks[r.weeks.length - 1]) : ''}</b><small>uitbetaald ${fmtDay(r.pd)} ${r.pd.slice(0, 4)}</small></div>
        <div class="pdf-l"><span>Uren</span><b>${num(r.weeks.reduce((s, w) => s + w.u, 0))}</b></div>
        <div class="pdf-l"><span>Bruto</span><b>${eur(r.bruto)}</b></div>
        <div class="pdf-l"><span>Loonheffing</span><b>− ${eur(r.lb)}</b></div>
        <div class="pdf-l"><span>Reiskosten</span><b>+ ${eur(r.rk)}</b></div>
        <div class="pdf-l tot"><span>Overgemaakt</span><b>${eur(r.over)}</b></div>
        <small class="pdf-ok ${r.ok ? '' : 'bad'}">${r.ok ? '✓ Klopt met je loonstrook' : `Let op: ik reken ${eur(r.netto + r.rk)}, controleer dit even`}</small>
      </div>`).join('') + (good.length ? `<button class="btn pri" id="pSave" style="width:100%;margin-top:14px">${good.length > 1 ? good.length + ' loonstroken opslaan' : 'Opslaan'}</button>` : '')
      + `<button class="btn sec" id="pAgain" style="width:100%;margin-top:8px">Andere PDF kiezen</button>`;
    if ($('#pSave')) $('#pSave').onclick = () => { good.forEach(saveStrookPdf); save(); closeSheet(); render(); toast(good.length > 1 ? good.length + ' loonstroken opgeslagen' : 'Loonstrook opgeslagen'); };
    $('#pAgain').onclick = () => pdfSheet();
  };
  const bind = () => {
    const d = $('#pDrop'); if (!d) return;
    $('#pFile').onchange = e => e.target.files.length && show(e.target.files);
    d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); });
    d.addEventListener('dragleave', () => d.classList.remove('over'));
    d.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); if (e.dataTransfer.files.length) show(e.dataTransfer.files); });
  };
  bind();
  $('#pHand').onclick = () => strookSheet();
  loadPdfJs().catch(() => {});
  if (files) show(files);
}
/* Een PDF ergens op de Loon-pagina laten vallen werkt ook */
document.addEventListener('dragover', e => { if (V.view === 'loon' && e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => {
  if (V.view !== 'loon' || !e.dataTransfer?.files?.length) return;
  e.preventDefault(); pdfSheet(e.dataTransfer.files);
});

/* ============ Instellingen ============ */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (V.view === 'set') render(); });
function vSettings() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `
  ${syncCard()}
  <section class="card">
    <div class="card-h"><h3>Weergave</h3></div>
    ${seg('theme', [['auto', 'Apparaat'], ['light', 'Licht'], ['dark', 'Donker']], THEME, 'theme', 'full flush')}
    <p class="note">"Apparaat" volgt de licht- of donkerinstelling van je telefoon.</p>
  </section>
  ${lockCard()}
  <section class="card"><div class="card-h"><h3>Onderdelen</h3></div>
    <div class="fields" style="margin:0"><label class="field"><span style="width:auto">Tabblad Auto</span><input type="checkbox" class="sw" id="sAuto" ${S.set.auto ? 'checked' : ''}></label></div>
    <p class="note">Kosten, taken en wensen voor je auto. Zet je dit uit, dan verdwijnt alleen het tabblad; wat erin staat blijft bewaard.</p></section>
  ${standalone ? '' : `<section class="card"><div class="card-h"><h3>Installeren</h3></div>
    ${installEvt ? `<button class="btn sec full" id="sInstall">${icon('dl', 'i s')} App installeren</button>`
      : `<p class="note" style="margin:0">${ios ? 'Tik in Safari op de deelknop en kies <b>Zet op beginscherm</b>.' : 'Open het Chrome-menu (⋮) en kies <b>App installeren</b>.'}</p>`}</section>`}
  <section class="card">
    <div class="card-h"><h3>Rekeningen</h3><span class="lbl">${S.acc.length}</span></div>
    <button class="btn sec full" data-act="acc-new">${icon('plus', 'i s')} Rekening toevoegen</button>
  </section>
  <section class="card">
    <div class="card-h"><h3>Categorieën</h3><span class="lbl">${catsOf(V.ct).length}</span></div>
    ${seg('ct', [['out', 'Uitgaven'], ['in', 'Inkomsten']], V.ct, 'ct', 'full')}
    <div class="chips cat-list">${catsOf(V.ct).map(c => `<button class="chip" data-act="cat-edit" data-v="${c.id}" aria-label="${esc(c.name)} bewerken">${icon(c.icon)}${esc(c.name)}</button>`).join('')}</div>
    <p class="note">Tik op een categorie om hem aan te passen of te verwijderen.</p>
    <button class="btn sec full" data-act="cat-new">${icon('plus', 'i s')} Categorie toevoegen</button>
  </section>
  <section class="card">
    <div class="card-h"><h3>Back-up</h3></div>
    <div class="actions" style="margin-top:0">
      <button class="btn sec" id="sExp">${icon('dl', 'i s')} Exporteren</button>
      <button class="btn sec" id="sImp">${icon('ul', 'i s')} Importeren</button>
    </div>
    <p class="note">Een back-up is een bestand met al je gegevens. Importeren vervangt wat er nu in de app staat. Een loonweken-bestand vervangt alleen je loonweken, een autobestand vult alleen het tabblad Auto aan.</p>
    <input type="file" id="sFile" accept="application/json,.json" hidden>
  </section>
  <button class="btn ghost full" id="sReset">Alles wissen</button>
  <div class="about"><img src="icons/icon.svg" alt="" width="40" height="40"><div><b>Centje</b><small>Je geld, per cent bijgehouden</small><small class="credit">Iconen: <a href="https://www.flaticon.com/uicons" target="_blank" rel="noopener">UIcons by Flaticon</a></small></div></div>`;
}

function bindSettings() {
  $('#sAuto').onchange = e => { S.set.auto = e.target.checked; save(); render(); toast(S.set.auto ? 'Tabblad Auto staat aan' : 'Tabblad Auto staat uit'); };
  // Vingerafdruk / Face ID aan (alleen op telefoon): het apparaat vraagt meteen om te bevestigen
  if ($('#sBio')) $('#sBio').onchange = async e => {
    if (!e.target.checked) { delete Lock.cfg.cred; Lock.store(); return toast(`${Lock.bioName()} uit`); }
    Lock.hold();
    try { await Lock.bioAdd(); toast(`${Lock.bioName()} aan`); }
    catch (err) { e.target.checked = false; toast(`${Lock.bioName()} instellen lukte niet`); }
    Lock.hold(0);
  };
  if ($('#sInstall')) $('#sInstall').onclick = async () => { Lock.hold(); installEvt.prompt(); await installEvt.userChoice; Lock.hold(0); installEvt = null; render(); };
  $('#sExp').onclick = () => {
    const data = S;
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `centje-backup-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Back-up gedownload');
  };
  $('#sImp').onclick = () => { Lock.hold(); $('#sFile').click(); };
  $('#sFile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    e.target.value = '';
    let d; try { d = JSON.parse(await file.text()); } catch (err) { return toast('Dit bestand kan ik niet lezen'); }
    // Alleen loonweken (bijv. uit loonstroken): vervangt je loonweken, de rest blijft staan
    if (d?.type === 'mijnsaldo-loon' && Array.isArray(d.loon)) {
      const n = new Set(d.loon.map(w => w.wk)).size;
      if (!await ask({ title: 'Loonweken importeren?', text: `Je ${S.loon.length ? 'huidige loonweken worden vervangen door' : 'krijgt'} ${n} ${n === 1 ? 'week' : 'weken'} uit dit bestand. Transacties en vaste lasten blijven staan.`, ok: 'Importeren' })) return;
      S.loon = normalize({ loon: d.loon }).loon; save(); render(); return toast(`${n} ${n === 1 ? 'loonweek' : 'loonweken'} geïmporteerd`);
    }
    if (d?.type === 'centje-auto') return importCar(d);
    if (!Array.isArray(d?.tx) || !Array.isArray(d?.rec) || !Array.isArray(d?.loon)) return toast('Dit is geen geldige back-up');
    if (!await ask({ title: 'Back-up terugzetten?', text: 'Alles wat nu in de app staat, wordt vervangen door de back-up.', ok: 'Terugzetten', danger: true })) return;
    S = normalize(d); save(); render(); toast('Back-up teruggezet');
  };
  $('#sReset').onclick = async () => {
    if (!await ask({ title: 'Alles wissen?', text: `Alle transacties, vaste lasten, loonweken, rekeningen, eigen categorieën, budgetten, spaardoelen en autogegevens worden gewist${Sync.user ? ', ook online' : ''}. Dit kun je niet ongedaan maken.`, ok: 'Alles wissen', danger: true })) return;
    S = normalize({});
    save(); render(); toast('Alles gewist');
  };
}

/* ============ Thema (per apparaat) ============ */
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const dark = THEME === 'dark' || (THEME === 'auto' && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#metaTheme').setAttribute('content', dark ? '#0b0b0c' : '#efefec');
}
mq.addEventListener?.('change', () => render());

/* ============ Kalender ============
   Eigen datum- en weekkiezer in de stijl van de app (vervangt de kiezer van de browser).
   dateField(id, label, { week, optional }) maakt het veld; de waarde staat in een verborgen input. */
const WD = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
function dateField(id, label, o = {}) {
  return `<div class="field"><span>${label}</span><button type="button" class="val datebtn" data-pick="${id}" data-week="${o.week ? 1 : ''}" data-opt="${o.optional ? 1 : ''}"></button><input type="hidden" id="${id}"></div>`;
}
function dateText(v, week) {
  if (!v) return '<span class="ph">Geen</span>';
  if (week) { const m = isoMonday(v), e = new Date(m); e.setDate(m.getDate() + 6); return `Week ${wnr(v)} · ${m.getDate()} ${MAAND[m.getMonth()]} – ${e.getDate()} ${MAAND[e.getMonth()]}`; }
  return parseD(v).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
function refreshDates(root = document) {
  root.querySelectorAll('[data-pick]').forEach(b => { b.innerHTML = dateText($('#' + b.dataset.pick).value, b.dataset.week === '1') + icon('chev', 'i xs'); });
}
/* Kalender en maandkiezer: bij bladeren schuiven de dagen/maanden en de titel zacht mee */
function pageSlide(dir) {
  if (REDUCE) return;
  document.querySelectorAll('#dialog .cal-grid, #dialog .mp-grid, #dialog .cal-h b').forEach(el => el.animate(
    [{ transform: `translateX(${dir * 14}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' }));
}
function pickDate(btn) {
  const inp = $('#' + btn.dataset.pick), week = btn.dataset.week === '1', optional = btn.dataset.opt === '1';
  const sel = inp.value, start = week ? ymd(isoMonday(sel || thisWeek())) : (sel || today());
  let [vy, vm] = start.split('-').map(Number); vm--;
  const el = $('#dialog'), prevKey = keyHandler;
  const close = () => { el.classList.remove('open'); keyHandler = prevKey; document.removeEventListener('keydown', onKey, true); setTimeout(() => { if (!el.classList.contains('open')) el.innerHTML = ''; }, 250); };
  const set = v => { inp.value = v; refreshDates(); inp.dispatchEvent(new Event('change', { bubbles: true })); close(); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const paint = () => {
    const first = new Date(vy, vm, 1), lead = (first.getDay() + 6) % 7, t = today();
    const days = []; for (let i = 0; i < 42; i++) days.push(ymd(new Date(vy, vm, 1 - lead + i)));
    const rows = []; for (let i = 0; i < 6; i++) rows.push(days.slice(i * 7, i * 7 + 7));
    const selWk = week && sel;
    el.innerHTML = `<div class="dlg-scrim" data-pk="x"></div>
      <div class="dlg cal ${week ? 'is-week' : ''}" role="dialog" aria-modal="true" aria-label="${week ? 'Kies een week' : 'Kies een datum'}">
        <div class="cal-h"><button class="circle sm" data-pk="prev" aria-label="Vorige maand">${icon('left', 'i s')}</button>
          <b>${first.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}</b>
          <button class="circle sm" data-pk="next" aria-label="Volgende maand">${icon('right', 'i s')}</button></div>
        <div class="cal-grid">${week ? '<span class="cal-wd">wk</span>' : ''}${WD.map(d => `<span class="cal-wd">${d}</span>`).join('')}
          ${rows.map(r => { const wk = weekOf(r[0]), on = selWk && wk === sel;
            return (week ? `<button class="cal-wn ${on ? 'on' : ''}" data-pk="w" data-v="${wk}">${wnr(wk)}</button>` : '') + r.map(d => {
              const out = +d.slice(5, 7) - 1 !== vm, cls = [out ? 'out' : '', d === t ? 'today' : '', !week && d === sel ? 'on' : '', on ? 'inwk' : ''].join(' ');
              return `<button class="cal-d ${cls}" data-pk="${week ? 'w' : 'd'}" data-v="${week ? wk : d}">${+d.slice(8)}</button>`; }).join(''); }).join('')}
        </div>
        <div class="cal-f">${optional ? '<button class="btn sec" data-pk="clear">Geen</button>' : '<button class="btn sec" data-pk="x">Annuleren</button>'}
          <button class="btn pri" data-pk="now">${week ? 'Deze week' : 'Vandaag'}</button></div>
      </div>`;
  };
  paint(); requestAnimationFrame(() => el.classList.add('open'));
  keyHandler = null; document.addEventListener('keydown', onKey, true);
  el.onclick = e => {
    const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation();
    const a = b.dataset.pk;
    if (a === 'x') return close();
    if (a === 'prev' || a === 'next') { vm += a === 'next' ? 1 : -1; if (vm < 0) { vm = 11; vy--; } if (vm > 11) { vm = 0; vy++; } paint(); return pageSlide(a === 'next' ? 1 : -1); }
    if (a === 'clear') return set('');
    if (a === 'now') return set(week ? thisWeek() : today());
    set(b.dataset.v);
  };
}

/* Snel naar een maand (of jaar): 12 maanden per jaar, met pijltjes naar een ander jaar.
   cur = 'jjjj-mm'; jaar = true toont jaren in plaats van maanden. */
function pickMonth(cur, onPick, { jaar = false } = {}) {
  const t = today().slice(0, 7);
  let vy = +cur.slice(0, 4);
  const el = $('#dialog'), prevKey = keyHandler;
  const close = () => { el.classList.remove('open'); keyHandler = prevKey; document.removeEventListener('keydown', onKey, true); setTimeout(() => { if (!el.classList.contains('open')) el.innerHTML = ''; }, 250); };
  const set = v => { close(); onPick(v); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const paint = () => {
    // jaren: 12 per pagina, het gekozen jaar ergens in het midden
    const y0 = jaar ? vy - 7 : vy;
    const cells = jaar ? Array.from({ length: 12 }, (_, i) => { const y = String(y0 + i); return { v: y, l: y, on: y === cur.slice(0, 4), now: y === t.slice(0, 4) }; })
      : MAAND.map((l, i) => { const k = `${vy}-${pad(i + 1)}`; return { v: k, l, on: k === cur, now: k === t }; });
    el.innerHTML = `<div class="dlg-scrim" data-pk="x"></div>
      <div class="dlg cal mp" role="dialog" aria-modal="true" aria-label="${jaar ? 'Kies een jaar' : 'Kies een maand'}">
        <div class="cal-h"><button class="circle sm" data-pk="prev" aria-label="${jaar ? 'Eerdere jaren' : 'Vorig jaar'}">${icon('left', 'i s')}</button>
          <b>${jaar ? `${y0} – ${y0 + 11}` : vy}</b>
          <button class="circle sm" data-pk="next" aria-label="${jaar ? 'Latere jaren' : 'Volgend jaar'}">${icon('right', 'i s')}</button></div>
        <div class="mp-grid">${cells.map(c => `<button class="cal-d ${c.on ? 'on' : ''} ${c.now ? 'today' : ''}" data-pk="v" data-v="${c.v}">${c.l}</button>`).join('')}</div>
        <div class="cal-f"><button class="btn sec" data-pk="x">Annuleren</button>
          <button class="btn pri" data-pk="now">${jaar ? 'Dit jaar' : 'Deze maand'}</button></div>
      </div>`;
  };
  paint(); requestAnimationFrame(() => el.classList.add('open'));
  keyHandler = null; document.addEventListener('keydown', onKey, true);
  el.onclick = e => {
    const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation();
    const a = b.dataset.pk;
    if (a === 'x') return close();
    if (a === 'prev' || a === 'next') { vy += (a === 'next' ? 1 : -1) * (jaar ? 12 : 1); paint(); return pageSlide(a === 'next' ? 1 : -1); }
    if (a === 'now') return set(jaar ? t.slice(0, 4) : t);
    set(b.dataset.v);
  };
}

/* ============ Vraagvenster ============
   Vervangt de standaard browser-popup. Geeft een Promise<boolean>.
   ask({ title, text, ok, danger }) */
function ask({ title, text = '', ok = 'Oké', cancel = 'Annuleren', danger = false }) {
  return new Promise(done => {
    const el = $('#dialog'), prevKey = keyHandler;
    el.innerHTML = `<div class="dlg-scrim" data-dlg="0"></div>
      <div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlgT">
        <h3 id="dlgT">${title}</h3>${text ? `<p>${text}</p>` : ''}
        <div class="dlg-actions"><button class="btn sec" data-dlg="0">${cancel}</button><button class="btn ${danger ? 'danger-pri' : 'pri'}" data-dlg="1">${ok}</button></div>
      </div>`;
    requestAnimationFrame(() => el.classList.add('open'));
    const finish = v => { el.classList.remove('open'); document.removeEventListener('keydown', onKey, true); keyHandler = prevKey; setTimeout(() => { if (!el.classList.contains('open')) el.innerHTML = ''; }, 250); done(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); finish(false); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(true); } };
    keyHandler = null; document.addEventListener('keydown', onKey, true);
    el.onclick = e => { const b = e.target.closest('[data-dlg]'); if (b) { e.stopPropagation(); finish(b.dataset.dlg === '1'); } };
    setTimeout(() => el.querySelector('[data-dlg="1"]')?.focus(), 50);
  });
}

/* ============ Cloud-sync (Firebase) ============
   Je gegevens staan altijd in de browser (localStorage) én, als je bent ingelogd, in Firestore
   onder users/{jouw-id}. Zo ben je niets kwijt als je browsergegevens wist: inloggen en alles staat er weer.
   Deze sleutels zijn geen geheim; de database is beveiligd met regels (alleen jij bij je eigen document). */
const FB_CONFIG = {
  apiKey: 'AIzaSyBDAhzc6LCnyuzk7LtDtM7y4IaRx5XJSKE',
  authDomain: 'centje-1e409.firebaseapp.com',
  projectId: 'centje-1e409',
  storageBucket: 'centje-1e409.firebasestorage.app',
  messagingSenderId: '445094223854',
  appId: '1:445094223854:web:9fd97651859c3e4d3138ff'
};
const FB_URL = 'https://www.gstatic.com/firebasejs/10.12.2/';
const DEVICE = (() => { try { let d = localStorage.getItem('geld-dev'); if (!d) { d = uid(); localStorage.setItem('geld-dev', d); } return d; } catch (e) { return uid(); } })();
const DATA_KEYS = ['tx', 'rec', 'loon', 'acc', 'cats', ...EXTRA_KEYS];
const isEmptyData = d => !d.tx.length && !d.rec.length && !d.loon.length && d.acc.every(a => a.bal == null) && d.cats.every(isDefCat) && EXTRA_KEYS.every(k => !d[k].length);
/* Samenvoegen op id (bij de eerste keer inloggen of als er op twee plekken tegelijk iets veranderde).
   Bij hetzelfde id wint de lokale versie, behalve een rekening waarvan lokaal nog geen saldo is ingevuld
   en een categorie die lokaal nog standaard is. */
function mergeData(remote, local) {
  const out = { ...remote };
  DATA_KEYS.forEach(k => {
    const m = new Map(remote[k].map(x => [x.id, x]));
    local[k].forEach(x => { const r = m.get(x.id); m.set(x.id, r && (k === 'acc' ? x.bal == null && r.bal != null : k === 'cats' && isDefCat(x)) ? r : x); });
    out[k] = [...m.values()];
  });
  const a = remote.set.car, b = local.set.car;
  out.set = { ...remote.set, home: remote.set.home || local.set.home, homeW: { ...local.set.homeW, ...remote.set.homeW }, auto: remote.set.auto || local.set.auto, car: Object.fromEntries(Object.keys(a).map(k => [k, b[k] || a[k]])) };
  return normalize(out);
}
const Sync = {
  user: null, state: 'off', err: '', fb: null, ref: null, unsub: null, timer: null, at: 0,
  meta() { try { return JSON.parse(localStorage.getItem('geld-sync')) || {}; } catch (e) { return {}; } },
  setMeta(m) { try { localStorage.setItem('geld-sync', JSON.stringify({ ...this.meta(), ...m })); } catch (e) { } },
  async load() {
    if (this.fb) return this.fb;
    const [app, auth, fs] = await Promise.all(['firebase-app', 'firebase-auth', 'firebase-firestore'].map(n => import(FB_URL + n + '.js')));
    // Op Firebase Hosting loopt het inloggen via het eigen domein (werkt beter op iPhone)
    const host = location.hostname, own = /\.(web\.app|firebaseapp\.com)$/.test(host);
    const a = app.initializeApp({ ...FB_CONFIG, authDomain: own ? host : FB_CONFIG.authDomain });
    this.fb = { auth, fs, A: auth.getAuth(a), D: fs.getFirestore(a) };
    return this.fb;
  },
  /* Bij het openen: alleen Firebase laden als je eerder hebt ingelogd, zo blijft de app zonder account snel */
  start() { if (this.meta().on) this.init(); },
  async init() {
    if (this.inited) return; this.inited = true;
    this.state = 'loading'; paintSync();
    try { const { auth, A } = await this.load(); auth.onAuthStateChanged(A, u => this.onUser(u)); }
    catch (e) { this.inited = false; this.fail('Kan de cloud niet bereiken'); console.warn(e); }
  },
  async signIn() {
    this.setMeta({ on: true });
    try {
      await this.init(); if (!this.fb) return;
      const { auth, A } = this.fb, p = new auth.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      const iosApp = /iphone|ipad|ipod/i.test(navigator.userAgent) && (matchMedia('(display-mode: standalone)').matches || navigator.standalone);
      if (iosApp) return auth.signInWithRedirect(A, p);
      try { await auth.signInWithPopup(A, p); }
      catch (e) {
        if (/popup-blocked|operation-not-supported/.test(e.code)) return auth.signInWithRedirect(A, p);
        if (/popup-closed|cancelled-popup/.test(e.code)) { if (!this.user) this.setMeta({ on: false }); this.state = 'off'; return paintSync(); }
        throw e;
      }
    } catch (e) {
      console.warn(e);
      if (!this.user) this.setMeta({ on: false });
      this.state = 'off'; paintSync();
      toast(e.code === 'auth/unauthorized-domain' ? 'Dit adres staat nog niet aan in Firebase' : e.code === 'auth/operation-not-allowed' ? 'Google-inloggen staat nog uit in Firebase' : 'Inloggen lukt niet');
    }
  },
  async signOut() {
    this.unsub?.(); this.unsub = null;
    try { await this.fb.auth.signOut(this.fb.A); } catch (e) { }
    // uid blijft staan: zo weet de app van wie de gegevens op dit apparaat zijn
    this.setMeta({ on: false, dirty: false, first: false, seen: 0 });
    this.user = null; this.state = 'off'; paintSync(); toast('Uitgelogd. Je gegevens blijven op dit apparaat.');
  },
  onUser(u) {
    this.unsub?.(); this.unsub = null; this.user = u;
    if (!u) { this.state = 'off'; return paintSync(); }
    this.setMeta({ on: true });
    // Eerste keer inloggen op dit apparaat: samenvoegen. Logt iemand anders in dan wie hier eerder ingelogd
    // was, dan horen de gegevens op dit apparaat niet bij dit account en worden ze niet meegestuurd.
    const owner = this.meta().uid;
    if (owner !== u.uid) this.setMeta({ uid: u.uid, first: true, foreign: !!owner, seen: 0, dirty: false });
    const { fs, D } = this.fb; this.ref = fs.doc(D, 'users', u.uid);
    this.state = 'busy'; paintSync();
    this.unsub = fs.onSnapshot(this.ref, s => this.onRemote(s), e => this.fail(e));
  },
  onRemote(snap) {
    if (snap.metadata.hasPendingWrites) return;
    const m = this.meta();
    if (m.first && m.foreign) {
      // Ander account dan de vorige gebruiker: alleen de eigen online gegevens tonen (of leeg beginnen)
      let remote = normalize({});
      if (snap.exists()) try { remote = normalize(JSON.parse(snap.data().data)); } catch (e) { }
      S = remote; writeLocal(); render();
      this.setMeta({ first: false, foreign: false, seen: snap.exists() ? snap.data().updated?.toMillis?.() || 0 : 0 });
      return snap.exists() ? this.done() : this.push();
    }
    if (!snap.exists()) return this.push();             // nog niets online: zet je gegevens erin
    const d = snap.data(), ts = d.updated?.toMillis?.() || 0;
    let remote; try { const raw = JSON.parse(d.data); remote = normalize(keepNew(raw)); } catch (e) { return this.fail('Online gegevens zijn onleesbaar'); }
    if (m.first) {
      // Eerste keer op dit apparaat: leeg apparaat = gewoon ophalen, anders samenvoegen
      S = isEmptyData(S) ? remote : mergeData(remote, S);
      this.setMeta({ first: false, seen: ts }); writeLocal(); render();
      return JSON.stringify(S) === JSON.stringify(remote) ? this.done() : this.push();
    }
    if (m.dirty) {
      // Lokaal nog niet verstuurde wijzigingen. Is online niets veranderd sinds de vorige keer? Dan wint lokaal.
      if (d.by !== DEVICE && ts !== m.seen) { S = mergeData(remote, S); writeLocal(); render(); }
      this.setMeta({ seen: ts }); return this.push();
    }
    this.setMeta({ seen: ts });
    if (JSON.stringify(remote) !== JSON.stringify(S)) { S = remote; writeLocal(); render(); }
    this.done();
  },
  /* Na elke wijziging: lokaal is al opgeslagen, online volgt kort daarna */
  changed() {
    // Uitgelogd maar dit zijn wel jouw gegevens: onthouden dat er iets veranderde, zodat het bij opnieuw inloggen wordt samengevoegd
    if (!this.meta().on) { if (this.meta().uid) this.setMeta({ dirty: true }); return; }
    this.setMeta({ dirty: true });
    if (!this.user) return;
    clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 700);
    this.state = 'busy'; paintSync();
  },
  async push() {
    if (!this.user || !this.ref) return;
    clearTimeout(this.timer);
    this.state = navigator.onLine ? 'busy' : 'offline'; paintSync();
    const { fs } = this.fb, sent = JSON.stringify(S);
    try {
      await fs.setDoc(this.ref, { data: sent, by: DEVICE, updated: fs.serverTimestamp() });
      if (JSON.stringify(S) === sent) { this.setMeta({ dirty: false }); this.done(); }
    } catch (e) { this.fail(e); }
  },
  done() { if (this.meta().dirty) return; this.state = 'ok'; this.at = Date.now(); paintSync(); },
  fail(e) {
    if (e && typeof e === 'object') console.warn(e);
    this.err = typeof e === 'string' ? e : e?.code === 'permission-denied' ? 'Geen toegang tot de online database' : 'Synchroniseren mislukt';
    this.state = 'error'; paintSync();
  }
};
addEventListener('online', () => { if (Sync.user && Sync.meta().dirty) Sync.push(); });
addEventListener('offline', () => { if (Sync.user) { Sync.state = 'offline'; paintSync(); } });

function syncCard() {
  const u = Sync.user, st = Sync.state;
  const msg = { ok: 'Alles staat veilig online.', busy: 'Bezig met synchroniseren…', offline: 'Offline. Wijzigingen worden verstuurd zodra je weer internet hebt.', loading: 'Verbinden…', error: Sync.err }[st] || '';
  return `<section class="card" id="syncCard">
    <div class="card-h"><h3>Opslaan in de cloud</h3>${u || st === 'loading' ? `<span class="sync-st ${st}"><i></i>${{ ok: 'Aan', busy: 'Bezig', offline: 'Offline', loading: 'Verbinden', error: 'Fout' }[st] || ''}</span>` : ''}</div>
    ${u ? `<div class="sync-user">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" width="40" height="40" referrerpolicy="no-referrer">` : `<span class="av">${icon('cloud', 'i s')}</span>`}
        <div><b>${esc(u.displayName || 'Ingelogd')}</b><small>${esc(u.email || '')}</small></div></div>
      <p class="note">${esc(msg)}</p>
      <div class="actions" style="margin-top:12px"><button class="btn sec" data-act="sync-now">Nu synchroniseren</button><button class="btn sec" data-act="sync-out">Uitloggen</button></div>`
    : `<p class="note" style="margin:0 0 18px">Je gegevens staan nu alleen in deze browser. Log in met Google om ze online te bewaren: wis je je browser, dan log je opnieuw in en staat alles er weer. Ook handig op meerdere apparaten.</p>
      ${st === 'error' ? `<p class="note">${esc(msg)}</p>` : ''}
      <button class="btn pri full" data-act="sync-in" ${st === 'loading' ? 'disabled' : ''}>${icon('cloud', 'i s')} Inloggen met Google</button>`}
  </section>`;
}
function paintSync() { const el = $('#syncCard'); if (el) el.outerHTML = syncCard(); const nu = $('#navUser'); if (nu) nu.innerHTML = navUser(); }
/* Onderaan de zijbalk (desktop): wie is ingelogd en of alles online staat */
function navUser() {
  const u = Sync.user, st = Sync.state;
  if (!u) return `<button class="nav-user off" data-nav="set"><span class="nu-av">${icon('cloud', 'i s')}</span><span class="nu-t"><b>Niet online</b><small>Inloggen om te bewaren</small></span></button>`;
  const lbl = { ok: 'Gesynchroniseerd', busy: 'Bezig…', offline: 'Offline', loading: 'Verbinden…', error: 'Sync-fout' }[st] || '';
  return `<button class="nav-user" data-nav="set">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" width="32" height="32" referrerpolicy="no-referrer">` : `<span class="nu-av">${icon('cloud', 'i s')}</span>`}
    <span class="nu-t"><b>${esc((u.displayName || 'Ingelogd').split(' ')[0])}</b><small><i class="sync-dot ${st}"></i>${lbl}</small></span></button>`;
}

/* ============ Events ============ */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }

function openItem(key) {
  const i = key.indexOf(':'), src = key.slice(0, i), id = key.slice(i + 1);
  if (src === 'tx') { const t = S.tx.find(x => x.id === id); if (t) txSheet({ tx: t }); }
  else if (src === 'rec') { const r = S.rec.find(x => x.id === id); if (r) txSheet({ rec: r }); }
  else if (src === 'loon') { const w = S.loon.find(x => x.id === id); if (w) (w.ps ? strookSheet(w.ps) : loonSheet(w)); }
  else if (src === 'carx') { const c = S.carx.find(x => x.id === id); if (c) carxSheet(c); }
}
function act(a, el) {
  switch (a) {
    case 'period': if (V.period === el.dataset.v) return; V.period = el.dataset.v; return render();
    case 'p-prev': case 'p-next': { const [y, m] = V.pm.split('-').map(Number), st = a === 'p-next' ? 1 : -1; V.pm = ymd(V.period === 'jaar' ? new Date(y + st, m - 1, 1) : new Date(y, m - 1 + st, 1)).slice(0, 7); render(); return nudgeLabel(st); }
    // Dezelfde periode gekozen? Dan blijft alles gewoon staan.
    case 'p-pick': return pickMonth(V.pm, v => { const was = V.pm; V.pm = v.length === 4 ? `${v}-${V.pm.slice(5)}` : v; if (V.pm === was) return; render(); nudgeLabel(cmpDir(V.pm, was)); }, { jaar: V.period === 'jaar' });
    case 'm-pick': return pickMonth(V.month, v => { const was = V.month; V.month = v; if (v === was) return; render(); nudgeLabel(cmpDir(v, was)); });
    case 'pick-month': V.period = 'maand'; V.pm = el.dataset.v; return render();
    case 'to-tx': V.month = V.pm; V.filter = 'all'; return go('tx');
    case 'cat': return catSheet(el.dataset.v);
    case 'm-prev': case 'm-next': { const [y, m] = V.month.split('-').map(Number), st = a === 'm-next' ? 1 : -1; V.month = ymd(new Date(y, m - 1 + st, 1)).slice(0, 7); render(); return nudgeLabel(st); }
    case 'filter': if (V.filter === el.dataset.v) return; V.filter = el.dataset.v; return render();
    case 'txa': if (txView() === el.dataset.v) return; V.txa = el.dataset.v; return render();
    case 'dcat': V.dcat = el.dataset.v; return render();
    case 'ly': if (String(V.ly) === el.dataset.v) return; V.ly = el.dataset.v; return render();
    case 'sync-in': Lock.hold(); return Sync.signIn().finally(() => Lock.hold(0));
    case 'sync-now': return Sync.push();
    case 'sync-out': return ask({ title: 'Uitloggen?', text: 'Je gegevens blijven op dit apparaat en online staan, maar wijzigingen worden niet meer gesynchroniseerd.', ok: 'Uitloggen' }).then(ok => ok && Sync.signOut());
    case 'lock-set': return lockSheet('set');
    case 'lock-change': return lockSheet('change');
    case 'lock-off': return lockSheet('off');
    case 'lock-now': return Lock.show();
    case 'lock-after': if (String(Lock.cfg?.after) === el.dataset.v) return; Lock.cfg.after = +el.dataset.v; Lock.store(); return render();
    case 'theme': THEME = el.dataset.v; try { localStorage.setItem('geld-theme', THEME); } catch (e) { } return render();
    case 'tx-new': { const t = today();
      // Vanuit een rekening (of met een rekening gekozen bij Transacties) komt de nieuwe transactie op die rekening
      const acc = el.dataset.acc || (V.view === 'tx' && txView() !== 'all' ? txView() : null);
      if (el.dataset.acc) return txSheet({ type: 'out', acc });
      return txSheet({ type: V.filter === 'in' ? 'in' : 'out', date: t.startsWith(V.month) ? t : V.month + '-01', acc }); }
    case 'catp': if (V.cp === el.dataset.v) return; V.cp = el.dataset.v; return catSheet(V.cat);
    case 'rec-new': return txSheet({ type: 'out', forceRep: true });
    case 'home-edit': if (!isDesk()) return homeSheet(); V.edit = !V.edit; return render();
    case 'budget': return budgetSheet();
    case 'goal': return goalSheet(S.goals.find(g => g.id === el.dataset.v));
    case 'cy': if ((V.cy || 'jaar') === el.dataset.v) return; V.cy = el.dataset.v; return render();
    case 'car-out': return carTx('out');
    case 'car-cost': return carTx('out', { part: V.ckt === 'ext' ? 'ext' : V.ckt === 'ov' ? null : 'int' });
    case 'ckt': case 'cwt': if ((V[a] || 'int') === el.dataset.v) return; V[a] = el.dataset.v; if (a === 'ckt') V.cAll = false; return render();
    case 'car-in': return carTx('in');
    case 'car-more': V.cAll = !V.cAll; return render();
    case 'car-done': V.cDone = !V.cDone; return render();
    case 'todo': return todoSheet(S.todo.find(x => x.id === el.dataset.v));
    case 'todo-ok': return todoToggle(el.dataset.v);
    case 'wish': return wishSheet(S.wish.find(x => x.id === el.dataset.v));
    case 'wish-buy': return wishBuy(el.dataset.v);
    case 'acc': return accSheet(el.dataset.v);
    case 'acc-eye': return toggleHide();
    case 'ct': if (V.ct === el.dataset.v) return; V.ct = el.dataset.v; return render();
    case 'cat-new': return catEditSheet();
    case 'cat-edit': return catEditSheet(catById(el.dataset.v));
    case 'acc-new': return accEditSheet();
    case 'acc-edit': return accEditSheet(accById(el.dataset.v));
    case 'tr-new': return txSheet({ type: 'tr', sp: el.dataset.sp || null });
    case 'loon-add': return pdfSheet();
    case 'top-btn': return go(V.view === 'set' ? backTo : 'set');
  }
}
document.addEventListener('click', e => {
  // Open menu: een klik ernaast sluit alleen het menu
  if (!e.target.closest('.menu') && closeMenu()) return;
  if (e.target.closest('[data-close]')) return closeSheet();
  const n = e.target.closest('[data-nav]'); if (n) return go(n.dataset.nav);
  const pk = e.target.closest('[data-pick]'); if (pk) return pickDate(pk);
  const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act, a);
  const o = e.target.closest('[data-open]'); if (o) return openItem(o.dataset.open);
});
document.addEventListener('keydown', e => {
  if (Lock.locked) return;   // vergrendeld: geen sneltoetsen
  if (e.key === 'Escape' && closeMenu()) return;
  if (e.key === 'Escape' && V.edit && !$('#sheet').classList.contains('open')) { V.edit = false; return render(); }
  // Desktop-sneltoets: N = nieuwe transactie (niet tijdens typen of met een venster open)
  if ((e.key === 'n' || e.key === 'N') && isDesk() && !e.ctrlKey && !e.metaKey && !e.altKey && !$('#sheet').classList.contains('open') && !$('#dialog').classList.contains('open')
    && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); return act('tx-new', document.body); }
  if (!$('#sheet').classList.contains('open') || $('#dialog').classList.contains('open')) return;
  if (e.key === 'Escape') return closeSheet();
  if (keyHandler && !/input|select|textarea/i.test(document.activeElement?.tagName || '')) { keyHandler(e); }
});

/* ============ Beweging ============ */
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Lenis: zachte, natuurlijke scroll (valt terug op gewone scroll als de bibliotheek niet laadt) */
const lenis = !REDUCE && window.Lenis ? new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false }) : null;
if (lenis) { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
function scrollTop() { lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo({ top: 0 }); }
/* Nog eens op het actieve tabblad tikken: rustig terug naar boven */
function smoothTop() { lenis ? lenis.scrollTo(0, { duration: 0.8 }) : window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }); }

/* Scroll-reveal: wat onder de vouw staat schuift pas in beeld als je erheen scrolt */
/* Op de telefoon zit de navbar onderin: pas starten als iets er een stukje boven uitkomt */
function visBottom() {
  const n = !isDesk() && document.querySelector('.nav');
  return n ? n.getBoundingClientRect().top : innerHeight;
}
let io = null, ioMargin = -1;
function getIO() {
  if (!('IntersectionObserver' in window) || REDUCE) return null;
  const m = Math.round(innerHeight - visBottom() + innerHeight * 0.06);
  if (io && m === ioMargin) return io;
  io?.disconnect(); ioMargin = m;
  io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('in'); io.unobserve(e.target);
    // ook alles wat je bent voorbijgeschoten (snelle sprong) meteen tonen
    document.querySelectorAll('.rv:not(.in)').forEach(x => { if (x.getBoundingClientRect().bottom < 0) { x.classList.add('in'); io.unobserve(x); } });
  }), { rootMargin: `0px 0px -${m}px 0px` });
  document.querySelectorAll('.rv:not(.in)').forEach(x => io.observe(x)); // wat nog wachtte, opnieuw volgen
  return io;
}
function reveal(root) {
  const io = getIO(); if (!io) return;
  const vb = visBottom();
  root.querySelectorAll('.tile, .sec-h, #view > .card, .list > .row').forEach((el, i) => {
    if (el.getBoundingClientRect().top < vb) return; // al zichtbaar: valt onder de instap-animatie
    el.classList.add('rv'); el.style.setProperty('--rd', (i % 2) * 0.06 + 's'); io.observe(el);
  });
}

/* Navigatie: lime pil die naar het actieve tabblad glijdt */
function moveNavPill() {
  const pill = $('#nav .nav-pill'), on = $('#nav button.on');
  if (!pill) return;
  if (!on || !on.offsetParent) { pill.style.opacity = 0; return; }
  // Telefoon: liggende balk onderaan. Desktop: staande zijbalk links.
  if (isDesk()) {
    // Instellingen: de pil vervaagt waar hij staat en Instellingen zelf kleurt lime (geen schuif naar beneden)
    if (on.dataset.nav === 'set') { pill.style.opacity = 0; pill.dataset.off = '1'; return; }
    pill.style.width = ''; pill.style.height = on.offsetHeight + 'px';
    if (pill.dataset.off) {
      // Terug uit Instellingen: onzichtbaar op de nieuwe plek zetten en daar weer laten opkomen
      delete pill.dataset.off;
      pill.style.transition = 'opacity .5s var(--ease)'; pill.style.transform = `translateY(${on.offsetTop}px)`;
      void pill.offsetWidth; pill.style.opacity = 1;
      setTimeout(() => { if (!pill.dataset.off) pill.style.transition = ''; }, 520);
      return;
    }
    pill.style.opacity = 1; pill.style.transform = `translateY(${on.offsetTop}px)`;
    return;
  }
  pill.style.opacity = 1;
  pill.style.height = ''; pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`;
}
addEventListener('resize', moveNavPill);

/* ============ Vergrendeling (per apparaat) ============
   Een wachtwoord (opgeslagen als PBKDF2-hash, nooit als tekst) en op een telefoon eventueel Face ID /
   vingerafdruk via WebAuthn. Het is een slot op de app: wie het wachtwoord vergeet, kan de gegevens op
   dit apparaat wissen (en wordt uitgelogd); met inloggen komen de online gegevens terug. */
const LOCK_KEY = 'centje-lock';
const IDLE_MS = 30000;   // computer: zo lang niks doen → vergrendelen
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const Lock = {
  cfg: (() => { try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch (e) { return null; } })(),
  locked: false, away: 0, fails: 0, until: 0, bioOk: false,
  on() { return !!this.cfg?.hash; },
  store() { try { this.cfg ? localStorage.setItem(LOCK_KEY, JSON.stringify(this.cfg)) : localStorage.removeItem(LOCK_KEY); } catch (e) { } },
  async hash(pw, salt, iter) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: iter }, k, 256));
  },
  async check(pw) { const c = this.cfg; return !!c && (await this.hash(pw, c.salt, c.iter)) === c.hash; },
  async setPw(pw) {
    const salt = b64(rnd(16)), iter = 210000;
    this.cfg = { after: 0, v: 2, ...this.cfg, salt, iter, hash: await this.hash(pw, salt, iter) }; this.store();
  },
  /* Vingerafdruk / Face ID alleen op een telefoon of tablet. Op de computer (dus ook geen Windows Hello)
     alleen het wachtwoord. iPad meldt zich soms als Mac, maar heeft dan een touchscreen. */
  isPhone() {
    const ua = navigator.userAgent;
    return /android|iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  },
  bioName() { return /android/i.test(navigator.userAgent) ? 'Vingerafdruk' : 'Face ID / Touch ID'; },
  bioIn() { return /android/i.test(navigator.userAgent) ? 'je vingerafdruk' : 'Face ID of Touch ID'; },   // midden in een zin
  async bioCheck() {
    try { this.bioOk = this.isPhone() && !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { this.bioOk = false; }
    return this.bioOk;
  },
  async bioAdd() {
    const c = await navigator.credentials.create({ publicKey: {
      rp: { name: 'Centje' }, user: { id: rnd(16), name: 'centje', displayName: 'Centje' }, challenge: rnd(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
    this.cfg.cred = b64(c.rawId); this.store();
  },
  async bioUse() {
    const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: unb64(this.cfg.cred), transports: ['internal'] }] } });
    // Vlag "gebruiker geverifieerd" (bit 2 van byte 32) moet aan staan
    return !!a && (new Uint8Array(a.response.authenticatorData)[32] & 4) !== 0;
  },

  show() {
    if (!this.on()) return;
    this.locked = true; document.documentElement.classList.add('locked');
    closeMenu();
    const el = $('#lock'), bio = this.cfg.cred && this.bioOk;
    // Restjes van een vorige intro opruimen (als je heel snel opnieuw vergrendelt)
    el.getAnimations({ subtree: true }).forEach(a => a.cancel()); el.style.pointerEvents = '';
    document.querySelectorAll('.lk-disc').forEach(f => f.remove()); document.querySelector('.app')?.classList.remove('intro-app');
    [document.querySelector('.app'), $('#nav')].forEach(t => t?.getAnimations().forEach(a => a.cancel()));
    el.innerHTML = `<div class="lk-box" role="dialog" aria-modal="true" aria-label="Centje is vergrendeld">
      <img src="icons/icon.svg" alt="" width="64" height="64" class="lk-logo">
      <h2>Centje is vergrendeld</h2>
      <p class="lk-sub">${bio ? `Ontgrendel met ${this.bioIn()} of je wachtwoord.` : 'Vul je wachtwoord in.'}</p>
      ${bio ? `<button class="btn pri full lk-bio" id="lkBio">${icon('fingerprint', 'i s')} ${this.bioName()}</button>` : ''}
      <form id="lkForm" class="lk-form" autocomplete="on">
        <input type="text" name="username" value="Centje" autocomplete="username" hidden>
        <label class="lk-in"><input id="lkPw" type="password" autocomplete="current-password" placeholder="Wachtwoord" aria-label="Wachtwoord" enterkeyhint="go"></label>
        <button class="btn ${bio ? 'sec' : 'pri'} full" id="lkGo">Ontgrendelen</button>
      </form>
      <p class="lk-msg" id="lkMsg" role="status"></p>
      <button class="lk-forgot" id="lkForgot">Wachtwoord vergeten?</button></div>`;
    el.classList.remove('out'); el.hidden = false;
    $('#lkForm').onsubmit = e => { e.preventDefault(); this.tryPw(); };
    $('#lkForgot').onclick = () => this.forgot();
    this.fresh = true;
    if (bio) { $('#lkBio').onclick = () => this.tryBio(); if (!document.hidden && document.hasFocus()) setTimeout(() => this.tryBio(true), 250); }
    else setTimeout(() => $('#lkPw')?.focus(), 200);
  },
  msg(t) { const m = $('#lkMsg'); if (m) m.textContent = t; },
  async tryPw() {
    const inp = $('#lkPw'), wait = Math.ceil((this.until - Date.now()) / 1000);
    if (wait > 0) return this.msg(`Te vaak fout. Probeer het over ${wait} seconden opnieuw.`);
    if (!inp.value) return bad(inp.closest('.lk-in'), 'Vul je wachtwoord in');
    if (await this.check(inp.value)) return this.open();
    this.fails++; inp.value = ''; bad(inp.closest('.lk-in'), 'Wachtwoord klopt niet');
    // Na 5 keer fout: steeds langer wachten
    if (this.fails >= 5) { this.until = Date.now() + 30000 * (this.fails - 4); this.msg('Te vaak fout. Wacht even en probeer het opnieuw.'); }
  },
  async tryBio(auto = false) {
    if (this.prompting) return;
    this.prompting = true; this.fresh = false;
    // Tijdens de vingerafdruk-/Face ID-melding kan de app even "weg" zijn; dat telt niet als verlaten
    this.hold(60000);
    try { if (await this.bioUse()) { this.prompting = false; this.hold(0); return this.open(); } }
    catch (e) { if (!auto) this.msg(`${this.bioName()} lukte niet. Gebruik je wachtwoord.`); }
    this.prompting = false; this.hold(0);
    // Op een telefoon niet zelf het toetsenbord openen: de knop voor vingerafdruk/Face ID blijft de hoofdroute
    if (!matchMedia('(pointer: coarse)').matches) $('#lkPw')?.focus();
  },
  /* Even niet vergrendelen bij het verlaten van de app: voor systeemvensters die Centje zelf opent
     (vingerafdruk instellen, bestand kiezen, inloggen met Google, installeren). hold(0) heft het op. */
  skip: 0,
  hold(ms = 120000) { this.skip = ms ? Date.now() + ms : 0; },
  open() {
    this.locked = false; this.fails = 0; this.until = 0; this.poke?.();
    const el = $('#lock');
    const done = () => { if (this.locked) return; el.hidden = true; el.innerHTML = ''; el.getAnimations().forEach(a => a.cancel()); };
    if (REDUCE) { document.documentElement.classList.remove('locked'); return done(); }
    unlockIntro(el, done);
  },
  async forgot() {
    if (!await ask({ title: 'Wachtwoord vergeten?', text: `Dan worden de gegevens op dit apparaat gewist${Sync.meta().on ? ' en word je uitgelogd. Log daarna opnieuw in met Google om je online gegevens terug te krijgen' : '. Heb je geen back-up of online sync, dan ben je ze kwijt'}. Het slot gaat eraf.`, ok: 'Wissen', danger: true })) return;
    try { if (Sync.meta().on) { const fb = await Sync.load(); await fb.auth.signOut(fb.A); } } catch (e) { }
    try { [KEY, LOCK_KEY, 'geld-sync', 'weken'].forEach(k => localStorage.removeItem(k)); } catch (e) { }
    location.reload();
  },
  /* Weg uit de app: standaard meteen op slot, zodat hij bij elke keer terugkomen (en ook in het
     app-overzicht van je telefoon) vergrendeld is. Terug in de app: meteen om vingerafdruk/Face ID vragen. */
  init() {
    document.addEventListener('visibilitychange', () => {
      if (!this.on()) return;
      if (this.locked) {
        if (!document.hidden && this.fresh && this.cfg.cred && this.bioOk) setTimeout(() => this.tryBio(true), 300);
        return;
      }
      if (Date.now() < this.skip) { if (!document.hidden) this.skip = 0; return; }   // terug uit het systeemvenster
      if (document.hidden) { this.away = Date.now(); if (!this.cfg.after) this.show(); }
      else if (this.away && Date.now() - this.away >= (this.cfg.after ?? 0) * 1000) this.show();
    });
    /* Op de computer: 30 seconden geen muis of toetsenbord → op slot. Op een telefoon niet
       (daar lees je vaak even zonder iets aan te raken; verlaten van de app vergrendelt al). */
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let t = 0;
      const poke = () => {
        clearTimeout(t);
        if (!this.on() || this.locked) return;
        t = setTimeout(() => {
          if (!this.on() || this.locked || document.hidden) return;
          if (Date.now() < this.skip) return poke();   // systeemvenster open (bestand kiezen, inloggen)
          this.show();
        }, IDLE_MS);
      };
      ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, poke, { passive: true, capture: true }));
      document.addEventListener('visibilitychange', poke);
      this.poke = poke; poke();
    }
    // Eerdere instelling (standaard 1 minuut) omzetten naar: elke keer vergrendelen
    if (this.cfg?.hash && !this.cfg.v) { this.cfg.after = 0; this.cfg.v = 2; this.store(); }
    // Een pagina die uit de cache van de browser terugkomt (terug-knop, app heropend) ook vergrendelen
    addEventListener('pageshow', e => { if (e.persisted && this.on() && !this.locked) this.show(); });
    this.bioCheck().then(() => {
      if (this.locked && this.cfg?.cred && this.bioOk && !$('#lkBio')) this.show();
      if (V.view === 'set') render();
    });
    if (this.on()) this.show(); else document.documentElement.classList.remove('locked');
  }
};

/* ============ Intro: van slot naar app ============
   Eenvoudig en kort, op telefoon en pc hetzelfde:
   1. Tekst en knoppen van het slot faden rustig weg; het logo blijft staan.
   2. Vanuit het logo groeit één gevulde lime cirkel tot hij het scherm vult.
   3. Daarin gaat de app als cirkel open, vanuit hetzelfde punt.
   4. Daarna de gewone opbouw van het scherm (begroeting, kaarten, bedragen, grafieken, menubalk). */
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)', EASE_PORTAL = 'cubic-bezier(.65,0,.25,1)';
function unlockIntro(el, done) {
  const logo = el.querySelector('.lk-logo'), lr = logo?.getBoundingClientRect();
  const vw = innerWidth, vh = innerHeight;
  const cx = lr?.width ? lr.left + lr.width / 2 : vw / 2, cy = lr?.width ? lr.top + lr.height / 2 : vh / 2;
  const far = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 20;   // tot de verste hoek
  const app = document.querySelector('.app'), nav = $('#nav');
  el.style.pointerEvents = 'none';
  app.classList.add('intro-app');   // app boven de cirkel, met eigen achtergrond
  document.documentElement.classList.remove('locked');

  // 1. Slot rustig weg (achtergrond iets later, zodat de cirkel eronder zichtbaar wordt)
  el.querySelectorAll('.lk-box > :not(.lk-logo)').forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease', fill: 'forwards' }));
  // Het logo komt een stukje naar je toe terwijl het verdwijnt (je beweegt naar voren)
  logo?.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 520, delay: 150, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  el.animate([{ backgroundColor: getComputedStyle(el).backgroundColor }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 10, delay: 150, fill: 'forwards' });

  // 2. Eén lime cirkel vanuit het logo
  const D = far * 2, mk = cls => { const n = document.createElement('div'); n.className = cls;
    Object.assign(n.style, { width: D + 'px', height: D + 'px', left: cx - far + 'px', top: cy - far + 'px' }); document.body.appendChild(n); return n; };
  const d = mk('lk-disc lime');
  d.animate([{ transform: `scale(${(lr?.width || 64) / 2 / far})` }, { transform: 'scale(1)' }], { duration: 700, delay: 120, easing: EASE_PORTAL, fill: 'both' });

  // 3. De app gaat als cirkel open vanuit hetzelfde punt en komt van net achter het scherm naar voren
  const P0 = 560, PD = 800, S0 = .88;
  [app, nav].forEach(t => {
    if (!t) return;
    const r = t.getBoundingClientRect(), ox = cx - r.left, oy = cy - r.top, o = `${ox}px ${oy}px`;
    t.animate([{ clipPath: `circle(0px at ${o})`, scale: String(S0), filter: 'blur(4px)', transformOrigin: o },
      { clipPath: `circle(${far}px at ${o})`, scale: '1', filter: 'blur(0px)', transformOrigin: o }],
      { duration: PD, delay: P0, easing: EASE_PORTAL, fill: 'backwards' });
  });
  // Diepte: de lime cirkel schuift langs je heen (wordt nog iets groter) ...
  d.animate([{ scale: '1' }, { scale: '1.15' }], { duration: PD, delay: P0, easing: EASE_PORTAL, fill: 'both' });
  // ... en de opening werpt een zachte schaduw op het lime (groeit precies mee met de opening)
  const sh = mk('lk-disc lk-shade');
  sh.animate([0, .2, .4, .6, .8, 1].map(p => ({ transform: `scale(${Math.max(.001, p * (S0 + (1 - S0) * p))})`, offset: p })),
    { duration: PD, delay: P0, easing: EASE_PORTAL, fill: 'both' });

  // 4. Opbouw van het scherm zodra de cirkel opengaat
  setTimeout(appIntro, P0 + 100);
  setTimeout(() => { d.remove(); sh.remove(); app.classList.remove('intro-app'); el.style.pointerEvents = ''; done(); }, P0 + PD + 40);
}
/* De app opnieuw laten binnenkomen, alsof hij net opent (zelfde gegevens, geen nieuwe opbouw) */
function appIntro() {
  if (REDUCE) return;
  const view = $('#view'), desk = isDesk();
  setTitle(V.view === 'home' ? greeting() : TITLES[V.view] || '', true);
  // Kaarten en rijen: de bestaande trapsgewijze instap
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  // Grafieken en balken opnieuw laten groeien
  view.querySelectorAll('.code i, .cols i, .dc-b i, .cbar-t i, .acc-bar i').forEach(n => n.getAnimations().forEach(a => { a.currentTime = 0; a.play(); }));
  // Bedragen tellen op vanaf nul
  view.querySelectorAll('.count').forEach(c => PREV.delete(c.dataset.k));
  setTimeout(() => animateCounts(view), 180);
  // Menubalk (telefoon: van onder, desktop: zijbalk van links) en de bediening bovenin
  $('#nav').animate(desk ? [{ translate: '-28px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }] : [{ translate: '0 36px', opacity: 0 }, { translate: '0 0', opacity: 1 }],
    { duration: 760, delay: desk ? 60 : 260, easing: EASE_OUT, fill: 'backwards' });
  $('#topX')?.animate([{ translate: '0 -10px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 620, delay: 200, easing: EASE_OUT, fill: 'backwards' });
  $('#topBtn')?.animate([{ scale: '.6', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 560, delay: 320, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
  setTimeout(moveNavPill, 50);
}

/* Instellingen: wachtwoord instellen of wijzigen. Wijzigen of uitzetten vraagt eerst het huidige wachtwoord. */
function lockSheet(mode = 'set') {
  const needOld = mode !== 'set';
  sheet(`${head(mode === 'off' ? 'Vergrendeling uitzetten' : mode === 'change' ? 'Wachtwoord wijzigen' : 'Wachtwoord instellen')}
    <form id="lkSet" autocomplete="on">
      <input type="text" name="username" value="Centje" autocomplete="username" hidden>
      <div class="fields">
        ${needOld ? '<label class="field"><span>Huidig</span><input id="pOld" type="password" autocomplete="current-password" placeholder="Wachtwoord"></label>' : ''}
        ${mode === 'off' ? '' : `<label class="field"><span>Nieuw</span><input id="pNew" type="password" autocomplete="new-password" placeholder="Minstens 4 tekens"></label>
        <label class="field"><span>Herhaal</span><input id="pRep" type="password" autocomplete="new-password" placeholder="Nog een keer"></label>`}
      </div>
      <p class="note">${mode === 'off' ? 'Centje opent daarna weer zonder wachtwoord op dit apparaat.' : 'Het wachtwoord geldt alleen voor dit apparaat en wordt niet gesynchroniseerd. Vergeet je het, dan kun je alleen de gegevens op dit apparaat wissen.'}</p>
      <div class="row-actions"><button class="btn ${mode === 'off' ? 'danger-pri' : 'pri'}" id="pSave">${mode === 'off' ? 'Uitzetten' : 'Opslaan'}</button></div>
    </form>`);
  setTimeout(() => (needOld ? $('#pOld') : $('#pNew'))?.focus(), 300);
  $('#lkSet').onsubmit = async e => {
    e.preventDefault();
    if (needOld && !await Lock.check($('#pOld').value)) { $('#pOld').value = ''; return bad($('#pOld').closest('.field'), 'Huidig wachtwoord klopt niet'); }
    if (mode === 'off') { Lock.cfg = null; Lock.store(); closeSheet(); render(); return toast('Vergrendeling uit'); }
    const pw = $('#pNew').value;
    if (pw.length < 4) return bad($('#pNew').closest('.field'), 'Minstens 4 tekens');
    if (pw !== $('#pRep').value) { $('#pRep').value = ''; return bad($('#pRep').closest('.field'), 'De wachtwoorden zijn niet gelijk'); }
    await Lock.setPw(pw); closeSheet(); render();
    toast(mode === 'set' ? 'Vergrendeling aan' : 'Wachtwoord gewijzigd');
    // Nieuw slot op een apparaat met vingerafdruk of Face ID: meteen aanbieden
    if (mode === 'set' && Lock.bioOk && !Lock.cfg.cred && await ask({ title: `Ook ${Lock.bioIn()} gebruiken?`, text: `Dan ontgrendel je Centje met ${Lock.bioIn()}. Je wachtwoord blijft werken als reserve.`, ok: 'Ja, instellen', cancel: 'Nu niet' })) {
      Lock.hold();
      try { await Lock.bioAdd(); toast(`${Lock.bioName()} aan`); } catch (e) { toast(`${Lock.bioName()} instellen lukte niet`); }
      Lock.hold(0); render();
    }
  };
}
function lockCard() {
  if (!window.crypto?.subtle) return '';   // alleen via https of localhost
  if (!Lock.on()) return `<section class="card"><div class="card-h"><h3>Vergrendeling</h3><span class="lbl">uit</span></div>
    <button class="btn sec full" data-act="lock-set">${icon('lock', 'i s')} Wachtwoord instellen</button>
    <p class="note">Centje vraagt dan om je wachtwoord${Lock.bioOk ? ` of ${Lock.bioIn()}` : ''} als je de app opent.</p></section>`;
  const after = String(Lock.cfg.after ?? 0);
  return `<section class="card"><div class="card-h"><h3>Vergrendeling</h3><span class="lbl">aan</span></div>
    <div class="fields lk-fields">
      ${Lock.bioOk ? `<label class="field"><span class="lk-l">${icon('fingerprint', 'i s')}${Lock.bioName()}</span><input type="checkbox" class="sw" id="sBio" ${Lock.cfg.cred ? 'checked' : ''}></label>` : ''}
      <div class="field lk-after"><span>Vergrendelen</span>${seg('lock-after', [['0', 'Direct'], ['60', '1 min'], ['300', '5 min']], after, 'lock-after')}</div>
    </div>
    <p class="note">${after === '0' ? 'Zodra je de app verlaat' : `Als je de app langer dan ${after === '60' ? '1 minuut' : '5 minuten'} niet gebruikt`}, en altijd bij het openen.${Lock.poke ? ' Op de computer ook na 30 seconden niks doen.' : ''}</p>
    <div class="actions lk-acts">
      <button class="btn sec" data-act="lock-now">${icon('lock', 'i s')} Nu vergrendelen</button>
      <button class="btn sec" data-act="lock-change">Wachtwoord wijzigen</button>
    </div>
    <button class="btn ghost full lk-off" data-act="lock-off">Vergrendeling uitzetten</button></section>`;
}

/* ============ Start ============ */
// Telefoon: onderbalk met vier tabbladen. Desktop: dezelfde knoppen in een zijbalk, plus merk, Instellingen en sync-status.
$('#nav').innerHTML = '<div class="nav-brand"><img src="icons/icon.svg" alt="" width="36" height="36"><b>Centje</b></div>'
  + [['home', 'home', 'Overzicht'], ['tx', 'list', 'Transacties'], ['vast', 'cal', 'Vast'], ['loon', 'clock', 'Loon']]
    .map(([v, ic, l]) => `<button data-nav="${v}" aria-label="${l}">${icon(ic)}<span>${l}</span></button>`).join('')
  + `<div class="nav-foot"><button data-nav="set" class="nav-set" aria-label="Instellingen">${icon('sliders')}<span>Instellingen</span></button><div id="navUser"></div></div>`
  + '<i class="nav-pill" aria-hidden="true"></i>';
if (V.view === 'set') V.view = 'home';   // de app opent altijd op een tabblad
buildTop();
render();
paintSync();
Lock.init();
Sync.start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
