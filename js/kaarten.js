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
/* Breedte op de computer, in zesden van een rij. Zo passen de kaarten altijd precies naast elkaar. */
const WIDTHS = { 2: ['⅓', 'een derde'], 3: ['½', 'de helft'], 4: ['⅔', 'twee derde'], 6: ['1', 'hele rij'] };
const W_DEF = { flow: 4, in: 3, out: 3 };
const normHomeW = w => Object.fromEntries(Object.keys(HOME).filter(k => WIDTHS[w?.[k]]).map(k => [k, +w[k]]));
const wOf = k => S.set.homeW[k] || W_DEF[k] || 2;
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

/* Rijen vullen: past een kaart niet meer, dan begint een nieuwe rij. Wat in een rij overblijft gaat naar de smalste kaarten. */
function homeSpans(ids) {
  const out = {}; let line = [], used = 0;
  const flush = () => { while (line.length && used < 6) { const k = line.reduce((a, b) => out[b] < out[a] ? b : a); out[k]++; used++; } line = []; used = 0; };
  ids.forEach(k => { const w = wOf(k); if (used + w > 6) flush(); out[k] = w; line.push(k); used += w; });
  flush(); return out;
}
function setHome(ids) { S.set.home = S.set.home?.includes('todo') && !S.set.auto && !ids.includes('todo') ? [...ids, 'todo'] : [...ids]; save(); render(); }

/* ============ Computer: slepen en schalen op het dashboard zelf ============ */
function deskCards(l) {
  const html = Object.fromEntries(l), ids = V.edit ? homeIds() : l.map(([k]) => k), sp = homeSpans(ids);
  const bar = k => `<div class="hc-bar"><button type="button" class="hc-b" data-hmove="${k}" aria-label="${HOME[k][0]} verplaatsen: sleep, of gebruik de pijltjes">${icon('transfer', 'i s')}</button>
      ${Object.entries(WIDTHS).map(([w, [t, n]]) => `<button type="button" class="hc-b ${wOf(k) === +w ? 'on' : ''}" data-hw="${w}" aria-pressed="${wOf(k) === +w}" aria-label="${HOME[k][0]}: ${n}" title="${n}">${t}</button>`).join('')}
      <button type="button" class="hc-b" data-hoff="${k}" aria-label="${HOME[k][0]} verbergen" title="Verbergen">${icon('eyeOff', 'i s')}</button></div><span class="hc-rs" title="Sleep om de breedte te wijzigen"></span>`;
  const cards = ids.map(k => `<div class="hc" data-id="${k}" style="grid-column:span ${sp[k]}"><div class="hc-c" ${V.edit ? 'inert' : ''}>${html[k] || `<section class="card tight"><div class="card-h"><h3>${HOME[k][0]}</h3></div><div class="empty">In deze periode leeg.</div></section>`}</div>${V.edit ? bar(k) : ''}</div>`).join('');
  if (!V.edit) return `<div class="hcards">${cards}</div>${homeEditBtn()}`;
  const off = Object.keys(HOME).filter(k => !ids.includes(k) && (k !== 'todo' || S.set.auto));
  return `<div class="hcards edit">${cards}</div>
    <div class="hc-dock"><div class="hc-add">${off.length ? off.map(k => `<button type="button" class="chip" data-hon="${k}">${icon('plus', 'i xs')}${HOME[k][0]}</button>`).join('') : '<span>Alle kaarten staan op je overzicht.</span>'}</div>
      <button class="btn sec" data-hdef="1">Standaard</button><button class="btn pri" data-act="home-edit">Klaar</button></div>`;
}
function bindHomeEdit() {
  const box = $('.hcards.edit'); if (!box) return;
  const now = () => [...box.children].map(x => x.dataset.id);
  const setW = (k, w) => { S.set.homeW = normHomeW({ ...S.set.homeW, [k]: w }); };
  // Nieuwe plekken en breedtes toepassen; elke kaart glijdt van zijn oude naar zijn nieuwe plek
  const place = (change, skip) => {
    const el = [...box.children], was = el.map(x => x.getBoundingClientRect()); change();
    const sp = homeSpans(now()); el.forEach(x => { x.style.gridColumn = 'span ' + sp[x.dataset.id]; });
    if (!REDUCE) el.forEach((x, i) => { if (x === skip) return; const b = x.getBoundingClientRect(), dx = was[i].x - b.x, dy = was[i].y - b.y; if (dx || dy) x.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }); });
  };
  const track = (e, move, end) => {
    const m = ev => { if (ev.pointerId === e.pointerId) move(ev); };
    const u = ev => { if (ev.pointerId !== e.pointerId) return; removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); end(); };
    addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u);
  };
  box.parentNode.onclick = e => {
    const b = e.target.closest('[data-hw],[data-hoff],[data-hon],[data-hdef]'); if (!b) return;
    if (b.dataset.hw) { setW(b.closest('.hc').dataset.id, +b.dataset.hw); save(); render(); }
    else if (b.dataset.hoff) setHome(homeIds().filter(k => k !== b.dataset.hoff));
    else if (b.dataset.hon) setHome([...homeIds(), b.dataset.hon]);
    else { S.set.home = null; S.set.homeW = {}; save(); render(); }
  };
  box.onkeydown = e => {
    const g = e.target.closest('[data-hmove]'), d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!g || !d) return;
    e.preventDefault(); const ids = homeIds(), k = g.dataset.hmove, i = ids.indexOf(k), j = i + d; if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; setHome(ids); $(`[data-hmove="${k}"]`)?.focus();
  };
  box.onpointerdown = e => {
    const c = e.target.closest('.hc'); if (!c || e.button || e.target.closest('[data-hw],[data-hoff]')) return;
    if (e.pointerType === 'touch' && !e.target.closest('[data-hmove],.hc-rs')) return;   // met je vinger ernaast blijft scrollen
    e.preventDefault(); const k = c.dataset.id;
    if (e.target.closest('.hc-rs')) {
      // Schalen: de rand springt naar de dichtstbijzijnde vaste breedte
      const col = (box.clientWidth + 16) / 6, x0 = e.clientX, w0 = c.offsetWidth; c.classList.add('size');
      return track(e, ev => {
        const want = (w0 + ev.clientX - x0) / col, w = +Object.keys(WIDTHS).reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a);
        if (w === wOf(k)) return; place(() => setW(k, w), c);
        c.querySelectorAll('[data-hw]').forEach(b => b.classList.toggle('on', +b.dataset.hw === w));
      }, () => { c.classList.remove('size'); save(); render(); });
    }
    let g = null, x = e.clientX, y = e.clientY, over = null, lock = 0, raf = 0; const r = c.getBoundingClientRect(), ox = x - r.x, oy = y - r.y, x0 = x, y0 = y, start = now().join();
    const step = () => {
      raf = requestAnimationFrame(step);
      const v = y < 90 ? -(90 - y) / 6 : y > innerHeight - 90 ? (y - innerHeight + 90) / 6 : 0;   // langs de rand: meescrollen
      if (v) lenis ? lenis.scrollTo(scrollY + v, { immediate: true }) : scrollBy(0, v);
      const t = document.elementFromPoint(x, y)?.closest('.hcards.edit .hc');
      if (!t || t === c) { over = null; return; }
      if (t === over || performance.now() < lock) return;
      over = t; lock = performance.now() + 240;
      place(() => { const l = [...box.children]; l.indexOf(c) < l.indexOf(t) ? t.after(c) : t.before(c); }, c);
    };
    track(e, ev => {
      x = ev.clientX; y = ev.clientY;
      if (!g) {
        if (Math.hypot(x - x0, y - y0) < 5) return;
        g = c.cloneNode(true); g.classList.add('ghost'); g.setAttribute('aria-hidden', 'true'); g.style.cssText = `width:${r.width}px;height:${r.height}px`;
        document.body.appendChild(g); c.classList.add('hole'); step();
      }
      g.style.transform = `translate(${x - ox}px,${y - oy}px)`;
    }, () => { cancelAnimationFrame(raf); g?.remove(); c.classList.remove('hole'); if (g && now().join() !== start) setHome(now()); });
  };
}

/* ============ Telefoon: venster om kaarten te kiezen ============ */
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
  const store = () => setHome(ids);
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
  $('#hsDef').onclick = () => { S.set.home = null; S.set.homeW = {}; ids = homeIds(); paint(); save(); render(); };
}
