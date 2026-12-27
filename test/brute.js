// the follow rule: best achievable match, checked against every possible reply
global.T = require('../src/engine.js');
const r = T.rng(9);
let chk = 0;
for (let it = 0; it < 4000; it++) {
  const ctx = T.makeCtx(2 + ((r() * 13) | 0), ((r() * 5) | 0) - 1, it % 4 > 0);
  const s = (r() * 5) | 0;
  const types = T.shuffle(ctx.by[s].slice(), r);
  const small = ctx.by[s].slice((r() * 4) | 0).slice(0, 5);
  const pool = [];
  for (const t of small) for (let i = 0; i < 4; i++) pool.push(t);
  T.shuffle(pool, r);
  const N = 6 + ((r() * 4) | 0);
  const hand = pool.slice(0, N),
    left = pool.slice(N);
  const n = 2 + ((r() * 4) | 0);
  const lead = left.slice(0, n);
  if (lead.length < n) continue;
  const comps = T.decomp(ctx, lead);
  if (
    comps
      .flatMap(q => q.cards)
      .sort()
      .join() !== lead.slice().sort().join()
  )
    throw 'decomp';
  const h = T.toCounts(hand),
    target = T.matchVec(ctx, h, s, comps);
  let best = null;
  (function rec(i, sel) {
    if (sel.length === n) {
      const v = T.matchVec(ctx, T.toCounts(sel), s, comps);
      if (!best || T.vecCmp(v, best) > 0) best = v;
      return;
    }
    if (i >= hand.length) return;
    rec(i + 1, sel.concat(hand[i]));
    rec(i + 1, sel);
  })(0, []);
  if (T.vecCmp(best, target) !== 0) {
    console.log('MISMATCH', hand.map(T.name).join(' '), 'lead', lead.map(T.name).join(' '), best, target);
    process.exitCode = 1;
    break;
  }
  chk++;
}
console.log('checked', chk);
// spot rules
const c = T.makeCtx(2, 1),
  t = T.type;
const chkq = (a, b, m) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.log('FAIL', m, a, b);
    process.exitCode = 1;
  } else console.log('ok', m);
};
const sh = x =>
  T.decomp(c, x)
    .map(q => q.k + 'x' + q.len)
    .join('+');
chkq(sh([t(0, 7), t(0, 7), t(0, 8), t(0, 8)]), '2x2', '7788 tractor');
chkq(sh([t(1, 14), t(1, 14), t(0, 2), t(0, 2)]), '2x2', 'A trump + off level');
chkq(sh([t(0, 2), t(0, 2), t(3, 2), t(3, 2)]), '2x1+2x1', 'two off-suit level pairs are not a tractor');
chkq(sh([t(1, 2), t(1, 2), 52, 52]), '2x2', 'level+small joker');
const c7 = T.makeCtx(7, 1);
chkq(T.decomp(c7, [t(0, 6), t(0, 6), t(0, 8), t(0, 8)]).length, 1, '6-8 adjacent when 7 is the level');
for (const [a, w, u] of [
  [0, 'def', 3],
  [5, 'def', 2],
  [75, 'def', 2],
  [80, 'def', 1],
  [155, 'def', 1],
  [160, 'att', 0],
  [235, 'att', 0],
  [240, 'att', 1],
  [320, 'att', 2]
]) {
  const r = T.score(a, T.RULES);
  chkq([r.win, r.up], [w, u], 'score ' + a);
}

// a long tractor must be answered with a shorter one, unless the house rule is off
{
  const P = l => l.flatMap(r => [t(0, r), t(0, r)]),
    lead = { n: 6, suit: 0, comps: T.decomp(c, P([6, 7, 8])) },
    hand = T.toCounts([...P([9, 10, 12, 14]), t(0, 3)]);
  chkq(T.checkFollow(c, hand, lead, P([9, 12, 14])).ok, false, 'three loose pairs do not answer when you hold a shorter tractor');
  chkq(T.checkFollow(c, hand, lead, P([9, 10, 14])).ok, true, 'shorter tractor and a pair');
  chkq(T.checkFollow(T.makeCtx(2, 1, false), hand, lead, P([9, 12, 14])).ok, true, 'any pairs, with the rule off');
}
chkq(T.leadName(T.decomp(c, [t(0, 14), t(0, 14), t(0, 13)])), 'a throw of a pair and a single', 'throw wording');
// failed throws: the weak part is led and the penalty moves points between the sides
for (const [k, want] of [
  ['none', 0],
  ['flat', 10],
  ['card', 20]
]) {
  const S = T.newRound({ seed: 1, declarer: 0, rules: { throwPen: k } });
  while (S.phase === 'deal') T.dealOne(S);
  T.closeBids(S);
  S.hands[0].fill(0);
  S.hands[1].fill(0);
  S.ctx = T.makeCtx(2, 1);
  S.hands[0][t(0, 13)] = 2;
  S.hands[0][t(0, 9)] = 1;
  S.hands[1][t(0, 14)] = 1;
  S.handN[0] = 3;
  S.phase = 'play';
  S.turn = 0;
  S.trick = T.newTrick(0);
  S.calls = [];
  S.pts = [0, 30, 0, 0, 0, 0];
  const x = T.lead(S, [t(0, 9), t(0, 13), t(0, 13)]);
  chkq([x.failed, x.cards.length, S.pen[0], T.totals(S).att], [true, 1, want, 30 + want], 'throw penalty ' + k);
}
// a card nobody holds can't be played
{
  const S = T.newRound({ seed: 1, declarer: 0 });
  while (S.phase === 'deal') T.dealOne(S);
  T.closeBids(S);
  S.phase = 'play';
  S.turn = 0;
  S.trick = T.newTrick(0);
  const n = [...S.hands[0]].findIndex(x => !x),
    b = S.hands[0].slice();
  let e = 0;
  try {
    T.play(S, [n]);
  } catch (x) {
    e = 1;
  }
  chkq([e, b.join() === S.hands[0].join()], [1, true], 'unheld card refused');
}
