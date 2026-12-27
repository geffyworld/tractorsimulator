/* ---------- game flow ---------- */
/* Anything that finishes later (a timer, a worker) belongs to one moment of one round. G.n counts those moments, and late
   answers for an earlier one are ignored. That is what makes Take back, leaving and changing screens safe at any time. */
let timer = 0;
const moment = () => {
  const g = G,
    n = g.n;
  return () => G === g && g.n === n && tab === 'play' && !turned();
};
const later = (f, ms) => {
  clearTimeout(timer);
  const ok = moment();
  timer = setTimeout(() => {
    if (ok()) f();
  }, ms);
};
const pace = () => ({ slow: 1300, normal: 750, fast: 260 })[set.speed],
  tickMs = () => ({ slow: 420, normal: 240, fast: 70 })[set.speed];
const roleOf = S => (S.declarer === ME ? 'Declarer' : S.friend[ME] ? 'Friend' : 'Attacker'),
  wonIt = S => (S.result.win === 'def') === S.friend[ME];

function autoBids(S) {
  while (S.phase === 'deal') {
    const e = T.dealOne(S),
      b = AI.chooseBid(S, e.p);
    if (b) T.doBid(S, b);
  }
  for (let ch = true; ch;) {
    ch = false;
    for (let i = 0; i < 6; i++) {
      const b = AI.chooseBid(S, i);
      if (b) {
        T.doBid(S, b);
        ch = true;
      }
    }
  }
  T.closeBids(S);
}
/* find a deal that gives you the part you asked for */
function buildRole(role, seed0) {
  for (let k = 0; k < 800; k++) {
    const S = T.newRound({ seed: seed0 + k, declarer: role === 'declarer' ? 0 : -1, rules: rules() });
    if (role === 'declarer') {
      while (S.phase === 'deal') T.dealOne(S);
      const o = T.bidOptions(S, 0)
        .filter(b => b.t < 52)
        .map(b => ({ b, r: AI.bidRead(S, 0, b.trump).score }))
        .sort((a, b) => b.r - a.r);
      if (!o.length || o[0].r < 1.12) continue;
      T.doBid(S, o[0].b);
      T.closeBids(S);
      return S;
    }
    autoBids(S);
    if (S.declarer === 0 || S.bids.some(b => b.p === 0)) continue;
    T.bury(S, AI.buryOptions(S, S.declarer, 1)[0].cards);
    T.call(S, AI.callOptions(S, 1)[0].calls);
    const my = AI.beliefs(S, 0).my;
    if (role === 'friend' ? my >= 0.5 : my === 0) return S;
  }
}
function fresh(S, role) {
  return {
    n: 0,
    S,
    role,
    dec: [],
    undone: [],
    snaps: [],
    sel: new Set(),
    notes: [],
    take: null,
    show: null,
    adv: null,
    plan: null,
    last: null,
    start: T.clone(S),
    paused: false,
    passed: false,
    calls: null,
    stage: null
  };
}
/* the same round again, before any card is dealt */
function fromTop(S) {
  const D = T.newRound({ seed: S.seed, declarer: S.fixedDeclarer, rules: S.rules });
  D.auto = S.fixedDeclarer === 0 ? S.bid : true;
  return D;
}
function clear() {
  if (G) {
    G.n++;
    for (const a of [G.adv, G.plan && G.plan.adv]) if (a && a.job && !a.wanted) a.job.stop();
  }
  clearTimeout(timer);
}

/* today's shared deal: everyone who plays on the same day, with the same house rules, gets the same cards */
function today() {
  const d = new Date(),
    id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return { id, seed: (n * 7919) % 2 ** 30, role: ['attacker', 'declarer', 'friend'][n % 3] };
}
function startGame(role, o = {}) {
  clear();
  drill = null;
  let S;
  if (role === 'full') {
    S = T.newRound({ seed: newSeed(), levels: o.levels, declarer: o.declarer === undefined ? -1 : o.declarer, rules: rules() });
    Store.save('match', { levels: S.levels, declarer: S.fixedDeclarer, round: o.round || 1 });
  } else S = fromTop(buildRole(role, o.seed || newSeed()));
  G = fresh(S, role);
  G.daily = o.daily;
  G.round = o.round || 1;
  tab = 'play';
  ptab = 'coach';
  Sound.play('shuffle');
  render();
  step();
}
function replay() {
  const s = T.clone(G.start),
    r = G.role,
    m = G.round;
  clear();
  G = fresh(s, r);
  G.again = true;
  G.round = m;
  Sound.play('shuffle');
  render();
  step();
}
/* practise again from one decision of a finished round. It isn't counted */
function retry(d) {
  const S = T.clone(d.S);
  S.history = G.S.history.slice(0, d.phase === 'play' ? d.trick : 0);
  const g = fresh(S, G.role);
  g.start = G.start;
  g.again = g.told = true;
  clear();
  G = g;
  tab = 'play';
  ptab = 'coach';
  Sound.play('undo');
  step();
  render();
}

const foeNoise = () => (set.foes === 'easy' ? 14 : 2);
/* the same position always gets the same reply, so the coach can think ahead and a replayed round stays fair */
const foeMove = S => AI.choose(S, S.turn, T.rng(S.seed + S.trickNo * 997 + S.turn * 131 + S.trick.plays.length), foeNoise());
function step() {
  if (!G || tab !== 'play') return;
  clearTimeout(timer);
  G.n++;
  if (turned()) return;
  const S = G.S;
  if (S.phase !== 'deal' || S.dealt % 36 === 0) persist();
  if (S.phase === 'deal') {
    if (!G.paused) later(dealTick, S.dealt ? tickMs() : 700);
    return;
  }
  if (S.phase === 'finalbid') {
    if (S.auto && S.auto.n) T.doBid(S, S.auto);
    else
      for (let ch = true; ch;) {
        ch = false;
        for (let i = 1; i < 6; i++) {
          const b = AI.chooseBid(S, i);
          if (b) {
            T.doBid(S, b);
            G.passed = false;
            ch = true;
          }
        }
      }
    if (!S.auto && !G.passed && T.bidOptions(S, 0).length) {
      if (!G.adv) advise();
      render();
      say('Last chance to bid');
      return;
    }
    T.closeBids(S);
    G.adv = null;
    G.stage = 'kitty';
    render();
    showing();
    step();
    return;
  }
  if (G.stage) {
    if (set.pause !== 'yes' && G.stage !== 'mycall') later(nextStage, 3400);
    return;
  }
  if (S.phase === 'bury' || S.phase === 'call') {
    if (S.turn === ME) {
      if (!G.adv) advise();
      render();
      Sound.play('turn');
      say(S.phase === 'bury' ? 'You are the declarer. Bury six cards.' : 'Call your two friends.');
      return;
    }
    render();
    later(() => {
      if (S.phase === 'bury') {
        T.bury(S, AI.buryOptions(S, S.turn, 1)[0].cards);
        render();
        Sound.play('bury');
        fly(Array(6).fill($(`.seat[data-key="seat${S.declarer}"]`)), Array(6).fill($('.kpile')));
      } else {
        T.call(S, AI.callOptions(S, 1)[0].calls);
        G.stage = 'called';
        render();
        Sound.play('call');
        say(`${NAMES[S.declarer]} calls ${S.calls.map(c => spoken(c.t)).join(' and ')}`);
      }
      step();
    }, pace() * 1.6);
    return;
  }
  if (G.show) {
    plan();
    render();
    if (set.pause !== 'yes') later(cont, pace() * 2.2 + 300 + (G.show.gap || 0) * 4);
    return;
  }
  if (S.phase === 'done') {
    finishRound();
    return;
  }
  if (S.turn === ME) {
    if (!G.adv) advise();
    mustPlay();
    render();
    Sound.play('turn');
    say(S.trick.plays.length ? `Your turn. ${NAMES[S.trick.plays[S.trick.best].p]} is winning.` : 'Your lead.');
    return;
  }
  plan();
  render();
  const ok = moment(),
    wait = pace() + (G.hold || 0);
  G.hold = 0;
  later(() => {
    if (set.foes === 'sharp' && AI.options(S, S.turn).length > 1)
      Brain.think(S, cs => {
        if (ok()) applyPlay(cs);
      });
    else applyPlay(foeMove(S));
  }, wait);
}
/* the kitty is shown to everyone, then goes to the declarer. After the last trick it is shown once more */
function nextStage() {
  if (!G || !G.stage || tab !== 'play') return;
  clearTimeout(timer);
  const S = G.S,
    k = G.stage;
  sheet = false;
  if (k !== 'kitty') {
    G.stage = null;
    if (S.phase !== 'done') render();
    step();
    return;
  }
  const from = [...document.querySelectorAll('.kshow .card')].map(e => [+e.dataset.c, e.getBoundingClientRect()]),
    own = S.declarer === ME;
  G.stage = null;
  step();
  render();
  if (!own) {
    Sound.play('slide');
    return fly(
      from.map(x => x[1]),
      Array(6).fill($(`.seat[data-key="seat${S.declarer}"]`))
    );
  }
  if (still()) return Sound.play('slide');
  const z = zoomOf(),
    used = new Set();
  from.forEach(([t, q], i) => {
    const e = [...document.querySelectorAll(`.handbox .card[data-t="${t}"]`)].filter(x => !used.has(x)).pop();
    if (!e) return;
    used.add(e);
    const b = e.getBoundingClientRect();
    glide(e, (q.x + q.width / 2 - b.x - b.width / 2) / z, (q.y + q.height / 2 - b.y - b.height / 2) / z, 480, i * 130);
    setTimeout(() => Sound.play('take'), i * 130 + 300);
  });
}
const KFLIP = i => (still() ? 100 + i * 50 : 600 + i * 170); // in step with the turning cards on screen
function showing() {
  const g = G,
    k = G.stage;
  for (let i = 0; i < 6; i++)
    setTimeout(() => {
      if (G === g && G.stage === k) Sound.play('flip');
    }, KFLIP(i));
}
/* move a card in from somewhere else on the table */
const glide = (e, x, y, ms, delay = 0) => {
  e.style.zIndex = 9;
  e.animate(
    [
      { transform: `translate(${x}px,${y}px) scale(1.15)` },
      { transform: `translate(${x * 0.4}px,${y * 0.4 - 24}px) scale(1.2)`, offset: 0.55 },
      { transform: 'none' }
    ],
    { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }
  ).onfinish = () => {
    e.style.zIndex = '';
  };
};
/* card backs travelling from one place to another */
function fly(a, b, ms = 330, gap = 60) {
  if (still()) return;
  const z = zoomOf(),
    mid = o => {
      const r = o.getBoundingClientRect ? o.getBoundingClientRect() : o;
      return [(r.x + r.width / 2) / z, (r.y + r.height / 2) / z];
    };
  a.forEach((o, i) => {
    if (!o || !b[i]) return;
    const [x, y] = mid(o),
      q = mid(b[i]);
    if (!q[0] && !q[1]) return;
    const f = document.createElement('span');
    f.className = 'bcard mini fly';
    f.innerHTML = cback;
    f.style.cssText = `left:${x - 14}px;top:${y - 19}px;zoom:${z}`;
    document.body.append(f);
    f.animate([{ transform: 'none' }, { transform: `translate(${q[0] - x}px,${q[1] - y}px) rotate(${60 + i * 25}deg)`, opacity: 0.5 }], {
      duration: ms,
      delay: i * gap,
      easing: 'ease-in-out',
      fill: 'both'
    }).onfinish = () => f.remove();
  });
}
/* cards you have no choice about are lifted for you */
function mustPlay() {
  const S = G.S,
    l = S.trick.plays.length ? S.trick : null;
  G.sel.clear();
  if (!l) return;
  const n = T.suitCount(S.ctx, S.hands[0], l.suit);
  if (n && n <= l.n)
    selectCards(
      G.sel,
      T.toList(S.hands[0]).filter(t => S.ctx.es[t] === l.suit)
    );
}
const aiBid = (S, p) => {
  if (S.auto && S.auto.n) return;
  const b = AI.chooseBid(S, p);
  if (b) T.doBid(S, b);
};
function dealTick() {
  const S = G.S,
    bid = S.bid,
    had = !S.auto && AI.chooseBid(S, 0);
  let mine = null;
  for (let i = 0; i < 6 && S.phase === 'deal'; i++) {
    const e = T.dealOne(S);
    if (!e.p) mine = e.t;
    else aiBid(S, e.p);
  }
  if (S.phase === 'deal' && set.coach === 'guide' && !S.auto && !had && AI.chooseBid(S, 0)) G.paused = true;
  render();
  if (S.bid !== bid) {
    Sound.play('bid');
    say(`${NAMES[S.bid.p]} bids`);
  }
  if (set.speed !== 'fast' || S.dealt % 12 === 0) Sound.play('deal', set.speed === 'fast' ? {} : { n: 6, gap: tickMs() / 6000, pan: PAN });
  const d = $('#deck');
  if (d && !still()) {
    if (set.speed !== 'fast')
      fly(
        Array(5).fill(d),
        [1, 2, 3, 4, 5].map(i => $(`.seat[data-key="seat${i}"]`)),
        260,
        tickMs() / 6
      );
    const e = mine !== null && $(`.handbox [data-key="${mine}:${S.hands[0][mine] - 1}"]`);
    if (e) {
      const z = zoomOf(),
        q = d.getBoundingClientRect(),
        r = e.getBoundingClientRect();
      glide(e, (q.x + q.width / 2 - r.x - r.width / 2) / z, (q.y + q.height / 2 - r.y - r.height / 2) / z, 300);
    }
  }
  step();
}
function applyPlay(cs, throwing) {
  const S = G.S,
    p = S.turn,
    first = !S.trick.plays.length;
  let ev;
  if (first && (throwing || cs.length > 1)) {
    // computers check their throws before leading, so this only fails for you
    const r = T.lead(S, cs);
    ev = r.ev;
    if (r.failed)
      toast(`${NAMES[r.by]} can beat part of your throw, so you lead only ${chips(r.cards)}.${r.pen ? ` It costs your side ${r.pen} points.` : ''}`);
  } else ev = T.play(S, cs);
  G.adv = null;
  G.notes.push(...ev.notes);
  say(`${NAMES[p]} played ${ev.cards.map(spoken).join(', ')}.${ev.winner !== undefined ? ` ${NAMES[ev.winner]} won ${ev.trickPts} points.` : ''}`);
  const used = ev.notes.find(n => n.k === 'wasted'),
    pal = ev.notes.find(n => n.k === 'friend'),
    d = S.friend.filter(x => x).length,
    tr = ev.winner !== undefined ? S.history[S.history.length - 1] : S.trick;
  if (used) {
    G.hold = 1700;
    callout(
      used.p === S.declarer ? `${NAMES[used.p]} used up a friend spot` : `${NAMES[used.p]} filled both friend spots`,
      S.calls.some(c => c.by < 0) ? `${NAMES[used.p]} played the called ${chip(used.t)} first` : `It is now ${d} against ${6 - d}`,
      'def',
      'wasted'
    );
  } else if (pal) {
    G.hold = 1100;
    callout(pal.p === ME ? 'You are a friend' : `${NAMES[pal.p]} is a friend`, `${NAMES[pal.p]} played the called ${chip(pal.t)}`, 'def');
  } else if (first && tr.comps.length === 1 && tr.comps[0].len > 1) {
    tractorRun();
    G.hold = 700;
  }
  if (ev.winner !== undefined) {
    const items = Coach.takeaways(S, tr, set.outs === 'yes' ? G.notes : G.notes.filter(n => n.k !== 'void' && n.k !== 'maxT'), ME);
    G.take = items.length ? { no: S.trickNo, items } : null;
    G.notes = [];
    G.show = tr;
    const w = !G.settled && S.handN[0] > 3 && Track.settled(S);
    if (w) {
      G.settled = w;
      const t = T.totals(S).att,
        b = S.rules.band,
        goal = Math.max(b, Math.ceil((t + 1) / b) * b);
      setTimeout(() => {
        if (G && G.S === S && !$('.callout'))
          callout(
            w === 'def' ? 'Defenders are safe' : `Attackers have ${S.rules.target}`,
            w === 'def'
              ? t < goal && goal < S.rules.target
                ? `Under ${goal} points, they climb faster`
                : "The attackers can't reach the target now"
              : `Each ${b} more is worth a level`,
            w === 'def' ? 'def' : 'att',
            'reveal'
          );
      }, 900);
    }
  }
  step();
}
/* the game's namesake drives across the table */
function tractorRun() {
  Sound.play('tractor');
  const t = $('.tray');
  if (still() || !t) return;
  const e = document.createElement('i');
  e.className = 'ic tractor trun';
  t.append(e);
  e.animate([{ left: '-12%' }, { left: '108%' }], { duration: 1500, easing: 'linear' }).onfinish = () => e.remove();
}
/* announce a friend, or a turning point */
function callout(big, small, cls = '', sound = 'friend') {
  const o = $('.callout'),
    q = $('.tray'),
    r = q ? q.getBoundingClientRect() : { x: 0, y: 0, width: innerWidth, height: innerHeight },
    e = document.createElement('div');
  if (o) o.remove();
  e.className = 'callout ' + cls;
  e.setAttribute('role', 'status');
  e.innerHTML = `<div><span class="big">${big}</span>${small}</div>`;
  e.style.cssText = `left:${r.x + r.width / 2}px;top:${r.y + r.height * 0.48}px`;
  e.firstChild.style.zoom = zoomOf();
  document.body.append(e);
  Sound.play(sound);
  setTimeout(() => e.remove(), 1900);
}
function cont() {
  if (!G || !G.show || G.sweep) return;
  sheet = false;
  clearTimeout(timer);
  const g = G,
    go = () => {
      g.sweep = false;
      if (G !== g || !G.show) return;
      G.show = null;
      G.sel.clear();
      if (G.S.phase === 'done') {
        G.stage = 'final';
        render();
        finale();
        step();
        return;
      }
      if (set.quiz === 'yes' && G.S.trickNo % 3 === 0) {
        render();
        if (memCheck()) {
          renderPanel();
          persist();
          return;
        }
      }
      step();
      render();
    };
  if (still() || !$('.pl')) return go();
  g.sweep = true;
  const z = zoomOf(),
    w = G.show.plays[G.show.best].p,
    t = $(`.seat[data-key="seat${w}"]`).getBoundingClientRect();
  Sound.play('sweep');
  document.querySelectorAll('.pl').forEach((e, i) => {
    const r = e.getBoundingClientRect(),
      x = (t.x + t.width / 2 - r.x - r.width / 2) / z,
      y = (t.y + t.height / 2 - r.y - r.height / 2) / z;
    e.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.35)`, opacity: 0 }], {
      duration: 230,
      delay: i * 14,
      easing: 'cubic-bezier(.5,0,.8,.4)',
      fill: 'forwards'
    });
  });
  setTimeout(go, 300);
}
/* the buried cards turn over, and any bonus lands */
function finale() {
  showing();
  const g = G,
    b = G.S.result.kittyBonus,
    n = b ? Math.min(10, b / 10) : 0;
  for (let i = 0; i < n; i++)
    setTimeout(
      () => {
        if (G === g && G.stage === 'final') Sound.play('chip', { i });
      },
      KFLIP(6) + 250 + i * 70
    );
}
/* once the winner is certain, the computer can play the rest */
function finishFast() {
  if (!G || G.S.phase !== 'play') return;
  clear();
  const S = G.S;
  G.show = null;
  G.adv = G.plan = null;
  G.sel.clear();
  while (S.phase === 'play') {
    const cs = foeMove(S);
    S.trick.plays.length ? T.play(S, cs) : T.lead(S, cs);
  }
  G.notes = [];
  G.take = null;
  G.quick = true;
  G.stage = 'final';
  render();
  finale();
  step();
}

/* ---------- the coach's view of a decision ---------- */
const idOf = (S, x) =>
  x.bid !== undefined
    ? x.bid
      ? `${x.bid.t}x${x.bid.n}`
      : 'pass'
    : x.calls
      ? x.calls
          .map(c => c.t)
          .sort((a, b) => a - b)
          .join()
      : x.cards
          .slice()
          .sort((a, b) => a - b)
          .join();
const candsFor = S =>
  S.phase === 'finalbid'
    ? AI.bidCands(S, ME)
    : S.phase === 'bury'
      ? AI.buryOptions(S, ME, 5)
      : S.phase === 'call'
        ? AI.callOptions(S, 6)
        : AI.wide(S, ME, 9);
const TIME = { play: { ms: 1900 }, bury: { ms: 2300 }, call: { ms: 3200 }, finalbid: { ms: 2600, max: 240 } };
function makeAdv(S) {
  const cands = candsFor(S),
    adv = { cands, res: null, raw: null, done: false, n: 0, shown: false, hint: 0, then: [] };
  if (cands.length === 1) {
    adv.raw = adv.res = [Object.assign({ loss: 0, se: 0, win: null, n: 0 }, cands[0])];
    adv.done = true;
    return adv;
  }
  adv.job = Brain.evaluate(
    S,
    ME,
    cands,
    r => {
      if (r.n < 24 && !r.done) return;
      adv.raw = r.res;
      adv.n = r.n;
      adv.done = r.done;
      const x = steady(S, adv, r.res);
      if (x) adv.res = x;
      if (r.done) for (const f of adv.then.splice(0)) f();
      if (G && G.adv === adv && adv.res) {
        renderPanel();
        renderHand();
      }
    },
    TIME[S.phase]
  );
  return adv;
}
const sigOf = S => S.trickNo + ':' + S.trick.plays.map(x => x.p + '=' + x.cards).join('/');
/* Work out where the trick will stand when it reaches you, and start thinking now */
function plan() {
  const S = G.S;
  if (S.phase !== 'play' || set.foes === 'sharp') return;
  if (G.plan && G.plan.trick === S.trickNo && G.plan.sig.startsWith(sigOf(S))) return;
  const P = T.clone(S);
  while (P.phase === 'play' && P.turn !== ME) {
    const cs = foeMove(P);
    P.trick.plays.length ? T.play(P, cs) : T.lead(P, cs);
    if (P.trickNo !== S.trickNo && P.turn !== ME) break;
  }
  if (P.phase !== 'play' || P.turn !== ME) return;
  if (G.plan && G.plan.adv.job && !G.plan.adv.wanted) G.plan.adv.job.stop();
  G.plan = { trick: P.trickNo, sig: sigOf(P), adv: makeAdv(P) };
}
function advise() {
  const S = G.S,
    p = G.plan;
  if (S.phase === 'call') G.calls = null;
  if (p && S.phase === 'play' && p.sig === sigOf(S)) G.adv = p.adv;
  else {
    if (p && p.adv.job) p.adv.job.stop();
    G.adv = makeAdv(S);
  }
  G.plan = null;
}
const close = r => r.loss <= 5 || r.loss < 1.3 * r.se;
/* put one option first, and measure the others against it */
const lead1 = (res, h) =>
  h === res[0]
    ? res
    : [Object.assign({}, h, { loss: 0 }), ...res.filter(r => r !== h).map(r => Object.assign({}, r, { loss: Math.max(0, r.loss - h.loss) }))];
/* The first pick waits until it stands clear or enough deals are in. After that it changes only when another play is clearly better, and never once you have picked it up */
function steady(S, adv, res) {
  if (!adv.pick) {
    if (!adv.done && adv.n < 110 && res.some((r, i) => i && r.loss < 1.5 * r.se)) return null;
    const x = Coach.prefer(res);
    adv.pick = idOf(S, x[0]);
    return x;
  }
  const h = res.find(r => idOf(S, r) === adv.pick);
  if (!adv.held && !close(h)) {
    const x = Coach.prefer(res);
    adv.pick = idOf(S, x[0]);
    return x;
  }
  return lead1(res, h);
}
const canShow = () => !!G.adv && (set.coach === 'guide' || G.adv.shown);
const slimS = S => Object.assign(S, { deck: null, history: [], bids: [] });
/* keep the decision, and grade it when the thinking is done */
function record(choice) {
  const S = T.clone(G.S),
    adv = G.adv,
    seen = canShow() && adv.res && adv.cands.length > 1;
  G.snaps.push({ S: T.clone(G.S), n: G.dec.length });
  if (G.snaps.length > 40) G.snaps.shift();
  const d = {
    trick: S.trickNo,
    phase: S.phase,
    choice,
    S: slimS(S),
    grade: null,
    res: null,
    shown: seen ? { cards: adv.res[0].cards, calls: adv.res[0].calls, bid: adv.res[0].bid } : null,
    aided: !!seen || (adv && adv.hint > 2),
    shownN: adv ? adv.n : 0
  };
  G.dec.push(d);
  G.last = d;
  if (adv && adv.cands.length === 1) d.forced = true;
  gradeIt(d, adv);
}
function gradeIt(d, adv) {
  const S = d.S,
    id = idOf(S, d.choice),
    g = G,
    done = res => {
      if (d.shown) {
        const h = res.find(r => idOf(S, r) === idOf(S, d.shown));
        if (h && close(h)) res = lead1(res, h);
      } else {
        const mine = res.find(r => idOf(S, r) === id);
        if (mine && mine.loss <= 5) res = lead1(res, mine);
      }
      d.res = res.map(r => ({
        cards: r.cards,
        calls: r.calls,
        bid: r.bid,
        v: r.v,
        loss: r.loss,
        se: r.se,
        win: r.win,
        att: r.att,
        lv: r.lv,
        n: r.n,
        found: r.found,
        two: r.two
      }));
      const at = res.findIndex(r => idOf(S, r) === id),
        m = (d.mine = d.res[Math.max(0, at)]),
        x = Coach.grade(m.loss, m.se);
      d.grade = x.g;
      d.label = x.g === 'best' && at > 0 ? 'As good as the best' : x.label;
      const e = S.phase === 'play' ? Coach.explain(S, ME, d.res) : null;
      d.tip = e ? e.tip : { bury: 'void', call: 'callfriend' }[S.phase] || 'drawtrump';
      if (e) d.why = e.key;
      if (G !== g || !g.dec.includes(d)) return;
      if (set.coach !== 'quiet' && !d.forced && adv) setTimeout(() => Sound.play(d.grade), 260);
      if (g.stage === 'mycall') {
        sheet = phone();
        render();
      } else if (g.over) render();
      else renderPanel();
      persist();
    };
  if (adv && adv.cands.some(c => idOf(S, c) === id)) {
    if (adv.done) return done(adv.raw);
    adv.wanted = true;
    adv.then.push(() => done(adv.raw));
    return;
  }
  // your move wasn't on the list, so play it out against the best few on the same imagined deals
  const all = adv ? adv.cands : candsFor(S),
    find = x => all.find(c => idOf(S, c) === idOf(S, x)) || x,
    l = ((adv && adv.raw) || all).slice(0, 4).map(find);
  if (d.shown) l.unshift(find(d.shown));
  const base = l.filter((c, i) => idOf(S, c) !== id && l.findIndex(x => idOf(S, x) === idOf(S, c)) === i),
    own = all.find(c => idOf(S, c) === id) || Object.assign({ v: Math.min(...all.map(c => c.v)) }, d.choice);
  if (!base.length) return done([Object.assign({ loss: 0, se: 0, win: null, n: 0 }, own)]);
  Brain.evaluate(
    S,
    ME,
    [...base, own],
    r => {
      if (r.done) done(r.res);
    },
    { ...TIME[S.phase], min: Math.max(90, adv ? adv.n : 0) }
  );
}

/* ---------- saving a round ---------- */
function persist() {
  if (!G || G.over || (G.S.phase === 'done' && !G.show && G.stage !== 'final')) return;
  const S = G.S,
    strip = X => (X.phase === 'deal' || X.phase === 'finalbid' ? X : Object.assign({}, X, { deck: null }));
  Store.save('game', {
    S: strip(S),
    stage: G.stage,
    showing: !!G.show,
    role: G.role,
    round: G.round,
    daily: G.daily,
    again: G.again,
    passed: G.passed,
    settled: G.settled,
    notes: G.notes,
    take: G.take,
    marks: G.marks,
    dec: G.dec,
    undone: G.undone,
    snaps: G.snaps.slice(-4).map(s => ({ S: strip(s.S), n: s.n })),
    start: strip(G.start)
  });
}
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) persist();
});
function resume() {
  const g = Store.game();
  if (!g) {
    const m = Store.match();
    if (m) return startGame('full', m);
    render();
    return;
  }
  clear();
  G = fresh(g.S, g.role);
  for (const k of ['stage', 'round', 'daily', 'again', 'passed', 'settled', 'take', 'marks', 'start']) G[k] = g[k];
  G.notes = g.notes || [];
  G.dec = g.dec || [];
  G.undone = g.undone || [];
  G.snaps = g.snaps || [];
  G.last = G.dec[G.dec.length - 1] || null;
  if (g.showing) {
    G.show = G.S.history[G.S.history.length - 1];
    G.show.fx = 2;
  }
  if (G.S.phase === 'done' && !G.show) G.stage = 'final';
  tab = 'play';
  for (const d of G.dec) if (!d.grade) gradeIt(d, null);
  step();
  if (G) render();
}
/* The result is recorded at once. Grades are added when they are in */
function finishRound() {
  const g = G,
    S = G.S,
    won = wonIt(S);
  if (G.over) return render();
  G.over = true;
  G.view = 'result';
  Sound.play(won ? 'win' : 'lose');
  Store.drop('game');
  G.id = Date.now().toString(36) + ((Math.random() * 1e6) | 0).toString(36);
  if (!G.again) track(p => p.rounds.push({ id: G.id, at: Date.now(), won, role: roleOf(S), att: S.result.att, g: null, own: null }));
  if (G.role === 'full') {
    const n = T.nextRound(S);
    if (n.champions.length) Store.drop('match');
    else Store.save('match', { levels: n.levels, declarer: n.declarer, round: G.round + 1 });
  }
  render();
  say(`${won ? 'Round won' : 'Round lost'}. Attackers have ${S.result.att} points.`);
  const t0 = Date.now();
  (function wait() {
    if (g.dec.some(d => !d.grade) && Date.now() - t0 < 25000) return setTimeout(wait, 300);
    if (!g.counted) {
      g.counted = true;
      tally(g);
      if (G === g) render();
    }
  })();
}
const okay = d => d.grade === 'best' || d.grade === 'good',
  count = l => {
    const c = { best: 0, good: 0, weak: 0, bad: 0 };
    for (const d of l) if (!d.forced && d.grade) c[d.grade]++;
    return c;
  };
/* Only decisions you made without seeing the answer count towards your skills, and a move you took back counts as first played */
function tally(g) {
  const first = d => g.undone.find(u => u.phase === d.phase && u.trick === d.trick) || d,
    own = g.dec.map(first).filter(d => d.grade && !d.forced && !d.aided);
  g.own = [own.filter(okay).length, own.length];
  if (!g.again)
    track(p => {
      const r = p.rounds.find(x => x.id === g.id);
      if (r) {
        r.g = count(g.dec);
        r.own = g.own;
      }
      for (const d of own) p.skills[d.tip] = ((p.skills[d.tip] || '') + (okay(d) ? 1 : 0)).slice(-30);
      if (g.daily && !p.daily[g.daily]) {
        const c = count(g.dec);
        p.daily[g.daily] = { ok: c.best + c.good, of: c.best + c.good + c.weak + c.bad, won: wonIt(g.S) };
      }
    });
}

/* ---------- my actions ---------- */
const lead = S => (S.trick.plays.length ? S.trick : null);
function check() {
  const S = G.S,
    cs = selCards(G.sel);
  if (S.phase === 'bury')
    return cs.length === 6
      ? { ok: true, txt: `Bury these 6${T.points(cs) ? ` (${T.points(cs)} points)` : ''}` }
      : { ok: false, why: `Choose 6 cards to bury. You have picked ${cs.length}.` };
  const l = lead(S);
  if (!cs.length)
    return {
      ok: false,
      why: l
        ? `Choose ${pl(l.n, 'card')}. The lead was ${T.leadName(l.comps)} in ${Coach.sn(l.suit)}.`
        : 'It is your lead. Choose a single card or a shape.'
    };
  if (l) {
    const c = T.checkFollow(S.ctx, S.hands[0], l, cs);
    return c.ok ? { ok: true, txt: 'Play ' + (cs.length > 1 ? `these ${cs.length}` : T.name(cs[0])) } : c;
  }
  if (T.uniform(S.ctx, cs) < 0) return { ok: false, why: 'Cards you lead must all come from one suit. Trumps count as their own suit.' };
  const q = T.decomp(S.ctx, cs),
    pen = { card: ' You also lose 10 points for each card you take back.', flat: ' You also lose 10 points.' }[S.rules.throwPen] || '';
  return {
    ok: true,
    txt: q.length > 1 ? `Throw these ${cs.length}` : 'Lead ' + T.shapeName(q[0], true),
    warn: q.length > 1 ? `This is ${T.leadName(q)}. If anyone can beat one part, only that part is led.${pen}` : ''
  };
}
function doPlay() {
  sheet = false;
  if (!G || G.show || G.stage || G.S.turn !== ME) return;
  const S = G.S,
    c = check();
  if (!c.ok || !['play', 'bury'].includes(S.phase)) return;
  const cs = selCards(G.sel);
  const rs = {};
  document.querySelectorAll('.handbox .card.sel').forEach(e => {
    (rs[e.dataset.t] = rs[e.dataset.t] || []).push(e.getBoundingClientRect());
  });
  if (S.phase === 'play') G.fly = rs;
  if (byMouse && document.activeElement) document.activeElement.blur();
  byMouse = false;
  if (!G.adv) advise();
  record({ cards: cs });
  G.sel.clear();
  if (G.adv.job && !G.adv.wanted) G.adv.job.stop();
  if (S.phase === 'bury') {
    Sound.play('bury');
    const from = Object.values(rs).flat();
    T.bury(S, cs);
    G.adv = null;
    step();
    render();
    const k = $('.kpile'),
      q = k && k.getBoundingClientRect().width ? k : $('.tray');
    fly(from, Array(6).fill(q));
    return;
  }
  applyPlay(cs, true);
}
function takeBack() {
  if (!G || G.over || !G.snaps.length) return;
  clear();
  const s = G.snaps.pop();
  for (const d of G.dec.slice(s.n)) if (!G.undone.some(u => u.phase === d.phase && u.trick === d.trick)) G.undone.push(d);
  G.S = s.S;
  G.dec.length = Math.min(G.dec.length, s.n);
  Object.assign(G, {
    show: null,
    sweep: false,
    stage: null,
    notes: [],
    last: null,
    take: null,
    adv: null,
    plan: null,
    calls: null,
    settled: null,
    passed: false,
    mem: null
  });
  G.sel.clear();
  modal();
  Sound.play('undo');
  step();
  render();
}
function toast(h, ok) {
  if (!ok) Sound.play('no');
  let e = $('.toast');
  if (!e) {
    e = document.createElement('div');
    e.className = 'toast';
    e.setAttribute('role', 'status');
    document.body.append(e);
  }
  e.innerHTML = h;
  clearTimeout(toastT);
  toastT = setTimeout(() => e.remove(), 4500);
}
