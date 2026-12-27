// what makes a friend call good? plays out every pair of calls on many deals. usage: calls.js <from> <to> <worlds>
const { AI } = require('./sim.js'),
  [a, b, W] = process.argv.slice(2).map(Number),
  { suitCount } = T;
for (let g = a; g < b; g++) {
  let S;
  for (let k = 0; ; k++) {
    S = T.newRound({ seed: g * 977 + k * 13 + 5, declarer: 0 });
    while (S.phase === 'deal') T.dealOne(S);
    const o = T.bidOptions(S, 0)
      .filter(x => x.t < 52)
      .map(x => ({ x, r: AI.bidRead(S, 0, x.trump).score }))
      .sort((p, q) => q.r - p.r);
    if (o.length && o[0].r >= 1.12) {
      T.doBid(S, o[0].x);
      T.closeBids(S);
      break;
    }
  }
  T.bury(S, AI.buryOptions(S, 0, 1)[0].cards);
  const l = AI.callList(S),
    h = S.hands[0];
  // each single card is paired with random others, all on the same deals
  const c = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) c.push({ calls: [l[i], l[j]], v: 0 });
  const e = AI.makeEval(S, 0, c, g);
  for (let i = 0; i < W; i++) e.step();
  for (const r of e.read())
    console.log(
      JSON.stringify({
        g,
        u: r.u,
        win: r.win,
        at: r.found,
        two: r.two,
        c: r.calls.map(x => [x.i, x.m, x.out, x.lows, x.len, h[AI.callTop(S, x.s)]]),
        same: +(r.calls[0].s === r.calls[1].s)
      })
    );
}
