// one seat plays by: rule of thumb / coach (simulation) / random legal, on identical deals
const { setup, AI } = require('./sim.js');
const [a, b, W] = process.argv.slice(2).map(Number);
const acc = { h: [0, 0], mc: [0, 0], rand: [0, 0] };
let n = 0,
  diffs = [],
  bySide = { def: [0, 0, 0], att: [0, 0, 0] };
for (let g = a; g < b; g++) {
  const base = setup(g + 5000);
  const p = g % 6;
  n++;
  const u = {};
  for (const m of ['h', 'mc', 'rand']) {
    const S = T.clone(base),
      r = T.rng(g);
    while (S.phase === 'play') {
      const q = S.turn;
      let cs;
      if (q !== p || m === 'h') cs = AI.choose(S, q, r, q === p ? 0 : 2);
      else if (m === 'mc') cs = AI.think(S, q, W, g * 100 + S.trickNo, 6);
      else {
        const o = AI.options(S, q);
        cs = o[(r() * o.length) | 0].cards;
      }
      T.play(S, cs);
    }
    u[m] = AI.utility(S, p);
    acc[m][0] += u[m];
    const win = (S.result.win === 'def') === S.friend[p];
    acc[m][1] += win;
  }
  diffs.push(u.mc - u.h);
}
const m = diffs.reduce((x, y) => x + y, 0) / n,
  sd = Math.sqrt(diffs.reduce((x, y) => x + (y - m) ** 2, 0) / n / n);
console.log(JSON.stringify({ n, h: acc.h.map(x => x / n), mc: acc.mc.map(x => x / n), rand: acc.rand.map(x => x / n), gain: m, se: sd }));
