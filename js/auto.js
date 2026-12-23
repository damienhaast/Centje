'use strict';
/* =========================================================
   Centje — tabblad Auto (aan te zetten bij Instellingen)
   Kosten: gewone transacties met categorie Auto of Benzine, plus oude kosten (S.carx) die alleen hier staan
   en niet meetellen in je saldo. Verder een takenlijst (S.todo) en een wensenlijst (S.wish).
   ========================================================= */
const CAR_PARTS = { int: ['Interieur', 'palette'], ext: ['Exterieur', 'car'], ond: ['Onderhoud', 'tools'], onv: ['Onverwacht', 'bolt'], vast: ['Vaste lasten', 'repeat'], benz: ['Benzine', 'fuel'], stor: ['Storing', 'bolt'], ov: ['Overig', 'more'] };
const COST_PARTS = ['int', 'ext'], TODO_PARTS = ['int', 'ext', 'ond', 'stor', 'ov'];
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

/* Kosten en wensen staan in twee tabbladen. Wat bij geen van beide hoort (benzine, verzekering) krijgt een derde
   tabblad Overig, dat er alleen is als er iets in staat; anders zou het wel meetellen maar nergens te zien zijn. */
const sideOf = p => p === 'int' || p === 'ext' ? p : 'ov';
function carTabs(key, items, part) {
  const has = items.some(x => sideOf(part(x)) === 'ov'), cur = V[key] === 'ext' || (V[key] === 'ov' && has) ? V[key] : 'int';
  return { cur, list: items.filter(x => sideOf(part(x)) === cur), html: seg(key, [['int', 'Interieur'], ['ext', 'Exterieur'], ...(has ? [['ov', 'Overig']] : [])], cur, key, 'full') };
}

function vAuto() {
  const t = today(), y = t.slice(0, 4), all = carList(t), list = V.cy === 'alles' ? all : all.filter(x => x.date.startsWith(y));
  const [inn, out] = sums(list), [, mOut] = sums(all.filter(x => x.date.startsWith(t.slice(0, 7)))), c = S.set.car;
  const K = carTabs('ckt', list, partOf), show = V.cAll ? K.list : K.list.slice(0, 8), [kIn, kOut] = sums(K.list);

  const open = openTodos(), done = S.todo.filter(x => x.status === 'done');
  const W = carTabs('cwt', [...S.wish].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9)), w => w.part), wt = W.list.reduce((s, w) => s + (w.price || 0), 0);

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
      <div class="card-h"><h3>Kosten</h3><button class="lnk" data-act="car-cost">${icon('plus', 'i xs')} Kosten</button></div>
      ${K.html}
      ${K.list.length ? `<div class="list">${show.map(x => `<button class="row" data-open="${esc(x.key)}"><span class="av ${x.type === 'in' ? 'fill' : ''}">${icon(CAR_PARTS[partOf(x)][1], 'i s')}</span>
        <span class="rt"><b>${esc(x.desc || 'Auto')}</b><small>${x.src === 'rec' ? '<span class="tag">vast</span>' : ''}${dayY(x.date)}${x.src === 'carx' ? ' · alleen hier' : ''}</small></span>
        <span class="amt ${x.type}">${sgn(x.amount, x.type)}</span></button>`).join('')}</div>` : '<div class="empty">Nog geen kosten.</div>'}
      ${K.list.length > 8 ? `<button class="btn ghost full" data-act="car-more">${V.cAll ? 'Minder tonen' : `Alle ${K.list.length} tonen`}</button>` : ''}
      ${K.list.length ? `<div class="au-t"><span>Samen</span><b>${kOut - kIn < -0.004 ? '−' : ''}${eur(Math.abs(kOut - kIn))}</b></div>` : ''}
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
      ${W.html}
      ${W.list.length ? `<div class="list">${W.list.map(w => `<button class="row" data-act="wish" data-v="${w.id}"><span class="av">${icon(CAR_PARTS[w.part][1], 'i s')}</span><span class="rt"><b>${esc(w.name)}</b>${w.link ? '<small>met link</small>' : ''}</span><span class="amt">${w.price != null ? eur(w.price) : '<span class="ph">geen prijs</span>'}</span></button>`).join('')}</div>
        <div class="au-t"><span>Samen</span><b>${eur(wt)}</b></div>` : '<div class="empty">Dingen die je nog wilt kopen.</div>'}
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
    chips: [{ k: 'part', label: 'Onderdeel', val: w?.part || (V.cwt === 'ext' ? 'ext' : 'int'), opts: partOpts(COST_PARTS) }],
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
/* Autobestand (bijvoorbeeld uit Notion): voegt toe wat er nog niet staat, de rest blijft zoals het is */
async function importCar(d) {
  const n = normExtra(d), add = ['carx', 'todo', 'wish'].map(k => [k, n[k].filter(x => !S[k].some(y => y.id === x.id))]);
  const [c, t, w] = add.map(([, l]) => l.length);
  if (!await ask({ title: 'Autogegevens importeren?', text: `${c} kosten, ${t} taken en ${w} wensen komen erbij op het tabblad Auto. Je saldo en transacties veranderen niet.`, ok: 'Importeren' })) return;
  add.forEach(([k, l]) => { S[k] = [...S[k], ...l]; });
  if (!S.set.car.name) S.set.car = { ...S.set.car, name: normCar(d.car).name };
  S.set.auto = true; save(); go('auto'); toast('Autogegevens geïmporteerd');
}
