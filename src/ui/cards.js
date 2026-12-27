/* ---------- cards ---------- */
const DLY = (t, i) => `--dl:-${((t * 7 + i * 13) % 42) / 10}s`,
  WORDS = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
const spoken = t => (t >= 52 ? T.name(t) : `${WORDS[T.rankOf(t)] || T.rankOf(t)} of ${SUITS[T.suitOf(t)]}`);
function card(t, o = {}) {
  const j = t >= 52,
    rk = T.rankOf(t),
    r = j ? 'JOKER' : T.RN(rk),
    su = T.suitOf(t),
    tag = o.btn ? 'button' : 'div',
    art = j ? 'aX' : rk > 10 && rk < 14 ? 'a' + T.RN(rk) : 'su' + su;
  const label =
    spoken(t) + (o.trump ? ', trump' : '') + (o.isNew ? ', from the kitty' : '') + (o.rec ? ", coach's pick" : o.eq ? ', just as good' : '');
  const cls = [
    'card',
    Coach.kls(t),
    j && 'jk',
    o.small && 'small',
    o.sel && 'sel',
    o.isNew && 'new',
    o.rec && 'rec',
    o.eq && !o.rec && 'eq',
    o.sd !== undefined && 'sc',
    o.dim && 'dim',
    o.under && 'under',
    PT[t] && set.marks === 'yes' && 'pts'
  ]
    .filter(Boolean)
    .join(' ');
  return `<${tag} class="${cls}" ${o.key ? `data-key="${o.key}"` : ''} ${o.btn ? `data-act="${o.act || 'card'}" data-t="${t}" data-i="${o.i}" ${o.act ? `data-q="${o.q}"` : 'tabindex="-1"'} aria-pressed="${!!o.sel}"` : `role="img" data-c="${t}"`} aria-label="${label}" style="${o.ml !== undefined ? `margin-left:${o.ml}px;` : ''}${o.sd !== undefined ? `--sd:${o.sd}ms;` : ''}--n:${o.n || 0};--tilt:${o.tilt || 0}deg;${DLY(t, o.i || o.n || 0)}"><span class="in"><span class="r">${r}</span>${j ? '' : `<i class="ic su${su}"></i>`}<i class="ic art ${art}"></i>${PT[t] && set.marks === 'yes' ? `<span class="pv">${PT[t]}</span>` : ''}${o.rec ? '<i class="ic bulb tagb"></i>' : ''}</span>${o.sd !== undefined ? `<span class="plus">+${PT[t]}</span>` : ''}</${tag}>`;
}
const row = cs => `<div class="crow">${cs.map(t => card(t, { small: true })).join('')}</div>`;
const parseC = x =>
    x === 'bj' ? T.BJ : x === 'sj' ? T.SJ : T.type('SHDC'.indexOf(x.slice(-1)), { J: 11, Q: 12, K: 13, A: 14 }[x.slice(0, -1)] || +x.slice(0, -1)),
  parseL = l => l.split(' ').map(parseC);
const rich = s => s.replace(/\[\[(.+?)\]\]/g, (_, l) => row(parseL(l))).replace(/\{([0-9A-Zbsj]+)\}/g, (_, c) => chip(parseC(c)));
function sorted(ctx, h, s) {
  const o = [];
  for (const t of ctx.by[s].slice().reverse()) for (let i = 0; i < h[t]; i++) o.push([t, i]);
  return o;
}
const byPower = ctx => (a, b) => (ctx.es[b] === TRUMP) - (ctx.es[a] === TRUMP) || ctx.ord[b] - ctx.ord[a] || a - b;

const hcard = (ctx, t, i, ml, sel, o) =>
  card(t, {
    btn: true,
    i,
    key: t + ':' + i,
    trump: ctx.es[t] === TRUMP,
    dim: o.dim && o.dim(t),
    sel: sel.has(t + ':' + i),
    rec: o.rec && i < o.rec[t],
    eq: o.eq && o.eq.has(t),
    isNew: o.fresh && i < o.fresh[t],
    ml
  });
/* one row: groups of cards, overlapped just enough to fit */
function lay(ctx, groups, W, cw, gap, least, sel, o) {
  const n = groups.reduce((a, g) => a + g.length, 0),
    step = Math.min(cw + 4, Math.max(least, (W - groups.length * cw - (groups.length - 1) * gap) / Math.max(1, n - groups.length)));
  let first = true;
  return groups
    .map(g =>
      g
        .map(([t, i], k) => {
          const ml = first ? 0 : k === 0 ? gap : step - cw;
          first = false;
          return hcard(ctx, t, i, +ml.toFixed(2), sel, o);
        })
        .join('')
    )
    .join('');
}
/* For fingers, the hand takes as many rows as it needs, so every card stays wide enough to tap */
function packHand(ctx, h, sel, o, cw, least) {
  const W = o.width,
    most = Math.floor((W - cw) / least) + 1,
    rows = [];
  let cur = null;
  const add = (g, k) => {
    const size = Math.ceil(g.length / Math.ceil(g.length / most));
    for (let i = 0; i < g.length; i += size) {
      const part = g.slice(i, i + size),
        used = cur && cur.k === k ? cur.g.reduce((a, x) => a + x.length, 0) + cur.g.length : 99;
      if (used + part.length <= most) cur.g.push(part);
      else rows.push((cur = { k, g: [part] }));
    }
  };
  add(sorted(ctx, h, TRUMP), 't');
  [0, 1, 3, 2].forEach(s => add(sorted(ctx, h, s), 's'));
  return rows
    .map(
      (r, i) =>
        `<div class="hrow ${r.k === 't' ? 'tr' : ''}" data-key="${r.k}${i}"><div class="hcards">${lay(ctx, r.g, W, cw, 8, 1, sel, o)}</div></div>`
    )
    .join('');
}
/* for a mouse, two rows: trumps, then side suits */
function handHTML(ctx, h, sel, o = {}) {
  if (phone()) return packHand(ctx, h, sel, o, 46, 24);
  const cw = vh() <= 790 ? 50 : 58;
  if (slate()) return packHand(ctx, h, sel, o, cw, 33);
  const W = (o.width || 900) - 70,
    tr = sorted(ctx, h, TRUMP),
    sg = [0, 1, 3, 2].map(s => sorted(ctx, h, s)).filter(g => g.length),
    one = (k, n, g) =>
      `<div class="hrow" data-key="${k}"><div class="lb"><b>${n}</b></div><div class="hcards">${g.length ? lay(ctx, g, W, cw, 9, 13, sel, o) : '<span class="muted">None left</span>'}</div></div>`;
  return one('tr', 'Trumps', tr.length ? [tr] : []) + one('sd', 'Side suits', sg);
}
const selCards = sel => [...sel].map(x => +x.split(':')[0]).sort((a, b) => a - b);
function selectCards(sel, cs) {
  sel.clear();
  const c = {};
  for (const t of cs) {
    c[t] = c[t] || 0;
    sel.add(t + ':' + c[t]++);
  }
}
