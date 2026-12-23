'use strict';
/* =========================================================
   Centje — budgetten, spaardoelen en "Binnenkort"
   Wordt vóór app.js geladen; gebruikt de helpers uit app.js pas als er iets getekend wordt.
   ========================================================= */

/* Lijsten die later aan Centje zijn toegevoegd. Alles heeft een id, zodat samenvoegen bij het synchroniseren werkt. */
const EXTRA_KEYS = ['goals', 'budg', 'carx', 'todo', 'wish'];
function normExtra(d) {
  const arr = k => (Array.isArray(d?.[k]) ? d[k] : []).filter(x => x && typeof x.id === 'string' && /^[\w-]+$/.test(x.id));
  const s = (v, n = 80) => String(v ?? '').trim().slice(0, n);
  const amt = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);
  const day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  return {
    goals: arr('goals').filter(x => s(x.name) && amt(x.target)).map(x => ({ id: x.id, name: s(x.name, 40), target: x.target, date: day(x.date), acc: typeof x.acc === 'string' ? x.acc : '', have: amt(x.have) || 0 })),
    budg: arr('budg').filter(x => amt(x.amt)).map(x => ({ id: x.id, amt: x.amt })),
    carx: arr('carx').filter(x => s(x.name) && amt(x.amount) != null && day(x.date)).map(x => ({ id: x.id, name: s(x.name), amount: x.amount, date: x.date, part: CAR_PARTS[x.part] ? x.part : 'ov' })),
    todo: arr('todo').filter(x => s(x.name)).map(x => ({ id: x.id, name: s(x.name), status: TODO_ST[x.status] ? x.status : 'todo', prio: PRIO[x.prio] ? x.prio : 'midden', part: TODO_PARTS.includes(x.part) ? x.part : 'ov', due: day(x.due), cost: amt(x.cost), note: s(x.note, 300) })),
    wish: arr('wish').filter(x => s(x.name)).map(x => ({ id: x.id, name: s(x.name), price: amt(x.price), part: CAR_PARTS[x.part] ? x.part : 'ov', link: /^https?:\/\//i.test(x.link || '') ? String(x.link).slice(0, 1500) : '' }))
  };
}
const normCar = c => Object.fromEntries(['name', 'plate', 'km', 'apk', 'beurt'].map(k => [k, String(c?.[k] ?? '').slice(0, 60)]));
/* Online opgeslagen door een oudere versie die deze lijsten niet kent? Dan die van dit apparaat houden. */
function keepNew(raw) {
  const o = { ...raw };
  ['cats', ...EXTRA_KEYS].forEach(k => { if (!o[k]) o[k] = S[k]; });
  if (typeof o.set?.auto !== 'boolean') o.set = { ...o.set, auto: S.set.auto, car: S.set.car };
  if (o.set.home === undefined) o.set = { ...o.set, home: S.set.home };
  if (o.set.homeW === undefined) o.set = { ...o.set, homeW: S.set.homeW };
  return o;
}

/* ============ Klein formulier in een la ============
   fields: [{ k, label, type: text|amt|date, val, ph, max }], chips: [{ k, label, opts: [[id, naam, icoon]], val }]
   onSave krijgt alle waarden en geeft een foutmelding terug als er iets mist. */
function formSheet(o) {
  const pick = {}; (o.chips || []).forEach(c => pick[c.k] = c.val);
  sheet(`${head(o.title)}
    <div class="fields">${o.fields.map(f => f.type === 'date' ? dateField('x_' + f.k, f.label, { optional: true })
      : `<label class="field"><span>${f.label}</span><input id="x_${f.k}" autocomplete="off" ${f.type === 'amt' ? 'inputmode="decimal"' : ''} maxlength="${f.max || 80}" placeholder="${esc(f.ph || (f.type === 'amt' ? '€ 0,00' : ''))}"></label>`).join('')}</div>
    ${(o.chips || []).map(c => `<div class="sec-t">${c.label}</div><div class="chips" data-chips="${c.k}">${c.opts.map(([id, n, ic]) => `<button type="button" class="chip ${c.val === id ? 'on' : ''}" data-c="${esc(id)}">${ic ? icon(ic) : ''}${esc(n)}</button>`).join('')}</div>`).join('')}
    ${o.note ? `<p class="note">${o.note}</p>` : ''}${o.html || ''}
    <div class="row-actions">${o.onDel ? `<button class="btn danger icon" id="xDel" aria-label="Verwijderen">${icon('trash', 'i s')}</button>` : ''}<button class="btn pri" id="xSave">Opslaan</button></div>`);
  o.fields.forEach(f => { $('#x_' + f.k).value = f.val == null ? '' : f.type === 'amt' ? num(f.val).replace(/\./g, '') : f.val; });
  refreshDates();
  document.querySelectorAll('#sheet [data-chips]').forEach(box => box.onclick = e => {
    const b = e.target.closest('[data-c]'); if (!b) return; pick[box.dataset.chips] = b.dataset.c;
    box.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#xSave').onclick = () => {
    const v = { ...pick };
    for (const f of o.fields) {
      const el = $('#x_' + f.k), raw = el.value.trim();
      if (f.type === 'amt') { v[f.k] = raw === '' ? null : Math.round(parseAmt(raw.replace('€', '')) * 100) / 100; if (raw !== '' && !(v[f.k] >= 0)) return bad(el, 'Dit bedrag klopt niet'); }
      else v[f.k] = raw;
      if (f.req && (v[f.k] === '' || v[f.k] == null || v[f.k] === 0)) return bad(el, f.req);
    }
    o.onSave(v); save(); closeSheet(); render(); toast('Opgeslagen');
  };
  if ($('#xDel')) $('#xDel').onclick = async () => {
    if (!await ask({ title: o.delTitle || 'Verwijderen?', text: 'Dit kun je niet ongedaan maken.', ok: 'Verwijderen', danger: true })) return;
    o.onDel(); save(); closeSheet(); render(); toast('Verwijderd');
  };
}
/* Een item in een lijst van S vervangen of toevoegen */
const putItem = (k, x) => { S[k] = S[k].some(y => y.id === x.id) ? S[k].map(y => y.id === x.id ? x : y) : [...S[k], x]; };
const dropItem = (k, id) => { S[k] = S[k].filter(y => y.id !== id); };

/* ============ Binnenkort: vaste posten van de komende 14 dagen ============ */
function soonCard() {
  const t = today(); if (V.period !== 'maand' || V.pm !== t.slice(0, 7)) return '';
  const l = allTx(addDays(t, 14)).filter(x => x.src === 'rec' && x.date > t).reverse();
  // Leeg? Alleen tonen als je zelf voor deze kaart hebt gekozen
  if (!l.length) return S.set.home ? '<section class="card tight"><div class="card-h"><h3>Binnenkort</h3></div><div class="empty">Geen vaste posten in de komende 14 dagen.</div></section>' : '';
  const [a, b] = sums(l);
  return `<section class="card tight"><div class="card-h"><h3>Binnenkort</h3><span class="lbl">${[a ? '+' + eur(a) : '', b ? '−' + eur(b) : ''].filter(Boolean).join(' · ') || '14 dagen'}</span></div>
    <div class="list">${l.map(x => row(x)).join('')}</div></section>`;
}

/* ============ Budget per categorie (per maand) ============ */
function budgetCard(inP) {
  if (V.period !== 'maand') return '';
  const spent = Object.fromEntries(catList(inP, 'out').map(([c, x]) => [c, x.v]));
  const l = S.budg.filter(b => hasCat('out', b.id)).map(b => ({ ...b, v: spent[b.id] || 0 })).sort((a, b) => b.v / b.amt - a.v / a.amt);
  return `<section class="card tight"><div class="card-h"><h3>Budgetten</h3><button class="lnk" data-act="budget">${l.length ? 'Aanpassen' : 'Instellen'}</button></div>
    ${l.length ? `<div class="cbars">${l.map(b => { const [name, ic] = catInfo(b.id), over = b.v > b.amt + 0.004;
      return `<button class="cbar" data-act="cat" data-v="${b.id}"><span class="cbar-i">${icon(ic, 'i s')}</span>
        <span class="cbar-m"><span class="cbar-h"><span class="tn">${esc(name)}</span><b>${eur(b.v)} <em>van ${eur(b.amt)}</em></b></span>
          <span class="cbar-t"><i class="${over ? 'over' : ''}" style="width:${Math.min(100, b.v / b.amt * 100)}%"></i></span>
          <small class="${over ? 'over' : ''}">${over ? `${eur(b.v - b.amt)} te veel` : `nog ${eur(b.amt - b.v)}`}</small></span></button>`; }).join('')}</div>`
      : '<div class="empty">Stel per categorie in wat je per maand wilt uitgeven.</div>'}</section>`;
}
function budgetSheet() {
  const cur = Object.fromEntries(S.budg.map(b => [b.id, b.amt])), cats = catsOf('out');
  formSheet({
    title: 'Budget per maand', note: 'Laat leeg voor geen budget. Vaste lasten in een categorie tellen ook mee.',
    fields: cats.map(c => ({ k: c.id, label: esc(c.name), type: 'amt', val: cur[c.id] ?? null, ph: 'geen' })),
    onSave: v => { S.budg = [...S.budg.filter(b => !cats.some(c => c.id === b.id)), ...cats.filter(c => v[c.id] > 0).map(c => ({ id: c.id, amt: v[c.id] }))]; }
  });
}

/* ============ Spaardoelen ============ */
function goalInfo(g, list) {
  const a = accById(g.acc), have = a ? balAt(a, today(), list) : g.have, h = Math.max(0, have || 0), rest = Math.max(0, g.target - h);
  let per = null;
  if (g.date && rest > 0) { const n = parseD(g.date), t = new Date(); per = rest / Math.max(1, (n.getFullYear() - t.getFullYear()) * 12 + n.getMonth() - t.getMonth()); }
  return { a, known: have != null, h, rest, per, late: !!g.date && g.date < today() && rest > 0, pct: Math.min(100, h / g.target * 100) };
}
/* De klasse "acc" laat het oogje van Rekeningen ook hier de bedragen verbergen: een doel kan je saldo laten zien */
function goalsCard() {
  const list = S.goals.length ? txForBal(today()) : [];
  return `<section class="card tight acc goals ${V.hide ? 'hid' : ''}"><div class="card-h"><h3>Spaardoelen</h3><button class="lnk" data-act="goal">${icon('plus', 'i xs')} Doel</button></div>
    ${S.goals.length ? `<div class="cbars">${S.goals.map(g => { const i = goalInfo(g, list);
      const sub = !i.known ? 'vul eerst het saldo van je spaarrekening in' : i.rest <= 0 ? 'gehaald' : i.late ? 'datum is voorbij'
        : i.per ? `${hv(eur(i.per), '€ ••')} per maand tot ${parseD(g.date).toLocaleDateString('nl-NL', { month: 'short', year: 'numeric' })}` : `nog ${hv(eur(i.rest), '€ ••')}`;
      return `<button class="cbar" data-act="goal" data-v="${g.id}"><span class="cbar-i">${icon(i.known && i.rest <= 0 ? 'star' : 'piggy', 'i s')}</span>
        <span class="cbar-m"><span class="cbar-h"><span class="tn">${esc(g.name)}</span><b>${hv(eur(i.h), '€ ••')} <em>van ${eur(g.target)}</em></b></span>
          <span class="cbar-t"><i class="in" style="width:${i.pct}%"></i></span><small>${Math.floor(i.pct)}% · ${sub}</small></span></button>`; }).join('')}</div>`
      : '<div class="empty">Bijvoorbeeld een vakantie of een buffer.</div>'}</section>`;
}
function goalSheet(g = null) {
  const free = spaarAccs().find(a => a.bal != null && !S.goals.some(x => x.acc === a.id));
  formSheet({
    title: g ? 'Spaardoel bewerken' : 'Nieuw spaardoel', delTitle: 'Spaardoel verwijderen?',
    fields: [{ k: 'name', label: 'Doel', val: g?.name, ph: 'Bijv. vakantie', max: 40, req: 'Geef het doel een naam' }, { k: 'target', label: 'Bedrag', type: 'amt', val: g?.target ?? null, req: 'Vul een bedrag in' },
      { k: 'date', label: 'Klaar op', type: 'date', val: g?.date }, { k: 'have', label: 'Al gespaard', type: 'amt', val: g?.have || null }],
    chips: [{ k: 'acc', label: 'Hoeveel je al hebt', val: g ? (accById(g.acc) ? g.acc : '') : free?.id || '', opts: [...spaarAccs().map(a => [a.id, a.name, 'piggy']), ['', 'Zelf bijhouden', 'euro']] }],
    note: 'Kies je een spaarrekening, dan telt het hele saldo daarvan mee en wordt "Al gespaard" niet gebruikt.',
    onSave: v => putItem('goals', { id: g?.id || uid(), name: v.name, target: v.target, date: v.date, acc: v.acc, have: v.have || 0 }),
    onDel: g && (() => dropItem('goals', g.id))
  });
}

/* ============ Zoeken in alle transacties (telefoon) ============ */
function txFound(q) {
  const id = txView(), hit = onAcc(allTx(today()), id).filter(x => (V.filter === 'all' || x.type === V.filter)
    && norm([x.desc || (x.type === 'tr' ? trName(x) : ''), catInfo(x.cat)[0], x.amount.toFixed(2).replace('.', ',')].join(' ')).includes(q));
  if (!hit.length) return '<div class="empty" style="padding-top:4px">Niets gevonden.</div>';
  let html = '', last = '';
  hit.slice(0, 150).forEach(x => { const k = x.date.slice(0, 7); if (k !== last) { html += `${last ? '</div>' : ''}<div class="mhead"><span>${parseD(k + '-01').toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })}</span></div><div class="list">`; last = k; } html += row(x, { acc: id === 'all' ? null : id }); });
  return html + '</div>' + (hit.length > 150 ? '<p class="note">Alleen de nieuwste 150 staan hier.</p>' : '');
}
function bindTxSearch() {
  const s = $('#txSearchM'); if (!s) return;
  if (s.value !== (V.q || '')) s.value = V.q || '';
  s.oninput = () => { V.q = s.value; render(); };
}
