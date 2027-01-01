'use strict';
/* De navigatiebalk van Blokje: op de computer een zijbalk met zoeken en de schermen,
   op de telefoon een zwevende balk met een plusknop in het midden. */
function navHtml() {
  const nav = ([v, ic, l]) => `<button class="nv" data-nav="${v}" aria-label="${l}">${icon(ic)}<span>${l}</span></button>`;
  return `<div class="brand"><svg class="logo" width="28" height="28" viewBox="0 0 26 26" aria-hidden="true"><path d="M0 13C0 3 3 0 13 0s13 3 13 13-3 13-13 13S0 23 0 13z" fill="var(--ink)"/><path d="M16.25 9.25A5.3 5.3 0 1 0 16.25 16.75" fill="none" stroke="var(--on-ink)" stroke-width="3.5" stroke-linecap="round"/><circle cx="18.6" cy="13" r="1.75" fill="var(--on-ink)"/></svg>Centje
      <button class="sib" data-nav="set" aria-label="Instellingen" title="Instellingen">${icon('sliders')}</button></div>
    <button class="nv zoek" data-act="quick">${icon('search')}<span>Zoek</span><em>Ctrl K</em></button>
    <div class="navs"><i class="nav-pill" aria-hidden="true"></i>${[['home', 'home', 'Overzicht'], ['tx', 'list', 'Transacties']].map(nav).join('')}
      <button class="tab-plus" data-act="tx-new" aria-label="Nieuwe transactie">${icon('plus')}</button>${[['vast', 'cal', 'Vast'], ['loon', 'clock', 'Loon']].map(nav).join('')}</div>
    <div id="navUser"></div>`;
}
/* Zoeken in alle transacties (Ctrl K) */
function quickSearch() {
  if (document.querySelector('dialog[open]') || $('#sheet').classList.contains('open') || $('#dialog').classList.contains('open')) return;
  const d = document.createElement('dialog'); d.className = 'quick'; d.setAttribute('aria-label', 'Zoeken');
  d.innerHTML = `<div class="qi">${icon('search')}<input type="text" placeholder="Zoek op titel, categorie of bedrag" aria-label="Zoeken" autocomplete="off"><button class="sib" aria-label="Sluiten">${icon('x')}</button></div><div class="opts"></div>`;
  document.body.appendChild(d);
  const inp = d.querySelector('input'), box = d.querySelector('.opts');
  const all = allTx(today()).map(x => [x, norm([x.desc || (x.type === 'tr' ? trName(x) : ''), catInfo(x.cat)[0], x.amount.toFixed(2).replace('.', ',')].join(' '))]);
  let cur = 0;
  const mark = () => box.querySelectorAll('.row').forEach((r, i) => r.classList.toggle('cur', i === cur));
  const teken = () => { const q = norm(inp.value); cur = 0;
    box.innerHTML = (q ? '' : '<small>Laatste transacties</small>') + (all.filter(x => x[1].includes(q)).slice(0, 7).map(x => row(x[0])).join('') || '<div class="empty">Niets gevonden.</div>'); mark(); };
  d.onclose = () => d.remove();
  d.onclick = e => { const r = e.target.closest('[data-open]');
    if (r) { e.stopPropagation(); d.close(); openItem(r.dataset.open); } else if (e.target === d || e.target.closest('.sib')) d.close(); };
  inp.oninput = teken;
  d.onkeydown = e => { e.stopPropagation(); const n = box.querySelectorAll('.row').length;
    if (e.key === 'Escape') { e.preventDefault(); d.close(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) cur = (cur + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; mark(); }
    else if (e.key === 'Enter' && e.target === inp) { e.preventDefault(); box.querySelectorAll('.row')[cur]?.click(); } };
  teken(); d.showModal(); inp.focus();
}
