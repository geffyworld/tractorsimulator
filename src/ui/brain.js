/* ---------- background thinking ---------- */
/* Several workers imagine different deals for the same decision, and their results are pooled. One more plays the strongest opponents. */
const Brain = (() => {
  const src =
    document.getElementById('core').textContent +
    `
  const off=new Set();onmessage=e=>{const d=e.data;if(d.kind==='stop'){off.add(d.id);return}
  if(d.kind==='think'){postMessage({id:d.id,cards:AI.think(d.S,d.p,d.worlds,d.seed,6,d.ms)});return}
  const ev=AI.makeEval(d.S,d.p,d.cands,d.seed),t0=Date.now();let n=0,last=t0;
  const run=()=>{if(off.delete(d.id))return;const t=Date.now();while(Date.now()-t<50&&n<d.max){ev.step();n++}const now=Date.now(),fin=n>=d.max||now-t0>d.ms&&n>=d.min||n>=d.min&&ev.left()<2;
  if(fin||now-last>220&&n>=6){last=now;postMessage({id:d.id,done:fin,n,stats:ev.stats()})}if(!fin)setTimeout(run,0)};run()};`;
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })),
    size = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)),
    jobs = new Map();
  let id = 0,
    solo = null;
  const pool = Array.from({ length: size }, () => null);
  function mk(k) {
    // a worker that breaks is replaced, and whoever was waiting on it gets the best answer available
    const w = new Worker(url);
    w.onmessage = e => {
      const j = jobs.get(e.data.id);
      if (j) j.got(k, e.data);
    };
    w.onerror = e => {
      e.preventDefault();
      w.terminate();
      if (k < 0) solo = mk(k);
      else pool[k] = mk(k);
      for (const j of [...jobs.values()]) if (j.solo === k < 0) j.lost(k);
    };
    return w;
  }
  for (let k = 0; k < size; k++) pool[k] = mk(k);
  solo = mk(-1);
  const slim = S => Object.assign({}, S, { history: [], deck: null, bids: [], auto: null, start0: null });
  return {
    /* f gets { n, done, res } a few times, then once with done */
    evaluate(S, p, cands, f, { ms = 2000, min = 60, max = 420 } = {}) {
      const i = ++id,
        parts = Array(size).fill(null),
        over = Array(size).fill(false),
        each = x => Math.ceil(x / size);
      const tell = () => {
        const l = parts.filter(Boolean),
          done = over.every(Boolean);
        if (done) jobs.delete(i);
        if (l.length) f({ n: l.reduce((a, st) => a + Math.max(...st.map(x => x.n)), 0), done, res: AI.readStats(cands, l) });
        else if (done) f({ n: 0, done, res: cands.map((c, k) => ({ ...c, loss: k ? 6 : 0, se: 9, win: null, n: 0, att: 0, lv: 0 })) });
      };
      jobs.set(i, {
        solo: false,
        got: (k, d) => {
          parts[k] = d.stats;
          over[k] = over[k] || d.done;
          tell();
        },
        lost: k => {
          if (!over[k]) {
            over[k] = true;
            tell();
          }
        }
      });
      pool.forEach((w, k) =>
        w.postMessage({ kind: 'eval', id: i, S: slim(S), p, cands, seed: S.seed + S.trickNo * 7 + k * 7919, ms, min: each(min), max: each(max) })
      );
      return {
        stop() {
          if (jobs.delete(i)) pool.forEach(w => w.postMessage({ kind: 'stop', id: i }));
        }
      };
    },
    think(S, f) {
      const i = ++id,
        plain = () => {
          if (jobs.delete(i)) {
            clearTimeout(t);
            f(AI.choose(S, S.turn, Math.random, 2));
          }
        },
        t = setTimeout(plain, 5000);
      jobs.set(i, {
        solo: true,
        got: (k, d) => {
          jobs.delete(i);
          clearTimeout(t);
          f(d.cards);
        },
        lost: plain
      });
      solo.postMessage({ kind: 'think', id: i, S: slim(S), p: S.turn, worlds: 60, ms: 420, seed: S.seed + S.trickNo * 31 + S.turn });
    }
  };
})();
