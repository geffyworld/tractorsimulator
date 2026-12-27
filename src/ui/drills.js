/* ---------- drills ---------- */
const DR = {
  higher: ['Which is stronger?', 'You see two cards. Pick the one that wins.', 'up'],
  tractor: ['Spot the tractor', 'Find the neighbouring pairs in a messy hand.', 'tractor'],
  winner: ['Who wins?', 'You see a finished trick. Pick the player who won it.', 'trophy'],
  count: ['Count the points', 'Add up a trick at a glance.', 'sum'],
  legal: ['Follow the lead', 'Something awkward is led. Pick a legal reply.', 'cards'],
  bid: ['Bid or wait?', 'You have your whole hand. Decide whether to bid for trump.', 'gavel'],
  bury: ['Bury the kitty', 'You are the declarer. Choose the six cards to put away.', 'down'],
  call: ['Call friends', 'You are the declarer. Choose the two cards that will find your friends.', 'pals'],
  join: ['Join or wait?', 'You hold a called card. Decide whether to show it now.', 'mask'],
  best: ['Best play', 'You join a real round halfway through. Find the best play, and the coach grades you.', 'star'],
  safe: ['Is it safe?', 'Decide whether a throw can be beaten, from what has been played.', 'shield'],
  foe: ['Friend or foe?', 'Work out who is on which side from how they play.', 'eye'],
  track: ['Keep track', 'Watch the opening tricks, then answer from memory. It grows as you improve.', 'target'],
  review: ['Quick review', 'Quiz questions you missed, brought back after a day, three days and a week.', 'book']
};
const DGROUPS = [
  ['Reading the cards', ['higher', 'tractor', 'winner', 'count', 'legal']],
  ['Making decisions', ['best', 'bid', 'bury', 'call', 'join']],
  ['Reading the table', ['safe', 'foe', 'track', 'review']]
];
const rnd = n => (Math.random() * n) | 0,
  one = l => l[rnd(l.length)],
  streak = {},
  GRADED = ['best', 'bury', 'call', 'bid', 'join'];
/* play computer rounds until something fits */
function position(ok, tries = 60) {
  let S;
  for (let k = 0; k < tries; k++) {
    S = T.newRound({ seed: newSeed(), rules: rules() });
    autoBids(S);
    T.bury(S, AI.buryOptions(S, S.declarer, 1)[0].cards);
    T.call(S, AI.callOptions(S, 1)[0].calls);
    S.start0 = { hands: S.hands.map(h => Uint8Array.from(h)) };
    while (S.phase === 'play') {
      if (ok(S)) return S;
      T.play(S, AI.choose(S, S.turn, Math.random, 2));
    }
  }
  return null;
}
const between = S => S.trickNo > 0 && !S.trick.plays.length;
const MAKE = {
  winner(d) {
    const lead = Math.random() < 0.3,
      at = 2 + rnd(12);
    d.S = position(S => between(S) && S.trickNo >= at && (t => (lead ? !t.best && (t.pts || t.n > 1) : t.best > 0))(S.history[S.trickNo - 1]));
    d.tr = d.S.history[d.S.trickNo - 1];
  },
  count(d) {
    const n = one([1, 1, 2, 3]);
    d.S =
      position(S => between(S) && S.history[S.trickNo - 1].pts >= 15 && S.history[S.trickNo - 1].n >= n) ||
      position(S => between(S) && S.history[S.trickNo - 1].pts >= 10);
    d.tr = d.S.history[d.S.trickNo - 1];
    const p = d.tr.pts,
      at = rnd(4);
    d.o = [0, 1, 2, 3].map(i => p + (i - at) * 5);
    while (d.o[0] < 0) d.o = d.o.map(x => x + 5);
  },
  higher(d) {
    d.ctx = T.makeCtx(2 + rnd(13), rnd(4));
    const by = d.ctx.by,
      tr = by[TRUMP],
      sides = [0, 1, 2, 3].filter(s => s !== d.ctx.trump),
      k = Math.random();
    let a, b;
    do {
      if (k < 0.45) {
        a = tr[tr.length - 1 - rnd(12)];
        b = tr[tr.length - 1 - rnd(14)];
      } else if (k < 0.65) {
        a = one(by[one(sides)].slice(-5));
        b = tr[rnd(8)];
      } else if (k < 0.85) {
        const s = one(sides);
        a = one(by[s]);
        b = one(by[s]);
      } else {
        const s = T.shuffle(sides.slice(), Math.random);
        a = one(by[s[0]].slice(0, 7));
        b = one(by[s[1]].slice(-4));
      }
    } while (a === b);
    d.pair = [a, b];
    const v = t => (d.ctx.es[t] === TRUMP ? 100 + d.ctx.ord[t] : d.ctx.es[t] === d.ctx.es[a] ? d.ctx.ord[t] : -1);
    d.ans = v(a) > v(b) ? 0 : v(a) < v(b) ? 1 : 2;
  },
  tractor(d) {
    const none = Math.random() < 0.2;
    for (;;) {
      const ctx = T.makeCtx(2 + rnd(13), rnd(4)),
        s = Math.random() < 0.5 ? TRUMP : one([0, 1, 2, 3].filter(x => x !== ctx.trump)),
        pool = s === TRUMP ? ctx.by[s].slice(-10) : ctx.by[s],
        cs = [];
      for (const t of T.shuffle(pool.slice(), Math.random).slice(0, 7)) cs.push(...Array(cs.length < 8 ? 2 : 1).fill(t));
      const has = T.shapes(ctx, T.toCounts(cs), s, 2, 2).length;
      if (none ? has : has !== 1) continue;
      Object.assign(d, { ctx, cards: cs.sort(byPower(ctx)), s, has: !!has, right: has ? T.shapes(ctx, T.toCounts(cs), s, 2, 2)[0].cards : null });
      return;
    }
  },
  legal(d) {
    const hard = Math.random() < 0.75,
      at = rnd(8);
    d.S =
      position(S => {
        const l = S.trick;
        if (S.turn !== ME || !l.plays.length || l.n < 2 || S.trickNo < at || T.suitCount(S.ctx, S.hands[0], l.suit) <= l.n) return false;
        const v = T.matchVec(S.ctx, S.hands[0], l.suit, l.comps);
        return v.some(x => x) && (!hard || l.comps.length > 1 || l.comps[0].len > 1 || l.comps[0].k > 2);
      }, 40) || position(S => S.turn === ME && S.trick.n > 1 && T.suitCount(S.ctx, S.hands[0], S.trick.suit) > S.trick.n, 400);
  },
  track(d) {
    const n = (d.n = Math.max(3, Math.min(10, set.trackN || 3)));
    d.S =
      position(S => between(S) && S.trickNo === n && S.voids.slice(1).some(v => v.some(x => x)), 40) ||
      position(S => between(S) && S.trickNo === n, 5);
    d.i = 0;
    d.asked = [];
    d.miss = [];
    d.right = 0;
    d.kinds = n < 5 ? ['out', 'ace'] : n < 7 ? ['out', 'ace', 'joker'] : ['out', 'ace', 'joker', 'trump', 'top'];
  },
  safe(d) {
    const want = Math.random() < 0.5;
    d.S = position(S => {
      if (!between(S) || S.trickNo < 3) return false;
      const { u } = AI.unseen(S, ME),
        ctx = S.ctx,
        l = [];
      for (const s of [0, 1, 2, 3]) {
        if (s === ctx.trump) continue;
        const top = ctx.by[s]
            .slice()
            .reverse()
            .filter(t => S.hands[0][t])
            .slice(0, 3),
          cs = [];
        for (const t of top) {
          cs.push(...Array(Math.min(2, S.hands[0][t])).fill(t));
          const q = cs.length > 1 && T.decomp(ctx, cs);
          if (q && q.length > 1) {
            const bad = q.filter(x => AI.canBeat(ctx, u, s, x));
            if (!bad.length === want && (want || ctx.ord[cs[0]] >= 11)) l.push({ s, cs: cs.slice(), q, bad, u });
          }
        }
      }
      if (!l.length) return false;
      d.x = one(l);
      return true;
    }, 400);
  },
  foe(d) {
    d.S = position(S => {
      if (!between(S) || S.trickNo < 3 || S.declarer === ME) return false;
      const D = S.declarer,
        ev = {},
        l = S.history.slice(-3),
        opened = S.friend.filter(x => x).length > 1;
      if (opened) return false;
      for (const tr of l) {
        let b = tr.plays[0];
        tr.plays.forEach((x, i) => {
          if (!i) return;
          const v = T.points(x.cards),
            led = b.p === D;
          if (led && tr.plays[tr.best].p === D && v >= 10) (ev[x.p] = ev[x.p] || []).push(['with', v, tr]);
          if (led && i === tr.best && tr.pts >= 10) (ev[x.p] = ev[x.p] || []).push(['against', tr.pts, tr]);
          if (i <= tr.best && T.beats({ ctx: S.ctx, trick: partial(S, tr, i) }, x.cards) >= 0) b = x;
        });
      }
      const l2 = Object.keys(ev).filter(i => +i && !S.friend[i] && ev[i].every(e => e[0] === ev[i][0][0])),
        kinds = T.shuffle(['with', 'against'], Math.random),
        c = kinds.map(k => l2.filter(i => ev[i][0][0] === k)).find(x => x.length) || [],
        calm = [1, 2, 3, 4, 5].filter(i => i !== D && !ev[i]);
      if (!c.length || calm.length < 2) return false;
      const who = +one(c);
      d.who = who;
      d.ev = ev[who][0];
      d.foe = d.ev[0] === 'against';
      d.trs = l;
      d.o = [who, ...T.shuffle(calm, Math.random).slice(0, 2)].sort((a, b) => a - b);
      return true;
    }, 400);
  },
  review(d) {
    d.list = due().slice(0, 6);
    reviewing = true;
    quiz = d.list.map(k => ({ q: questionOf(k), key: k, sel: new Set(), pick: undefined, ok: null }));
  }
};
/* a trick as it stood before play number i */
function partial(S, tr, i) {
  const X = { ctx: S.ctx, trick: Object.assign(ledTrick(S.ctx, tr.plays[0].cards)) };
  for (let k = 1; k < i; k++) {
    const m = T.beats(X, tr.plays[k].cards);
    if (m >= 0) {
      X.trick.bestTop = m;
      X.trick.best = k;
      X.trick.ruffed = X.trick.ruffed || (S.ctx.es[tr.plays[k].cards[0]] === TRUMP && tr.suit !== TRUMP);
    }
  }
  return X.trick;
}

function stopDrill() {
  if (drill && drill.job) drill.job.stop();
  drill = null;
  if (reviewing) {
    reviewing = false;
    quiz = null;
  }
}
/* a decision worth practising: the round is still open, and the choice matters */
const worthIt = (S, res) => {
  const w = res[0].win;
  return res.length > 2 && w > 0.08 && w < 0.92 && Coach.ties(res).length <= res.length / 2 && res.some(r => r.loss > 13);
};
const joins = (S, x) => x.cards.some(t => S.calls.some(c => c.by < 0 && c.t === t));
const SPOT = {
  best: S => S.turn === ME && S.trickNo > 0 && !Track.settled(S) && AI.options(S, ME).length > 2 && Math.random() < 0.25,
  join: S => S.turn === ME && !S.friend[ME] && (o => o.some(x => joins(S, x)) && o.some(x => !joins(S, x)))(AI.wide(S, ME, 9))
};
function newDrill(kind) {
  stopDrill();
  open.clear();
  const d = (drill = { id: Math.random(), kind, sel: new Set(), done: false });
  if (MAKE[kind]) return MAKE[kind](d);
  const think = () => {
    d.adv = { res: null, cands: d.cands };
    d.job = Brain.evaluate(
      d.S,
      ME,
      d.cands,
      r => {
        if (drill !== d) return;
        d.adv.res = r.res;
        d.adv.n = r.n;
        d.adv.done = r.done;
        if (d.want && r.done) {
          d.want = false;
          gradeDrill();
        }
      },
      TIME[d.S.phase]
    );
  };
  if (SPOT[kind]) {
    d.wait = true;
    let left = 9;
    const look = () => {
      if (drill !== d) return;
      const S = position(SPOT[kind]),
        cands = AI.wide(S, ME, 9);
      d.job = Brain.evaluate(
        S,
        ME,
        cands,
        r => {
          if (!r.done || drill !== d) return;
          const split = kind === 'join' && Math.abs((r.res.find(x => joins(S, x)) || {}).loss - (r.res.find(x => !joins(S, x)) || {}).loss);
          if (--left > 0 && !(kind === 'join' ? split > 8 : worthIt(S, r.res))) return setTimeout(look, 0);
          Object.assign(d, { S, cands, wait: false });
          think();
          render();
        },
        { ms: 380, min: 24, max: 90 }
      );
    };
    setTimeout(look, 30);
    return;
  }
  if (kind === 'bid') {
    for (;;) {
      const S = (d.S = T.newRound({ seed: newSeed(), declarer: Math.random() < 0.5 ? -1 : 1 + rnd(5), rules: rules() }));
      while (S.phase === 'deal') {
        const e = T.dealOne(S);
        if (e.p) aiBid(S, e.p);
      }
      if (T.bidOptions(S, 0).length) break;
    }
  } else {
    d.S = buildRole('declarer', newSeed());
    if (kind === 'call') T.bury(d.S, AI.buryOptions(d.S, 0, 1)[0].cards);
  }
  d.cands = candsFor(d.S);
  think();
}
const drillStat = ok => {
  const k = drill.kind;
  streak[k] = ok ? (streak[k] || 0) + 1 : 0;
  track(p => {
    const s = (p.drills[k] = p.drills[k] || [0, 0]);
    s[1]++;
    if (ok) s[0]++;
  });
  Sound.play(ok ? 'right' : 'wrong');
};
const endDrill = ok => {
  drill.ok = ok;
  drill.done = true;
  drillStat(ok);
  render();
  const b = $('.dnext');
  if (b) b.focus({ focusVisible: false });
};
function gradeDrill() {
  const d = drill,
    fin = res => {
      if (d.kind === 'join') d.choice = res.find(r => joins(d.S, r) === d.join);
      const id = idOf(d.S, d.choice),
        m = res.find(r => idOf(d.S, r) === id),
        g = Coach.grade(m.loss, m.se);
      if (m.loss <= 5) res = lead1(res, m);
      d.res = res;
      d.g = g;
      endDrill(g.g === 'best' || g.g === 'good');
    };
  if (!d.adv.done) {
    d.want = true;
    render();
    return;
  }
  const id = d.choice && idOf(d.S, d.choice);
  if (d.kind === 'join' || d.adv.res.some(r => idOf(d.S, r) === id)) fin(d.adv.res);
  else {
    d.want = true;
    render();
    d.job = Brain.evaluate(
      d.S,
      ME,
      [
        ...d.adv.res.slice(0, 4).map(r => d.cands.find(c => idOf(d.S, c) === idOf(d.S, r))),
        Object.assign({ v: Math.min(...d.cands.map(c => c.v)) }, d.choice)
      ],
      r => {
        if (r.done && drill === d) {
          d.want = false;
          d.adv.n = r.n;
          fin(r.res);
        }
      },
      TIME[d.S.phase]
    );
  }
}

/* ---------- drill screens ---------- */
const trow = (tr, S) =>
  `<div class="trk">${tr.plays
    .map(
      (x, i) =>
        `<div class="${S && S.friend[x.p] ? 'd' : ''}"><span class="nm">${NAMES[x.p]}${i ? '' : ' led'}${S ? outBadges(S, x.p, true) : ''}</span><div>${x.cards
          .slice()
          .map((t, j) => card(t, { small: true, n: j, ml: j ? (phone() ? -16 : -24) : 0, under: j < x.cards.length - 1 }))
          .join('')}</div></div>`
    )
    .join('')}</div>`;
const pickBtns = (act, l, ans, pick, done) =>
  `<div class="qo c">${l.map((x, i) => `<button class="btn ${done ? (i === ans ? 'yes' : i === pick ? 'no' : '') : ''}" data-act="${act}" data-k="${i}" ${done ? 'disabled' : ''}>${x}</button>`).join('')}</div>`;
const strong = (ctx, t) =>
  ctx.es[t] !== TRUMP
    ? 'is a side card'
    : t >= 52
      ? 'is a joker'
      : T.rankOf(t) === ctx.level
        ? T.suitOf(t) === ctx.trump
          ? 'is the level card in the trump suit, just below the jokers'
          : 'is a level card from another suit, just above the trump Ace'
        : 'is an ordinary trump';
const dHand = (d, o = {}) =>
  `<div class="handbox">${handHTML(d.S.ctx || T.makeCtx(T.bidLevel(d.S), d.S.bid ? d.S.bid.trump : -1), d.S.hands[0], d.sel, { width: ($('main').clientWidth || innerWidth) > 900 ? Math.min(1060, innerWidth / zoomOf() - 130) : innerWidth / zoomOf() - 56, ...o })}</div>`;
/* what you would know at the table: score, called cards and who is with whom */
function situation(S) {
  const p = Track.points(S),
    my = AI.beliefs(S, 0).my,
    fr = [1, 2, 3, 4, 5].filter(i => i !== S.declarer && S.friend[i]).map(i => NAMES[i]),
    me =
      S.declarer === ME ? 'You are the declarer' : S.friend[ME] ? 'You are a friend' : my >= 0.5 ? 'You hold a called card' : 'You are an attacker';
  return `<div class="facts"><span>${me}</span>${S.declarer ? `<span>${NAMES[S.declarer]} is the declarer</span>` : ''}${fr.length ? `<span>${list(fr)} ${fr.length > 1 ? 'are friends' : 'is a friend'}</span>` : ''}<span>Attackers ${p.att} of ${S.rules.target}</span><span>Trick ${S.trickNo + 1}</span><span>Called ${S.calls.map(c => chip(c.t) + (c.by >= 0 ? ` ${NAMES[c.by]}` : '')).join(' ')}</span></div>${(l => (l.length && !S.trick.plays.length ? `<div class="facts">${l.map(i => `<span class="outf">${NAMES[i]}${outBadges(S, i, true)}</span>`).join('')}</div>` : ''))([1, 2, 3, 4, 5].filter(i => S.voids[i].some(x => x)))}`;
}
const VIEW = {
  winner(d) {
    const ans = d.tr.best,
      w = d.tr.plays[ans],
      ctx = d.S.ctx,
      ru = ctx.es[w.cards[0]] === TRUMP && d.tr.suit !== TRUMP,
      tie = d.tr.plays.some((x, i) => i > ans && x.cards.slice().sort().join() === w.cards.slice().sort().join()),
      v = w.p ? 'wins' : 'win';
    return {
      q: 'Who won this trick?',
      h:
        trow(d.tr) +
        pickBtns(
          'dwin',
          d.tr.plays.map(x => NAMES[x.p]),
          ans,
          d.pick,
          d.done
        ),
      fb: `${NAMES[w.p]} ${v} with ${chips(w.cards)}. ${ru ? `${w.p ? 'They' : 'You'} had no ${Coach.sn(d.tr.suit)} and trumped in the same shape.` : `Nobody played a higher ${d.tr.comps.length > 1 ? 'throw' : T.shapeName(d.tr.comps[0])} in ${Coach.sn(d.tr.suit)}${d.tr.suit === TRUMP ? '' : `, or trumped it${d.tr.n > 1 ? ' with a matching shape' : ''}`}.`}${tie ? ' On a tie, the first played wins.' : ''}`
    };
  },
  count(d) {
    const l = d.tr.plays
      .flatMap(x => x.cards)
      .filter(t => PT[t])
      .sort((a, b) => PT[b] - PT[a]);
    return {
      q: 'How many points are in this trick?',
      h: trow(d.tr) + pickBtns('dcount', d.o, d.o.indexOf(d.tr.pts), d.pick, d.done),
      fb: `${chips(l)} make ${d.tr.pts}. Kings and 10s are worth 10, and 5s are worth 5.`
    };
  },
  higher(d) {
    const [a, b] = d.pair,
      ctx = d.ctx,
      off = ctx.es[a] !== TRUMP && ctx.es[b] !== TRUMP && ctx.es[a] !== ctx.es[b];
    return {
      q: `${chip(a)} is led and ${chip(b)} is played on it. Which wins?`,
      h: `<div class="pair2">${[a, b].map((t, i) => `<button class="pc ${d.done ? (i === d.ans ? 'yes' : i === d.pick ? 'no' : '') : ''}" data-act="dhi" data-k="${i}" ${d.done ? 'disabled' : ''} aria-label="${spoken(t)}">${card(t)}<span>${i ? 'Played second' : 'Led'}</span></button>`).join('')}</div>${pickBtns('dhi', ['', '', 'They are equal'], d.ans, d.pick, d.done).replace(/<button[^>]*><\/button>/g, '')}`,
      fb: off
        ? `${chip(b)} is from another side suit, so it can't win, however high it is.`
        : `${chip(a)} ${strong(ctx, a)}. ${chip(b)} ${strong(ctx, b)}.${d.ans > 1 ? ' They tie, so the first played wins the trick.' : ''}`
    };
  },
  tractor(d) {
    const right = d.done && d.right ? T.toCounts(d.right) : null,
      seen = {};
    return {
      q: `Tap a tractor in ${Coach.sn(d.s)}, or say there isn't one.`,
      h: `<div class="crow task c">${d.cards
        .map((t, j) => {
          const c = (seen[t] = (seen[t] || 0) + 1);
          return card(t, { btn: true, act: 'dcard', q: 0, i: j, sel: d.sel.has(j), rec: right && c <= right[t] });
        })
        .join(
          ''
        )}</div>${d.done ? '' : `<div class="qo c"><button class="btn go" data-act="dtr" data-k="1" ${d.sel.size ? '' : 'disabled'}>This is one</button><button class="btn" data-act="dtr" data-k="0">There isn't one</button></div>`}`,
      fb: d.has
        ? `${chips(d.right)} are neighbouring pairs.${d.right.some(t => T.rankOf(t) === d.ctx.level && t < 52) || d.right.some((t, i) => i && Math.abs(T.rankOf(t) - T.rankOf(d.right[0])) > 1 && t < 52) ? ` The ${lvl(d.ctx.level)}s are level cards, so they leave their usual place in the order.` : ''}`
        : `No two pairs are neighbours here. Remember that ${lvl(d.ctx.level)} is the level, so it isn't in its usual place.`
    };
  },
  legal(d) {
    const S = d.S,
      l = S.trick;
    return {
      q: `${NAMES[l.leader]} led ${chips(l.plays[0].cards)}, ${T.leadName(l.comps)} in ${Coach.sn(l.suit)}. Choose any legal reply.`,
      h:
        dHand(d) +
        (d.done
          ? ''
          : `<div class="qo c"><button class="btn go" data-act="dcheck" ${d.sel.size ? '' : 'disabled'}>Check</button><span class="muted">${pl(d.sel.size, 'card')} of ${l.n}</span></div>`),
      fb: d.fb || ''
    };
  },
  best(d) {
    const S = d.S,
      l = S.trick;
    return {
      q: l.plays.length
        ? `What would you play? ${NAMES[l.plays[l.best].p]} ${l.best || l.plays[0].p ? 'is' : 'are'} winning, with ${pl(l.pts, 'point')} on the table.`
        : 'It is your lead. What would you play?',
      h:
        situation(S) +
        (l.plays.length ? trow(l, S) : '') +
        dHand(d, { rec: d.done && d.res ? T.toCounts(d.res[0].cards) : null }) +
        submit(d, 'Play these')
    };
  },
  join(d) {
    const S = d.S,
      l = S.trick,
      c = [...new Set(d.cands.flatMap(x => x.cards.filter(t => S.calls.some(k => k.by < 0 && k.t === t))))];
    return {
      q: `You hold ${chips(c)}. Show it on this trick, or wait?`,
      h:
        situation(S) +
        (l.plays.length ? trow(l, S) : '<p class="c">It is your lead.</p>') +
        dHand(d) +
        (d.done
          ? ''
          : `<div class="qo c"><button class="btn" data-act="djoin" data-k="1" ${d.want ? 'disabled' : ''}>Join now</button><button class="btn" data-act="djoin" data-k="0" ${d.want ? 'disabled' : ''}>Wait</button>${d.want ? '<span class="muted">Checking<i class="dots"></i></span>' : ''}</div>`)
    };
  },
  bury(d) {
    return {
      q: 'Choose six cards to bury. Kitty cards have a green edge.',
      h: dHand(d, { fresh: T.toCounts(d.S.pickup), rec: d.done && d.res ? T.toCounts(d.res[0].cards) : null }) + submit(d, 'Bury these')
    };
  },
  call(d) {
    d.calls = d.calls || [d.S.ctx.trump === 0 ? 1 : 0, d.S.ctx.trump === 3 ? 2 : 3].map(s => ({ t: T.type(s, d.S.ctx.level === 14 ? 13 : 14) }));
    return {
      q: 'Which two cards will you call?',
      h:
        dHand(d) +
        (d.done
          ? ''
          : `<div class="qo c">${d.calls.map(callBtn).join('')}<button class="btn go" data-act="dsub" ${d.want ? 'disabled' : ''}>Call friends</button>${d.want ? '<span class="muted">Checking<i class="dots"></i></span>' : ''}</div>`)
    };
  },
  bid(d) {
    const S = d.S,
      own = S.fixedDeclarer >= 0;
    return {
      q: own
        ? `${NAMES[S.fixedDeclarer]} ${S.fixedDeclarer ? 'is' : 'are'} the declarer whatever happens. Bid only if you want a different trump.`
        : 'The highest bidder becomes the declarer. Do you bid?',
      h: `<div class="facts"><span>${S.bid ? bidText(S) : 'Nobody has bid'}</span><span>Level ${lvl(T.bidLevel(S))}</span></div>${dHand(d)}${d.done ? '' : `<div class="qo c">${d.cands.map((c, i) => `<button class="btn" data-act="dbid" data-k="${i}" ${d.want ? 'disabled' : ''}>${nameOf(c)}</button>`).join('')}${d.want ? '<span class="muted">Checking<i class="dots"></i></span>' : ''}</div>`}`
    };
  },
  safe(d) {
    const S = d.S,
      { s, cs, q, bad, u } = d.x,
      ctx = S.ctx,
      hi = ctx.by[s].filter(t => ctx.ord[t] >= Math.min(...cs.map(x => ctx.ord[x]))).reverse(),
      mine = T.toCounts(cs);
    return {
      q: `You want to throw ${chips(cs)}. Can anyone beat part of it?`,
      h: `<table class="plain seenof"><tr><th>${Cap(SUITS[s])}</th>${hi.map(t => `<th>${chip(t)}</th>`).join('')}</tr><tr><td>Already played</td>${hi.map(t => `<td>${S.played[t]}</td>`).join('')}</tr><tr><td>In your hand</td>${hi.map(t => `<td>${S.hands[0][t]}</td>`).join('')}</tr></table>${pickBtns('dsafe', ['It is safe', 'It could fail'], bad.length ? 1 : 0, d.pick, d.done)}`,
      fb: bad.length
        ? `There are four of each card. ${list(
            bad.map(x => {
              const t = x.cards[0],
                b = T.shapes(ctx, u, s, x.k, x.len, x.top)[0];
              return `someone may hold ${chips(b.cards)}, which beats ${x.k > 1 ? `your pair of ${T.RN(T.rankOf(t))}s` : `your ${chip(t)}`}`;
            })
          ).replace(/^./, c => c.toUpperCase())}.`
        : `Nobody can hold a higher ${q.some(x => x.k > 1) ? 'pair or single' : 'card'} in ${SUITS[s]}. Only a trump in the same shape can take it.${mine ? '' : ''}`
    };
  },
  foe(d) {
    const S = d.S,
      [k, v, tr] = d.ev,
      n = S.history.indexOf(tr) + 1;
    return {
      q: `${NAMES[S.declarer]} is the declarer. Who looks most like ${d.foe ? 'an attacker' : 'a friend'}?`,
      h: `<div class="trs">${d.trs.map(t => `<div><h3>Trick ${S.history.indexOf(t) + 1}: ${NAMES[t.plays[t.best].p]} won ${t.pts}</h3>${trow(t)}</div>`).join('')}</div>${pickBtns(
        'dfoe',
        d.o.map(i => NAMES[i]),
        d.o.indexOf(d.who),
        d.pick,
        d.done
      )}`,
      fb:
        k === 'with'
          ? `${NAMES[d.who]} gave ${v} points to ${NAMES[S.declarer]} on trick ${n}. Players feed their own side, so that is a strong hint, though not proof.`
          : `${NAMES[d.who]} took trick ${n} from ${NAMES[S.declarer]}, with ${v} points in it. A friend would usually leave it. It is a strong hint, though not proof.`
    };
  },
  track(d) {
    const S = d.S,
      H = S.history,
      n = H.length;
    if (d.done)
      return {
        q: `${d.right} of 4 right`,
        h: `${d.miss.length ? `<ul class="missl">${d.miss.map(q => `<li>${q.q}<br><b>${q.o[q.a]}</b>. ${q.w}</li>`).join('')}</ul>` : '<p class="c">Nothing missed.</p>'}<p class="c muted">${d.next > d.n ? `Next time you will watch ${d.next} tricks.` : d.next < d.n ? `Next time you will watch ${d.next} tricks, to make it easier.` : 'Say each one to yourself as it happens, such as "Ann, no spades".'}</p>`
      };
    if (d.i < n) {
      const tr = H[d.i];
      return {
        q: `Trick ${d.i + 1} of ${n}`,
        h: `${trow(tr)}<p class="c">${NAMES[tr.plays[tr.best].p]} won it. ${d.i ? '' : `Notice who doesn't follow the suit, and count the Aces${d.kinds.includes('joker') ? ' and jokers' : ''}.`}</p><div class="qo c"><button class="btn go lg" data-act="dnext">${d.i + 1 < n ? 'Next trick' : "I'm ready"}</button></div>`
      };
    }
    return {
      q: `Question ${d.i - n + 1} of 4`,
      h: `<p class="mq c">${d.q.q}</p>${memHTML(d.q, 'dmem')}${d.q.pick === undefined ? '' : `<div class="qo c"><button class="btn go lg" data-act="dnext">${d.i - n < 3 ? 'Next question' : 'See how you did'}</button></div>`}`
    };
  },
  review() {
    const over = quiz.length && quiz.every(x => x.ok !== null);
    return {
      q: quiz.length ? `${pl(quiz.length, 'question')} to review` : 'Nothing to review today',
      h: quiz.length
        ? `<div class="quiz">${quiz.map(quizItem).join('')}</div>${over ? '<p class="c">Anything you missed comes back tomorrow.</p><div class="qo c"><button class="btn go lg" data-act="back">Done</button></div>' : ''}`
        : `<p class="c">Quiz questions you miss in the lessons come back here after a day, then three days, then a week.</p>`
    };
  }
};
const submit = (d, txt) =>
  d.done
    ? ''
    : `<div class="qo c"><button class="btn go" data-act="dsub" ${d.sel.size && !d.want ? '' : 'disabled'}>${txt}</button><span class="muted" role="status">${d.want ? 'Checking<i class="dots"></i>' : d.fb || ''}</span></div>`;
function gradedText(d) {
  const S = d.S,
    mine = d.res.find(r => idOf(S, r) === idOf(S, d.choice)) || d.choice,
    best = d.res[0],
    off = idOf(S, best) !== idOf(S, d.choice);
  const why =
    !off || d.g.g === 'best'
      ? []
      : S.phase === 'call'
        ? Coach.callWhy(S, best, mine, 1)
        : S.phase === 'bury'
          ? Coach.buryWhy(S, best, mine).slice(0, 3)
          : S.phase === 'play'
            ? [Coach.whyNot(S, ME, best, mine)]
            : [Coach.gap(best, mine)];
  return `<h2 class="dres">${d.kind === 'join' ? (d.join ? 'Joining now' : 'Waiting') : nameOf(d.choice)}: <span class="gr ${d.g.g}">${d.g.label}</span></h2>${why.length ? `<div class="sec">${why.map(x => `<p>${x}</p>`).join('')}</div>` : ''}${advicePanel(S, { res: d.res, done: true, n: d.adv.n })}`;
}
function drillPage() {
  if (!drill) {
    const n = due().length;
    return `<div class="page"><div class="lgs">${DGROUPS.map(([g, l]) => `<h2>${g}</h2><div class="tiles d">${l.map(k => `<button class="tile t-${k}" data-act="brief" data-k="${k}">${ico(DR[k][2])}${DR[k][0]}${k === 'review' && n ? `<span class="badge">${n}</span>` : ''}</button>`).join('')}</div>`).join('')}</div></div>`;
  }
  const d = drill,
    k = d.kind,
    ctx = d.ctx || (d.S && d.S.ctx),
    run = streak[k] || 0;
  if (d.wait) return `<div class="page mid-page"><div class="wrap dr"><h2 class="dq">Finding a good position<i class="dots"></i></h2></div></div>`;
  const v = VIEW[k](d),
    fb = !d.done
      ? k === 'legal' && d.fb
        ? d.fb
        : ''
      : d.res
        ? gradedText(d)
        : k === 'track'
          ? ''
          : `<p><b class="gr ${d.ok ? 'best' : 'bad'}">${d.ok ? 'Right.' : 'Not quite.'}</b> ${v.fb || ''}</p>`;
  return `<div class="page mid-page"><div class="wrap dr dr-${k}"><div class="dtop">${ctx ? `<div class="plate">${plate(ctx)}</div>` : '<span></span>'}${run > 1 ? `<span class="run">${ico('star')}${run} in a row</span>` : ''}</div><h2 class="dq">${v.q}</h2>${v.h}<div class="dfb" role="status">${fb}</div>${d.done ? `<div class="qo c"><button class="btn go lg dnext" data-act="drill" data-k="${k}">${k === 'track' ? 'Go again' : 'Next'}</button></div>` : ''}</div></div>`;
}
