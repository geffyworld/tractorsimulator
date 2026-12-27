// Tracking: memory questions have one right answer, points add up, and a round is only called settled when it is.
const T = (globalThis.T = require('../src/engine.js')),
  AI = (globalThis.AI = require('../src/ai.js')),
  C = require('../src/coach.js');
globalThis.Coach = C.Coach;
globalThis.NAMES = C.NAMES;
const Track = require('../src/track.js');
const N = +process.argv[2] || 60;
let bad = 0,
  asked = 0,
  settled = 0;
const fail = x => {
  if (bad++ < 5) console.log('FAIL', x);
};
for (let g = 0; g < N; g++) {
  const S = T.newRound({ seed: g + 900, declarer: g % 6 }),
    r = T.rng(g);
  while (S.phase === 'deal') {
    const e = T.dealOne(S),
      b = AI.chooseBid(S, e.p);
    if (b) T.doBid(S, b);
  }
  T.closeBids(S);
  T.bury(S, AI.buryOptions(S, S.declarer, 1)[0].cards);
  T.call(S, AI.callOptions(S, 1)[0].calls);
  let said = null;
  while (S.phase === 'play') {
    if (!S.trick.plays.length && S.trickNo) {
      const p = Track.points(S),
        hands = S.hands.slice(1).reduce((a, h) => a + T.points(T.toList(h)), 0) + (S.declarer ? T.points(S.kitty) : 0);
      if (p.out !== hands) fail(`points out ${p.out}, really ${hands}`);
      if (p.att + p.def + p.left !== 400) fail('points do not add up');
      said = said || Track.settled(S);
      for (let k = 0; k < 3; k++) {
        const q = Track.question(S, Object.keys(Track.KINDS));
        if (!q) continue;
        asked++;
        if (q.a < 0 || q.a >= q.o.length || /undefined|NaN/.test(q.q + q.w + q.o)) fail(q.q);
        if (q.kind === 'out' && q.o[q.a] !== 'None of them') {
          const i = C.NAMES.indexOf(q.o[q.a]),
            s = +q.id.slice(3);
          if (!S.voids[i][s]) fail('wrong answer about ' + q.o[q.a]);
          q.o.slice(0, -1).forEach((n, j) => {
            if (j !== q.a && S.voids[C.NAMES.indexOf(n)][s]) fail('two right answers');
          });
        }
      }
    }
    T.play(S, AI.choose(S, S.turn, r, 2));
  }
  if (said) {
    settled++;
    if (said !== S.result.win) fail(`called for ${said}, won by ${S.result.win}`);
  }
}
console.log(`${asked} questions, ${settled} of ${N} rounds settled early, ${bad} wrong`);
process.exit(bad ? 1 : 0);
