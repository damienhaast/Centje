'use strict';
/* =========================================================
   Centje — tabblad Auto (aan te zetten bij Instellingen)
   Kosten: gewone transacties met categorie Auto of Benzine, plus oude kosten (S.carx) die alleen hier staan
   en niet meetellen in je saldo. Verder een takenlijst (S.todo) en een wensenlijst (S.wish).
   ========================================================= */
const CAR_PARTS = { int: ['Interieur', 'palette'], ext: ['Exterieur', 'car'], ond: ['Onderhoud', 'tools'], onv: ['Onverwacht', 'bolt'], vast: ['Vaste lasten', 'repeat'], benz: ['Benzine', 'fuel'], stor: ['Storing', 'bolt'], ov: ['Overig', 'more'] };
const COST_PARTS = ['int', 'ext', 'ond', 'onv', 'vast', 'ov'], TODO_PARTS = ['int', 'ext', 'ond', 'stor', 'ov'];
const TODO_ST = { todo: 'Te doen', busy: 'Bezig', done: 'Klaar' }, PRIO = { hoog: 'Hoog', midden: 'Midden', laag: 'Laag' };
const partOpts = l => l.map(k => [k, ...CAR_PARTS[k]]);

const isCar = x => !!x.part || (x.type === 'out' && (x.cat === 'auto' || x.cat === 'benzine'));
const partOf = x => CAR_PARTS[x.part] ? x.part : x.cat === 'benzine' ? 'benz' : x.src === 'rec' ? 'vast' : 'ov';
const carList = until => [...allTx(until).filter(isCar), ...S.carx.filter(c => c.date <= until).map(c => ({ type: 'out', amount: c.amount, date: c.date, part: c.part, desc: c.name, cat: 'auto', src: 'carx', key: 'carx:' + c.id }))]
  .sort((a, b) => b.date.localeCompare(a.date));
const dayY = s => fmtDay(s) + (s.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + s.slice(0, 4));

/* Open taken: waar je mee bezig bent eerst, dan op prioriteit en deadline */
function openTodos() {
  const ord = { busy: 0, todo: 1 }, po = { hoog: 0, midden: 1, laag: 2 };
  return S.todo.filter(x => x.status !== 'done').sort((a, b) => ord[a.status] - ord[b.status] || po[a.prio] - po[b.prio] || (a.due || '9').localeCompare(b.due || '9'));
}
function todoRow(x) {
  const t = today(), done = x.status === 'done';
  return `<div class="row todo ${x.status}" data-open="todo:${x.id}"><button class="chk" data-act="todo-ok" data-v="${x.id}" aria-pressed="${done}" aria-label="${esc(x.name)} ${done ? 'weer openzetten' : 'afvinken'}"></button>
    <button class="rt" data-act="todo" data-v="${x.id}"><b>${esc(x.name)}</b><small>${x.status === 'busy' ? '<span class="tag">bezig</span>' : ''}${!done && x.prio === 'hoog' ? '<span class="tag hi">hoog</span>' : ''}${[CAR_PARTS[x.part][0], x.due ? (x.due < t && !done ? 'te laat: ' : 'voor ') + dayY(x.due) : '', x.cost ? 'ca. ' + eur(x.cost) : ''].filter(Boolean).join(' · ')}</small></button></div>`;
}

function vAuto() {
  const t = today(), y = t.slice(0, 4), all = carList(t), list = V.cy === 'alles' ? all : all.filter(x => x.date.startsWith(y));
  const [inn, out] = sums(list), [, mOut] = sums(all.filter(x => x.date.startsWith(t.slice(0, 7)))), c = S.set.car;
  const parts = {}; list.filter(x => x.type === 'out').forEach(x => { const p = parts[partOf(x)] ||= { v: 0, n: 0 }; p.v += x.amount; p.n++; });
  const pl = Object.entries(parts).sort((a, b) => b[1].v - a[1].v), max = pl[0]?.[1].v || 1;
  const show = V.cAll ? list : list.slice(0, 8);

  const open = openTodos(), done = S.todo.filter(x => x.status === 'done');
  const wish = [...S.wish].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9)), wt = wish.reduce((s, w) => s + (w.price || 0), 0);
  const info = [['Kenteken', esc(c.plate)], ['Kilometerstand', esc(c.km)], ['APK geldig tot', c.apk ? dayY(c.apk) + (c.apk < t ? ' (verlopen)' : '') : ''], ['Laatste grote beurt', c.beurt ? dayY(c.beurt) : '']];

  return `<div class="au">
  <div class="au-c">
    <section class="card">
      <div class="card-h"><span class="lbl">${esc(c.name) || 'Mijn auto'}</span>${seg('cy', [['jaar', y], ['alles', 'Alles']], V.cy === 'alles' ? 'alles' : 'jaar', 'cy')}</div>
      <div class="big">${cnt(out - inn, 'au-tot')}</div>
      <div class="lbl">netto uitgegeven aan je auto</div>
      <div class="pills"><span class="pill">Uit <b>${eur(out)}</b></span><span class="pill">In <b>${eur(inn)}</b></span><span class="pill">${new Date().toLocaleDateString('nl-NL', { month: 'long' }).replace(/^./, m => m.toUpperCase())} <b>${eur(mOut)}</b></span></div>
      <div class="actions"><button class="btn pri" data-act="car-out">${icon('plus', 'i s')} Uitgave</button><button class="btn sec" data-act="car-in">${icon('plus', 'i s')} Inkomst</button></div>
    </section>
    <section class="card tight o1">
      <div class="card-h"><h3>Kosten</h3><span class="lbl">${list.length} ${list.length === 1 ? 'post' : 'posten'}</span></div>
      ${pl.length ? `<div class="cbars">${pl.map(([k, p]) => `<div class="cbar"><span class="cbar-i">${icon(CAR_PARTS[k][1], 'i s')}</span><span class="cbar-m"><span class="cbar-h"><span>${CAR_PARTS[k][0]}</span><b>${eur(p.v)}</b></span><span class="cbar-t"><i style="width:${Math.max(2, p.v / max * 100)}%"></i></span><small>${p.n}×</small></span></div>`).join('')}</div>` : ''}
      ${list.length ? `<div class="list au-l">${show.map(x => `<button class="row" data-open="${esc(x.key)}"><span class="av ${x.type === 'in' ? 'fill' : ''}">${icon(CAR_PARTS[partOf(x)][1], 'i s')}</span>
        <span class="rt"><b>${esc(x.desc || 'Auto')}</b><small>${x.src === 'rec' ? '<span class="tag">vast</span>' : ''}${dayY(x.date)} · ${CAR_PARTS[partOf(x)][0]}${x.src === 'carx' ? ' · alleen hier' : ''}</small></span>
        <span class="amt ${x.type}">${sgn(x.amount, x.type)}</span></button>`).join('')}</div>` : '<div class="empty">Nog geen kosten. Transacties met categorie Auto of Benzine komen hier vanzelf bij.</div>'}
      ${list.length > 8 ? `<button class="btn ghost full" data-act="car-more">${V.cAll ? 'Minder tonen' : `Alle ${list.length} tonen`}</button>` : ''}
    </section>
  </div>
  <div class="au-c">
    <section class="card tight">
      <div class="card-h"><h3>Taken</h3><button class="lnk" data-act="todo">${icon('plus', 'i xs')} Taak</button></div>
      ${open.length ? `<div class="list">${open.map(todoRow).join('')}</div>` : `<div class="empty">${done.length ? 'Alles is klaar.' : 'Schrijf hier op wat er nog aan je auto moet gebeuren.'}</div>`}
      ${done.length ? `<button class="btn ghost full" data-act="car-done">${V.cDone ? 'Klaar verbergen' : `Klaar (${done.length})`}</button>${V.cDone ? `<div class="list">${done.map(todoRow).join('')}</div>` : ''}` : ''}
    </section>
    <section class="card tight">
      <div class="card-h"><h3>Wensenlijst</h3><button class="lnk" data-act="wish">${icon('plus', 'i xs')} Wens</button></div>
      ${wish.length ? `<div class="list">${wish.map(w => `<button class="row" data-act="wish" data-v="${w.id}"><span class="av">${icon(CAR_PARTS[w.part][1], 'i s')}</span><span class="rt"><b>${esc(w.name)}</b><small>${CAR_PARTS[w.part][0]}${w.link ? ' · met link' : ''}</small></span><span class="amt">${w.price != null ? eur(w.price) : '<span class="ph">geen prijs</span>'}</span></button>`).join('')}</div>
        <div class="au-t"><span>Samen</span><b>${eur(wt)}</b></div>` : '<div class="empty">Dingen die je nog wilt kopen.</div>'}
    </section>
    <section class="card tight o2">
      <div class="card-h"><h3>Autogegevens</h3><button class="lnk" data-act="car-info">Aanpassen</button></div>
      <div class="au-i">${info.map(([k, v]) => `<div><span>${k}</span><b>${v || '—'}</b></div>`).join('')}</div>
    </section>
  </div></div>`;
}

/* Inkomst of uitgave voor de auto: het gewone venster, met de categorie en het onderdeel alvast gekozen */
const carTx = (type, pre = {}, done = null) => txSheet({ type, car: true, pre: { cat: type === 'out' ? 'auto' : null, ...pre }, done });

function todoSheet(x = null) {
  formSheet({
    title: x ? 'Taak bewerken' : 'Nieuwe taak', delTitle: 'Taak verwijderen?',
    fields: [{ k: 'name', label: 'Taak', val: x?.name, req: 'Geef de taak een naam' }, { k: 'due', label: 'Deadline', type: 'date', val: x?.due }, { k: 'cost', label: 'Kosten ca.', type: 'amt', val: x?.cost ?? null }, { k: 'note', label: 'Notitie', val: x?.note, ph: 'Optioneel', max: 300 }],
    chips: [{ k: 'status', label: 'Status', val: x?.status || 'todo', opts: Object.entries(TODO_ST) }, { k: 'prio', label: 'Prioriteit', val: x?.prio || 'midden', opts: Object.entries(PRIO) }, { k: 'part', label: 'Onderdeel', val: x?.part || 'ond', opts: partOpts(TODO_PARTS) }],
    html: x?.note ? `<p class="note">${esc(x.note)}</p>` : '',
    onSave: v => putItem('todo', { id: x?.id || uid(), ...v }), onDel: x && (() => dropItem('todo', x.id))
  });
}
function todoToggle(id) {
  const x = S.todo.find(y => y.id === id); if (!x) return;
  putItem('todo', { ...x, status: x.status === 'done' ? 'todo' : 'done' }); save(); render(); toast(x.status === 'done' ? 'Staat weer open' : 'Klaar');
}
function wishSheet(w = null) {
  formSheet({
    title: w ? 'Wens bewerken' : 'Nieuwe wens', delTitle: 'Wens verwijderen?',
    fields: [{ k: 'name', label: 'Product', val: w?.name, req: 'Geef het een naam' }, { k: 'price', label: 'Prijs', type: 'amt', val: w?.price ?? null }, { k: 'link', label: 'Link', val: w?.link, ph: 'https://', max: 1500 }],
    chips: [{ k: 'part', label: 'Onderdeel', val: w?.part || 'ext', opts: partOpts(['int', 'ext', 'ond', 'ov']) }],
    html: w ? `<div class="actions"><button class="btn sec" data-act="wish-buy" data-v="${w.id}">Gekocht</button>${w.link ? `<a class="btn sec" href="${esc(w.link)}" target="_blank" rel="noopener noreferrer">Bekijken</a>` : ''}</div><p class="note">Met "Gekocht" zet je hem bij je uitgaven en gaat hij van deze lijst af.</p>` : '',
    onSave: v => putItem('wish', normExtra({ wish: [{ id: w?.id || uid(), ...v }] }).wish[0]), onDel: w && (() => dropItem('wish', w.id))
  });
}
function wishBuy(id) { const w = S.wish.find(x => x.id === id); if (w) carTx('out', { amount: w.price || 0, desc: w.name.slice(0, 40), part: w.part }, () => dropItem('wish', id)); }
/* Oude kosten: tellen alleen mee op dit tabblad */
function carxSheet(x) {
  formSheet({
    title: 'Oude autokosten', delTitle: 'Kosten verwijderen?',
    fields: [{ k: 'name', label: 'Titel', val: x.name, req: 'Geef het een titel' }, { k: 'amount', label: 'Bedrag', type: 'amt', val: x.amount, req: 'Vul een bedrag in' }, { k: 'date', label: 'Datum', type: 'date', val: x.date, req: 'Kies een datum' }],
    chips: [{ k: 'part', label: 'Onderdeel', val: x.part, opts: partOpts(COST_PARTS) }], note: 'Deze kosten staan alleen bij Auto en tellen niet mee in je saldo.',
    onSave: v => putItem('carx', { id: x.id, ...v }), onDel: () => dropItem('carx', x.id)
  });
}
function carInfoSheet() {
  const c = S.set.car;
  formSheet({
    title: 'Autogegevens',
    fields: [{ k: 'name', label: 'Auto', val: c.name, ph: 'Merk en model', max: 60 }, { k: 'plate', label: 'Kenteken', val: c.plate, max: 12 }, { k: 'km', label: 'Km-stand', val: c.km, max: 12 }, { k: 'apk', label: 'APK tot', type: 'date', val: c.apk }, { k: 'beurt', label: 'Grote beurt', type: 'date', val: c.beurt }],
    note: 'Verzekering en wegenbelasting zet je bij Vast, met categorie Auto. Dan tellen ze hier vanzelf mee.',
    onSave: v => { S.set.car = normCar(v); }
  });
}
/* Autobestand (bijvoorbeeld uit Notion): voegt toe wat er nog niet staat, de rest blijft zoals het is */
async function importCar(d) {
  const n = normExtra(d), add = ['carx', 'todo', 'wish'].map(k => [k, n[k].filter(x => !S[k].some(y => y.id === x.id))]);
  const [c, t, w] = add.map(([, l]) => l.length);
  if (!await ask({ title: 'Autogegevens importeren?', text: `${c} kosten, ${t} taken en ${w} wensen komen erbij op het tabblad Auto. Je saldo en transacties veranderen niet.`, ok: 'Importeren' })) return;
  add.forEach(([k, l]) => { S[k] = [...S[k], ...l]; });
  if (!S.set.car.name) S.set.car = { ...S.set.car, name: normCar(d.car).name };
  S.set.auto = true; save(); go('auto'); toast('Autogegevens geïmporteerd');
}
