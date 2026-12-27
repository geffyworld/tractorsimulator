// Changes shortcuts in Settings > Controls and checks that the new keys work in a round.
const { chromium, url } = require('./browser.js'),
  shots = process.env.SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }),
    p = await (await b.newContext({ viewport: { width: 1360, height: 860 } })).newPage(),
    err = [],
    say = (n, x) => console.log(x ? 'ok  ' : 'BAD ', n),
    key = k => p.locator(`.kbd[data-k=${k}]`).innerText();
  p.on('pageerror', e => err.push(e.message));
  const open = async () => {
      await p.click('[data-k=settings]');
      await p.click('[data-act=stab][data-k=keys]');
    },
    set = async (a, k) => {
      await p.click(`.kbd[data-k=${a}]`);
      await p.keyboard.press(k);
    };
  await p.goto(url);
  say('Drills after Guide', (await p.locator('.menu .btn').allInnerTexts()).join() === 'Lessons,Guide,Drills,Progress,Settings');
  await open();
  if (shots) await p.screenshot({ path: shots + '/keys1.png' });
  await set('play', 'p');
  say('Play is P', (await key('play')) === 'P');
  await set('hint', 'g');
  await set('menu', 'o');
  say('Options is O', (await key('menu')) === 'O');
  await set('undo', 'g');
  say('a taken key swaps', (await key('undo')) === 'G' && (await key('hint')) === 'U');
  await p.click('.kbd[data-k=next]');
  if (shots) await p.screenshot({ path: shots + '/keys2.png' });
  await p.keyboard.press('Escape');
  say('Esc keeps the old key', (await key('next')) === 'Space');
  await set('next', 'n');
  await p.click('.kbd[data-k=mute]');
  await p.keyboard.press('Tab');
  say('Tab is refused', (await key('mute')) === 'Press a key');
  await p.click('[data-act=stab][data-k=audio]');
  await p.keyboard.press('m');
  say('leaving stops waiting', (await p.evaluate(() => Sound.state.fx)) === 0);
  await p.keyboard.press('m');
  await p.reload();
  await p.click('[data-r=declarer]');
  await p.click('[data-act=start]');
  await p.waitForFunction(() => __tc.G.stage === 'kitty', null, { timeout: 40000 });
  await p.keyboard.press('n');
  await p.waitForFunction(() => __tc.G.S.phase === 'bury' && __tc.G.adv && __tc.G.adv.done, null, { timeout: 20000 });
  await p.keyboard.press('h');
  say('old key does nothing', (await p.evaluate(() => __tc.G.sel.size)) === 0);
  await p.keyboard.press('u');
  say('new hint key', (await p.evaluate(() => __tc.G.sel.size)) === 6);
  await p.keyboard.press('Enter');
  say('old play key does nothing', (await p.evaluate(() => __tc.G.S.phase)) === 'bury');
  await p.keyboard.press('o');
  say('new Options key opens', (await p.locator('.m-menu').count()) === 1);
  await p.keyboard.press('o');
  say('and closes', (await p.locator('.m-menu').count()) === 0);
  await p.keyboard.press('Escape');
  say('Esc still opens', (await p.locator('.m-menu').count()) === 1);
  await p.keyboard.press('Escape');
  await p.keyboard.press('p');
  say('new play key', (await p.evaluate(() => __tc.G.S.phase)) === 'call');
  await p.keyboard.press('g');
  say('new take back key', (await p.evaluate(() => __tc.G.S.phase)) === 'bury');
  await p.keyboard.press('Escape');
  await p.click('.m-menu [data-k=settings]');
  await p.click('[data-act=stab][data-k=keys]');
  await p.click('[data-act=resetkeys]');
  say('reset', (await key('play')) === 'Enter' && (await key('hint')) === 'H' && (await key('menu')) === 'Esc');
  console.log(err.length ? err : 'no errors');
  await b.close();
})().catch(e => {
  console.log('FAIL', e.message);
  process.exit(1);
});
