/* App shell, table, coach panel, lessons, drills, review */
(() => {
const $ = s => document.querySelector(s), { chip, chips, pct, pl } = Coach, { TRUMP, PT, SYM, SUITS } = T, ME = 0;
/* ---------- storage ---------- */
const enc = o => JSON.stringify(o, (k, v) => v instanceof Uint8Array ? { _u: [...v] } : v instanceof Int8Array ? { _i: [...v] } : v);
const dec = s => JSON.parse(s, (k, v) => v && v._u ? Uint8Array.from(v._u) : v && v._i ? Int8Array.from(v._i) : v);
const load = (k, d) => { try { const s = localStorage.getItem('tc.' + k); return s ? dec(s) : d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem('tc.' + k, enc(v)); } catch (e) { } };
const DEF = { bg: 'swirl', face: 'classic', back: 'ruby', size: 'auto', motion: 'yes', crt: 'yes', sound: 'yes', music: 'tea', musicVol: 'mid', coach: 'guide', speed: 'normal', pause: 'yes', foes: 'solid', four: 'no', marks: 'yes', reads: 'yes', outs: 'yes', quiz: 'no', target: '160', kittyMult: 'percard', nextDealer: 'rotate' };
const set = Object.assign({}, DEF, load('settings', {})), prog = Object.assign({ lessons: {}, rounds: [], tips: {}, drills: {}, mem: {} }, load('progress', {}));
let tab = 'play', G = null, ptab = 'coach', sheet = false, lesson = null, brief = null, stab = 'game', gtab = 'strategy', open = new Set(), drill = null, toastT = 0;
const FACES = { classic: 'Classic', duo: 'Two colour', large: 'Large print', porcelain: 'Porcelain', antique: 'Antique', midnight: 'Midnight', neon: 'Neon', block: 'Colour block' };
const BACKS = { ruby: 'Ruby lattice', sapphire: 'Blue diamonds', jade: 'Jade waves', tractor: 'Tractor', gold: 'Gold fret', night: 'Starry night', plum: 'Plum check', orange: 'Orange stripe', ink: 'Black dots', bloom: 'Blossom' };
const look = () => { const c = document.body.classList; for (const x of [...c]) if (/^[fb]-/.test(x)) c.remove(x); c.add('f-' + (FACES[set.face] ? set.face : 'classic'), 'b-' + (BACKS[set.back] ? set.back : 'ruby')); };
const cback = '<span class="cb"><i class="ic tractor"></i></span>';
const style = () => { Pixel.set({ motion: set.motion === 'yes', crt: set.crt === 'yes' }); Sound.set(set); }; style(); look(); Pixel.setBg(set.bg);
const rules = () => ({ target: +set.target, band: +set.target / 2, kittyMult: set.kittyMult, nextDealer: set.nextDealer });
const newSeed = () => Math.random() * 2 ** 31 | 0;

/* ---------- background thinking ---------- */
const Brain = (() => {
  const src = document.getElementById('core').textContent + `
  let job=0;onmessage=e=>{const d=e.data;if(d.kind==='stop'){job++;return}const my=++job;
  if(d.kind==='think'){postMessage({id:d.id,done:true,cards:AI.think(d.S,d.p,d.worlds,d.seed)});return}
  const ev=AI.makeEval(d.S,d.p,d.cands,d.seed),t0=Date.now();let n=0,last=t0;
  const run=()=>{if(my!==job&&!d.keep)return;const t=Date.now();while(Date.now()-t<60&&n<d.max){ev.step();n++}const now=Date.now(),fin=n>=d.max||now-t0>d.ms&&n>=(d.min||30);
  if(fin||now-last>300&&n>=12){last=now;postMessage({id:d.id,done:fin,n,res:ev.read()})}if(!fin)setTimeout(run,0)};run()};`;
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), cb = {}; let id = 0;
  const mk = () => { const w = new Worker(url); w.onmessage = e => { const f = cb[e.data.id]; if (f) { if (e.data.done) delete cb[e.data.id]; f(e.data); } }; return w; };
  const A = mk(), B = mk(); // A: advice for the current move. B: grading and strong opponents
  const slim = S => Object.assign({}, S, { history: [], deck: null, bids: [] });
  return {
    advise(S, cands, f, ms = 1600) { const i = ++id; cb[i] = f; A.postMessage({ kind: 'eval', id: i, S: slim(S), p: S.turn, cands, seed: S.seed + S.trickNo * 7, ms, max: 400 }); return i; },
    grade(S, cands, f, min = 0) { const i = ++id; cb[i] = f; B.postMessage({ kind: 'eval', keep: true, id: i, S: slim(S), p: S.turn, cands, seed: S.seed + S.trickNo * 7, ms: S.phase === 'call' ? 2600 : 1500, min: Math.max(60, min), max: 400 }); return i; },
    think(S, f) { const i = ++id; cb[i] = f; B.postMessage({ kind: 'think', id: i, S: slim(S), p: S.turn, worlds: 14, seed: S.seed + S.trickNo * 31 + S.turn }); },
    stop() { A.postMessage({ kind: 'stop' }); }
  };
})();

/* ---------- drawing without rebuilding: update only what changed, so things can glide ---------- */
const keyOf = n => { const d = n.dataset; return !d ? '' : d.key || (n.nodeName === 'BUTTON' && d.act ? 'act:' + [d.act, d.k, d.q, d.j, d.t, d.r] : ''); };
function sync(a, b) {
  const old = [...a.childNodes], keyed = new Map(), loose = {}, used = new Set(); for (const n of old) { const k = keyOf(n); if (k) keyed.set(k, n); else (loose[n.nodeName] = loose[n.nodeName] || []).push(n); }
  const pairs = [...b.childNodes].map(n => { const k = keyOf(n); let m = k ? keyed.get(k) : (loose[n.nodeName] || []).shift(); if (m && (used.has(m) || m.nodeName !== n.nodeName)) m = null; if (m) used.add(m); return [n, m]; });
  for (const n of old) if (!used.has(n)) n.remove();
  pairs.forEach(([n, m], i) => {
    const at = a.childNodes[i] || null; if (!m) { a.insertBefore(n, at); return; } if (at !== m) a.insertBefore(m, at);
    if (m.nodeType === 3) { if (m.data !== n.data) m.data = n.data; return; } if (m.nodeType !== 1) return;
    for (const x of [...m.attributes]) if (!n.hasAttribute(x.name)) m.removeAttribute(x.name); for (const x of n.attributes) if (m.getAttribute(x.name) !== x.value) m.setAttribute(x.name, x.value);
    sync(m, n);
  });
}
const patch = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; sync(el, t.content); };
/* a phone, or a tablet held upright, gets its own layout */
const phone = () => innerWidth <= 600 || innerWidth <= 900 && innerHeight > innerWidth;
const zoomOf = () => { if (phone()) return innerWidth <= 600 ? 1 : Math.max(1, Math.floor(Math.min(innerWidth / 460, innerHeight / 740) * 20) / 20); if (set.size !== 'auto') return +set.size; return Math.max(1, Math.min(2, Math.floor(Math.min(innerWidth / 1360, innerHeight / 860) * 20) / 20)); };
const vh = () => innerHeight / zoomOf();

/* ---------- cards ---------- */
const DLY = (t, i) => `--dl:-${((t * 7 + i * 13) % 42) / 10}s`;
function card(t, o = {}) {
  const j = t >= 52, rk = T.rankOf(t), r = j ? 'JOKER' : T.RN(rk), su = T.suitOf(t), tag = o.btn ? 'button' : 'div', art = j ? 'aX' : rk > 10 && rk < 14 ? 'a' + T.RN(rk) : 'su' + su;
  return `<${tag} class="card ${Coach.kls(t)} ${j ? 'jk' : ''} ${o.small ? 'small' : ''} ${o.sel ? 'sel' : ''} ${o.rec ? 'rec' : ''} ${o.isNew ? 'new' : ''} ${o.sd !== undefined ? 'sc' : ''} ${o.dim ? 'dim' : ''}" ${o.key ? `data-key="${o.key}"` : ''} ${o.btn ? `data-act="card" data-t="${t}" data-i="${o.i}" aria-pressed="${!!o.sel}"` : `role="img" data-c="${t}"`} aria-label="${T.name(t)}" style="${o.ml !== undefined ? `margin-left:${o.ml}px;` : ''}${o.sd !== undefined ? `--sd:${o.sd}ms;` : ''}--n:${o.n || 0};--tilt:${o.tilt || 0}deg;${DLY(t, o.i || o.n || 0)}"><span class="in"><span class="r">${r}</span>${j ? '' : `<i class="ic su${su}"></i>`}<i class="ic art ${art}"></i>${PT[t] && set.marks === 'yes' ? `<span class="pv">+${PT[t]}</span>` : ''}</span>${o.sd !== undefined ? `<span class="plus">+${PT[t]}</span>` : ''}</${tag}>`;
}
const row = cs => `<div class="crow">${cs.map(t => card(t, { small: true })).join('')}</div>`;
const parseC = x => x === 'bj' ? T.BJ : x === 'sj' ? T.SJ : T.type('SHDC'.indexOf(x.slice(-1)), { J: 11, Q: 12, K: 13, A: 14 }[x.slice(0, -1)] || +x.slice(0, -1));
const rich = s => s.replace(/\[\[(.+?)\]\]/g, (_, l) => row(l.split(' ').map(parseC))).replace(/\{(\w+)\}/g, (_, c) => chip(parseC(c)));
function sorted(ctx, h, s) { const o = []; for (const t of ctx.by[s].slice().reverse()) for (let i = 0; i < h[t]; i++) o.push([t, i]); return o; }
/* hand in two rows: trumps, then side suits */
/* on a phone the hand is packed into as many rows as it needs, so every card stays wide enough to tap */
function handPhone(ctx, h, sel, o) {
  const W = o.width, cw = 46, most = Math.floor((W - cw) / 22) + 1, rows = []; let cur = null;
  const add = (g, k) => { const size = Math.ceil(g.length / Math.ceil(g.length / most)); for (let i = 0; i < g.length; i += size) { const part = g.slice(i, i + size), used = cur && cur.k === k ? cur.g.reduce((a, x) => a + x.length, 0) + cur.g.length : 99; if (used + part.length <= most) cur.g.push(part); else rows.push(cur = { k, g: [part] }); } };
  add(sorted(ctx, h, TRUMP), 't'); [0, 1, 3, 2].forEach(s => add(sorted(ctx, h, s), 's'));
  return rows.map((r, ri) => { const n = r.g.reduce((a, g) => a + g.length, 0), gc = r.g.length, step = Math.min(cw + 3, (W - gc * cw - (gc - 1) * 8) / Math.max(1, n - gc)); let first = true;
    return `<div class="hrow ${r.k === 't' ? 'tr' : ''}" data-key="${r.k}${ri}"><div class="hcards">${r.g.map(g => g.map(([t, i], k) => { const ml = first ? 0 : k === 0 ? 8 : step - cw; first = false; return card(t, { btn: true, i, key: t + ':' + i, dim: o.dim && o.dim(t), sel: sel.has(t + ':' + i), rec: o.rec && i < o.rec[t], isNew: o.fresh && i < o.fresh[t], ml }); }).join('')).join('')}</div></div>`; }).join('');
}
function handHTML(ctx, h, sel, o = {}) {
  if (phone()) return handPhone(ctx, h, sel, o);
  const W = (o.width || 900) - 70, small = vh() <= 790, cw = small ? 50 : 58, rowH = groups => {
    const n = groups.reduce((a, g) => a + g.length, 0), gc = groups.length; if (!n) return '<span class="muted">None left</span>';
    const step = Math.min(cw + 4, Math.max(13, (W - gc * cw - (gc - 1) * 9) / Math.max(1, n - gc))); let first = true;
    return groups.map((g, gi) => g.map(([t, i], k) => { const ml = first ? 0 : k === 0 ? 9 : step - cw; first = false; return card(t, { btn: true, i, key: t + ':' + i, dim: o.dim && o.dim(t), sel: sel.has(t + ':' + i), rec: o.rec && i < o.rec[t], isNew: o.fresh && i < o.fresh[t], ml }); }).join('')).join('');
  };
  const tr = sorted(ctx, h, TRUMP), sg = [0, 1, 3, 2].map(s => sorted(ctx, h, s)).filter(g => g.length);
  return `<div class="hrow" data-key="tr"><div class="lb"><b>Trumps</b></div><div class="hcards">${rowH(tr.length ? [tr] : [])}</div></div><div class="hrow" data-key="sd"><div class="lb"><b>Side suits</b></div><div class="hcards">${rowH(sg)}</div></div>`;
}
const selCards = sel => [...sel].map(x => +x.split(':')[0]).sort((a, b) => a - b);
function selectCards(sel, cs) { sel.clear(); const c = {}; for (const t of cs) { c[t] = c[t] || 0; sel.add(t + ':' + c[t]++); } }

/* ---------- game flow ---------- */
let timer = 0; const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };
const pace = () => ({ slow: 1300, normal: 750, fast: 260 }[set.speed]);
function autoBids(S) { while (S.phase === 'deal') { const e = T.dealOne(S), b = AI.chooseBid(S, e.p); if (b) T.doBid(S, b); } for (let ch = true; ch;) { ch = false; for (let i = 0; i < 6; i++) { const b = AI.chooseBid(S, i); if (b) { T.doBid(S, b); ch = true; } } } T.closeBids(S); }
function buildRole(role, seed0) {
  for (let k = 0; k < 800; k++) {
    const S = T.newRound({ seed: seed0 + k, declarer: role === 'declarer' ? 0 : -1, rules: rules() });
    if (role === 'declarer') {
      while (S.phase === 'deal') T.dealOne(S);
      const o = T.bidOptions(S, 0).filter(b => b.t < 52).map(b => ({ b, r: AI.bidRead(S, 0, b.trump).score })).sort((a, b) => b.r - a.r); if (!o.length || o[0].r < 1.12) continue;
      T.doBid(S, o[0].b); T.closeBids(S); return S;
    }
    autoBids(S); if (S.declarer === 0 || S.bids.some(b => b.p === 0)) continue;
    T.bury(S, AI.buryOptions(S, S.declarer, 1)[0].cards); T.call(S, AI.callOptions(S, 1)[0].calls); const my = AI.beliefs(S, 0).my;
    if (role === 'friend' ? my >= .5 : my === 0) return S;
  }
}
function fresh(S, role) { return { S, role, dec: [], snaps: [], sel: new Set(), notes: [], take: null, show: null, adv: null, last: null, msg: '', start: T.clone(S), paused: false, passed: false, calls: null, open: null }; }
/* the same round again, before any card is dealt */
function fromTop(S) { const D = T.newRound({ seed: S.seed, declarer: S.fixedDeclarer, rules: S.rules }); D.auto = S.fixedDeclarer === 0 ? S.bid : true; return D; }
function startGame(role, o = {}) {
  Brain.stop(); clearTimeout(timer); drill = null; let S;
  if (role === 'full') S = T.newRound({ seed: o.seed || newSeed(), levels: o.levels, declarer: o.declarer === undefined ? -1 : o.declarer, rules: rules() }); else S = fromTop(buildRole(role, newSeed()));
  G = fresh(S, role); tab = 'play'; ptab = 'coach'; Sound.play('shuffle'); render(); step();
}
function replay() { const s = T.clone(G.start), r = G.role; Brain.stop(); clearTimeout(timer); G = fresh(s, r); Sound.play('shuffle'); render(); step(); }

function step() {
  if (!G || tab !== 'play') return; const S = G.S; clearTimeout(timer);
  if (S.phase === 'deal') { if (!G.paused) later(dealTick, S.dealt ? tickMs() : 700); return; }
  if (S.phase === 'finalbid') {
    if (S.auto && S.auto.n) T.doBid(S, S.auto); else for (let ch = true; ch;) { ch = false; for (let i = 1; i < 6; i++) { const b = AI.chooseBid(S, i); if (b) { T.doBid(S, b); G.passed = false; ch = true; } } }
    if (!S.auto && !G.passed && T.bidOptions(S, 0).length) { render(); return; }
    T.closeBids(S); G.stage = 'kitty'; render(); showing(); step(); return;
  }
  if (G.stage) { if (set.pause !== 'yes' && G.stage !== 'mycall') later(nextStage, 3400); return; }
  if (S.phase === 'bury' || S.phase === 'call') {
    if (S.turn === ME) { advise(); render(); Sound.play('turn'); return; }
    render(); later(() => {
      if (S.phase === 'bury') { T.bury(S, AI.buryOptions(S, S.turn, 1)[0].cards); render(); Sound.play('bury'); fly(Array(6).fill($(`.seat[data-key="seat${S.declarer}"]`)), Array(6).fill($('.kpile'))); }
      else { T.call(S, AI.callOptions(S, 1)[0].calls); G.stage = 'called'; G.told = true; render(); Sound.play('call'); }
      step();
    }, pace() * 1.6); return;
  }
  if (S.phase === 'done') { finishRound(); return; }
  if (G.show) { render(); if (set.pause !== 'yes') later(cont, pace() * 2.2 + 300); return; }
  if (!G.told && S.trickNo === 0) tellRole(); if (S.turn === ME) { persist(); advise(); mustPlay(); render(); Sound.play('turn'); return; }
  if (!G.told && S.trickNo === 0) tellRole(); render(); const g = G; later(() => {
    const go = cs => { if (G !== g || tab !== 'play') return; applyPlay(cs); };
    if (set.foes === 'sharp' && AI.options(S, S.turn).length > 1) Brain.think(S, r => go(r.cards)); else go(AI.choose(S, S.turn, Math.random, set.foes === 'easy' ? 14 : 2));
  }, pace() + (G.hold || 0)); G.hold = 0;
}
/* the kitty is shown to everyone, then goes to the declarer */
function nextStage() {
  if (!G || !G.stage || tab !== 'play') return; clearTimeout(timer); const S = G.S, k = G.stage; sheet = false;
  if (k !== 'kitty') { G.stage = null; render(); step(); return; }
  const from = [...document.querySelectorAll('.kshow .card')].map(e => [+e.dataset.c, e.getBoundingClientRect()]), own = S.declarer === ME;
  G.stage = null; step(); render(); if (!own) Sound.play('slide'); if (!own) return fly(from.map(x => x[1]), Array(6).fill($(`.seat[data-key="seat${S.declarer}"]`)));
  if (set.motion === 'no' || Pixel.still()) return Sound.play('slide'); const z = zoomOf(), used = new Set();
  from.forEach(([t, q], i) => { const e = [...document.querySelectorAll(`.handbox .card[data-t="${t}"]`)].filter(x => !used.has(x)).pop(); if (!e) return; used.add(e); const b = e.getBoundingClientRect(); glide(e, (q.x + q.width / 2 - b.x - b.width / 2) / z, (q.y + q.height / 2 - b.y - b.height / 2) / z, 480, i * 130); setTimeout(() => Sound.play('take'), i * 130 + 300); });
}
/* the kitty turning over, one card at a time */
function showing() { const g = G; for (let i = 0; i < 6; i++) setTimeout(() => { if (G === g && G.stage === 'kitty') Sound.play('flip'); }, KFLIP(i)); }
/* move a card in from somewhere else on the table */
const glide = (e, x, y, ms, delay = 0) => { e.style.zIndex = 9; e.animate([{ transform: `translate(${x}px,${y}px) scale(1.15)` }, { transform: `translate(${x * .4}px,${y * .4 - 24}px) scale(1.2)`, offset: .55 }, { transform: 'none' }], { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }).onfinish = () => { e.style.zIndex = ''; }; };
/* card backs travelling from one place to another */
function fly(a, b, ms = 330, gap = 60) {
  if (set.motion === 'no' || Pixel.still()) return; const z = zoomOf(), mid = o => { const r = o.getBoundingClientRect ? o.getBoundingClientRect() : o; return [(r.x + r.width / 2) / z, (r.y + r.height / 2) / z]; };
  a.forEach((o, i) => { if (!o || !b[i]) return; const [x, y] = mid(o), q = mid(b[i]); if (!q[0] && !q[1]) return; const f = document.createElement('span'); f.className = 'bcard mini fly'; f.innerHTML = cback; f.style.cssText = `left:${x - 14}px;top:${y - 19}px;zoom:${z}`; document.body.append(f); f.animate([{ transform: 'none' }, { transform: `translate(${q[0] - x}px,${q[1] - y}px) rotate(${60 + i * 25}deg)`, opacity: .5 }], { duration: ms, delay: i * gap, easing: 'ease-in-out', fill: 'both' }).onfinish = () => f.remove(); });
}
function tellRole() { G.told = true; }
/* cards you have no choice about are lifted for you */
function mustPlay() { const S = G.S, l = S.trick.plays.length ? S.trick : null; G.sel.clear(); if (!l) return; const n = T.suitCount(S.ctx, S.hands[0], l.suit); if (n && n <= l.n) selectCards(G.sel, T.toList(S.hands[0]).filter(t => S.ctx.es[t] === l.suit)); }
function dealTick() {
  const S = G.S, bid = S.bid, had = !S.auto && AI.chooseBid(S, 0); let mine = null; for (let i = 0; i < 6 && S.phase === 'deal'; i++) { const e = T.dealOne(S); if (!e.p) mine = e.t; else aiBid(S, e.p); }
  if (S.phase === 'deal' && set.coach === 'guide' && !S.auto && !had && AI.chooseBid(S, 0)) G.paused = true;
  render(); if (S.bid !== bid) Sound.play('bid'); if (set.speed !== 'fast' || S.dealt % 12 === 0) Sound.play('deal', set.speed === 'fast' ? {} : { n: 6, gap: tickMs() / 6000, pan: [0, .5, .45, 0, -.45, -.5] }); const d = $('#deck');
  if (d && set.motion !== 'no' && !Pixel.still()) {
    if (set.speed !== 'fast') fly(Array(5).fill(d), [1, 2, 3, 4, 5].map(i => $(`.seat[data-key="seat${i}"]`)), 260, tickMs() / 6);
    const e = mine !== null && $(`.handbox [data-key="${mine}:${S.hands[0][mine] - 1}"]`); if (e) { const z = zoomOf(), q = d.getBoundingClientRect(), r = e.getBoundingClientRect(); glide(e, (q.x + q.width / 2 - r.x - r.width / 2) / z, (q.y + q.height / 2 - r.y - r.height / 2) / z, 300); }
  }
  step();
}
const tickMs = () => ({ slow: 420, normal: 240, fast: 70 }[set.speed]), aiBid = (S, p) => { if (S.auto && S.auto.n) return; const b = AI.chooseBid(S, p); if (b) T.doBid(S, b); };
function applyPlay(cs) {
  const S = G.S, ev = T.play(S, cs); G.notes.push(...ev.notes);
  for (const n of ev.notes) if (n.k === 'wasted') { const d = S.friend.filter(x => x).length; G.hold = 1700; callout(n.p === S.declarer ? `${NAMES[n.p]} used up a friend spot` : `${NAMES[n.p]} filled both friend spots`, S.calls.some(c => c.by < 0) ? `${n.p ? NAMES[n.p] : 'You'} played the called ${chip(n.t)} first` : `It is now ${d} against ${6 - d}`, 'def', 'wasted'); }
  for (const n of ev.notes) if (n.k === 'friend' && !ev.notes.some(x => x.k === 'wasted')) { G.hold = 1100; callout(n.p === ME ? 'You are a friend' : `${NAMES[n.p]} is a friend`, `${n.p === ME ? 'You' : NAMES[n.p]} played the called ${chip(n.t)}`, 'def'); }
  if (ev.winner !== undefined) { const tr = S.history[S.history.length - 1]; G.take = { no: S.trickNo, items: Coach.takeaways(S, tr, set.outs === 'mark' ? G.notes.filter(n => n.k !== 'void') : G.notes, ME) }; G.notes = []; G.show = tr; if (S.phase === 'done') { render(); if (set.pause !== 'yes') later(cont, 2200); return; } }
  step();
}
/* announce a friend, or your own secret role */
function callout(big, small, cls = '', cls2 = '') { const e = document.createElement('div'); e.className = 'callout ' + cls; e.setAttribute('role', 'status'); e.innerHTML = `<div><span class="big">${big}</span>${small}</div>`; const o = $('.callout'); if (o) o.remove(); const q = $('.tray'), r = q ? q.getBoundingClientRect() : { x: 0, y: 0, width: innerWidth, height: innerHeight }; e.style.cssText = `left:${r.x + r.width / 2}px;top:${r.y + r.height * .48}px`; e.firstChild.style.zoom = zoomOf(); document.body.append(e); Sound.play(cls2 || 'friend'); setTimeout(() => e.remove(), 1900); }
function cont() {
  if (!G || !G.show || G.sweep) return; sheet = false; const g = G, go = () => { g.sweep = false; if (G !== g || !G.show) return; G.show = null; G.sel.clear(); if (set.quiz === 'yes' && G.S.phase === 'play' && G.S.trickNo % 3 === 0) { render(); if (memCheck()) return; } step(); if (G.S.phase !== 'done') render(); };
  if (set.motion === 'no' || Pixel.still() || !$('.pl')) return go(); g.sweep = true; const z = zoomOf(), w = G.show.plays[G.show.best].p, t = $(`.seat[data-key="seat${w}"]`).getBoundingClientRect(); Sound.play('sweep');
  document.querySelectorAll('.pl').forEach((e, i) => { const r = e.getBoundingClientRect(), x = (t.x + t.width / 2 - r.x - r.width / 2) / z, y = (t.y + t.height / 2 - r.y - r.height / 2) / z; e.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.35)`, opacity: 0 }], { duration: 230, delay: i * 14, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }); }); setTimeout(go, 300);
}

/* ask the evaluator about my current decision */
function advise() {
  const S = G.S; let cands;
  if (S.phase === 'bury') cands = AI.buryOptions(S, 0, 5); else if (S.phase === 'call') cands = AI.callOptions(S, 6); else cands = AI.wide(S, 0, 9);
  const adv = G.adv = { cands, res: null, done: false, n: 0, shown: false, key: S.phase + S.trickNo }, g = G;
  if (S.phase === 'call') G.calls = null;
  if (cands.length === 1) { adv.res = [Object.assign({ loss: 0, se: 0, win: null, n: 0 }, cands[0])]; adv.done = true; return; }
  Brain.advise(S, cands, r => { if (G !== g || G.adv !== adv || (r.n < 40 && !r.done)) return; adv.raw = r.res; adv.n = r.n; adv.done = r.done; const x = steady(S, adv, r.res); if (!x) return; adv.res = x; renderPanel(); renderHand(); }, S.phase === 'play' ? 2400 : S.phase === 'call' ? 4000 : 2600);
}
const close = r => r.loss <= 5 || r.loss < 1.3 * r.se;
/* The first pick waits until it stands clear or enough deals are in. After that it changes only when another play is clearly better, and never once you have picked it up */
function steady(S, adv, res) {
  if (!adv.pick) { if (!adv.done && adv.n < 150 && res.some((r, i) => i && r.loss < 1.5 * r.se)) return null; adv.pick = idOf(S, res[0]); return res; }
  const h = res.find(r => idOf(S, r) === adv.pick); if (h === res[0]) return res;
  if (!adv.held && !close(h)) { adv.pick = idOf(S, res[0]); return res; }
  return [Object.assign({}, h, { loss: 0 }), ...res.filter(r => r !== h).map(r => Object.assign({}, r, { loss: Math.max(0, r.loss - h.loss) }))];
}
const canShow = () => G.adv && (set.coach === 'guide' || G.adv.shown);
const idOf = (S, x) => S.phase === 'call' ? x.calls.map(c => c.t).sort().join() : x.cards.slice().sort((a, b) => a - b).join();
function record(choice) { // keep the decision and grade it
  const S = T.clone(G.S), adv = G.adv, d = { trick: S.trickNo, phase: S.phase, choice, S: slimS(S), grade: null, res: null, shown: canShow() && adv.res && adv.cands.length > 1 ? { cards: adv.res[0].cards, calls: adv.res[0].calls } : null, shownN: adv ? adv.n : 0 }; G.snaps.push({ S: T.clone(G.S), n: G.dec.length }); G.dec.push(d); G.last = d;
  const id = idOf(S, choice), use = res => {
    d.res = res.map(r => ({ cards: r.cards, calls: r.calls, loss: r.loss, se: r.se, win: r.win, n: r.n, one: r.one, found: r.found, two: r.two })); const m = res.find(r => idOf(S, r) === id); d.mine = d.res[res.indexOf(m)]; const g = Coach.grade(m.loss, m.se); d.grade = g.g; d.label = g.g === 'best' && idOf(S, res[0]) !== id ? 'As good as the best' : g.label;
    if (set.coach !== 'quiet' && !d.forced && adv.cands.length > 1 && S.phase !== 'deal') setTimeout(() => Sound.play(d.grade), 260); d.tip = S.phase === 'play' ? Coach.explain(S, 0, res).tip : S.phase === 'bury' ? 'void' : 'callfriend';
  };
  if (adv && adv.res && (adv.cands.length === 1 || idOf(S, adv.res[0]) === id)) { use(adv.res); if (adv.cands.length === 1) d.forced = true; }
  else if (adv && adv.done && adv.raw.some(r => idOf(S, r) === id)) use(adv.raw);
  else { // replay the same practice deals the coach has already seen, then carry on past them, with your move included
    const g = G, find = x => adv.cands.find(c => idOf(S, c) === idOf(S, x)) || x, l = (adv.raw || adv.cands).slice(0, 3).map(find); if (d.shown) l.unshift(find(d.shown));
    const mine = adv.cands.find(c => idOf(S, c) === id) || Object.assign({ v: Math.min(...adv.cands.map(c => c.v)) }, choice), base = l.filter((c, i) => idOf(S, c) !== id && l.findIndex(x => idOf(S, x) === idOf(S, c)) === i);
    Brain.grade(S, [...base, mine], r => { if (r.done) { use(r.res); if (G === g) { if (G.stage === 'mycall') { sheet = phone(); render(); } else if (G.S.phase === 'done' && !G.show) render(); else renderPanel(); } } }, adv.n);
  }
}
const slimS = S => Object.assign(S, { deck: null, history: [], bids: [] });
function persist() { if (!G) return; save('game', { marks: G.marks, S: Object.assign({}, G.S, { deck: null }), role: G.role, dec: G.dec, start: Object.assign({}, G.start, { deck: G.start.phase === 'deal' ? G.start.deck : null }), take: G.take }); }
function resume() { const g = load('game', null); if (!g) return; for (const S of [g.S, g.start]) { S.fromKitty = S.fromKitty || new Uint8Array(54); S.calls = S.calls.filter((c, i) => S.calls.findIndex(x => x.t === c.t) === i); } G = fresh(g.S, g.role); Object.assign(G, { marks: g.marks, dec: g.dec, start: g.start, take: g.take, told: true }); step(); render(); }
function finishRound() {
  if (!G.over) { G.over = true; G.view = 'result'; Sound.play((G.S.result.win === 'def') === G.S.friend[0] ? 'win' : 'lose'); const R = G.S.result, won = (R.win === 'def') === G.S.friend[0]; prog.rounds.push({ won, role: G.S.declarer === 0 ? 'Declarer' : G.S.friend[0] ? 'Friend' : 'Attacker', att: R.att, g: null }); localStorage.removeItem('tc.game'); }
  render(); const g = G; const wait = () => { if (g.dec.some(d => !d.grade)) return setTimeout(wait, 500); if (g.counted) return; g.counted = true; const c = { best: 0, good: 0, weak: 0, bad: 0 }; for (const d of g.dec) if (!d.forced) { c[d.grade]++; const t = prog.tips[d.tip] = prog.tips[d.tip] || [0, 0]; t[1]++; if (d.grade === 'best' || d.grade === 'good') t[0]++; } prog.rounds[prog.rounds.length - 1].g = c; save('progress', prog); }; wait();
}

/* ---------- my actions ---------- */
const lead = S => S.trick.plays.length ? S.trick : null;
function check() {
  const S = G.S, cs = selCards(G.sel); if (S.phase === 'bury') return cs.length === 6 ? { ok: true, txt: `Bury these 6${T.points(cs) ? ` (${T.points(cs)} points)` : ''}` } : { ok: false, why: `Choose 6 cards to bury. You have picked ${cs.length}.` };
  const l = lead(S); if (!cs.length) return { ok: false, why: l ? `Choose ${pl(l.n, 'card')}. The lead was ${T.shapeName(l.comps[0], true)}${l.comps.length > 1 ? ' and more, thrown together,' : ''} in ${Coach.sn(l.suit)}.` : 'It is your lead. Choose a single card or a shape.' };
  if (l) { const c = T.checkFollow(S.ctx, S.hands[0], l, cs); return c.ok ? { ok: true, txt: 'Play ' + (cs.length > 1 ? `these ${cs.length}` : T.name(cs[0])) } : c; }
  if (T.uniform(S.ctx, cs) < 0) return { ok: false, why: 'Cards you lead must all come from one suit. Remember that trumps count as their own suit.' };
  const q = T.decomp(S.ctx, cs); return { ok: true, txt: q.length > 1 ? `Throw these ${cs.length}` : 'Lead ' + T.shapeName(q[0], true), warn: q.length > 1 ? 'This is a throw. If anyone can beat one part, only that part is led.' : '' };
}
function doPlay() {
  sheet = false;
  if (!G || G.show || G.S.turn !== ME) return; const S = G.S, c = check(); if (!c.ok || !['play', 'bury'].includes(S.phase)) return; let cs = selCards(G.sel);
  const rs = {}; document.querySelectorAll('.handbox .card.sel').forEach(e => { (rs[e.dataset.t] = rs[e.dataset.t] || []).push(e.getBoundingClientRect()); }); if (S.phase === 'play') G.fly = rs;
  if (byMouse && document.activeElement) document.activeElement.blur(); byMouse = false;
  record({ cards: cs }); G.sel.clear(); Brain.stop();
  if (S.phase === 'bury') { Sound.play('bury'); const from = Object.values(rs).flat(); T.bury(S, cs); G.adv = null; step(); render(); const k = $('.kpile'), q = k && k.getBoundingClientRect().width ? k : $('.tray'); fly(from, Array(6).fill(q)); return; }
  if (!lead(S)) { const r = T.resolveThrow(S, 0, cs); if (r.failed) toast(`${NAMES[r.by]} can beat part of your throw, so you lead only ${chips(r.cards)}.`); cs = r.cards; }
  G.adv = null; applyPlay(cs);
}
function takeBack() { if (!G || !G.snaps.length) return; const s = G.snaps.pop(); clearTimeout(timer); G.S = s.S; Sound.play('undo'); G.dec.length = s.n; G.show = null; G.sweep = false; G.stage = null; G.told = true; G.sel.clear(); G.notes = []; G.last = null; G.over = false; G.take = null; step(); render(); }
function toast(h, ok) { if (!ok) Sound.play('no'); let e = $('.toast'); if (!e) { e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.innerHTML = h; clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 4500); }

/* ---------- table ---------- */
const SEATS = [[50, 93], [88, 70], [86, 13], [50, 7], [14, 13], [12, 70]], PLAYS = [[50, 75], [73, 51], [73, 30], [50, 24], [27, 30], [27, 51]];
const SEATS_P = [[50, 95], [84, 58], [84, 9], [50, 9], [16, 9], [16, 58]], PLAYS_P = [[50, 76], [83, 80], [83, 32], [50, 32], [17, 32], [17, 80]];
const lvl = l => T.RN(l), Cap = x => x[0].toUpperCase() + x.slice(1), plate = c => c.trump < 0 ? `No trump suit, level ${lvl(c.level)}` : `${Coach.suit(c.trump)} ${Cap(SUITS[c.trump])} are trump, level ${lvl(c.level)}`;
const SIDE = { D: ['shield', 'Defender'], A: ['sword', 'Attacker'], '': ['what', 'Side unknown'] };
function hud(S) {
  const c = S.ctx, L = c ? c.level : T.bidLevel(S), tr = c ? c.trump : S.bid ? S.bid.trump : -2;
  let h = `<div class="blind"><div class="disc ${tr >= 0 ? 'k' + tr : 'kj'}">${tr >= 0 ? Coach.suit(tr) : tr === -1 ? '<i class="ic aX"></i>' : '<span class="big" style="text-shadow:none">?</span>'}</div><div><div class="big">${tr >= 0 ? Cap(SUITS[tr]) : tr === -1 ? 'No suit' : 'No bid'}</div>${c ? 'Trump, level ' : tr > -2 ? 'Bid, level ' : 'Level '}${lvl(L)}</div></div>`;
  if (S.phase === 'play' || S.phase === 'done') {
    const wait = G.show && G.show.fx !== 2 ? G.show.pts : 0, w = wait ? G.show.plays[G.show.best].p : -1, P = S.pts.map((x, i) => x - (i === w ? wait : 0));
    const d = P.reduce((a, x, i) => a + (S.friend[i] ? x : 0), 0), o = P.reduce((a, x) => a + x, 0) - d, sure = S.phase === 'done' || S.calls.every(k => k.by >= 0), tg = S.rules.target;
    h += `<div class="vs"><div class="a"><span class="num" data-side="d">${d}</span><i class="ic shield"></i> Defenders</div><div class="z ${sure ? '' : 'unk'}"><span class="num" data-side="a">${o}</span>${sure ? '<i class="ic sword"></i> Attackers' : '<i class="ic what"></i> Others'}</div></div>`;
    h += `<div class="box goal">Attackers need <b>${tg}</b><div class="bar"><i style="width:${Math.min(100, o / tg * 100)}%"></i></div></div>`;
    h += `<div class="box fr">${S.calls.map(k => `<div>${card(k.t, { small: true })}${k.by >= 0 ? `<span class="ok">${k.by ? NAMES[k.by] : 'You'} played it</span>` : 'Not played yet'}</div>`).join('')}</div>`;
  } else h += `<div class="box goal">${S.phase === 'deal' || S.phase === 'finalbid' ? (S.bid ? `${NAMES[S.bid.p]} bid ${chips(Array(S.bid.n).fill(S.bid.t))}` : 'No bids yet') : `${NAMES[S.declarer]} ${S.declarer ? 'is' : 'are'} the declarer`}</div>`;
  if (phone()) {
    const pt = S.phase === 'play' || S.phase === 'done', vs = pt ? h.match(/<div class="vs">.*?<\/div><\/div>/)[0] : '';
    return `<div class="hud panel">${h.slice(0, h.indexOf('<div class="vs">') < 0 ? h.indexOf('<div class="box goal">') : h.indexOf('<div class="vs">'))}${vs || `<div class="say">${S.phase === 'bury' || S.phase === 'call' ? `${NAMES[S.declarer]} ${S.declarer ? 'is' : 'are'} the declarer` : S.bid ? `${NAMES[S.bid.p]} bid ${chips(Array(S.bid.n).fill(S.bid.t))}` : 'No bids yet'}</div>`}<button class="btn" data-act="menu" aria-label="Options">${ico('gear')}</button></div>${pt ? `<div class="calls">${S.calls.map(k => `<span>${chip(k.t)} ${k.by >= 0 ? `<b class="ok">${NAMES[k.by]}</b>` : 'not played'}</span>`).join('')}<span>Trick ${Math.max(1, S.trickNo + (G.show ? 0 : 1))}</span></div>` : ''}`;
  }
  h += `<div class="two">${S.phase === 'play' || S.phase === 'done' ? `<div class="box">Trick<span class="num">${Math.max(1, S.trickNo + (G.show ? 0 : 1))}</span></div>` : ''}<button class="btn" data-act="menu"><i class="ic gear"></i>Options</button></div>`;
  return `<div class="hud panel">${h}</div>`;
}
const KFLIP = i => set.motion === 'no' || Pixel.still() ? 100 + i * 50 : 600 + i * 170; // in step with the turning cards on screen
const PAN = [0, .5, .45, 0, -.45, -.5]; // where each seat is heard, left to right
const FROM = [[0, 90], [120, 20], [110, -40], [0, -90], [-110, -40], [-120, 20]];
function table(S) {
  const ph = phone(), SE = ph ? SEATS_P : SEATS, PL = ph ? PLAYS_P : PLAYS, show = G.show, tr = show || S.trick, B = S.phase === 'play' && S.calls.some(c => c.by < 0) && set.reads === 'yes' ? AI.beliefs(S, 0) : null; let h = '';
  for (let i = 0; i < 6; i++) {
    let role = '', k = ''; const sure = S.phase === 'done' || (S.calls.length && S.calls.every(c => c.by >= 0));
    if (S.declarer === i && S.phase !== 'deal' && S.phase !== 'finalbid') { role = 'Declarer'; k = 'D'; } else if (S.friend[i]) { role = 'Friend'; k = 'D'; } else if (sure) { role = 'Attacker'; k = 'A'; } else if (!i && S.phase === 'play') { const my = B ? B.my : AI.beliefs(S, 0).my; role = my >= .5 ? 'Friend?' : 'Attacker'; k = my >= .5 ? '' : 'A'; if (G.stage === 'called') role = role && k ? role : 'Friend?'; }
    const pl2 = S.phase === 'play' || S.phase === 'done', m = pl2 ? (B && !role && i ? `Friend? ${Math.round(B.pd[i] * 100)}%` : role === 'Friend?' ? 'Could join' : S.pts[i] ? pl(S.pts[i], 'point') : '') : S.bid && S.bid.p === i ? `Bid ${chips(Array(S.bid.n).fill(S.bid.t))}` : S.phase === 'deal' ? pl(S.handN[i], 'card') : `Level ${lvl(S.levels[i])}`;
    if (i && S.handN[i]) { const n = Math.ceil(S.handN[i] / 7); h += `<div data-key="held${i}" class="held" aria-hidden="true" style="left:${SE[i][0]}%;top:${SE[i][1]}%">${Array.from({ length: n }, (_, j) => `<span data-key="b${j}" class="bcard mini" style="--tilt:${((j - (n - 1) / 2) * 7).toFixed(1)}deg;--dy:${Math.abs(j - (n - 1) / 2) * -1.5}px">${cback}</span>`).join('')}</div>`; }
    h += `<div data-key="seat${i}" ${i && set.outs === 'mark' && S.phase === 'play' ? `data-act="marker" data-k="${i}" role="button" tabindex="0" aria-label="Mark what ${NAMES[i]} has run out of"` : ''} class="seat ${k} ${show && show.plays[show.best].p === i ? 'won' : ''} ${!show && S.turn === i ? 'turn' : ''}" style="left:${SE[i][0]}%;top:${SE[i][1]}%"><div class="tok t${k || 'U'}" data-key="tok${k}" role="img" aria-label="${SIDE[k][1]}" title="${SIDE[k][1]}"><i class="ic ${SIDE[k][0]}"></i>${S.declarer === i && k === 'D' ? '<i class="ic crown"></i>' : ''}</div><div><span class="nm">${NAMES[i]}</span>${m ? `<div class="m">${m}</div>` : ''}</div>${outBadges(S, i)}</div>`;
  }
  if (S.phase !== 'bury' && S.phase !== 'done' && G.stage !== 'kitty') h += `<div data-key="kitty" class="kpile" title="The kitty: six cards face down"><span class="bcard mini">${cback}</span><span class="bcard mini">${cback}</span><span class="bcard mini">${cback}</span><b>Kitty</b></div>`;
  let sc = 0; const np = tr ? show ? show.pts && tr.plays.reduce((a, x) => a + x.cards.filter(t => PT[t]).length, 0) : 0 : 0, gap = Math.min(150, 1300 / Math.max(1, np)); if (tr) tr.gap = gap;
  if (tr) tr.plays.forEach((x, k) => {
    const n = x.cards.length, sm = vh() <= 790 ? 5 : 0, ov = ph ? n > 1 ? Math.min(-13, 74 / (n - 1) - 37) : 0 : n > 8 ? -33 + sm : n > 4 ? -28 + sm : n > 1 ? -21 + sm : 0, key = S.trickNo - (show ? 1 : 0) + '.' + k, fresh = k === tr.plays.length - 1 && G.entered !== key; if (fresh) { G.entered = key; const ld = tr.plays[0]; Sound.play('card', { n, pan: PAN[x.p], ruff: k > 0 && k === tr.best && S.ctx.es[x.cards[0]] === TRUMP && S.ctx.es[ld.cards[0]] !== TRUMP }); }
    const srt = x.cards.slice().sort((a, b) => (S.ctx.es[b] === TRUMP) - (S.ctx.es[a] === TRUMP) || S.ctx.ord[b] - S.ctx.ord[a] || a - b);
    h += `<div data-key="pl${key}" data-p="${x.p}" class="pl ${k === tr.best ? 'best' : ''} ${x.p ? 'enter' : ''}" style="left:${PL[x.p][0]}%;top:${PL[x.p][1]}%;--fx:${FROM[x.p][0]}px;--fy:${FROM[x.p][1]}px">${srt.map((t, j) => card(t, { small: true, n: j, ml: j ? ov : 0, tilt: n > 1 ? ((j - (n - 1) / 2) * Math.min(4, 14 / n)).toFixed(1) : 0, sd: show && show.fx !== 2 && PT[t] ? 260 + sc++ * gap : undefined })).join('')}${k === 0 ? '<span class="led">Led</span>' : ''}</div>`;
  });
  let mid = '';
  if (G.stage) {
    const k = G.stage === 'kitty', cs = k ? S.pickup.slice().sort((a, b) => (S.ctx.es[b] === TRUMP) - (S.ctx.es[a] === TRUMP) || S.ctx.ord[b] - S.ctx.ord[a] || a - b) : S.calls.map(c => c.t), D = NAMES[S.declarer];
    mid = `<div class="kshow"><span class="big">${k ? 'The kitty' : S.declarer ? `${D} calls` : 'You called'}</span><div class="crow">${cs.map((t, i) => `<span class="kc" style="--i:${i}"><span class="bcard">${cback}</span>${card(t, { small: true, n: i })}</span>`).join('')}</div><p>${k ? S.declarer ? `${D} is the declarer and picks it up` : 'You are the declarer, so it is yours' : !S.declarer ? (G.last && G.last.grade ? '' : 'Comparing it with the coach\'s call') : ph ? S.calls.some(c => S.hands[0][c.t]) ? 'You hold one, so you could join' : 'You are an attacker' : (l => l.length ? `You hold ${chips(l)}. Play ${l.length > 1 ? 'one' : 'it'} first and you join ${D}` : 'You hold neither, so you are an attacker')(S.calls.filter(c => S.hands[0][c.t]).map(c => c.t))}</p>${(set.pause === 'yes' || G.stage === 'mycall') && !ph ? `<button class="btn go" data-act="stage">${k && !S.declarer ? 'Take the kitty' : 'Continue'}</button>` : ''}</div>`;
  }
  else if (S.phase === 'deal') mid = `<span class="bcard deck" id="deck">${cback}</span><span class="big">Dealing</span><span class="num">${S.dealt}</span>`;
  else if (S.phase === 'finalbid') mid = '<span class="big">Last chance to bid</span>'; else if (S.phase === 'bury' || S.phase === 'call') mid = S.turn ? `<span class="big">${NAMES[S.turn]} is ${S.phase === 'bury' ? 'burying six cards' : 'choosing two cards to call'}</span>` : S.phase === 'bury' ? '<span class="big">Bury six cards</span>The kitty is shaded green' : '<span class="big">Call your two friends</span>';
  else if (show) mid = `${ph ? '' : `<span class="big">${NAMES[show.plays[show.best].p]} won</span>`}${show.pts ? `<span class="num" id="tally" style="display:inline-block">${show.fx === 2 ? show.pts : show.sum || 0}</span><br>` : ''}${set.pause === 'yes' && !ph ? '<button class="btn go" data-act="cont">Continue</button>' : ''}`;
  else if (tr && tr.plays.length) mid = tr.pts ? `<span class="num">${tr.pts}</span>` : ''; else if (tr) mid = `<span class="big">${S.turn ? NAMES[S.turn] + ' leads' : 'Your lead'}</span>`;
  return `<div class="tray" ${show ? 'data-act="cont"' : G.stage ? 'data-act="stage"' : ''}><div class="mid ${G.stage ? 'stage' : S.phase === 'play' ? '' : 'wide'}">${mid}</div>${h}</div>`;
}
/* ---------- keeping track ---------- */
const outOf = s => s === TRUMP ? 'trumps' : SUITS[s], sideList = S => [0, 1, 3, 2].filter(s => s !== S.ctx.trump).concat(TRUMP);
const outIcon = (S, s) => s === TRUMP ? S.ctx.trump < 0 ? '<i class="ic aX"></i>' : Coach.suit(S.ctx.trump) : Coach.suit(s);
const myMarks = i => (G.marks = G.marks || {})[i] || (G.marks[i] = []);
const badge = (S, s, on) => `<span class="ob ${s === TRUMP ? 'tr k' + (S.ctx.trump < 0 ? 'j' : S.ctx.trump) : 'k' + s} ${on ? '' : 'off'}">${outIcon(S, s)}</span>`;
function outBadges(S, i) {
  if (set.outs === 'no' || !S.ctx || S.phase !== 'play') return ''; const own = set.outs === 'mark', l = sideList(S).filter(s => own ? i && myMarks(i).includes(s) : S.voids[i][s]);
  return l.length ? `<div class="outs" role="img" aria-label="${own ? 'You marked: ' : ''}out of ${Coach.list(l.map(outOf))}">${l.map(s => badge(S, s)).join('')}</div>` : '';
}
/* the trick on which somebody first failed to follow */
const outAt = (S, i, s) => { const n = S.history.findIndex(t => t.suit === s && t.plays.some(x => x.p === i && x.cards.some(c => S.ctx.es[c] !== s))); return n < 0 ? S.trickNo + 1 : n + 1; };
function marker(i) {
  const S = G.S, m = myMarks(i); modal(`<h2>What has ${NAMES[i]} run out of?</h2><div class="mks">${sideList(S).map(s => `<button data-act="mark" data-k="${i}" data-j="${s}" class="btn ${m.includes(s) ? 'on' : ''}" aria-pressed="${m.includes(s)}">${badge(S, s, !m.includes(s))}${Coach.sn(s)[0].toUpperCase() + Coach.sn(s).slice(1)}</button>`).join('')}</div><button class="btn go" data-act="close">Done</button>`, 'mark');
}
/* compare my marks with what the table has shown */
function markCheck(S) {
  const l = []; let ok = 0, all = 0; for (let i = 1; i < 6; i++) for (const s of sideList(S)) { const m = myMarks(i).includes(s), v = !!S.voids[i][s]; if (v) all++; if (m && v) ok++; else if (v) l.push(`<li><b>Missed:</b> ${NAMES[i]} has no ${outOf(s)}. Trick ${outAt(S, i, s)} showed it.</li>`); else if (m) l.push(`<li><b>Not shown yet:</b> ${NAMES[i]} hasn't failed to follow ${outOf(s)}.</li>`); }
  return `<p>${all ? `You have ${ok} of ${all}.` : 'Nobody has run out of anything yet.'}</p>${l.length ? `<ul>${l.join('')}</ul>` : ''}`;
}
/* questions a player at a real table should be able to answer. o: options, a: right answer, w: why */
const MEM = { out: 'Who has run out of what', ace: 'Aces played', joker: 'Jokers played', top: 'Highest card left', trump: 'Trumps left' };
function memQuestion(S, kinds, asked = []) {
  const { u } = AI.unseen(S, 0), ctx = S.ctx, sides = [0, 1, 2, 3].filter(s => s !== ctx.trump), any = l => l[Math.random() * l.length | 0], mix = l => T.shuffle(l.slice(), Math.random);
  const where = t => { const o = []; S.history.forEach((tr, i) => { for (const x of tr.plays) { const n = x.cards.filter(c => c === t).length; if (n) o.push(`${NAMES[x.p]} played ${n > 1 ? n : 'one'} on trick ${i + 1}`); } }); return o; };
  const make = {
    out: () => { const l = []; for (let i = 1; i < 6; i++) for (const s of sideList(S)) if (S.voids[i][s]) l.push([i, s]); const none = !l.length || Math.random() < .15, free = sideList(S).filter(s => ![1, 2, 3, 4, 5].some(i => S.voids[i][s]));
      if (none && !free.length) return null; const s = none ? any(free) : any(l)[1], yes = [1, 2, 3, 4, 5].filter(i => S.voids[i][s]), no = [1, 2, 3, 4, 5].filter(i => !S.voids[i][s]);
      const w = yes.length ? any(yes) : -1, o = [...(w < 0 ? [] : [w]), ...mix(no).slice(0, w < 0 ? 3 : 2)].sort((a, b) => a - b); return { id: 'out' + s, q: `Which of these players has run out of <b>${outOf(s)}</b>?`, o: [...o.map(i => NAMES[i]), 'None of them'], a: w < 0 ? o.length : o.indexOf(w), w: w < 0 ? `Everyone has followed ${outOf(s)} so far, or it hasn't been led.` : `${outOf(s)[0].toUpperCase() + outOf(s).slice(1)} were led on trick ${outAt(S, w, s)} and ${NAMES[w]} didn't follow with ${S.history[outAt(S, w, s) - 1] && S.history[outAt(S, w, s) - 1].n > 1 ? 'enough of them' : 'one'}.` }; },
    ace: () => { const s = any(sides), t = ctx.by[s][ctx.by[s].length - 1], n = S.played[t]; return { id: 'ace' + s, q: `How many ${chip(t)} have been played?`, o: ['0', '1', '2', '3', '4'], a: n, w: n ? `${Coach.list(where(t))}.${n === 4 ? ' The next card down is now the highest.' : ''}` : 'None has appeared yet.' }; },
    joker: () => { const t = any([T.BJ, T.SJ]), n = S.played[t]; return { id: 'jk' + t, q: `How many ${chip(t)} have been played?`, o: ['0', '1', '2', '3', '4'], a: n, w: n ? `${Coach.list(where(t))}.` : 'None has appeared yet.' }; },
    top: () => { const s = any(sides), l = ctx.by[s].slice().reverse(), k = l.findIndex(t => u[t]); if (k < 0) return null; const st = Math.max(0, Math.min(k - 1, l.length - 4)), o = l.slice(st, st + 4); return { id: 'top' + s, q: `What is the highest ${SUITS[s].slice(0, -1)} that someone else could still hold?`, o: o.map(t => chip(t)), a: o.indexOf(l[k]), w: `${pl(u[l[k]], 'copy').replace('copys', 'copies')} of ${chip(l[k])} ${u[l[k]] === 1 ? 'is' : 'are'} neither played nor in your hand${k ? ', and everything higher is accounted for' : ''}.` }; },
    trump: () => { const n = ctx.by[TRUMP].reduce((a, t) => a + u[t], 0), mine = T.suitCount(ctx, S.hands[0], TRUMP), all = ctx.by[TRUMP].length * 4, pos = n < 12 ? 0 : Math.random() * 3 | 0, o = [0, 1, 2].map(i => n + (i - pos) * 12); return { id: 'trump', q: 'About how many trumps are still out, not counting yours?', o: o.map(String), a: pos, w: `There are ${all} trumps in total. ${all - n - mine} have been played and you hold ${mine}, so ${n} are left.` }; }
  };
  for (let k = 0; k < 30; k++) { const kd = any(kinds), q = make[kd](); if (q && !asked.includes(q.id)) return Object.assign(q, { kind: kd }); } return null;
}
const memScore = (q, ok) => { const m = prog.mem[q.kind] = prog.mem[q.kind] || [0, 0]; m[1]++; if (ok) m[0]++; save('progress', prog); Sound.play(ok ? 'right' : 'wrong'); };
const memHTML = (q, act) => `<div class="qo mem">${q.o.map((x, i) => `<button class="btn ${q.pick === undefined ? '' : i === q.a ? 'yes' : i === q.pick ? 'no' : ''}" data-act="${act}" data-k="${i}" ${q.pick === undefined ? '' : 'disabled'}>${x}</button>`).join('')}</div>${q.pick === undefined ? '' : `<p class="fb" role="status"><b class="gr ${q.pick === q.a ? 'best' : 'bad'}">${q.pick === q.a ? 'Right.' : 'Not quite.'}</b> ${q.w}</p>`}`;
/* a quick question every third trick */
function memCheck() { const q = memQuestion(G.S, ['out', 'out', 'ace', 'ace', 'top', 'joker', 'trump'], G.asked || []); if (!q) return false; G.asked = [...(G.asked || []), q.id].slice(-3); G.mem = q; showMem(); return true; }
const showMem = () => { const q = G.mem; modal(`<h2>Memory check</h2><p class="mq">${q.q}</p>${memHTML(q, 'mem')}<button class="btn ${q.pick === undefined ? '' : 'go'}" data-act="close">${q.pick === undefined ? 'Skip' : 'Continue'}</button>`, 'mem'); };
/* count the trick's points up, one card at a time */
function runScore() {
  const sh = G && G.show; if (!sh || sh.fx) return; sh.fx = 1; const g = G, S = G.S, still = set.motion === 'no' || matchMedia('(prefers-reduced-motion: reduce)').matches, l = []; for (const x of sh.plays) { const srt = x.cards.slice().sort((a, b) => (S.ctx.es[b] === TRUMP) - (S.ctx.es[a] === TRUMP) || S.ctx.ord[b] - S.ctx.ord[a] || a - b); for (const t of srt) if (PT[t]) l.push(PT[t]); }
  const w = sh.plays[sh.best].p, side = S.friend[w] ? 'd' : 'a', end = () => { sh.fx = 2; const o = $(`.vs [data-side=${side}]`); if (o && l.length) { o.textContent = S.pts.reduce((a, x, i) => a + (S.friend[i] === (side === 'd') ? x : 0), 0); o.classList.remove('hit'); void o.offsetWidth; o.classList.add('hit'); } const e = $('#tally'); if (e) e.textContent = sh.pts; if (w === ME) Sound.play('mine'); const b = $('.goal .bar i'); if (b && side === 'a') b.style.width = Math.min(100, S.pts.reduce((a, x, i) => a + (S.friend[i] ? 0 : x), 0) / S.rules.target * 100) + '%'; };
  if (still || !l.length) return end(); let sum = 0; l.forEach((v, i) => setTimeout(() => { if (G !== g || G.show !== sh) return; sum += v; sh.sum = sum; const e = $('#tally'); if (e) { e.textContent = sum; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } Sound.play('chip', { i }); if (i === l.length - 1) setTimeout(() => { if (G === g && G.show === sh) end(); }, 220); }, 300 + i * sh.gap));
}
let boxW = 900;
/* phone: one line from the coach, which opens the full panel */
function coachBar() {
  const S = G.S, mine = S.turn === ME && !G.show && !G.stage, l = G.last; let t = '', w = 'Notes';
  if (G.stage || S.auto && (S.phase === 'deal' || S.phase === 'finalbid')) { const gl = G.last; t = G.stage === 'kitty' ? 'About the kitty' : G.stage === 'mycall' ? gl.grade ? `Your call: <span class="gr ${gl.grade}">${gl.label}</span>` : 'Checking your call<i class="dots"></i>' : G.stage ? 'Which side are you on?' : 'Dealing the cards'; w = 'More'; }
  else if (S.phase === 'deal' || S.phase === 'finalbid') { t = set.coach === 'quiet' ? 'Dealing' : Coach.bidAdvice(S, 0).pick ? 'You should bid' : 'Wait for a better hand'; w = 'Why'; }
  else if (mine && G.adv) { if (!canShow()) t = 'Your move'; else if (!G.adv.res) t = 'Thinking<i class="dots"></i>'; else { const b = G.adv.res[0]; t = S.phase === 'play' ? Coach.explain(S, 0, G.adv.res).title : S.phase === 'bury' ? 'The coach has picked six' : `Call ${nameOf(b)}`; w = 'Why'; } }
  else if (G.show) { if (set.coach !== 'quiet' && l && !l.forced && (l.grade === 'weak' || l.grade === 'bad')) { t = `Your play: <span class="gr ${l.grade}">${l.label}</span>`; w = 'Why'; } else t = `${NAMES[G.show.plays[G.show.best].p]} won the trick`; }
  else t = `${NAMES[S.turn] || ''} ${S.turn > 0 ? 'is thinking' : ''}`;
  return `<button class="cbar" data-act="sheet"><span>${ico('bulb')}${t}</span><i>${w}</i></button>`;
}
function handArea() {
  const S = G.S; let ctx = S.ctx; if (!ctx) ctx = T.makeCtx(T.bidLevel(S), S.bid ? S.bid.trump : -1);
  const mine = S.turn === ME && !G.show && !G.stage, active = mine && (S.phase === 'play' || S.phase === 'bury'); let rec = null;
  if (active && canShow() && G.adv.res) rec = T.toCounts(G.adv.res[0].cards);
  let a = '', mh = S.hands[0]; if (G.stage === 'kitty' && S.declarer === ME) { mh = Uint8Array.from(mh); for (const t of S.pickup) mh[t]--; }
  if (S.auto && (S.phase === 'deal' || S.phase === 'finalbid')) a = '<div class="msg"></div><button class="btn" data-act="skipdeal">Skip the deal</button>';
  else if (G.stage) a = phone() && (set.pause === 'yes' || G.stage === 'mycall') ? `<button class="btn go" data-act="stage">${G.stage === 'kitty' && S.declarer === ME ? 'Take the kitty' : 'Continue'}</button>` : '<div class="msg"></div>';
  else if (S.phase === 'deal' || S.phase === 'finalbid') {
    const o = T.bidOptions(S, 0), seen = new Set();
    a = `<div class="msg">${S.fixedDeclarer >= 0 ? 'Bid to choose the trump suit.' : 'Bid to become the declarer.'}</div>` + o.filter(b => !seen.has(b.t) && seen.add(b.t)).map(b => { const m = o.filter(x => x.t === b.t).pop(); return `<button class="btn" data-act="bid" data-t="${m.t}" data-n="${m.n}">Bid ${chips(Array(m.n).fill(m.t))}</button>`; }).join('') +
      (S.phase === 'deal' ? `<button class="btn" data-act="pause">${G.paused ? 'Resume dealing' : 'Pause'}</button><button class="btn" data-act="skipdeal">Finish the deal</button>` : `<button class="btn go" data-act="pass">Pass</button>`);
  } else if (S.phase === 'call' && mine) {
    const c = G.calls && !(G.calls.auto && canShow() && G.adv.res) ? G.calls : (G.calls = canShow() && G.adv.res ? G.adv.res[0].calls.map(x => ({ t: x.t })) : [0, 1].map(i => { const s = [0, 1, 2, 3].filter(s => s !== S.ctx.trump)[i]; return { t: T.type(s, S.ctx.level === 14 ? 13 : 14) }; }));
    if (!(canShow() && G.adv.res)) c.auto = true; else if (idOf(S, { calls: c }) === G.adv.pick) G.adv.held = true;
    a = '<div class="msg">Choose the two cards to call.</div>' + c.map(callBtn).join('') + '<button class="btn go" data-act="docall">Call friends</button>';
  } else if (active) {
    const c = check(); a = `<div class="msg ${!c.ok && G.sel.size ? 'bad' : ''}">${c.ok ? c.warn || '' : c.why}</div>${G.sel.size ? '<button class="btn sm" data-act="clear">Clear</button>' : ''}<button class="btn hintb" data-act="usebest" title="Shortcut: H">${canShow() ? phone() ? 'Use pick' : "Select coach's pick" : 'Hint'}</button><button class="btn go" data-act="doplay" ${c.ok ? '' : 'disabled'}>${c.ok ? c.txt : S.phase === 'bury' ? 'Bury 6 cards' : 'Play'}</button>`;
  } else a = `<div class="msg muted">${G.show ? '' : S.phase === 'play' && S.turn > 0 ? `${NAMES[S.turn]} is thinking.` : ''}</div>`;
  if (phone() && G.show && set.pause === 'yes') a = '<button class="btn go" data-act="cont">Continue</button>';
  if (G.snaps.length && (!G.stage || G.stage === 'mycall') && S.phase !== 'done' && !(phone() && S.phase === 'call')) a += `<button class="btn undo" data-act="undo" title="Shortcut: U">${phone() ? 'Undo' : 'Take back'}</button>`;
  let dim = null; const ld = active && S.phase === 'play' && S.trick.plays.length ? S.trick : null; if (ld && T.suitCount(ctx, S.hands[0], ld.suit) >= ld.n) dim = t => ctx.es[t] !== ld.suit;
  const fr = S.phase === 'bury' && mine ? T.toCounts(S.pickup) : null;
  return (phone() ? coachBar() : '') + handHTML(ctx, mh, G.sel, { width: boxW, rec, fresh: fr, dim }) + `<div class="act">${a}</div>`;
}

/* ---------- side panel ---------- */
const tipBox = k => TIPS[k] ? `<div class="tip"><b>${TIPS[k][0]}</b>${TIPS[k][1]}</div>` : '';
const nameOf = x => x.calls ? x.calls.map(c => chip(c.t)).join(' and ') : chips(x.cards);
function optRows(S, res, n = 4, full) {
  return res.slice(0, n).map((r, i) => { const on = full || open.has('o' + i), why = i === 0 ? res.some(x => x.win > r.win + .015) ? 'Another option wins slightly more often, but this one scores better overall.' : S === (G && G.S) || drill ? 'The coach\'s pick.' : 'Did best in the practice deals.' : S.phase === 'play' ? Coach.whyNot(S, 0, res[0], r) : S.phase === 'bury' && r.loss < 4 ? 'Practically as good.' : S.phase === 'bury' ? T.points(r.cards) > T.points(res[0].cards) ? `Buries ${T.points(r.cards)} points.` : 'Did worse in the simulated deals.' : Coach.callWhy(S, res[0], r)[0]; return `<button data-key="o${r.calls ? r.calls.map(c => c.t) : r.cards}" data-act="open" data-k="o${i}" aria-expanded="${!!on}" class="opt ${i ? '' : 'first'}"><span class="t"><span>${nameOf(r)}</span><span class="p">${r.win == null ? '' : pct(r.win)}</span></span>${r.win == null ? '' : `<span class="b"><i style="width:${r.win * 100}%"></i></span>`}${on ? `<span class="w">${why}</span>` : ''}</button>`; }).join('');
}
function advicePanel(S, adv) {
  const best = adv.res[0]; let t, rs, tip;
  if (S.phase === 'play') { const e = Coach.explain(S, 0, adv.res); t = e.title; rs = e.reasons; tip = e.tip; }
  else if (S.phase === 'bury') { t = `Bury ${chips(best.cards)}`; rs = Coach.explainBury(S, 0, best); tip = /^Empties/.test(rs[0]) ? 'void' : 'lasttrick'; } else { t = `Call ${nameOf(best)}`; rs = Coach.explainCall(S, best); tip = 'callfriend'; }
  const more = rs.length > 2 && !open.has('more');
  return `<div class="sec rec"><h2>${t}</h2>${rs.slice(0, more ? 2 : 9).map(x => `<p>${x}</p>`).join('')}${more ? `<button class="link" data-act="open" data-k="more">Show more</button>` : ''}</div>${tipLine(tip)}${adv.res.length > 1 ? `<div class="sec opts"><h3>Chance to win${adv.done ? '' : '<i class="dots"></i>'}</h3>${optRows(S, adv.res)}</div>` : ''}`;
}
const tipLine = k => TIPS[k] ? `<button class="tip" data-act="open" data-k="tip" aria-expanded="${open.has('tip')}"><b><i class="ic bulb"></i>${TIPS[k][0]}</b>${open.has('tip') ? `<span>${TIPS[k][1]}</span>` : ''}</button>` : '';
function lastBox(d, past) {
  if (!d || d.forced) return ''; if (!d.grade) return '<div class="sec"><h3>Your last play</h3><p class="muted">Checking it.</p></div>';
  const S = d.S, best = d.res[0], same = idOf(S, best) === idOf(S, d.choice); let h = `<div class="sec"><h3>Your ${past ? '' : 'last '}${S.phase === 'play' ? 'play' : S.phase === 'bury' ? 'bury' : 'call'}: <span class="gr ${d.grade}">${d.label}</span></h3>`;
  const sh = d.shown && idOf(S, d.shown) !== idOf(S, d.choice) ? d.res.find(r => idOf(S, r) === idOf(S, d.shown)) : null, my = nameOf(d.choice), its = sh && nameOf(sh);
  if (same && sh) {
    if (close(sh)) h += `<p>You chose ${my}. The coach suggested ${its}. After ${best.n} practice deals the two are too close to separate, so either is fine.</p>`;
    else h += `<p>You chose ${my}, and it turned out better than the coach's suggestion of ${its}. You won ${pct(best.win)} of ${best.n} practice deals with yours, against ${pct(sh.win)}.</p>${S.phase === 'play' ? `<p><b>What was wrong with the suggestion:</b> ${Coach.whyNot(S, 0, best, sh)}</p>` : S.phase === 'call' ? Coach.callWhy(S, best, sh).slice(0, -1).map(x => `<p>${x}</p>`).join('') : ''}<p class="muted">The suggestion is made from fewer practice deals, so a longer check can overturn it.</p>`;
  }
  else if (same) h += `<p>${my} was the coach's pick too.</p>`;
  else if (d.grade === 'best') h += `<p>You chose ${my}. ${its ? `The coach suggested ${its}. ` : ''}Yours was as good as anything available.</p>`;
  else { const best = sh && close(sh) ? sh : d.res[0]; h += `<p>You chose ${my}. The coach ${sh && sh !== best ? `suggested ${its} at first, but a longer check prefers ${nameOf(best)}` : `preferred ${nameOf(best)}`}.</p>`; if (S.phase === 'play') { h += `<p>${Coach.whyNot(S, 0, best, Object.assign({ loss: d.mine.loss }, d.choice))}</p>`; if (past && d.grade !== 'good') h += tipBox(d.tip); } if (S.phase === 'call') h += Coach.callWhy(S, best, d.mine, 1).map(x => `<p>${x}</p>`).join(''); }
  return h + '</div>';
}
const roleBox = S => { const l = S.calls.filter(c => S.hands[0][c.t]).map(c => c.t), D = NAMES[S.declarer]; return `<div class="sec"><h3>${l.length ? `You could join ${D}` : 'You are an attacker'}</h3><p>${l.length ? `You hold ${chips(l)}. The first player to play a called card becomes ${D}'s friend. If someone else gets there first, you are an attacker.` : 'You hold neither called card, so you can\'t become a friend.'}</p></div>`; };
function coachPanel() {
  const S = G.S, mine = S.turn === ME && !G.show && !G.stage; let h = '';
  if (S.auto && (S.phase === 'deal' || S.phase === 'finalbid')) return `<div class="sec"><h2>The deal</h2><p>${S.auto.n ? 'You will be the declarer. Watch which suit grows longest, because it will be trump.' : 'Everyone gets 35 cards. Players bid for trump as their cards arrive, and the highest bidder becomes the declarer.'}</p></div>`;
  if (G.stage === 'kitty') { const pc = T.points(S.pickup), tr = S.pickup.filter(t => S.ctx.es[t] === TRUMP).length; return `<div class="sec"><h2>The kitty</h2><p>It holds ${tr ? pl(tr, 'trump') : 'no trumps'} and ${pc ? pl(pc, 'point') : 'no points'}.</p><p>${S.declarer === ME ? 'It joins your hand. You then bury any six cards.' : `${NAMES[S.declarer]} adds it to their hand, then buries any six cards in secret. Remember these: whatever isn't buried is in ${NAMES[S.declarer]}'s hand.`}</p></div>`; }
  if (G.stage === 'called') return roleBox(S);
  if (G.stage === 'mycall') return G.last.grade ? lastBox(G.last) + `<div class="sec opts"><h3>Chance to win</h3>${optRows(G.last.S, G.last.res)}</div>` : '<div class="sec"><h3>Checking your call<i class="dots"></i></h3></div>';
  if (S.phase === 'deal' || S.phase === 'finalbid') { const a = Coach.bidAdvice(S, 0); return set.coach === 'quiet' ? '' : `<div class="sec rec"><h2>${a.pick ? 'You should bid' : 'Wait for a better hand'}</h2><p>${a.html}</p>${(a.rows || []).map(r => `<p>${r.tx}</p>`).join('')}</div>`; }
  if (S.phase === 'play' && S.trickNo === 0 && S.declarer !== 0) h += roleBox(S);
  if (mine && G.adv) {
    if (canShow()) h += G.adv.res ? advicePanel(S, G.adv) : '<div class="sec"><h3>Thinking<i class="dots"></i></h3></div>';
    else h += `<div class="sec"><h2>Your move</h2><p>${S.phase === 'bury' ? 'Look for a suit you can empty.' : S.phase === 'call' ? 'Which strong cards are you missing, in suits where you can lead a low card?' : lead(S) ? 'Who is winning, and are they on your side?' : 'Do you have a certain winner?'}</p>${set.coach === 'quiet' ? '' : '<button class="btn hintb" data-act="hint">Show the best play</button>'}</div>`;
  }
  const l = G.last; if (set.coach !== 'quiet' && l && !l.forced && (!mine || l.grade === 'weak' || l.grade === 'bad')) h += lastBox(l);
  if (G.take && !mine && G.take.items.length) h += `<div class="sec"><h3>What you learned</h3>${G.take.items.slice(0, 3).map(x => `<p>${x}</p>`).join('')}</div>`;
  return h;
}
function trackPanel(S) {
  if (!S.ctx) return '<p class="muted">The tracker starts once trump is set.</p>'; const { u } = AI.unseen(S, 0), ctx = S.ctx, R = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2], played = T.points(T.toList(S.played)), own = T.points(T.toList(S.hands[0]));
  const mark = set.outs === 'mark', seen = !mark || G.markSeen === S.trickNo + 1, side = [0, 1, 3, 2].filter(s => s !== ctx.trump), top = s => ctx.by[s][ctx.by[s].length - 1], out = ctx.by[TRUMP].reduce((a, t) => a + u[t], 0);
  const v = [1, 2, 3, 4, 5].map(i => [i, sideList(S).filter(s => S.voids[i][s]), sideList(S).filter(s => !S.voids[i][s] && S.maxT[i][s] < 2)]).filter(x => x[1].length || x[2].length), pub = S.calls.length ? [S.pts.reduce((a, x, i) => a + (S.friend[i] ? x : 0), 0), S.pts.reduce((a, x, i) => a + (S.friend[i] ? 0 : x), 0)] : [0, 0];
  const runs = `<div class="sec"><h3>${mark ? 'Your marks' : 'Run out of'}</h3>${mark && !seen ? `<p>Tap a player's name to mark a suit they have run out of.</p><button class="btn sm" data-act="markcheck">Check my marks</button>` : mark ? markCheck(S) : v.length ? v.map(([i, l, m]) => `<div class="ro"><b>${NAMES[i]}</b><span>${l.map(s => badge(S, s)).join('')}${m.length ? `<span class="muted">no pairs in ${Coach.list(m.map(outOf))}</span>` : ''}</span></div>`).join('') : '<p class="muted">Nobody has shown this yet.</p>'}</div>`;
  return `${runs}<div class="sec"><h3>High cards still out</h3><div class="hi">${side.map(s => `<div>${chip(top(s))}<b>${u[top(s)]}</b></div>`).join('')}<div>${chip(T.BJ).replace('Big joker', 'Big')}<b>${u[T.BJ]}</b></div><div>${chip(T.SJ).replace('Small joker', 'Small')}<b>${u[T.SJ]}</b></div></div><p>Not counting yours. At 0, the next card down is the highest.</p></div>
  <div class="sec"><h3>Trumps</h3><p><b>${out}</b> still out, and you hold <b>${T.suitCount(ctx, S.hands[0], TRUMP)}</b>.</p></div>
  <div class="sec"><h3>Points</h3><p>${S.calls.length ? `Defenders <b>${pub[0]}</b>, everyone else <b>${pub[1]}</b>. ` : ''}<b>${400 - played - own}</b> still out, and you hold <b>${own}</b>.</p></div>
  <div class="sec"><button class="link" data-act="open" data-k="all" aria-expanded="${open.has('all')}">${open.has('all') ? 'Hide every card' : 'Show every card'}</button>${open.has('all') ? `<table class="cnt" style="margin-top:9px"><tr><th></th>${[0, 1, 2, 3].map(s => `<th>${Coach.suit(s)}</th>`).join('')}</tr>${R.map(r => `<tr><th>${T.RN(r)}</th>${[0, 1, 2, 3].map(s => { const t = T.type(s, r); return `<td class="${ctx.es[t] === TRUMP ? 't' : ''} ${u[t] ? '' : 'z'}">${u[t]}</td>`; }).join('')}</tr>`).join('')}</table>` : ''}</div>`;
}
function logPanel(S) { const l = S.history.slice().reverse(); return l.length ? l.map((tr, i) => `<div class="sec"><h3>Trick ${l.length - i}: ${NAMES[tr.plays[tr.best].p]} won ${tr.pts}</h3>${tr.plays.map((x, k) => `<div>${k === tr.best ? '<b>' : ''}${NAMES[x.p]}${k === tr.best ? '</b>' : ''} ${chips(x.cards)}</div>`).join('')}</div>`).join('') : '<p class="muted">No tricks yet.</p>'; }
const panelBody = () => ptab === 'coach' ? coachPanel() : ptab === 'track' ? trackPanel(G.S) : logPanel(G.S);
function renderPanel() { const e = $('.pbody'); if (e && G) patch(e, panelBody()); if (phone()) renderHand(); }
function renderHand() { const e = $('.handbox'); if (e && G) { boxW = e.clientWidth - 14; patch(e, handArea()); } }

/* ---------- pages ---------- */
/* what each challenge and drill is, shown before you enter it */
const ROLES = { declarer: ['Declarer', 'crown', () => 'You lead the defenders. Bury six cards, call two friends, and guide them to victory.', () => `Keep the attackers under ${set.target} points`], friend: ['Friend', 'mask', () => 'You hold a card the declarer called. Play it before anyone else does to join them, then help them win.', () => `Keep the attackers under ${set.target} points`], attacker: ['Attacker', 'sword', () => 'You are against the declarer, but you don\'t know who is on your side yet.', () => `Reach ${set.target} points with your team`], full: ['Full match', 'trophy', () => 'Bid for trump as the cards are dealt. Your level carries over from round to round.', () => 'Climb past Ace before anyone else'] };
const ico = k => `<i class="ic ${k}"></i>`;
const face = (r, tag = 'button') => `<${tag} class="chal ${r}" ${tag === 'button' ? `data-act="brief" data-r="${r}"` : ''}><span class="in">${ico(ROLES[r][1])}<span class="nm">${ROLES[r][0]}</span></span>${tag === 'button' ? cback : ''}</${tag}>`;
function startPage() {
  return `<div class="page home"><div class="title popin"><h1>Tractor</h1>${ico('zh')}</div><div class="chals">${Object.keys(ROLES).map(r => face(r)).join('')}</div><nav class="menu panel">${load('game', null) ? `<button class="btn cont" data-act="resume">${ico('play')}Continue</button>` : ''}${[['learn', 'Lessons', 'book'], ['guide', 'Guide', 'bulb'], ['drill', 'Drills', 'target'], ['progress', 'Progress', 'chart'], ['settings', 'Settings', 'gear']].map(([k, n, i]) => `<button class="btn" data-act="tab" data-k="${k}">${ico(i)}${n}</button>`).join('')}${window.runtime && window.runtime.Quit ? '<button class="btn undo" data-act="exit">Quit</button>' : ''}</nav></div>`;
}
function briefPage() {
  if (brief.r) { const R = ROLES[brief.r]; return `<div class="page mid-page"><div class="wrap brief">${face(brief.r, 'div')}<div><h1>${R[0]}</h1><p>${R[2]()}</p><p class="goal2">${ico('target')}${R[3]()}</p><div class="line"><span>Coach</span>${stepper('coach')}</div><button class="btn go lg" data-act="start" data-r="${brief.r}">Play</button></div></div></div>`; }
  const k = brief.k, D = DR[k], st = prog.drills[k]; return `<div class="page mid-page"><div class="wrap brief"><div class="tile big t-${k}">${ico(D[2])}</div><div><h1>${D[0]}</h1><p>${D[1]}</p>${st ? `<p class="goal2">${ico('check')}${st[0]} right out of ${st[1]}</p>` : ''}<button class="btn go lg" data-act="drill" data-k="${k}">Start</button></div></div></div>`;
}
/* the two called cards, and the window for choosing one */
const callBtn = (c, i) => `<button class="callbtn" data-key="call${i}" data-act="pickcall" data-k="${i}" aria-label="Change ${T.name(c.t)}">${card(c.t, { small: true })}<span>Change</span></button>`;
function callPicker(i) {
  const D = tab === 'drill', L = D ? drill.calls : G.calls, c = L[i], S = D ? drill.S : G.S, ctx = S.ctx, bur = T.toCounts(S.kitty), rk = (D ? [14, 13, 12, 11, 10] : [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]).filter(r => r !== ctx.level);
  modal(`<h2>Call a card</h2><div class="pks">${[0, 1, 2, 3].filter(s => s !== ctx.trump).map(s => `<div>${rk.map(r => { const t = T.type(s, r); const m = S.hands[0][t], no = t === L[1 - i].t || m + bur[t] > 3; return `<button class="pk ${t === c.t ? 'on' : ''}" data-act="cset" data-k="${i}" data-t="${t}" ${no ? 'disabled' : ''} aria-label="${T.name(t)}, you hold ${m}" aria-pressed="${t === c.t}">${card(t, { small: true })}${m ? `<b>${m}</b>` : ''}</button>`; }).join('')}</div>`).join('')}</div><p class="pkn">The number shows how many you hold. If you play one of those first, you become your own friend.</p><button class="btn go" data-act="close">Done</button>`, 'call');
}
const segs = (a, l, cur, x = '') => `<div class="segs">${l.map(([k, n]) => `<button data-act="${a}" data-k="${k}" ${x} class="${k === cur ? 'on' : ''}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
function resultPage() {
  const S = G.S, R = S.result, won = (R.win === 'def') === S.friend[0], nx = T.nextRound(S), D = G.dec.filter(d => !d.forced), c = { best: 0, good: 0, weak: 0, bad: 0 }; D.forEach(d => d.grade && c[d.grade]++);
  const team = f => [0, 1, 2, 3, 4, 5].filter(i => S.friend[i] === f).map(i => NAMES[i]).join(', '), worst = D.filter(d => d.grade === 'bad' || d.grade === 'weak').sort((a, b) => b.mine.loss - a.mine.loss)[0], up = w => R.up && R.win === w ? `<span class="up">+${pl(R.up, 'level')}</span>` : '';
  return `<div class="page mid-page"><div class="wrap result"><h1 class="stamp ${won ? 'won' : 'lost'} popin">${nx.champions.length ? `${Coach.list(nx.champions.map(i => NAMES[i]))} won the match` : won ? 'Round won' : 'Round lost'}</h1>
  <div class="score"><span class="num" data-count="${R.att}">${R.att}</span><span>attackers' points<br>${S.rules.target} needed</span></div>${R.kittyBonus ? `<p class="muted">Includes ${R.kittyBonus} from the kitty</p>` : ''}
  <div class="teams"><div class="a">${ico('shield')}<span>${team(true)}</span>${up('def')}</div><div class="z">${ico('sword')}<span>${team(false)}</span>${up('att')}</div></div>
  ${D.length ? `<div class="grades">${[['best', 'Best'], ['good', 'Good'], ['weak', 'Weak'], ['bad', 'Mistakes']].map(([k, n]) => `<div><span class="num gr ${k}">${c[k]}</span>${n}</div>`).join('')}</div>` : ''}
  ${worst ? `<p>${worst.phase === 'play' ? 'Trick ' + (worst.trick + 1) : worst.phase === 'bury' ? 'The bury' : 'The friend call'} cost you most: ${nameOf(worst.choice)} instead of ${nameOf(worst.res[0])}.</p>` : ''}
  <div class="qo"><button class="btn go lg" data-act="next">${G.role === 'full' && !nx.champions.length ? 'Next round' : 'Play again'}</button><button class="btn" data-act="review">Review</button><button class="btn" data-act="replay">Same cards</button><button class="btn" data-act="quit">Home</button></div></div></div>`;
}
function reviewPage() {
  const S = G.S, n = S.history.length, k = Math.min(G.rk || 0, n - 1), hands = S.start0.hands.map(h => Uint8Array.from(h)); for (let i = 0; i < k; i++) for (const x of S.history[i].plays) for (const t of x.cards) hands[x.p][t]--;
  const tr = S.history[k], ctx = S.ctx, d = G.dec.find(x => x.phase === 'play' && x.trick === k);
  const pre = k === 0 ? G.dec.filter(x => x.phase !== 'play') : [];
  return `<div class="page"><div class="wrap"><div class="split"><ul class="dlist">${S.history.map((x, i) => { const q = G.dec.find(z => z.phase === 'play' && z.trick === i); return `<li><button data-act="rk" data-k="${i}" class="${i === k ? 'on' : ''}"><span class="n">Trick ${i + 1}</span><span class="q">${NAMES[x.plays[x.best].p]} won ${x.pts}</span><span class="gr ${q && !q.forced ? q.grade : ''}">${q && !q.forced ? { best: 'Best', good: 'Good', weak: 'Weak', bad: 'Mistake' }[q.grade] || '' : ''}</span></button></li>`; }).join('')}</ul><div><div class="rhead"><h1>Trick ${k + 1}</h1><button class="btn sm" data-key="pv" data-act="rk" data-k="${k - 1}" aria-label="Previous trick" ${k ? '' : 'disabled'}>${ico('iL')}</button><button class="btn sm" data-key="nx" data-act="rk" data-k="${k + 1}" aria-label="Next trick" ${k < n - 1 ? '' : 'disabled'}>${ico('iR')}</button></div><table class="plain">${tr.plays.map((x, i) => `<tr><td class="who ${S.friend[x.p] ? 'd' : 'a'}">${ico(S.declarer === x.p ? 'crown' : S.friend[x.p] ? 'shield' : 'sword')}${NAMES[x.p]}</td><td>${chips(x.cards)}</td><td>${i === tr.best ? `<b>Won ${tr.pts}</b>` : i === 0 ? 'Led' : ''}</td></tr>`).join('')}</table>
  ${pre.map(x => `${lastBox(x, 1)}${x.res ? optRows(x.S, x.res, 4, 1) : ''}`).join('')}${d ? `${d.forced ? '<p>You had no real choice on this trick.</p>' : lastBox(d, 1) + (d.res ? `<ul>${Coach.explain(d.S, 0, d.res).reasons.map(r => `<li>${r}</li>`).join('')}</ul>${optRows(d.S, d.res, 4, 1)}` : '')}` : ''}
  <h2 style="margin-top:20px">Every hand</h2><table class="plain hands">${hands.map((h, i) => `<tr><td><b>${NAMES[i]}</b></td><td>${[4, 0, 1, 3, 2].map(s => { const l = T.toList(h).filter(t => ctx.es[t] === s); return l.length ? `<div>${s === TRUMP ? 'Trumps: ' : ''}${chips(l.sort((a, b) => a - b))}</div>` : ''; }).join('')}</td></tr>`).join('')}</table></div></div></div></div>`;
}
function learnPage() {
  if (lesson === null) return `<div class="page mid-page"><div class="tiles l">${LESSONS.map((l, i) => `<button class="tile ${prog.lessons[l.id] ? 'done' : ''}" data-act="lesson" data-k="${i}"><span class="num">${prog.lessons[l.id] ? ico('check') : i + 1}</span>${l.name}</button>`).join('')}</div></div>`;
  const L = LESSONS[lesson], nx = lesson + 1 < LESSONS.length; return `<div class="page"><div class="wrap read"><h1>${L.name}</h1>${rich(L.body)}<div class="quiz"><h2>Check yourself</h2>${L.quiz.map((q, i) => `<div data-q="${i}"><p>${rich(q.q)}</p><div class="qo">${q.o.map((o, j) => `<button class="btn" data-act="ans" data-q="${i}" data-j="${j}">${rich(o)}</button>`).join('')}</div><p class="fb" role="status"></p></div>`).join('')}</div><button class="btn go lg" data-act="lesson" data-k="${nx ? lesson + 1 : ''}">${nx ? 'Next lesson' : 'All lessons'}</button></div></div>`;
}
function guidePage() {
  const R = rules(), b = R.band, t = R.target, body = {
    strategy: () => `<div class="cols">${GUIDE.strategy.map(([h, l], i) => `<section><h2>${ico(['crown', 'shield', 'sword', 'play', 'cards', 'trophy'][i])}${h}</h2><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>`,
    tips: () => `<div class="folds">${Object.entries(TIPS).map(([k, x]) => `<button data-act="open" data-k="g${k}" aria-expanded="${open.has('g' + k)}"><b>${x[0]}</b>${open.has('g' + k) ? `<span>${x[1]}</span>` : ''}</button>`).join('')}</div>`,
    words: () => `<dl class="words">${GUIDE.glossary.map(([a, x]) => `<div><dt>${a}</dt><dd>${x}</dd></div>`).join('')}</dl>`,
    rules: () => `<div class="cols"><section><h2>Setup</h2><ul><li>Six players, four decks, 35 cards each and a six-card kitty.</li><li>The highest bidder declares the first round. Later bids only set trump.</li><li>With no bids, the kitty is turned over to choose trump.</li><li>${R.nextDealer === 'keep' ? 'A winning declarer declares again.' : 'After a win, the next player on the winning side declares.'}</li></ul></section><section><h2>Play</h2><ul><li>Called cards come from side suits. The first player to play one becomes a friend. If that is the declarer, the spot is wasted. One player can fill both spots.</li><li>A pair lead makes you play a pair, even if you must split a triple.</li><li>A failed throw leads only its weak part.</li><li>If attackers win the last trick, kitty points count ${R.kittyMult === 'flat' ? 'double' : 'double for each card in the winning shape'}.</li></ul></section></div><h2>Scoring</h2><table class="plain"><tr><th>Attackers' points</th><th>Result</th></tr><tr><td>0</td><td>Defenders go up 3</td></tr><tr><td>5 to ${b - 5}</td><td>Defenders go up 2</td></tr><tr><td>${b} to ${t - 5}</td><td>Defenders go up 1</td></tr><tr><td>${t} to ${t + b - 5}</td><td>Attackers win, levels stay the same</td></tr><tr><td>${t + b} or more</td><td>Attackers go up 1, plus 1 for each further ${b}</td></tr></table>`
  };
  return `<div class="page">${segs('gtab', [['strategy', 'Strategy'], ['tips', 'Principles'], ['words', 'Words'], ['rules', 'Rules']], gtab)}<div class="wrap" data-key="g${gtab}">${body[gtab]()}</div></div>`;
}
function progressPage() {
  const r = prog.rounds, w = r.filter(x => x.won).length, ts = Object.entries(prog.tips).filter(([k, v]) => TIPS[k] && v[1] >= 2).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  const weak = ts.find(([, v]) => v[1] >= 4 && v[0] / v[1] < .8), les = weak ? LESSONS.findIndex(l => l.tip === weak[0]) : -1, good = x => { const n = x.g && x.g.best + x.g.good + x.g.weak + x.g.bad; return n ? Math.round((x.g.best + x.g.good) / n * 100) + '%' : ''; };
  return `<div class="page"><div class="wrap"><div class="stats"><div><span class="num">${r.length}</span>Rounds</div><div><span class="num">${w}</span>Won</div><div><span class="num">${Object.keys(prog.lessons).length}/${LESSONS.length}</span>Lessons</div></div>
  ${les >= 0 ? `<button class="tip" data-act="golesson" data-k="${les}"><b>${ico('bulb')}Practise next: ${LESSONS[les].name.toLowerCase()}</b></button>` : ''}
  ${ts.length ? `<h2>Skills</h2><div class="bars">${ts.map(([k, v]) => `<div><span>${TIPS[k][0]}</span><span class="tr"><i style="width:${v[0] / v[1] * 100}%"></i></span><b>${Math.round(v[0] / v[1] * 100)}%</b></div>`).join('')}</div>` : ''}
  ${Object.keys(prog.mem).length ? `<h2>Memory</h2><div class="bars">${Object.entries(prog.mem).filter(([k]) => MEM[k]).map(([k, v]) => `<div><span>${MEM[k]}</span><span class="tr"><i style="width:${v[0] / v[1] * 100}%"></i></span><b>${Math.round(v[0] / v[1] * 100)}%</b></div>`).join('')}</div>` : ''}
  ${r.length ? `<h2>Recent rounds</h2><table class="plain"><tr><th>Role</th><th>Result</th><th>Attackers' points</th><th>Good plays</th></tr>${r.slice(-8).reverse().map(x => `<tr><td>${x.role}</td><td><span class="gr ${x.won ? 'best' : 'bad'}">${x.won ? 'Won' : 'Lost'}</span></td><td>${x.att}</td><td>${good(x)}</td></tr>`).join('')}</table>` : '<p class="none">Play a round to see how you are doing.</p>'}</div></div>`;
}
/* M silences everything, and brings back what was on before */
function mute() { const on = set.sound !== 'no' || set.music !== 'no'; if (on) { set.was = [set.sound, set.music]; set.sound = set.music = 'no'; } else [set.sound, set.music] = set.was || [DEF.sound, DEF.music]; save('settings', set); style(); if (tab === 'settings') render(); }
/* ---------- keyboard ---------- */
const KEYS = { play: ['Play', 'enter'], next: ['Next trick', ' '], hint: ['Hint', 'h'], undo: ['Take back', 'u'], menu: ['Options', 'escape'], mute: ['Mute', 'm'], prev: ['Review: back', 'arrowleft'], fwd: ['Review: forward', 'arrowright'], full: ['Full screen', 'f11'] };
let binding = null;
const keyFor = a => (set.keys && set.keys[a]) || KEYS[a][1], keyIs = (e, a) => e.key.toLowerCase() === keyFor(a);
const keyName = k => ({ ' ': 'Space', escape: 'Esc', arrowleft: 'Left', arrowright: 'Right', arrowup: 'Up', arrowdown: 'Down', pageup: 'Page Up', pagedown: 'Page Down', backspace: 'Backspace', delete: 'Delete' }[k] || k[0].toUpperCase() + k.slice(1));
/* the next key pressed belongs to the chosen action. If something else had it, the two swap. */
function bind(e) {
  e.preventDefault(); e.stopPropagation(); const k = e.key.toLowerCase(), a = binding; if (/^(shift|control|alt|altgraph|meta|capslock|dead|process|unidentified|fn|numlock)$/.test(k)) return; if (k === 'tab' || e.ctrlKey || e.metaKey || e.altKey) return toast('Choose a single key other than Tab.');
  binding = null; if (k === 'escape' && a !== 'menu') return render(); const o = Object.keys(KEYS).find(x => x !== a && keyFor(x) === k), old = keyFor(a);
  if (o && old === 'escape') { toast(`${keyName(k)} is already used for ${KEYS[o][0].toLowerCase()}. Change that one first.`); return render(); }
  set.keys = Object.assign({}, set.keys, { [a]: k }, o ? { [o]: old } : {}); save('settings', set); Sound.play('pick'); render(); if (o) toast(`${KEYS[o][0]} now uses ${keyName(old)}.`, 1);
}
const keysPage = () => `<h3 class="gh">Keyboard</h3><div class="keys">${Object.keys(KEYS).map(a => `<div><button class="kbd ${binding === a ? 'on' : ''}" data-act="rebind" data-k="${a}" aria-label="${KEYS[a][0]}: ${keyName(keyFor(a))}. Change key">${binding === a ? 'Press a key' : keyName(keyFor(a))}</button>${KEYS[a][0]}</div>`).join('')}</div><div class="kfoot"><span class="muted">Select a key to change it.</span><button class="btn sm" data-act="resetkeys" ${Object.keys(KEYS).some(a => keyFor(a) !== KEYS[a][1]) ? '' : 'disabled'}>Reset keys</button></div><h3 class="gh">Mouse</h3><div class="keys">${[['Click', 'Lift a card'], ['Drag', 'Lift several'], ['Double-click', 'Lift every copy'], ['Right-click', 'Put them down']].map(([a, x]) => `<div><kbd>${a}</kbd>${x}</div>`).join('')}</div>`;
const YN = [['yes', 'On'], ['no', 'Off']];
const OPTS = {
  game: [['coach', 'Coach', [['guide', 'Every move'], ['hint', 'When I ask'], ['quiet', 'After the round']]], ['foes', 'Opponents', [['easy', 'Relaxed'], ['solid', 'Solid'], ['sharp', 'Sharp']]], ['speed', 'Speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]], ['pause', 'Pause after each trick', YN], ['reads', 'Show friend odds', YN], ['outs', 'Suits players are out of', [['yes', 'Shown'], ['mark', 'I mark them'], ['no', 'Hidden']]], ['quiz', 'Memory checks', YN], ['marks', 'Mark point cards', YN]],
  display: [['size', 'Size', [['auto', 'Automatic'], ['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Extra large']]], ['four', 'Suit colours', [['no', 'Standard'], ['yes', 'High contrast']]], ['motion', 'Movement', YN], ['crt', 'Screen lines', YN]],
  audio: [['sound', 'Sound effects', [['no', 'Off'], ['low', 'Quiet'], ['yes', 'Normal'], ['high', 'Loud']]], ['music', 'Music', [['no', 'Off'], ...Sound.TRACKS]], ['musicVol', 'Music volume', [['low', 'Quiet'], ['mid', 'Normal'], ['high', 'Loud']]]],
  rules: [['target', 'Attackers need', [['120', '120 points'], ['160', '160 points'], ['200', '200 points']]], ['kittyMult', 'Kitty bonus', [['percard', 'Double per card'], ['flat', 'Double']]], ['nextDealer', 'After a win', [['rotate', 'Next winner declares'], ['keep', 'Same declarer']]]]
};
const optOf = k => Object.values(OPTS).flat().find(o => o[0] === k);
function stepper(k) {
  const [, n, l] = optOf(k), i = Math.max(0, l.findIndex(x => x[0] === String(set[k])));
  if (l === YN) return `<button class="sw ${i ? '' : 'on'}" role="switch" aria-checked="${!i}" aria-label="${n}" data-act="opt" data-k="${k}" data-j="1"><i></i></button>`;
  return `<div class="stp" role="group" aria-label="${n}"><button data-act="opt" data-k="${k}" data-j="-1" aria-label="Previous">${ico('iL')}</button><span aria-live="polite">${l[i][1]}</span><button data-act="opt" data-k="${k}" data-j="1" aria-label="Next">${ico('iR')}</button></div>`;
}
function settingsPage() {
  const touch = [['Tap', 'Lift a card'], ['Slide', 'Lift several'], ['Double-tap', 'Lift every copy'], ['Tap the table', 'Next trick'], ['Tap the coach', 'See why']];
  const b = stab === 'bg' ? bgGrid() : stab === 'cards' ? cardGrid() : stab === 'keys' ? !phone() ? keysPage() : `<div class="keys">${touch.map(([a, x]) => `<div><kbd>${a}</kbd>${x}</div>`).join('')}</div>` : OPTS[stab].filter(([k]) => k !== 'size' || !phone()).map(([k, n]) => `<div class="line"><span>${n}</span>${stepper(k)}</div>`).join('') + (stab === 'display' && !phone() ? '<div class="line"><span>Full screen</span><button class="btn sm" data-act="full">Switch</button></div>' : stab === 'rules' && G && !G.over ? '<p class="muted">Changes apply from the next round.</p>' : '');
  return `<div class="page">${segs('stab', [['game', 'Game'], ['bg', 'Background'], ['cards', 'Cards'], ['audio', 'Sound'], ['display', 'Display'], ['rules', 'House rules'], ['keys', 'Controls']], stab)}<div class="wrap set" data-key="s${stab}">${b}</div></div>`;
}

/* ---------- drills ---------- */
const DR = { winner: ['Who wins?', 'You see a finished trick. Pick the player who won it.', 'trophy'], higher: ['Which is stronger?', 'You see two cards. Pick the one that beats the other.', 'up'], legal: ['Follow the lead', 'A pair, triple or tractor is led. Pick a legal reply.', 'cards'], best: ['Best play', 'You join a real round halfway through. Find the best play, and the coach grades you.', 'star'], bury: ['Bury the kitty', 'You are the declarer. Choose the six cards to put away.', 'down'], call: ['Call friends', 'You are the declarer. Choose the two cards that will find your friends.', 'pals'], track: ['Keep track', 'Watch the opening tricks one at a time, then answer four questions about them from memory.', 'mask'] };
const rnd = n => Math.random() * n | 0;
function newDrill(kind) {
  open.clear(); const d = drill = { id: Math.random(), kind, sel: new Set(), done: false }; Brain.stop();
  const adv = ms => { d.adv = { res: null, cands: d.cands }; Brain.advise(d.S, d.cands, r => { if (drill !== d) return; d.adv.res = r.res; d.adv.n = r.n; d.adv.done = r.done; if (d.want && r.done) { d.want = false; gradeDrill(); } }, ms); };
  const position = ok => { for (; ;) { const S = T.newRound({ seed: newSeed(), rules: rules() }); autoBids(S); T.bury(S, AI.buryOptions(S, S.declarer, 1)[0].cards); T.call(S, AI.callOptions(S, 1)[0].calls); while (S.phase === 'play') { if (ok(S)) return S; T.play(S, AI.choose(S, S.turn, Math.random, 2)); } } };
  if (kind === 'winner') { const at = 2 + rnd(12); d.S = position(S => S.trickNo >= at && !S.trick.plays.length && S.history[S.trickNo - 1].best > 0 || S.trickNo > 17); d.tr = d.S.history[d.S.trickNo - 1]; }
  if (kind === 'higher') { d.ctx = T.makeCtx(2 + rnd(13), rnd(4)); const tr = d.ctx.by[TRUMP], a = Math.random() < .75 ? tr[tr.length - 1 - rnd(12)] : tr[rnd(tr.length)]; let b; do b = Math.random() < .7 ? tr[tr.length - 1 - rnd(14)] : rnd(54); while (b === a); d.pair = [a, b]; }
  if (kind === 'track') { const at = 5 + rnd(4); d.S = position(S => S.trickNo >= at && !S.trick.plays.length && S.voids.slice(1).some(v => v.some(x => x)) || S.trickNo > 11); d.i = 0; d.asked = []; }
  if (kind === 'legal') d.S = position(S => S.turn === 0 && S.trick.plays.length && S.trick.n > 1 && T.suitCount(S.ctx, S.hands[0], S.trick.suit) > S.trick.n);
  if (kind === 'best') { const at = 1 + rnd(10); d.S = position(S => { if (S.turn !== 0 || S.trickNo < at) return false; const o = AI.options(S, 0); return o.length > 2 && (S.trick.pts > 5 || !S.trick.plays.length || Math.random() < .3); }); d.cands = AI.wide(d.S, 0, 9); adv(2600); }
  if (kind === 'bury' || kind === 'call') { d.S = buildRole('declarer', newSeed()); if (kind === 'call') { T.bury(d.S, AI.buryOptions(d.S, 0, 1)[0].cards); d.cands = AI.callOptions(d.S, 6); } else d.cands = AI.buryOptions(d.S, 0, 5); adv(3200); }
}
const drillStat = ok => { const s = prog.drills[drill.kind] = prog.drills[drill.kind] || [0, 0]; s[1]++; if (ok) s[0]++; save('progress', prog); Sound.play(ok ? 'right' : 'wrong'); };
function gradeDrill() {
  const d = drill, id = idOf(d.S, d.choice), fin = res => { const m = res.find(r => idOf(d.S, r) === id), g = Coach.grade(m.loss, m.se); d.done = true; d.res = res; if (g.g === 'best' && res[0] !== m) g.label = 'As good as the best'; d.g = g; drillStat(g.g === 'best' || g.g === 'good'); render(); };
  if (!d.adv.res || !d.adv.done) { d.want = true; render(); return; }
  if (d.adv.res.some(r => idOf(d.S, r) === id)) fin(d.adv.res); else { d.want = 1; render(); Brain.grade(d.S, [...d.cands.slice(0, 4), Object.assign({ v: Math.min(...d.cands.map(c => c.v)) }, d.choice)], r => { if (r.done && drill === d) { d.want = false; d.adv.n = r.n; fin(r.res); } }); }
}
function drillPage() {
  if (!drill) return `<div class="page mid-page"><div class="tiles d">${Object.entries(DR).map(([k, [n, , i]]) => `<button class="tile t-${k}" data-act="brief" data-k="${k}">${ico(i)}${n}</button>`).join('')}</div></div>`;
  const d = drill, k = d.kind, S = d.S, ctx = d.ctx || S.ctx, tl = `<div><div class="plate">${plate(ctx)}</div></div>`; let h = '', fb = '';
  const st = `${d.done ? '<button class="btn go lg" data-act="drill" data-k="' + k + '">Next</button>' : ''}`, trow = tr => `<div class="trk">${tr.plays.map((x, i) => `<div><span class="nm">${NAMES[x.p]}${i ? '' : ' led'}</span><div>${x.cards.map((t, j) => card(t, { small: true, n: j, ml: j ? phone() ? -16 : -26 : 0 })).join('')}</div></div>`).join('')}</div>`;
  if (k === 'winner') { h = trow(d.tr) + `<div class="qo">${d.tr.plays.map(x => `<button class="btn ${d.done ? x.p === d.tr.plays[d.tr.best].p ? 'yes' : x.p === d.pick ? 'no' : '' : ''}" data-act="dwin" data-k="${x.p}" ${d.done ? 'disabled' : ''}>${NAMES[x.p]}</button>`).join('')}</div>`; if (d.done) { const w = d.tr.plays[d.tr.best], ru = ctx.es[w.cards[0]] === TRUMP && d.tr.suit !== TRUMP; fb = `${NAMES[w.p]} wins with ${chips(w.cards)}. ${ru ? `They had no ${Coach.sn(d.tr.suit)} and trumped in the same shape.` : `It is the highest ${d.tr.comps.length > 1 ? 'throw' : T.shapeName(d.tr.comps[0])} in ${Coach.sn(d.tr.suit)}, and nobody trumped it${d.tr.n > 1 ? ' with a matching shape' : ''}.`}`; } }
  if (k === 'track') {
    const H = S.history, n = H.length; if (d.done) h = `<h2>${d.right || 0} of 4 right</h2><p>${(d.right || 0) > 2 ? 'Good memory. Try turning on memory checks in Settings to do this during a round.' : 'Say each one to yourself as it happens, such as "Ann, no spades". That makes it stick.'}</p>`;
    else if (d.i < n) { const tr = H[d.i]; h = `<h2>Trick ${d.i + 1} of ${n}</h2>${trow(tr)}<p>${NAMES[tr.plays[tr.best].p]} won it. Notice who didn't follow ${Coach.sn(tr.suit)}, and which Aces and jokers went.</p><button class="btn go lg" data-act="dnext">${d.i + 1 < n ? 'Next trick' : 'I\'m ready'}</button>`; }
    else h = `<h2>Question ${d.i - n + 1} of 4</h2><p class="mq">${d.q.q}</p>${memHTML(d.q, 'dmem')}${d.q.pick === undefined ? '' : `<button class="btn go lg" data-act="dnext">${d.i - n < 3 ? 'Next question' : 'See how you did'}</button>`}`;
  }
  if (k === 'higher') { const [a, b] = d.pair, v = t => ctx.es[t] === TRUMP ? 100 + ctx.ord[t] : ctx.ord[t], ans = v(a) > v(b) ? 0 : v(a) < v(b) ? 1 : 2; d.ans = ans; h = `<p>{A} is led first, then {B} is played on it. Which is stronger?</p>`.replace('{A}', chip(a)).replace('{B}', chip(b)) + `<div class="crow">${card(a)}${card(b)}</div><div class="qo">${[chip(a), chip(b), 'Equal, so the first played wins'].map((x, i) => `<button class="btn ${d.done ? i === ans ? 'yes' : i === d.pick ? 'no' : '' : ''}" data-act="dhi" data-k="${i}" ${d.done ? 'disabled' : ''}>${x}</button>`).join('')}</div>`; if (d.done) { const ds = t => ctx.es[t] !== TRUMP ? 'is not a trump' : t >= 52 ? 'is a joker, above everything else' : T.rankOf(t) === ctx.level ? (T.suitOf(t) === ctx.trump ? 'is the level card in the trump suit, just below the jokers' : 'is an off-suit level card, just above the trump suit') : 'is an ordinary card of the trump suit'; fb = `${chip(a)} ${ds(a)}. ${chip(b)} ${ds(b)}.`; } }
  const hand = () => `<div class="handbox" style="padding:0">${handHTML(ctx, S.hands[0], d.sel, { width: phone() ? innerWidth / zoomOf() - 56 : Math.min(1058, innerWidth - 130) - 6, fresh: k === 'bury' ? T.toCounts(S.pickup) : null, rec: d.done && d.res && k !== 'call' ? T.toCounts(d.res[0].cards) : null })}</div>`;
  if (k === 'legal') { h = `<p>${NAMES[S.trick.leader]} led ${chips(S.trick.plays[0].cards)}, ${T.shapeName(S.trick.comps[0], true)} in ${Coach.sn(S.trick.suit)}. Choose any legal reply.</p>${hand()}<div class="qo" style="margin-top:14px"><button class="btn go" data-act="dcheck">Check</button></div>`; fb = d.fb || ''; }
  if (k === 'best' || k === 'bury') { const c = k === 'bury' ? null : S.trick; h = (k === 'bury' ? '<p>Choose six cards to bury. The kitty is shaded green.</p>' : `<p>You are ${AI.beliefs(S, 0).my === 1 ? S.declarer === 0 ? 'the declarer' : 'a friend' : AI.beliefs(S, 0).my >= .5 ? 'able to join the declarer' : 'an attacker'}.${S.declarer ? ` ${NAMES[S.declarer]} is the declarer.` : ''} ${(l => l.length ? `${Coach.list(l)} ${l.length > 1 ? 'are friends' : 'is a friend'}.` : S.friend[0] && S.declarer ? '' : 'No friends are known yet.')([1, 2, 3, 4, 5].filter(i => i !== S.declarer && S.friend[i]).map(i => NAMES[i]))}</p>${c.plays.length ? trow(c) + `<p>${pl(c.pts, 'point')} on the table. ${NAMES[c.plays[c.best].p]} is winning.</p>` : '<p>It is your lead.</p>'}`) + hand(); if (!d.done) h += `<div class="qo" style="margin-top:14px"><button class="btn go" data-act="dsub">${k === 'bury' ? 'Bury these' : 'Play these'}</button><span class="muted" role="status">${d.want ? 'Checking your choice.' : d.fb || ''}</span></div>`; }
  if (k === 'call') { d.calls = d.calls || [S.ctx.trump === 0 ? 1 : 0, S.ctx.trump === 3 ? 2 : 3].map(s => ({ t: T.type(s, 14) })); h = `<p>Choose the two cards to call.</p>${hand()}`; if (!d.done) h += `<div class="qo" style="margin-top:14px">${d.calls.map(callBtn).join('')}<button class="btn go" data-act="dsub">Call friends</button><span class="muted" role="status">${d.want ? 'Checking your choice.' : ''}</span></div>`; }
  if (d.done && d.res) fb = `<h2 style="margin:14px 0 8px">You chose ${nameOf(d.choice)}: <span class="gr ${d.g.g}">${d.g.label}</span></h2>${k === 'call' && idOf(S, d.res[0]) !== idOf(S, d.choice) ? `<div class="sec">${Coach.callWhy(S, d.res[0], d.res.find(r => idOf(S, r) === idOf(S, d.choice)), 1).map(x => `<p>${x}</p>`).join('')}</div>` : ''}${advicePanel(S, { res: d.res, done: true, n: d.adv.n })}`;
  return `<div class="page"><div class="wrap">${tl}${h}<div role="status" style="max-width:720px;margin:10px 0 16px">${fb}</div>${st}</div></div>`;
}

/* ---------- render ---------- */
function render() {
  document.body.classList.toggle('four', set.four === 'yes');
  const gs = G && G.S; Pixel.mood(tab !== 'play' ? 'learn' : !G ? 'home' : gs.phase === 'done' && !G.show ? ((gs.result.win === 'def') === gs.friend[0] ? 'win' : 'lose') : gs.phase === 'play' && AI.beliefs(gs, 0).side === 0 ? 'them' : 'us');
  const z = zoomOf(), H = $('header'), m = $('main'); H.style.zoom = m.style.zoom = z; const ph = phone(); document.body.classList.toggle('phone', ph); document.body.classList.toggle('short', !ph && vh() <= 790); document.body.classList.toggle('narrow', !ph && innerWidth / z <= 1220); if (!ph) sheet = false;
  const game = tab === 'play' && G && !(G.S.phase === 'done' && !G.show), key = game ? 'game' : tab + (tab === 'learn' ? lesson : '') + (tab === 'brief' ? brief.r || brief.k : '') + (tab === 'drill' && drill ? drill.kind + (drill.id || '') : '') + (tab === 'play' && G ? G.view + (G.rk || 0) : '');
  const bare = tab === 'play' && !(G && G.view === 'review' && !game), title = { learn: lesson === null ? 'Lessons' : `Lesson ${lesson + 1}`, drill: drill ? DR[drill.kind][0] : 'Drills', guide: 'Guide', progress: 'Progress', settings: 'Settings', play: 'Review', brief: '' }[tab]; H.hidden = bare; if (!bare) patch(H, `<button class="btn" data-act="back">${ico('iL')}Back</button><h1>${title}</h1>`);
  if (game) { const tk = ptab + G.S.phase + G.S.trickNo + G.S.turn + !!G.show; if (render.tk !== tk) { open.clear(); render.top = 1; } render.tk = tk; }
  const html = tab === 'brief' ? briefPage() : tab === 'learn' ? learnPage() : tab === 'guide' ? guidePage() : tab === 'progress' ? progressPage() : tab === 'settings' ? settingsPage() : tab === 'drill' ? drillPage() : !G ? startPage() : !game ? (G.view === 'review' ? reviewPage() : resultPage())
    : `<section class="game">${hud(G.S)}${table(G.S)}<div class="handbox">${handArea()}</div></section>${phone() ? `<div class="shade ${sheet ? 'up' : ''}" data-act="sheet"></div>` : ''}<aside class="panel ${sheet ? 'up' : ''}"><div class="ptabs">${[['coach', 'Coach'], ['track', 'Tracker'], ['log', 'Tricks']].map(([k, n]) => `<button data-act="ptab" data-k="${k}" class="${ptab === k ? 'on' : ''}">${n}</button>`).join('')}${phone() ? `<button class="x" data-act="sheet" aria-label="Close">${ico('iX')}</button>` : ''}</div><div class="pbody">${panelBody()}</div></aside>`;
  m.className = game ? 'play' : '';
  if (render.key !== key) { const rv = render.key && /review/.test(key) && /review/.test(render.key), y = rv && m.querySelector('.dlist') ? m.querySelector('.page').scrollTop : 0; m.innerHTML = html; if (render.key && !rv) { m.classList.add('swap'); clearTimeout(render.sw); render.sw = setTimeout(() => m.classList.remove('swap'), 260); } if (rv) m.querySelector('.page').scrollTop = Math.min(y, 90); if (!game) countUp(m); } else patch(m, html);
  render.key = key;
  if (game) {
    if ($('.handbox').clientWidth - 14 !== boxW) renderHand(); if (render.top) { $('.pbody').scrollTop = 0; render.top = 0; }
    if (G.fly) { const f = G.fly; G.fly = null; if (!Pixel.still() && set.motion === 'yes') document.querySelectorAll('.pl[data-p="0"] .card').forEach(e => { const r = (f[e.dataset.c] || []).shift(); if (!r) return; const q = e.getBoundingClientRect(); e.animate([{ transform: `translate(${(r.x + r.width / 2 - q.x - q.width / 2) / z}px,${(r.y + r.height / 2 - q.y - q.height / 2) / z}px) scale(1.2)` }, { transform: `rotate(${e.style.getPropertyValue('--tilt')})` }], { duration: 250, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); }
    runScore();
  }
}
function countUp(m) { if (set.motion === 'no' || Pixel.still()) return; m.querySelectorAll('[data-count]').forEach(e => { const n = +e.dataset.count, t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 700); e.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(f); }; f(t0); }); }
/* background picker */
const bgGrid = () => [...new Set(Object.values(Pixel.BGS).map(b => b.g))].map(g => `<h3 class="gh">${g}</h3><div class="bgs">${Object.entries(Pixel.BGS).filter(([, b]) => b.g === g).map(([k, b]) => `<button data-act="setbg" data-k="${k}" aria-pressed="${set.bg === k}" class="${set.bg === k ? 'on' : ''}"><span class="th ${k}" style="background-image:url(${k === 'suits' ? '' : Pixel.thumb(k)});background-color:${b.c || ''}"></span><span class="big">${b.n}</span></button>`).join('')}</div>`).join('');
const cardGrid = () => `<h3 class="gh">Card faces</h3><div class="faces">${Object.entries(FACES).map(([k, n]) => `<button data-act="setface" data-k="${k}" aria-pressed="${set.face === k}" class="${set.face === k ? 'on' : ''}"><span class="smp f-${k}">${[T.type(0, 14), T.type(1, 13), T.type(3, 10), T.type(2, 12)].map((t, i) => card(t, { small: true, ml: i ? -9 : 0, tilt: (i - 1.5) * 4 })).join('')}</span><span class="big">${n}</span></button>`).join('')}</div><h3 class="gh">Card backs</h3><div class="faces backs">${Object.entries(BACKS).map(([k, n]) => `<button data-act="setback" data-k="${k}" aria-pressed="${set.back === k}" class="${set.back === k ? 'on' : ''}"><span class="smp b-${k}"><span class="bcard">${cback}</span></span><span class="big">${n}</span></button>`).join('')}</div>`;
let mkind = '';
function modal(html, kind) { let e = $('.modal'); if (!html) { if (e) e.remove(); mkind = ''; return; } if (!e) { e = document.createElement('div'); e.className = 'modal'; e.style.zoom = zoomOf(); document.body.append(e); } const nw = mkind !== kind; mkind = kind; patch(e, `<div class="panel m-${kind}" data-key="${kind}" role="dialog" aria-modal="true">${html}</div>`); if (nw) { const b = e.querySelector('.on,.btn'); if (b) b.focus({ focusVisible: false }); } }
const picker = (k = 'bg') => modal(`<div class="scr">${k === 'bg' ? bgGrid() : cardGrid()}</div><button class="btn go" data-act="close">Done</button>`, k);
const audioBox = () => modal(`<h2>Sound and music</h2>${OPTS.audio.map(([k, n]) => `<div class="line"><span>${n}</span>${stepper(k)}</div>`).join('')}<button class="btn go" data-act="close">Done</button>`, 'audio');
const menu = () => { if (G.S.phase === 'deal') G.paused = true; modal(`<button class="btn go" data-act="close">Resume</button><button class="btn" data-act="bgs">Background</button><button class="btn" data-act="cards">Cards</button><button class="btn" data-act="audio">Sound and music</button><button class="btn" data-act="outs">Out of suits: ${{ yes: 'shown', mark: 'I mark', no: 'hidden' }[set.outs]}</button><button class="btn" data-act="tab" data-k="guide">Guide</button><button class="btn" data-act="tab" data-k="settings">Settings</button><button class="btn undo" data-act="quit">Leave round</button>`, 'menu'); };
function back() {
  if ($('.modal')) return modal(); if (tab === 'brief') { tab = brief.k ? 'drill' : 'play'; drill = null; } else if (tab === 'learn' && lesson !== null) lesson = null; else if (tab === 'drill' && drill) { drill = null; Brain.stop(); }
  else if (tab === 'play') { if (G && G.view === 'review') G.view = 'result'; else return; } else return act.tab({ k: 'play' }); render();
}
const hint = () => { if (!G || !G.adv || G.show || G.stage || G.S.turn !== ME) return; if (!canShow()) { G.adv.shown = true; ptab = 'coach'; if (G.S.phase === 'call' && G.adv.res) G.calls = null; render(); return; } if (G.adv.res && G.S.phase !== 'call') { if (sheet) { sheet = false; render(); } G.adv.held = true; selectCards(G.sel, G.adv.res[0].cards); Sound.play('hint'); renderHand(); } };
const act = {
  sheet: () => { sheet = !sheet; render(); }, back, menu, mark: d => { const m = myMarks(+d.k), s = +d.j, i = m.indexOf(s); i < 0 ? m.push(s) : m.splice(i, 1); render(); marker(+d.k); }, marker: d => marker(+d.k), markcheck: () => { G.markSeen = G.S.trickNo + 1; render(); },
  mem: d => { const q = G.mem; if (!q || q.pick !== undefined) return; q.pick = +d.k; memScore(q, q.pick === q.a); showMem(); }, dmem: d => { const q = drill.q; if (q.pick !== undefined) return; q.pick = +d.k; const ok = q.pick === q.a; drill.right = (drill.right || 0) + ok; memScore(q, ok); drillStat(ok); render(); },
  dnext: () => { const d = drill; d.i++; if (d.i >= d.S.history.length) d.i >= d.S.history.length + 4 ? d.done = true : d.q = memQuestion(d.S, ['out', 'out', 'ace', 'joker'], d.asked) || memQuestion(d.S, ['ace', 'joker']); if (d.q && !d.done) d.asked.push(d.q.id); render(); },
  outs: () => { act.opt({ k: 'outs', j: 1 }); menu(); },
  close: () => { modal(); if (G && G.mem) { G.mem = null; if (tab === 'play') { step(); render(); } return; } if (G && G.paused && tab === 'play') render(); }, exit: () => window.runtime.Quit(), brief: d => { brief = d.r ? { r: d.r } : { k: d.k }; tab = 'brief'; render(); }, open: d => { open.has(d.k) ? open.delete(d.k) : open.add(d.k); render(); },
  opt: d => { const l = optOf(d.k)[2], i = l.findIndex(x => x[0] === String(set[d.k])); set[d.k] = l[(i + +d.j + l.length) % l.length][0]; save('settings', set); style(); render(); if (mkind === 'audio') audioBox(); }, stab: d => { stab = d.k; render(); $('.page').scrollTop = 0; }, gtab: d => { gtab = d.k; render(); $('.page').scrollTop = 0; },
  pickcall: d => callPicker(+d.k), cset: d => { const l = tab === 'drill' ? drill.calls : G.calls, i = +d.k; if (tab !== 'drill') l.auto = false; l[i].t = +d.t; render(); callPicker(i); },
  tab: d => { modal(); tab = d.k; if (tab === 'learn') lesson = null; if (tab === 'drill') drill = null; clearTimeout(timer); render(); if (tab === 'play' && G && !G.over) { if (G.S.turn === ME && !G.show && !G.stage && G.adv && G.adv.res) return; step(); } },
  start: d => startGame(d.r), resume, quit: () => { modal(); tab = 'play'; if (G && !G.over && G.S.phase === 'play' && !G.show && G.S.turn === ME) persist(); Brain.stop(); clearTimeout(timer); G = null; render(); },
  card: (d, e) => { if (e.detail === 0) pickCard(d.t, d.i); }, // keyboard; the mouse is handled below
  bgs: () => picker(), cards: () => picker('cards'), setface: d => { set.face = d.k; act.relook(); }, setback: d => { set.back = d.k; act.relook(); }, relook: () => { save('settings', set); look(); if (mkind === 'cards') picker('cards'); if (tab === 'settings') render(); }, setbg: d => { set.bg = d.k; save('settings', set); Pixel.setBg(d.k); if (mkind === 'bg') picker(); if (tab === 'settings') render(); },
  rebind: d => { binding = binding === d.k ? null : d.k; render(); }, resetkeys: () => { delete set.keys; save('settings', set); render(); },
  audio: () => audioBox(), full: fullscreen,
  clear: () => { G.sel.clear(); renderHand(); }, doplay: doPlay, usebest: hint, hint, undo: takeBack, cont,
  bid: d => { const S = G.S, t = +d.t, b = T.bidOptions(S, 0).find(x => x.t === t && x.n === +d.n); if (b) { T.doBid(S, b); G.paused = false; G.passed = true; render(); step(); } }, pass: () => { G.passed = true; step(); }, pause: () => { G.paused = !G.paused; render(); step(); },
  skipdeal: () => { const S = G.S; clearTimeout(timer); while (S.phase === 'deal') { const e = T.dealOne(S); if (e.p) aiBid(S, e.p); } render(); step(); }, stage: nextStage,
  docall: () => { const c = G.calls; if (c[0].t === c[1].t) return toast('Call two different cards.'); record({ calls: c }); Brain.stop(); const d = G.last, same = G.adv && G.adv.res && idOf(G.S, G.adv.res[0]) === idOf(G.S, { calls: c }); T.call(G.S, c); G.adv = null; if (set.coach !== 'quiet' && !same) { G.stage = 'mycall'; ptab = 'coach'; if (d.grade) sheet = phone(); render(); } step(); },
  ptab: d => { ptab = d.k; render(); }, review: () => { G.view = 'review'; G.rk = 0; render(); }, result: () => { G.view = 'result'; render(); }, rk: d => { G.rk = +d.k; render(); }, replay,
  next: () => { if (G.role === 'full') { const n = T.nextRound(G.S); startGame('full', n.champions.length ? {} : { levels: n.levels, declarer: n.declarer }); } else startGame(G.role); },
  lesson: d => { lesson = d.k === '' ? null : +d.k; render(); }, golesson: d => { tab = 'learn'; lesson = +d.k; render(); },
  ans: (d, e, b) => { const L = LESSONS[lesson], q = L.quiz[+d.q], ok = +d.j === q.a; Sound.play(ok ? 'right' : 'wrong'); const box = b.closest('[data-q].btn') ? b.parentNode.parentNode : null; [...b.parentNode.children].forEach((x, i) => x.className = 'btn ' + (ok && i === q.a ? 'yes' : i === +d.j ? 'no' : '')); box.querySelector('.fb').innerHTML = ok ? '<b class="gr best">Right.</b> ' + rich(q.w) : '<b class="gr bad">Not quite.</b> Try the other answer' + (q.o.length > 2 ? 's.' : '.'); if (ok) { b.dataset.ok = 1; if (document.querySelectorAll('.quiz .yes').length === L.quiz.length) { prog.lessons[L.id] = 1; save('progress', prog); setTimeout(() => Sound.play('lesson'), 280); } } },
  drill: d => { tab = 'drill'; newDrill(d.k); render(); },
  dwin: d => { drill.pick = +d.k; drill.done = true; drillStat(drill.pick === drill.tr.plays[drill.tr.best].p); render(); }, dhi: d => { drill.pick = +d.k; drill.done = true; drillStat(drill.pick === drill.ans); render(); },
  dcheck: () => { const c = T.checkFollow(drill.S.ctx, drill.S.hands[0], drill.S.trick, selCards(drill.sel)); if (!drill.counted) { drill.counted = true; drillStat(c.ok); } drill.fb = c.ok ? '<b class="gr best">Legal.</b> You matched the suit and as much of the shape as you could.' : '<b class="gr bad">Not legal.</b> ' + c.why; if (c.ok) drill.done = true; render(); },
  dsub: () => { const d = drill; if (d.want) return; if (d.kind === 'call') { const c = d.calls; if (c[0].t === c[1].t) return toast('Call two different cards.'); d.choice = { calls: c }; } else { const cs = selCards(d.sel); let why = ''; if (d.kind === 'bury') why = cs.length === 6 ? '' : `Choose 6 cards. You have picked ${cs.length}.`; else if (d.S.trick.plays.length) { const c = T.checkFollow(d.S.ctx, d.S.hands[0], d.S.trick, cs); why = c.ok ? '' : c.why; } else why = !cs.length ? 'Choose a card or shape to lead.' : T.uniform(d.S.ctx, cs) < 0 ? 'Lead cards from one suit only.' : ''; if (why) { d.fb = why; return render(); } d.choice = { cards: cs }; } gradeDrill(); }
};
/* what each kind of button sounds like. Those that lead straight to a sound of their own stay quiet. */
const CLICK = { card: 0, cont: 0, start: 'start', replay: 0, next: 'start', resume: 'start', doplay: 0, docall: 0, undo: 0, usebest: 0, stage: 'tick', clear: 'drop', opt: 'tick', rebind: 'tick', stab: 'tick', gtab: 'tick', ptab: 'tick', cset: 'pick', setface: 'flip', setback: 'flip', setbg: 'tick', mark: 'tick', back: 'back', quit: 'back', menu: 'open', marker: 'open', pickcall: 'open', audio: 'open', bgs: 'open', cards: 'open', sheet: 'slip', close: 'close', tab: 'page', brief: 'page', golesson: 'page', lesson: 'page', review: 'page', result: 'page', rk: 'flip', drill: 'start', ans: 0, mem: 0, dmem: 0, dwin: 0, dhi: 0, dcheck: 0, bid: 'bid' };
const press = k => { const s = CLICK[k] === undefined ? 'btn' : CLICK[k]; if (s) Sound.play(s); };
let isFull = false; function fullscreen() { const r = window.runtime; if (r && r.WindowFullscreen) { isFull ? r.WindowUnfullscreen() : r.WindowFullscreen(); isFull = !isFull; } else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); }
/* choosing cards: click, drag across several, or double-click for every copy */
const mySel = () => tab === 'drill' ? (drill && !drill.done && !drill.want && ['legal', 'best', 'bury'].includes(drill.kind) ? drill.sel : null) : tab === 'play' && G && !G.show && !G.stage && G.S.turn === ME && ['play', 'bury'].includes(G.S.phase) ? G.sel : null;
const redraw = () => tab === 'drill' ? render() : renderHand();
function pickCard(t, i, on) { const s = mySel(); if (!s) return; const k = t + ':' + i, want = on === undefined ? !s.has(k) : on; if (want === s.has(k)) return; want ? s.add(k) : s.delete(k); Sound.play(want ? 'pick' : 'drop'); redraw(); }
let drag = null, byMouse = false;
document.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('button.card'); if (!c || e.button) return; const s = mySel(); if (!s) return; if (c.hasPointerCapture && c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId); byMouse = true; drag = !s.has(c.dataset.t + ':' + c.dataset.i); pickCard(c.dataset.t, c.dataset.i, drag); });
document.addEventListener('pointermove', e => { if (drag === null) return; if (!e.buttons) { drag = null; return; } const n = document.elementFromPoint(e.clientX, e.clientY), c = n && n.closest('button.card'); if (c) pickCard(c.dataset.t, c.dataset.i, drag); });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
document.addEventListener('dblclick', e => { const c = e.target.closest('button.card'), s = mySel(); if (!c || !s) return; const h = (tab === 'drill' ? drill.S : G.S).hands[0][c.dataset.t]; for (let i = 0; i < h; i++) s.add(c.dataset.t + ':' + i); if (h > 1) Sound.play('pick'); redraw(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('.handbox') && mySel()) { e.preventDefault(); if (e.pointerType === 'touch') return; if (mySel().size) Sound.play('drop'); mySel().clear(); redraw(); } });
document.addEventListener('click', e => { if (e.target.classList.contains('modal')) return act.close(); const b = e.target.closest('[data-act]'); if (binding && !(b && b.dataset.act === 'rebind')) { binding = null; if (tab === 'settings') render(); } if (b && !b.disabled && act[b.dataset.act]) press(b.dataset.act), e.detail && tab === 'play' && G && b.blur(), act[b.dataset.act](b.dataset, e, b); });
document.addEventListener('keydown', e => {
  if (binding) return bind(e); if (keyIs(e, 'full')) { e.preventDefault(); return fullscreen(); } const esc = e.key === 'Escape'; if ($('.modal')) { if (esc || keyIs(e, 'menu')) act.close(); return; } if (esc && (tab !== 'play' || G && G.view === 'review')) return back();
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (keyIs(e, 'mute')) { if (!e.repeat) mute(); return; }
  if (tab !== 'play' || !G) return; if (G.view === 'review' && G.over && (keyIs(e, 'prev') || keyIs(e, 'fwd'))) { const n = (G.rk || 0) + (keyIs(e, 'fwd') ? 1 : -1); if (n >= 0 && n < G.S.history.length) { G.rk = n; render(); } return; }
  const on = e.target.dataset && e.target.dataset.act, press = e.key === 'Enter' || e.key === ' ', own = press && on && on !== 'card'; // a focused button keeps Enter and Space for itself
  if ((keyIs(e, 'play') || keyIs(e, 'next')) && G.stage) { e.preventDefault(); nextStage(); } else if (keyIs(e, 'next') && G.show) { e.preventDefault(); cont(); } else if (keyIs(e, 'play') && G.sel.size && !own) { e.preventDefault(); doPlay(); } else if (keyIs(e, 'hint')) hint(); else if (keyIs(e, 'undo')) takeBack(); else if ((esc || keyIs(e, 'menu')) && !G.over) menu(); else if (press && on === 'marker') { e.preventDefault(); marker(+e.target.dataset.k); }
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120); });
/* hands at the start of play, kept for the review */
const oc = T.call; T.call = (S, c) => { oc(S, c); S.start0 = { hands: S.hands.map(h => Uint8Array.from(h)) }; };
render();
window.__tc = { feedback: d => lastBox(d), get G() { return G; }, get drill() { return drill; } };
})();
