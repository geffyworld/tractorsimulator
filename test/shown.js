// does the feedback ever call a different move "the coach's pick"? plays every other option quickly and slowly. usage: shown.js <wait ms>
const { chromium, url } = require('./browser.js');
const W = +process.argv[2] || 0;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = { moves: 0, contradictions: 0, better: 0, close: 0, other: 0, changedPick: 0 };
  const ex = [],
    errs = [];
  await Promise.all(
    [1, 2, 3].map(async k => {
      const p = await (await b.newContext({ viewport: { width: 1360, height: 860 } })).newPage();
      p.on('pageerror', e => errs.push(e.stack.slice(0, 400)));
      await p.addInitScript(() => {
        localStorage['tc.settings'] = JSON.stringify({ speed: 'fast' });
        setInterval(() => {
          const b = document.querySelector('[data-act=skipdeal],.btn[data-act=stage]');
          b && b.click();
        }, 90);
      });
      await p.goto(url);
      await p.click(`[data-r=${['declarer', 'friend', 'attacker'][k - 1]}]`);
      await p.click('[data-act=start]');
      const t0 = Date.now();
      while (Date.now() - t0 < 70000) {
        const s = await p.evaluate(() => {
          const G = __tc.G,
            S = G.S;
          return {
            d: S.phase === 'done' && !G.show,
            show: !!G.show,
            ok: S.turn === 0 && !G.show && !G.stage && !!(G.adv && G.adv.res),
            ph: S.phase,
            n: G.adv && G.adv.cands.length
          };
        });
        if (s.d) break;
        if (s.show) {
          await p.keyboard.press(' ');
          await p.waitForTimeout(60);
          continue;
        }
        if (!s.ok) {
          await p.waitForTimeout(50);
          continue;
        }
        if (s.ph === 'call') {
          await p.waitForTimeout(400);
          await p.click('[data-act=docall]').catch(() => {});
          continue;
        }
        if (s.n < 2 || s.ph === 'bury') {
          await p.keyboard.press('h');
          await p.keyboard.press('Enter');
          continue;
        }
        const first = await p.evaluate(() => __tc.G.adv.res[0].cards.join());
        await p.waitForTimeout(W);
        const shown = await p.evaluate(off => {
          const G = __tc.G;
          if (!G.adv || !G.adv.res) return null;
          const r = G.adv.res,
            s = r[0].cards.join();
          let x = r[1].cards;
          if (off) {
            const S = G.S,
              l = S.trick.plays.length ? S.trick : null,
              ids = G.adv.cands.map(c => c.cards.join()),
              o = [];
            for (let t = 0; t < 54; t++) if (S.hands[0][t] && !ids.includes('' + t) && (!l || T.checkFollow(S.ctx, S.hands[0], l, [t]).ok)) o.push(t);
            if (o.length && (!l || l.n === 1)) x = [o.sort((a, b) => S.ctx.ord[b] - S.ctx.ord[a])[(Math.random() * Math.min(3, o.length)) | 0]];
          }
          G.sel.clear();
          const n = {};
          for (const t of x) {
            n[t] = n[t] || 0;
            G.sel.add(t + ':' + n[t]++);
          }
          return s;
        }, process.argv[3] === 'off');
        if (shown === null) continue;
        if (first !== shown) c.changedPick++;
        const n0 = await p.evaluate(() => __tc.G.dec.length);
        await p.keyboard.press('Enter');
        await p.waitForFunction(n => __tc.G.dec.length > n && __tc.G.dec[n].grade, n0, { timeout: 9000 }).catch(() => {});
        await p.waitForTimeout(80);
        const t = await p.evaluate(n => {
          const d = __tc.G.dec[n];
          return d && d.grade ? (__tc.feedback ? __tc.feedback(d) : null) : null;
        }, n0);
        if (!t) continue;
        const x = t.replace(/<[^>]+>/g, '');
        c.moves++;
        if (/coach's pick too/.test(x)) {
          c.contradictions++;
        } else if (/turned out better/.test(x)) {
          c.better++;
          ex.push(x);
        } else if (/too close/.test(x)) {
          c.close++;
          if (c.close < 3) ex.push(x);
        } else {
          c.other++;
          if (/first/.test(x)) ex.push(x);
        }
      }
      await p.close();
    })
  );
  console.log(W, JSON.stringify(c), errs[0] || 'no errors');
  ex.slice(0, 7).forEach(x => console.log('  -', x));
  await b.close();
})();
