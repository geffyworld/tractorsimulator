global.T = require('../src/engine.js');
const AI = require('../src/ai.js');
function setup(seed, forceDecl = -1) {
  const S = T.newRound({ seed, declarer: forceDecl });
  while (S.phase === 'deal') {
    const e = T.dealOne(S);
    const b = AI.chooseBid(S, e.p);
    if (b) T.doBid(S, b);
  }
  let ch = true;
  while (ch) {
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
  T.bury(S, AI.buryOptions(S, S.declarer)[0].cards);
  T.call(S, AI.callOptions(S)[0].calls);
  return S;
}
module.exports = { setup, AI };
if (require.main === module) {
  const N = +process.argv[2] || 300;
  let def = 0,
    att = 0,
    up = {},
    plays = 0,
    fr = 0,
    tricks = 0,
    nobid = 0,
    buckets = {};
  const t0 = Date.now();
  for (let g = 0; g < N; g++) {
    const S = setup(g + 1);
    if (!S.bid) nobid++;
    const r = T.rng(g);
    let tot0 = 0;
    while (S.phase === 'play') {
      const p = S.turn;
      const lead = S.trick.plays.length ? S.trick : null;
      let cs = AI.choose(S, p, r, 2);
      if (lead) {
        const c = T.checkFollow(S.ctx, S.hands[p], lead, cs);
        if (!c.ok) {
          console.log('ILLEGAL', g, c.why, cs.map(T.name), T.toList(S.hands[p]).map(T.name).join(' '), lead.comps);
          process.exit(1);
        }
        for (const o of AI.options(S, p)) {
          const c = T.checkFollow(S.ctx, S.hands[p], lead, o.cards);
          if (!c.ok) {
            console.log('ILLEGAL OPT', g, o.tag, c.why, o.cards.map(T.name), T.toList(S.hands[p]).map(T.name).join(' '), JSON.stringify(lead.comps));
            process.exit(1);
          }
        }
      } else {
        const rt = T.resolveThrow(S, p, cs);
        if (rt.failed) {
          console.log('BAD THROW');
          process.exit(1);
        }
      }
      T.play(S, cs);
      plays++;
    }
    const sum = S.pts.reduce((a, b) => a + b, 0) + S.result.kittyPts;
    if (sum !== 400) {
      console.log('POINTS', sum);
      process.exit(1);
    }
    if (S.handN.some(x => x)) throw 1;
    att += S.result.att;
    def += S.result.win === 'def';
    fr += S.friend.filter(x => x).length;
    tricks += S.trickNo;
    const b = S.result.win + S.result.up;
    buckets[b] = (buckets[b] || 0) + 1;
  }
  console.log({ N, defWin: def / N, att: att / N, friends: fr / N, tricks: tricks / N, nobid, plays, ms: (Date.now() - t0) / N, buckets });
}
