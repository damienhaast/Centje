'use strict';
/* =========================================================
   Centje — kaarten op Overzicht: zelf kiezen, verslepen en verbergen
   S.set.home = de zichtbare kaarten op volgorde (null = standaard). De kaart met het resultaat en de
   periode staat altijd bovenaan, want daarmee blader je door de maanden.
   ========================================================= */
const HOME = {
  flow: ['Cashflow', 'chart'], acc: ['Rekeningen', 'wallet'], soon: ['Binnenkort', 'cal'], budget: ['Budgetten', 'receipt'], goals: ['Spaardoelen', 'piggy'],
  in: ['Inkomsten per categorie', 'up'], out: ['Uitgaven per categorie', 'down'],
  // staan standaard uit
  free: ['Vrij te besteden', 'euro'], last: ['Laatste transacties', 'list'], todo: ['Taken voor de auto', 'car']
};
const HOME_DEF = ['flow', 'acc', 'soon', 'budget', 'goals', 'in', 'out'];
const normHome = l => (Array.isArray(l) ? [...new Set(l)].filter(k => typeof k === 'string' && Object.hasOwn(HOME, k)) : null);
const homeIds = () => (S.set.home || HOME_DEF).filter(k => k !== 'todo' || S.set.auto);
const homeEditBtn = () => `<button class="btn ghost full" data-act="home-edit">${icon('sliders', 'i s')} Kaarten aanpassen</button>`;

function freeCard() {
  const act = activeRec(), m = mainAcc().id, sum = f => act.reduce((s, r) => s + f(r) * monthly(r), 0);
  const a = sum(r => r.type === 'in' ? 1 : 0), b = sum(r => r.type === 'out' ? 1 : 0), c = sum(r => r.type !== 'tr' ? 0 : r.from === m ? 1 : r.to === m ? -1 : 0);
  return `<section class="card tight"><div class="card-h"><h3>Vrij te besteden</h3><span class="lbl">per maand</span></div>
    <div class="hc-n">${a - b - c < -0.004 ? '−' : ''}${eur(Math.abs(a - b - c))}</div><p class="note hc-s">${eur(a)} vast in, ${eur(b)} vast uit${Math.abs(c) > 0.004 ? `, ${eur(c)} sparen` : ''}</p></section>`;
}
function lastCard() {
  const l = allTx(today()).slice(0, 5);
  return `<section class="card tight"><div class="card-h"><h3>Laatste transacties</h3><button class="lnk" data-nav="tx">Alles</button></div>
    ${l.length ? `<div class="list">${l.map(x => row(x)).join('')}</div>` : '<div class="empty">Nog geen transacties.</div>'}</section>`;
}
function homeTodoCard() {
  const l = openTodos();
  return `<section class="card tight"><div class="card-h"><h3>Taken voor de auto</h3><button class="lnk" data-nav="auto">${l.length > 4 ? `Alle ${l.length}` : 'Open'}</button></div>
    ${l.length ? `<div class="list">${l.slice(0, 4).map(todoRow).join('')}</div>` : '<div class="empty">Alles is klaar.</div>'}</section>`;
}
/* cards = de kaarten die per scherm verschillen (telefoon of computer); de rest is overal gelijk */
function homeCards(cards, inP) {
  const all = { soon: soonCard, budget: () => budgetCard(inP), goals: goalsCard, free: freeCard, last: lastCard, todo: homeTodoCard, ...cards };
  return homeIds().map(k => [k, all[k]()]).filter(([, h]) => h);
}

/* Computer: Cashflow is breed, met de kaart die erna komt (standaard Rekeningen) er smal naast */
function deskCards(l) {
  const box = ([k, h]) => `<div class="hc h-${k}">${h}</div>`, i = l.findIndex(([k]) => k === 'flow');
  return l.map((c, j) => i > -1 && j === i + 1 ? '' : j !== i ? box(c) : l[i + 1] ? `<div class="dcols">${box(c)}${box(l[i + 1])}</div>` : `<div class="dcols solo">${box(c)}</div>`).join('');
}

/* ============ Venster om kaarten te kiezen ============ */
function homeSheet() {
  let ids = homeIds();
  const paint = () => {
    const off = Object.keys(HOME).filter(k => !ids.includes(k) && (k !== 'todo' || S.set.auto));
    const line = (k, on) => `<div class="hs-r" data-id="${k}">${on ? `<button type="button" class="hs-g" aria-label="${HOME[k][0]} verplaatsen: sleep, of gebruik pijl omhoog en omlaag"><i></i><i></i><i></i></button>` : ''}
      <span class="hs-i">${icon(HOME[k][1], 'i s')}</span><b>${HOME[k][0]}</b>
      <button type="button" class="circle sm" data-${on ? 'off' : 'on'}="${k}" aria-label="${HOME[k][0]} ${on ? 'verbergen' : 'toevoegen'}">${icon(on ? 'eyeOff' : 'plus', 'i s')}</button></div>`;
    $('#hsBody').innerHTML = `<div class="sec-t" style="margin-top:0">Op je overzicht</div>
      <div class="hs" id="hsOn">${ids.map(k => line(k, true)).join('') || '<div class="empty" style="padding:18px 0">Geen kaarten. Voeg er hieronder een toe.</div>'}</div>
      ${off.length ? `<div class="sec-t">Toevoegen</div><div class="hs">${off.map(k => line(k, false)).join('')}</div>` : ''}`;
  };
  const store = () => { S.set.home = S.set.home?.includes('todo') && !S.set.auto ? [...ids, 'todo'] : [...ids]; save(); render(); };
  sheet(`${head('Kaarten')}<div id="hsBody"></div><p class="note">Sleep aan de streepjes om te verplaatsen. Een verborgen kaart raakt niets kwijt.</p>
    <div class="row-actions"><button class="btn sec" id="hsDef">Standaard</button><button class="btn pri" data-close>Klaar</button></div>`);
  paint();
  const body = $('#hsBody');
  body.onclick = e => {
    const b = e.target.closest('[data-off],[data-on]'); if (!b) return;
    ids = b.dataset.off ? ids.filter(k => k !== b.dataset.off) : [...ids, b.dataset.on];
    paint(); store();
  };
  body.onkeydown = e => {
    const g = e.target.closest('.hs-g'), d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!g || !d) return;
    e.preventDefault(); const k = g.parentNode.dataset.id, i = ids.indexOf(k), j = i + d; if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; paint(); store(); body.querySelector(`[data-id="${k}"] .hs-g`).focus();
  };
  // Slepen: de rij volgt je vinger of muis en wisselt van plek zodra hij over de helft van zijn buur is
  body.onpointerdown = e => {
    const g = e.target.closest('.hs-g'); if (!g || e.button) return;
    e.preventDefault(); g.focus({ preventScroll: true });
    const r = g.parentNode, box = r.parentNode; let y0 = e.clientY;
    r.classList.add('drag');
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      const dy = ev.clientY - y0, n = dy > 0 ? r.nextElementSibling : r.previousElementSibling;
      if (n && Math.abs(dy) > n.offsetHeight / 2) { const top = r.offsetTop; dy > 0 ? n.after(r) : n.before(r); y0 += r.offsetTop - top; }
      r.style.transform = `translateY(${ev.clientY - y0}px)`;
    };
    const end = ev => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      r.classList.remove('drag'); r.style.transform = '';
      const now = [...box.children].map(x => x.dataset.id); if (now.join() !== ids.join()) { ids = now; store(); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };
  $('#hsDef').onclick = () => { S.set.home = null; ids = homeIds(); paint(); save(); render(); };
}
