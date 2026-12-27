// Plays part of a round and checks that sounds and music start, change and stop when they should.
const { chromium, url } = require('./browser.js'),
  w = +process.argv[2] || 1360,
  h = +process.argv[3] || 860,
  shots = process.env.SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] }),
    p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700 })).newPage(),
    err = [],
    say = (n, x) => console.log(x ? 'ok  ' : 'BAD ', n);
  p.on('pageerror', e => err.push(e.message));
  p.on('console', m => /error|warning/.test(m.type()) && !/GPU stall/.test(m.text()) && err.push(m.text()));
  await p.goto(url);
  const st = () => p.evaluate(() => Sound.state),
    wait = ms => p.waitForTimeout(ms);
  await p.evaluate(() => {
    window.heard = {};
    const o = Sound.play;
    Sound.play = (k, x) => {
      heard[k] = (heard[k] || 0) + 1;
      o(k, x);
    };
  });
  say('silent before the first tap', !(await st()).ctx);
  await p.click('[data-k=settings]');
  await wait(900);
  let s = await st();
  say('music starts on the first tap', s.ctx === 'running' && s.live === 'tea' && s.pos > 0);
  await p.click('[data-act=stab][data-k=audio]');
  await wait(200);
  if (shots) await p.screenshot({ path: `${shots}/audio_${w}.png` });
  await p.click('[data-act=opt][data-k=music][data-j="1"]');
  await wait(900);
  s = await st();
  say('next track', s.live === 'lounge' && s.pos > 0);
  await p.click('[data-act=opt][data-k=music][data-j="-1"]');
  await p.click('[data-act=opt][data-k=music][data-j="-1"]');
  await wait(900);
  s = await st();
  const at = s.pos;
  await wait(1500);
  say('music off', s.live === 'no' && (await st()).pos === at);
  await p.keyboard.press('m');
  s = await st();
  say('M mutes', s.fx === 0);
  await p.keyboard.press('m');
  s = await st();
  say('M brings it back', s.fx > 0);
  await p.click('[data-act=opt][data-k=music][data-j="1"]');
  await p.reload();
  say('choice is kept', (await p.evaluate(() => Sound.state.track)) === 'tea');
  await p.evaluate(() => {
    window.heard = {};
    const o = Sound.play;
    Sound.play = (k, x) => {
      heard[k] = (heard[k] || 0) + 1;
      o(k, x);
    };
  });
  await p.click('[data-r=declarer]');
  await p.click('[data-act=start]');
  await p.waitForFunction(() => __tc.G.stage === 'kitty', null, { timeout: 40000 });
  await wait(1800);
  await p.click('[data-act=stage]');
  await p.waitForFunction(() => __tc.G.S.phase === 'bury' && __tc.G.adv && __tc.G.adv.done, null, { timeout: 20000 });
  await wait(1200);
  await p.click('.handbox .card >> nth=3', { force: true }).catch(() => {});
  await p.keyboard.press('h');
  await wait(200);
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => __tc.G.S.phase === 'call' && __tc.G.adv && __tc.G.adv.done, null, { timeout: 20000 });
  await p.click('[data-act=docall]');
  for (let i = 0; i < 60 && (await p.evaluate(() => __tc.G.S.trickNo)) < 3; i++) {
    await wait(400);
    await p.evaluate(() => {
      const G = __tc.G;
      G.stage && document.querySelector('[data-act=stage]') && document.querySelector('[data-act=stage]').click();
    });
    const mine = await p.evaluate(() => {
      const G = __tc.G;
      return G.S.turn === 0 && !G.show && G.adv && G.adv.done;
    });
    if (mine) {
      await p.keyboard.press('h');
      await p.keyboard.press('Enter');
    } else if (await p.evaluate(() => !!__tc.G.show)) {
      await wait(500);
      await p.keyboard.press(' ');
    }
  }
  await p.click('[data-act=menu]');
  await wait(200);
  await p.click('[data-act=audio]');
  await wait(300);
  if (shots) await p.screenshot({ path: `${shots}/box_${w}.png` });
  await p.click('[data-act=opt][data-k=music][data-j="1"]');
  await wait(700);
  say('track changes from inside a round', (await st()).live === 'lounge' && (await p.evaluate(() => !!document.querySelector('.m-audio'))));
  const H = await p.evaluate(() => heard);
  for (const k of ['shuffle', 'deal', 'flip', 'take', 'turn', 'bury', 'card', 'sweep', 'hint', 'open', 'tick']) say(k + ' ' + (H[k] || 0), H[k]);
  console.log(JSON.stringify(H));
  console.log(err.length ? err : 'no errors');
  await b.close();
})();
