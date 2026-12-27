// The coach's sentences must be true of the cards they describe. Usage: node test/coach.js [rounds]
global.T = require('../src/engine.js');
global.AI = require('../src/ai.js');
const { Coach } = require('../src/coach.js');
const N = +process.argv[2] || 24;
let fails = 0,
  checked = 0;
const fail = (m, x) => {
  fails++;
  if (fails < 12) console.log('FAIL', m, x);
};
const plain = h => h.replace(/<i class="ic su(\d)"[^>]*><\/i>/g, (_, s) => 'SHDC'[s]).replace(/<[^>]+>/g, '');
const clean = (s, what) => {
  if (/undefined|NaN|null|\[object/.test(s)) fail('broken text in ' + what, plain(s));
};

for (let g = 0; g < N; g++) {
  const S = T.newRound({ seed: g * 31 + 5, declarer: g % 3 ? -1 : 0 });
  while (S.phase === 'deal') {
    const e = T.dealOne(S),
      b = AI.chooseBid(S, e.p);
    if (b) T.doBid(S, b);
    clean(Coach.bidAdvice(S, 0).html, 'bid advice');
  }
  const bids = AI.bidCands(S, 0);
  if (bids.length > 1) {
    const e = AI.makeEval(S, 0, bids, g);
    for (let i = 0; i < 4; i++) e.step();
    clean(Coach.explainBid(S, e.read()).join(' '), 'bid');
  }
  T.closeBids(S);
  const bury = AI.buryOptions(S, S.declarer, 5);
  clean(
    Coach.explainBury(S, S.declarer, bury[0]).join(' ') +
      bury
        .slice(1)
        .map(o => Coach.buryWhy(S, bury[0], o).join(' '))
        .join(' '),
    'bury'
  );
  T.bury(S, bury[0].cards);
  const calls = AI.callOptions(S, 6);
  clean(
    Coach.explainCall(S, calls[0]).join(' ') +
      calls
        .slice(1)
        .map(o => Coach.callWhy(S, calls[0], o, 1).join(' '))
        .join(' '),
    'call'
  );
  T.call(S, calls[0].calls);
  const r = T.rng(g);
  while (S.phase === 'play') {
    const p = S.turn,
      notes = S.trick.plays.length === 5;
    if (p === 0) {
      const c = AI.wide(S, 0, 9);
      if (c.length > 1) {
        const e = AI.makeEval(S, 0, c, g);
        for (let i = 0; i < 8; i++) e.step();
        const res = Coach.prefer(e.read()),
          x = Coach.explain(S, 0, res),
          text = plain(x.reasons.join(' ')),
          { U } = AI.prep(S, 0),
          h = S.hands[0];
        checked++;
        clean(x.title + x.reasons.join(' ') + x.key, 'explain');
        for (const o of res.slice(1)) clean(Coach.whyNot(S, 0, res[0], o), 'whyNot');
        const boss = [0, 1, 2, 3, 4].some(s => {
          const l = S.ctx.by[s].filter(t => h[t]);
          const t = l[l.length - 1];
          return l.length && !AI.canBeat(S.ctx, U.u, s, { k: 1, len: 1, top: S.ctx.ord[t] }) && !S.calls.some(k => k.by < 0 && k.t === t);
        });
        if (/nothing certain to win/.test(text) && boss) fail('said nothing certain with a sure winner in hand', T.fmt ? T.fmt(h) : text);
        if (/nothing you need later|least useful/.test(text) && res[0].cards.some(t => S.ctx.es[t] === T.TRUMP || S.ctx.ord[t] >= 10))
          fail('called a strong card useless', x.title && plain(x.title));
        if (/you may trump/.test(text) && T.suitCount(S.ctx, h, S.trick.suit)) fail('trump claim', text);
      }
    }
    const ev = T.play(S, AI.choose(S, p, r, 2));
    if (notes && ev.winner !== undefined)
      for (const t of Coach.takeaways(S, S.history[S.history.length - 1], ev.notes, 0)) {
        clean(t, 'takeaway');
        const m = /^(.+?) ha(?:s|ve) no \w+ left and can trump/.exec(plain(t));
        if (m)
          for (const n of m[1].split(/, | and /))
            if (S.voids[['You', 'Ann', 'Ben', 'Cai', 'Dee', 'Eli'].indexOf(n)][T.TRUMP]) fail('said a player with no trumps can trump', plain(t));
      }
  }
}
console.log(`${checked} pieces of advice checked, ${fails} wrong`);
process.exit(fails ? 1 : 0);
