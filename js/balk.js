'use strict';
/* =========================================================
   Centje — de eigen onderdelen van het ontwerp
   geldbalk: je geld als één balk, een blokje per categorie. Wat overblijft is gearceerd.
   verloop:  inkomsten en uitgaven opgeteld door de maand heen, wat nog gepland staat als stippellijn.
   ========================================================= */
const MAAND_VOL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const eur0 = n => '€ ' + Math.round(Math.abs(n)).toLocaleString('nl-NL');
const kleur = ic => `sq k-${ICONS[ic] || ICONS.more}`;

/* delen: [{ l, v, ic, act, dv }], van groot naar klein. binnen = alles wat er te verdelen is. */
function geldbalk(delen, binnen, o = {}) {
  const d = delen.filter(x => x.v > 0.004), uit = d.reduce((s, x) => s + x.v, 0), rest = binnen - uit, tot = Math.max(binnen, uit);
  if (!(tot > 0)) return '<div class="gb leeg"><div class="gb-b"><i class="gb-s vrij" style="flex-grow:1"></i></div></div>';
  const pct = v => pctS(v / tot), kop = d.length > 5 ? d.slice(0, 4) : d, over = d.slice(kop.length), ov = over.reduce((s, x) => s + x.v, 0);
  const tekst = v => o.eur ? eur(v) : pct(v);
  const stuk = x => { const t = `${esc(x.l)}: ${eur(x.v)}, ${pct(x.v)}`, a = x.act === 'open' ? `data-open="${esc(x.dv)}"` : x.act ? `data-act="${x.act}" data-v="${esc(x.dv)}"` : 'tabindex="-1"';
    return `<button type="button" class="gb-s ${kleur(x.ic)}" data-k="${esc(x.dv || x.l)}" style="flex-grow:${(x.v / tot * 1000).toFixed(1)}" ${a} title="${t}" aria-label="${t}"></button>`; };
  const leg = (c, l, v) => `<span><i class="${c}"></i>${esc(l)}<b>${v}</b></span>`;
  return `<div class="gb ${o.cls || ''}"><div class="gb-b">${d.map(stuk).join('')}${rest > 0.004 ? `<i class="gb-s vrij" style="flex-grow:${(rest / tot * 1000).toFixed(1)}"></i>` : ''}
      ${rest < -0.004 && binnen > 0 ? `<i class="gb-m" style="left:${(binnen / tot * 100).toFixed(2)}%"></i>` : ''}</div>
    <div class="gb-l">${kop.map(x => leg(kleur(x.ic), x.l, tekst(x.v))).join('')}${over.length ? leg('sq meer', `Overige (${over.length})`, tekst(ov)) : ''}
      ${rest > 0.004 ? leg('sq vrij', o.rest || 'Resterend', tekst(rest)) : ''}${rest < -0.004 ? `<span class="te">${eur(-rest)} ${o.tekort || 'boven je inkomsten'}</span>` : ''}</div></div>`;
}
const catDelen = list => catList(list, 'out').map(([c, x]) => ({ l: catInfo(c)[0], v: x.v, ic: catInfo(c)[1], act: 'cat', dv: c }));

/* Groot getal met uitleg in gewone taal, daaronder of ernaast de losse cijfers en dan de balk */
function opening({ nav = '', label, n, key, sign = true, zin = '', cijfers = '', balk = '' }) {
  return `<section class="op">${nav ? `<div class="op-nav">${nav}</div>` : ''}
    <div class="op-k"><div class="op-h"><span class="op-l">${label}</span><b class="op-n">${cnt(n, key, { sign })}</b>${zin ? `<span class="op-z">${zin}</span>` : ""}</div>
      ${cijfers ? `<div class="kpis">${cijfers}</div>` : ''}</div>${balk}</section>`;
}
const pnav = (a, label) => `<div class="pnav"><button class="circle sm" data-act="${a}-prev" aria-label="Vorige periode">${icon('left', 'i s')}</button><button class="pn-l" data-act="${a}-pick" aria-label="Kies een periode">${label}</button><button class="circle sm" data-act="${a}-next" aria-label="Volgende periode">${icon('right', 'i s')}</button></div>`;

/* Is deze periode nog bezig? Dan is vergelijken met een hele vorige periode niet eerlijk. */
const loopt = p => p.from <= today() && p.to > today();
const pNaam = p => V.period === 'jaar' ? String(p.y) : MAAND_VOL[p.m - 1];
function restDagen(p) { const d = Math.round((parseD(p.to) - parseD(today())) / 864e5); return V.period === 'jaar' ? `nog ${d} dagen in ${p.y}` : `nog ${d} ${d === 1 ? 'dag' : 'dagen'} in ${MAAND_VOL[p.m - 1]}`; }

/* De grijze regel onder de begroeting: één ding dat je wilt weten */
function inzicht() {
  const p = period(), t = today(), l = allTx(p.to).filter(x => x.date >= p.from), wat = pNaam(p);
  if (loopt(p) && V.period === 'maand') {
    const vast = l.filter(x => x.src === 'rec' && x.type === 'out' && x.date > t).reduce((s, x) => s + x.amount, 0);
    if (vast > 0) return '';
    if (l.some(x => x.src === 'rec' && x.type === 'out')) return `Alle vaste lasten van ${wat} zijn voldaan`;
  }
  const c = catList(l, 'out')[0];
  return c ? `Grootste post: ${catInfo(c[0])[0].toLowerCase()}` : `Geen uitgaven in ${wat}`;
}

/* Twee lijnen: inkomsten en uitgaven, elk opgeteld door de maand heen */
function verloop(p, inP) {
  const n = new Date(p.y, p.m, 0).getDate(), tot = loopt(p) ? +today().slice(8) : p.from > today() ? 1 : n;
  const tel = type => { const a = Array(n).fill(0); inP.forEach(x => { if (x.type === type) a[+x.date.slice(8) - 1] += x.amount; }); let s = 0; return a.map(v => s += v); };
  const inn = tel('in'), uit = tel('out'), max = niceMax(Math.max(inn[n - 1], uit[n - 1]));
  const X = d => (d - 1) / (n - 1) * 100, Y = v => 100 - v / max * 100;
  const pad_ = (a, van, tm) => 'M' + a.slice(van - 1, tm).map((v, i) => `${X(van + i).toFixed(2)} ${Y(v).toFixed(2)}`).join('L');
  const vlak = (a, c) => `<linearGradient id="vl-${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="${c}"/><stop offset="1" class="${c}" stop-opacity="0"/></linearGradient><path style="fill:url(#vl-${c})" d="${pad_(a, 1, n)}L100 100L0 100Z"/>`;
  const lijn = (a, c) => `${tot < n ? `<path class="${c} straks" d="${pad_(a, tot, n)}"/>` : ''}${tot > 1 ? `<path class="${c}" d="${pad_(a, 1, tot)}"/>` : ''}`;
  const punt = (a, c) => `<i class="ln-p ${c}" style="left:${X(tot).toFixed(2)}%;top:${Y(a[tot - 1]).toFixed(2)}%"></i>`;
  const dag = i => { const r = inn[i] - uit[i], kop = `${i + 1} ${MAAND[p.m - 1]}${i + 1 > tot ? ', verwacht' : ''}`, w = [`Inkomsten ${eur(inn[i])}`, `Uitgaven ${eur(uit[i])}`, `Resultaat ${r < -0.004 ? '−' : ''}${eur(Math.abs(r))}`];
    return `<button type="button" tabindex="-1" class="dc-b" data-tip="${[kop, ...w].join('|')}" aria-label="${kop}: ${w.join(', ')}"></button>`; };
  return `<div class="lijn dchart">
    <div class="ln-y">${[1, .5, 0].map(f => `<span>${axisEur(max * f)}</span>`).join('')}</div>
    <div class="ln-v"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${vlak(inn, 'in')}${vlak(uit, 'uit')}${lijn(inn, 'in')}${lijn(uit, 'uit')}</svg>
      ${punt(inn, 'in')}${punt(uit, 'uit')}
      <div class="ln-d">${inn.map((_, i) => dag(i)).join('')}</div></div>
    <div class="ln-x">${[1, 8, 15, 22, n].map(d => `<span style="left:${X(d).toFixed(2)}%">${d}</span>`).join('')}</div>
    <div class="dc-tip" role="tooltip"></div></div>`;
}
