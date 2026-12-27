// screenshots of every background, card face and card back
const { chromium, url } = require('./browser.js');
const U = url;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const open = async st => {
    const p = await (await b.newContext({ viewport: { width: 1360, height: 860 } })).newPage();
    p.on('pageerror', e => console.log('ERR', e.message));
    p.on('console', m => /error/i.test(m.type()) && console.log('LOG', m.text()));
    await p.addInitScript(s => {
      localStorage['tc.settings'] = JSON.stringify(s);
    }, st);
    await p.goto(U);
    return p;
  };
  const play = async p => {
    await p.click('[data-r=friend]');
    await p.click('[data-act=start]');
    await p.waitForFunction(
      () => {
        const G = __tc.G;
        return G.S.phase === 'play' && G.S.turn === 0 && !G.show && G.adv && G.adv.res;
      },
      null,
      { timeout: 20000 }
    );
    await p.waitForTimeout(1300);
  };
  const jobs = [
    async () => {
      const p = await open({ bg: 'green', back: 'tractor' });
      await p.waitForTimeout(420);
      await p.screenshot({ path: '/tmp/L_flip.png' });
      await p.waitForTimeout(900);
      await p.screenshot({ path: '/tmp/L_home.png' });
      await p.click('[data-k=settings]');
      for (const k of ['bg', 'cards']) {
        await p.click(`.segs [data-k=${k}]`);
        await p.waitForTimeout(k === 'bg' ? 2500 : 500);
        await p.evaluate(() => {
          document.querySelector('.page').style.overflow = 'visible';
          const h = document.querySelector('.wrap').getBoundingClientRect().bottom + 40;
          document.body.style.overflow = 'visible';
          document.body.style.height = document.documentElement.style.height = h + 'px';
        });
        await p.screenshot({ path: `/tmp/L_${k}.png`, fullPage: true });
      }
    },
    async () => {
      const p = await open({ bg: 'dusk', back: 'jade', speed: 'normal' });
      await p.click('[data-r=full]');
      await p.click('[data-act=start]');
      await p.waitForTimeout(2600);
      await p.screenshot({ path: '/tmp/L_deal.png' });
    },
    ...['classic', 'duo', 'large', 'porcelain', 'antique', 'midnight', 'neon', 'block'].map((f, i) => async () => {
      const k = ['aurora', 'rain', 'embers', 'marble', 'waves', 'deco', 'bamboo', 'city'][i];
      const p = await open({ bg: k, face: f, back: ['ruby', 'sapphire', 'jade', 'tractor', 'gold', 'night', 'plum', 'orange'][i], speed: 'fast' });
      await play(p);
      await p.screenshot({ path: `/tmp/L_f_${f}.png` });
      await p.close();
    })
  ];
  await Promise.all(
    [0, 1, 2].map(async () => {
      while (jobs.length) await jobs.shift()();
    })
  );
  await b.close();
})().catch(e => {
  console.log('FAIL', e.message);
  process.exit(1);
});
