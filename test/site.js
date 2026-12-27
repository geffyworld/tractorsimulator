// Drives the real page through whole rounds, saving, drills and awkward situations. Exits with an error if anything is wrong.
// usage: node test/site.js [part of a scenario's name]. Build first. Set U to test another address, SHOTS to a folder for pictures.
const { spawn } = require('child_process'),
  path = require('path'),
  { chromium } = require('./browser.js');
const PORT = 8000 + (process.pid % 900),
  own = !process.env.U,
  url = process.env.U || `http://localhost:${PORT}/`,
  only = process.argv[2] || '',
  shots = process.env.SHOTS;
const PC = { viewport: { width: 1360, height: 860 } },
  touch = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true });
const IPAD = touch(1024, 768),
  UPRIGHT = touch(820, 1180),
  PHONE = touch(390, 844),
  SMALL = touch(375, 667),
  SPLIT = touch(507, 768);
const must = (ok, what) => {
  if (!ok) throw Error(what);
};
let browser;

/* a page with settings in place. store: other saved values */
async function open(size, settings = {}, store = {}, before) {
  const cx = await browser.newContext(size),
    p = await cx.newPage();
  p.setDefaultTimeout(15000);
  p.errs = [];
  p.cx = cx;
  p.on('pageerror', e => p.errs.push(e.stack.slice(0, 500)));
  if (before) await p.addInitScript(before);
  await p.addInitScript(
    ([s, o]) => {
      try {
        if (!localStorage['tc.settings']) {
          localStorage['tc.settings'] = JSON.stringify({ speed: 'fast', bg: 'green', ...s });
          for (const k in o) localStorage['tc.' + k] = o[k];
        }
      } catch {
        /* storage is blocked in one test */
      }
    },
    [settings, store]
  );
  await p.goto(url);
  return p;
}
const act = (p, k, d = {}) =>
  p.evaluate(
    ([k, d]) => {
      __tc.act[k](d, { detail: 1 });
    },
    [k, d]
  );
const look = p =>
  p.evaluate(() => {
    const G = __tc.G,
      S = G && G.S;
    return (
      S && {
        phase: S.phase,
        turn: S.turn,
        stage: G.stage,
        show: G.show ? G.show.fx || 0 : null,
        no: S.trickNo,
        n: S.trick ? S.trick.plays.length : 0,
        res: !!(G.adv && G.adv.res),
        over: !!G.over,
        mem: !!G.mem
      }
    );
  });
/* the cards in play must always add up */
const audit = p =>
  p.evaluate(() => {
    const S = __tc.G.S;
    if (!S.trick) return '';
    const c = new Uint8Array(54);
    for (const h of S.hands)
      h.forEach((n, t) => {
        c[t] += n;
      });
    for (const t of S.kitty) c[t]++;
    const tr = S.phase === 'play' ? [...S.history, S.trick] : S.history;
    for (const x of tr) for (const y of x.plays) for (const t of y.cards) c[t]++;
    if (!c.every(n => n === 4)) return 'cards went missing or doubled';
    return S.hands.every((h, i) => h.reduce((a, b) => a + b, 0) === S.handN[i]) ? '' : 'a hand has the wrong size';
  });
const ALL = p =>
  p.evaluate(() => {
    const S = __tc.G.S;
    return JSON.stringify([S.phase, S.trickNo, S.turn, S.declarer, [...S.hands[0]], S.pts, S.calls.map(c => [c.t, c.by])]);
  });
/* move the round on by one step. stop(state) ends it early */
async function play(p, stop = () => false, { pick = 'coach', each } = {}) {
  const t0 = Date.now();
  let moves = 0,
    last = 0;
  for (;;) {
    must(Date.now() - t0 < 110000, 'the round got stuck at ' + JSON.stringify(await look(p)));
    const s = await look(p);
    if (!s || s.over || stop(s)) return s;
    if (each && s.phase + s.stage + s.no + s.show !== last) {
      last = s.phase + s.stage + s.no + s.show;
      await each(s);
    }
    if (s.mem) {
      await p.click('.modal [data-act=close]');
      continue;
    }
    if (s.stage) {
      if (s.stage === 'mycall') await p.waitForFunction(() => __tc.G.last.grade);
      await act(p, 'stage');
      continue;
    }
    if (s.phase === 'deal') {
      await act(p, 'skipdeal');
      continue;
    }
    if (s.phase === 'finalbid') {
      if (await p.$('[data-act=pass]')) await act(p, 'pass');
      await p.waitForTimeout(40);
      continue;
    }
    if (s.show !== null) {
      if (s.show === 2) await act(p, 'cont');
      await p.waitForTimeout(30);
      continue;
    }
    if (s.turn !== 0 || (!s.res && pick === 'coach')) {
      await p.waitForTimeout(30);
      continue;
    }
    if (s.phase === 'call') {
      await act(p, 'docall');
      continue;
    }
    if (pick === 'coach')
      await p.evaluate(() => {
        __tc.G.adv.shown = true;
        __tc.act.hint();
      });
    else
      await p.evaluate(() => {
        const G = __tc.G,
          l = G.adv.cands,
          cs = l[(Math.random() * l.length) | 0].cards,
          n = {};
        G.sel.clear();
        for (const t of cs) {
          n[t] = n[t] || 0;
          G.sel.add(t + ':' + n[t]++);
        }
      });
    await act(p, 'doplay');
    must(!(await audit(p)), await audit(p));
    moves++;
  }
}
const start = (p, r) => act(p, 'start', { r });
const inside = p =>
  p.evaluate(() => {
    for (const a of document.getAnimations()) if (a.effect.getTiming().iterations !== Infinity) a.finish();
    const out = [];
    for (const e of document.querySelectorAll('main.play .act .btn, main.play .act .callbtn, .handbox .card, .hud .btn')) {
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > innerWidth + 3 || r.bottom > innerHeight + 3 || r.left < -3 || r.top < -3))
        out.push((e.dataset.act || '') + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    }
    return out.slice(0, 3).join('; ');
  });

const TESTS = {
  async 'whole round as declarer, computer'() {
    const p = await open(PC);
    await start(p, 'declarer');
    await play(p);
    await finished(p);
    return p;
  },
  async 'whole round as attacker, phone'() {
    const p = await open(PHONE);
    await start(p, 'attacker');
    await play(p, undefined, { pick: 'any' });
    await finished(p);
    return p;
  },
  async 'whole round as friend, upright iPad, think first'() {
    const p = await open(UPRIGHT, { coach: 'think', outs: 'mark', quiz: 'yes' });
    await start(p, 'friend');
    await play(p, undefined, { pick: 'any' });
    await finished(p);
    const own = await p.evaluate(() => __tc.prog.rounds[0].own);
    must(own && own[1] > 0, 'unaided choices were not counted');
    return p;
  },
  async 'full match carries on after closing the page'() {
    const p = await open(PC);
    await start(p, 'full');
    await play(p, s => s.phase === 'play' && s.no === 2);
    await act(p, 'fast');
    await play(p);
    const lv = await p.evaluate(() => T.nextRound(__tc.G.S));
    await p.reload();
    await p.click('[data-act=resume]');
    await p.waitForFunction(() => __tc.G);
    const now = await p.evaluate(() => [__tc.G.S.levels, __tc.G.S.fixedDeclarer, __tc.G.round]);
    must(now[0].join() === lv.levels.join() && now[1] === lv.declarer && now[2] === 2, 'levels were lost: ' + JSON.stringify([lv, now]));
    must((await p.evaluate(() => __tc.prog.rounds.length)) === 1, 'the round was not recorded once');
    return p;
  },
  async 'every stage survives a refresh'() {
    const p = await open(PC);
    await start(p, 'declarer');
    await p.waitForTimeout(500);
    let seen = 0;
    const same = async name => {
      const a = await ALL(p);
      await p.reload();
      await p.click('[data-act=resume]');
      await p.waitForFunction(() => __tc.G);
      const b = await ALL(p);
      if (name !== 'deal') must(a === b, `${name} changed after a refresh`);
      must((await p.evaluate(() => __tc.G.S.phase !== 'deal' || __tc.G.S.dealt > 0)) || name === 'deal', 'the deal was lost');
      seen++;
    };
    await same('deal');
    for (const [name, f] of [
      ['kitty', s => s.stage === 'kitty'],
      ['bury', s => s.phase === 'bury' && !s.stage],
      ['call', s => s.phase === 'call' && !s.stage],
      ['play', s => s.phase === 'play' && s.no === 1 && s.turn === 0 && s.show === null]
    ]) {
      await play(p, f);
      await same(name);
    }
    await play(p, s => s.no === 2 && s.show !== null);
    await p.waitForTimeout(300);
    await same('trick');
    await act(p, 'fast');
    await p.waitForFunction(() => __tc.G.stage === 'final');
    await same('final');
    must(seen === 7, 'missed a stage');
    await play(p);
    await finished(p);
    return p;
  },
  async 'Take back at any moment with Sharp opponents'() {
    const p = await open(PC, { foes: 'sharp' });
    await start(p, 'attacker');
    await play(p, s => s.phase === 'play' && s.no === 1 && s.turn === 0 && s.show === null);
    for (const wait of [0, 120, 300, 450, 700]) {
      await play(p, s => s.turn === 0 && s.show === null && s.phase === 'play' && s.res);
      const a = await ALL(p);
      await p.evaluate(() => {
        __tc.act.hint();
        __tc.act.doplay();
      });
      await p.waitForTimeout(wait);
      await act(p, 'undo');
      must((await ALL(p)) === a, `position changed after ${wait} ms`);
      await p.waitForTimeout(700);
      must((await ALL(p)) === a, `a late reply changed the position after ${wait} ms`);
      must(!(await audit(p)), await audit(p));
    }
    const no = (await look(p)).no;
    await play(p, s => s.no > no);
    must(!(await audit(p)), await audit(p));
    return p;
  },
  async 'Take back does nothing after the round'() {
    const p = await open(PC);
    await start(p, 'attacker');
    await play(p, s => s.phase === 'play' && s.no === 1 && s.turn === 0);
    await act(p, 'fast');
    await play(p);
    await p.keyboard.press('u');
    must((await look(p)).over, 'the round reopened');
    await finished(p);
    return p;
  },
  async 'buttons stay still while cards are chosen'() {
    for (const [name, size] of Object.entries({ PC, IPAD, UPRIGHT, PHONE, SMALL, SPLIT, PRO: touch(1180, 820) })) {
      const p = await open(size),
        at = () =>
          p.evaluate(() =>
            [...document.querySelectorAll('.act .btn, .hand .hcards')]
              .map(e => {
                const r = e.getBoundingClientRect();
                return [r.x, r.y, r.width].map(Math.round).join();
              })
              .join(' ')
          );
      await start(p, 'attacker');
      await play(p, s => s.phase === 'play' && s.turn === 0 && s.show === null && s.res && s.no > 0);
      await p.waitForTimeout(500);
      const a = await at(),
        cards = await p.$$('.handbox button.card:not(.dim)');
      const box = await cards[cards.length - 1].boundingBox();
      await p.evaluate(() => {
        __tc.sel0 = __tc.G.sel.size;
      });
      if (size.hasTouch) await p.touchscreen.tap(box.x + 8, box.y + 8);
      else await p.mouse.click(box.x + 8, box.y + 8);
      await p.waitForTimeout(350);
      const s = await p.evaluate(() => [__tc.G.sel0 === __tc.G.sel.size, __tc.G.S.turn]);
      must(s[1] === 0, `${name}: one tap played the card`);
      must((await at()) === a, `${name}: buttons moved`);
      await clean(p, name);
    }
  },
  async 'everything fits on every screen'() {
    await Promise.all(
      Object.entries({
        IPAD,
        UPRIGHT,
        PHONE,
        SMALL,
        SPLIT,
        WIDE: { viewport: { width: 1920, height: 1080 } },
        LAPTOP: { viewport: { width: 1280, height: 660 } }
      }).map(async ([name, size]) => {
        const p = await open(size);
        await start(p, name.length % 2 ? 'declarer' : 'friend');
        await play(p, s => s.phase === 'play' && s.no === 2, {
          each: async s => {
            if (s.phase === 'deal') return;
            let x;
            for (let i = 0; i < 8 && (x = await inside(p)); i++) await p.waitForTimeout(250);
            must(!x, `${name}, ${s.phase} ${s.stage || ''}: ${x}`);
          }
        });
        await clean(p, name);
      })
    );
  },
  async 'browser Back stays in the app'() {
    const p = await open(PC);
    await p.click('[data-act=tab][data-k=learn]');
    await p.click('[data-act=lesson][data-k="2"]');
    await p.goBack();
    await p.waitForSelector('.lgs');
    await p.goBack();
    await p.waitForSelector('.home');
    await start(p, 'friend');
    await p.waitForTimeout(300);
    await p.goBack();
    await p.waitForSelector('.m-menu');
    await p.goBack();
    await p.waitForFunction(() => !document.querySelector('.modal') && __tc.G);
    must(p.url() === url, 'left the page');
    await act(p, 'menu');
    await p.click('[data-act=quit]');
    await p.waitForSelector('.home [data-act=resume]');
    return p;
  },
  async 'Quit game deletes only what it says'() {
    const p = await open(PHONE),
      kept = () => p.evaluate(() => ['game', 'match'].filter(k => localStorage['tc.' + k]).join()),
      quit = async () => {
        await act(p, 'menu');
        await p.click('[data-act=askdrop]');
        await p.click('.m-drop [data-act=close]');
        must(await p.evaluate(() => !!__tc.G), 'Keep playing left the game');
        await act(p, 'menu');
        await p.click('[data-act=askdrop]');
        await p.click('[data-act=dropgame]');
        await p.waitForSelector('.home');
      };
    await start(p, 'full');
    await p.waitForTimeout(300);
    must((await kept()).includes('match'), 'the match was not saved');
    await act(p, 'quit');
    await start(p, 'friend');
    await quit();
    must((await kept()) === 'match', `after quitting a single game: ${await kept()}`);
    await p.click('[data-act=resume]');
    await p.waitForFunction(() => __tc.G && __tc.G.role === 'full');
    await quit();
    await p.reload();
    await p.waitForSelector('.home');
    must((await kept()) === '' && !(await p.$('[data-act=resume]')), 'Continue came back');
    must(!(await p.evaluate(() => __tc.prog.rounds.length)), 'a quit round was counted');
    return p;
  },
  async 'lessons need the right answer at the first try'() {
    const p = await open(PC),
      n = await p.evaluate(() => LESSONS.length);
    for (let i = 0; i < n; i++) {
      await act(p, 'lesson', { k: i });
      if (!i) (await act(p, 'tab', { k: 'learn' }), await act(p, 'lesson', { k: i }));
      await answerAll(p);
      must(await p.evaluate(i => !!__tc.prog.lessons[LESSONS[i].id], i), `lesson ${i + 1} can't be finished`);
    }
    must(!Object.keys(await p.evaluate(() => __tc.prog.review)).length, 'right answers were sent for review');
    await act(p, 'lesson', { k: 0 });
    const q = await p.evaluate(() => __tc.quiz.findIndex(x => x.q.o));
    await p.evaluate(i => __tc.act.ans({ q: i, j: (__tc.quiz[i].q.a + 1) % 3 }), q);
    must(await p.evaluate(i => __tc.quiz[i].ok === false && Object.keys(__tc.prog.review).length === 1, q), 'a miss was not kept');
    await p.evaluate(() => {
      const o = JSON.parse(localStorage['tc.progress']);
      for (const k in o.review) o.review[k].due = 1;
      localStorage['tc.progress'] = JSON.stringify(o);
    });
    await p.reload();
    await act(p, 'tab', { k: 'drill' });
    must(await p.$('.badge'), 'nothing shows as due');
    await act(p, 'drill', { k: 'review' });
    await answerAll(p);
    must(await p.evaluate(() => Object.values(__tc.prog.review)[0].step === 1), 'the review did not move on');
    return p;
  },
  async 'every drill can be finished'() {
    await Promise.all(
      [
        ['higher', 'tractor', 'winner', 'count', 'legal', 'safe', 'foe'],
        ['best', 'track'],
        ['bid', 'bury'],
        ['call', 'join']
      ].map(async kinds => {
        const p = await open(kinds[0] === 'best' ? PHONE : PC);
        await act(p, 'tab', { k: 'drill' });
        for (const k of kinds)
          for (let r = 0; r < (kinds.length > 3 ? 4 : 1); r++) {
            await act(p, 'drill', { k });
            await p.waitForFunction(() => !__tc.drill.wait, null, { timeout: 40000 });
            await p.evaluate(async k => {
              const d = __tc.drill,
                a = __tc.act,
                any = l => l[(Math.random() * l.length) | 0],
                sel = cs => {
                  const n = {};
                  for (const t of cs) {
                    n[t] = n[t] || 0;
                    d.sel.add(t + ':' + n[t]++);
                  }
                };
              if (k === 'higher') a.dhi({ k: 1 });
              if (k === 'winner') a.dwin({ k: 0 });
              if (k === 'count') a.dcount({ k: 0 });
              if (k === 'safe') a.dsafe({ k: 0 });
              if (k === 'foe') a.dfoe({ k: 0 });
              if (k === 'tractor') {
                if (d.has)
                  d.right.forEach((t, i) => {
                    const at = d.cards.findIndex((c, j) => c === t && !d.sel.has(j));
                    d.sel.add(at);
                  });
                a.dtr({ k: d.has ? 1 : 0 });
                if (!d.ok) throw Error('the right tractor was marked wrong');
              }
              if (k === 'legal') {
                sel(AI.options(d.S, 0)[0].cards);
                a.dcheck();
                if (!d.ok) throw Error('a legal reply was refused');
              }
              if (k === 'best' || k === 'bury') {
                sel(any(d.cands).cards);
                a.dsub();
              }
              if (k === 'call') a.dsub();
              if (k === 'join') a.djoin({ k: 1 });
              if (k === 'bid') a.dbid({ k: 0 });
              if (k === 'track')
                while (!d.done) {
                  if (d.q && d.i >= d.S.history.length && d.q.pick === undefined) a.dmem({ k: d.q.a });
                  a.dnext();
                }
            }, k);
            await p.waitForFunction(() => __tc.drill.done, null, { timeout: 40000 });
            const tx = await p.innerText('main');
            must(!/undefined|NaN|\[object/.test(tx), `${k}: ${tx.match(/.{0,60}(undefined|NaN|\[object).{0,40}/)}`);
            must(await p.$('.dnext'), `${k}: no Next button`);
            if (shots) await p.screenshot({ path: path.join(shots, `drill-${k}.png`) });
          }
        must(await p.evaluate(ks => ks.every(k => __tc.prog.drills[k]), kinds), 'a drill was not counted');
        await clean(p, kinds.join());
      })
    );
  },
  async "two tabs keep each other's progress"() {
    const p = await open(PC),
      q = await p.cx.newPage();
    await q.goto(url);
    await act(p, 'lesson', { k: 0 });
    await answerAll(p);
    await act(q, 'tab', { k: 'learn' });
    await act(q, 'lesson', { k: 1 });
    await answerAll(q);
    const l = await q.evaluate(() => Object.keys(JSON.parse(localStorage['tc.progress']).lessons));
    must(l.length === 2, 'one tab erased the other: ' + l);
    return p;
  },
  async 'backup moves progress to another device'() {
    const p = await open(PC);
    await act(p, 'lesson', { k: 3 });
    await answerAll(p);
    const t = await p.evaluate(() => Store.backup()),
      q = await open(PHONE);
    await act(q, 'tab', { k: 'settings' });
    await act(q, 'stab', { k: 'data' });
    await q.click('[data-act=restore]');
    await q.fill('#btext', 'nonsense');
    await q.click('[data-act=dorestore]');
    must(await q.$('.modal'), 'nonsense was accepted');
    await q.fill('#btext', t);
    await q.click('[data-act=dorestore]');
    must(await q.evaluate(() => Object.keys(__tc.prog.lessons).length === 1 && !document.querySelector('.modal')), 'not restored');
    await clean(q);
    return p;
  },
  async 'damaged or blocked storage still works'() {
    const p = await open(PC, {}, { progress: '{"rounds":[null,{"att":1}],"tips":7,"lessons":[]}', game: '{"S":{"phase":"play"}}', match: '[1]' });
    must((await p.$('.home')) && !(await p.$('[data-act=resume]')), 'a broken round was offered');
    for (const k of ['progress', 'settings', 'learn', 'drill', 'guide']) await act(p, 'tab', { k });
    await start(p, 'friend');
    await play(p, s => s.phase === 'play' && s.no === 1);
    const q = await open(PC, {}, {}, () => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked');
        }
      });
    });
    await start(q, 'attacker');
    await play(q, s => s.phase === 'play' && s.no === 1);
    await clean(q);
    return p;
  },
  async 'a coach that breaks is replaced'() {
    const p = await open(PC, {}, {}, () => {
      const W = window.Worker;
      let n = 0;
      window.Worker = class extends W {
        postMessage(m) {
          super.postMessage(m && m.kind === 'eval' && n++ < 4 ? { ...m, cands: null } : m);
        }
      };
    });
    await start(p, 'declarer');
    await play(p, s => s.phase === 'play' && s.no === 2);
    return p;
  },
  async 'the whole hand works from the keyboard'() {
    const p = await open(PC);
    await start(p, 'attacker');
    await play(p, s => s.phase === 'play' && s.turn === 0 && s.show === null && s.res);
    must((await p.evaluate(() => document.querySelectorAll('.handbox button.card[tabindex="0"]').length)) === 1, 'more than one card is a Tab stop');
    await p.evaluate(() => {
      __tc.G.sel.clear();
      __tc.act.clear();
    });
    await p.focus('.handbox button.card[tabindex="0"]');
    const f = () => p.evaluate(() => document.activeElement.dataset.key),
      a = await f();
    await p.keyboard.press('ArrowRight');
    const b = await f();
    must(a !== b, 'Right did not move');
    // with a single trump, Right has already reached the bottom row, so go up from there
    const last = await p.evaluate(() =>
        [...document.querySelectorAll('.handbox .hcards')]
          .filter(r => r.querySelector('button.card'))
          .pop()
          .contains(document.activeElement)
      ),
      way = last ? 'Up' : 'Down';
    await p.keyboard.press('Arrow' + way);
    must((await f()) !== b, `${way} did not move`);
    await p.keyboard.press(' ');
    must((await p.evaluate(() => __tc.G.sel.size)) === 1, 'Space did not lift the card');
    await p.keyboard.press(' ');
    must((await p.evaluate(() => __tc.G.sel.size)) === 0, 'Space did not put it down');
    await p.keyboard.press('h');
    const no = await p.evaluate(() => __tc.G.dec.length);
    await p.keyboard.press('Enter');
    must((await p.evaluate(() => __tc.G.dec.length)) === no + 1, 'Enter did not play');
    must((await p.innerText('#live')).length > 5, 'nothing was announced');
    return p;
  },
  async 'tapping twice undoes a choice, holding lifts every copy'() {
    const p = await open(IPAD);
    await start(p, 'declarer');
    await play(p, s => s.phase === 'bury' && !s.stage && s.res);
    await p.waitForTimeout(400);
    const key = await p.evaluate(() => {
        const h = __tc.G.S.hands[0],
          t = h.findIndex(n => n > 1);
        return `${t}:0`;
      }),
      c = p.locator(`.handbox [data-key="${key}"]`),
      r = await c.boundingBox(),
      x = r.x + 8,
      y = r.y + 10;
    await p.touchscreen.tap(x, y);
    await p.touchscreen.tap(x, y + 2);
    await p.waitForTimeout(200);
    must((await p.evaluate(() => __tc.G.sel.size)) === 0, 'two taps left cards lifted');
    const cd = await p.cx.newCDPSession(p);
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await p.waitForTimeout(650);
    await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    must(await p.evaluate(() => __tc.G.sel.size === __tc.G.S.hands[0][+[...__tc.G.sel][0].split(':')[0]]), 'holding did not lift every copy');
    return p;
  },
  async 'memory checks cover the answer'() {
    const p = await open(PC, { quiz: 'yes' });
    await start(p, 'attacker');
    let met = 0;
    await play(p, s => s.mem || s.no > 7);
    if ((await look(p)).mem) {
      met = 1;
      must(/Covered/.test(await p.innerText('.pbody')), 'the answer is on show');
      must(await p.evaluate(() => document.querySelector('main').inert), 'the page behind can still be used');
    }
    must(met, 'no memory check came up');
    return p;
  },
  async 'daily deal is the same for everyone'() {
    const get = async () => {
      const p = await open(PC);
      await p.click('[data-r=full]');
      await p.click('[data-act=daily]');
      await play(p, s => s.stage === 'kitty');
      const h = await p.evaluate(() => [...__tc.G.S.hands[0]].join(''));
      await clean(p);
      return h;
    };
    const [a, b] = await Promise.all([get(), get()]);
    must(a === b, 'two players got different cards');
  },
  async 'settings, guide and help levels'() {
    const p = await open(PHONE);
    for (const k of ['game', 'look', 'audio', 'rules', 'keys', 'data']) {
      await act(p, 'tab', { k: 'settings' });
      await act(p, 'stab', { k });
      must(!/undefined|NaN/.test(await p.innerText('main')), k);
      must(
        await p.evaluate(() => document.querySelector('.page').scrollWidth <= document.querySelector('.page').clientWidth + 1),
        `${k} is too wide`
      );
    }
    for (const k of ['strategy', 'tips', 'words', 'rules', 'sheet']) {
      await act(p, 'tab', { k: 'guide' });
      await act(p, 'gtab', { k });
      must(!/undefined|NaN|\{/.test(await p.innerText('main')), 'guide ' + k);
    }
    await act(p, 'help', { j: 1 });
    must(await p.evaluate(() => __tc.set.coach === 'think' && __tc.set.outs === 'mark'), 'help level Some');
    await act(p, 'help', { j: 1 });
    must(await p.evaluate(() => __tc.set.coach === 'quiet' && __tc.set.tracker === 'no'), 'help level Real table');
    return p;
  }
};
async function finished(p) {
  await p.waitForFunction(() => __tc.G && __tc.G.over && __tc.G.dec.every(d => d.grade), null, { timeout: 40000 });
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const G = __tc.G,
      S = G.S;
    return {
      all: S.pts.reduce((a, b) => a + b, 0) + T.points(S.kitty),
      att: S.result.att,
      saved: __tc.prog.rounds.map(x => x.att),
      left: !!localStorage['tc.game']
    };
  });
  must(r.all === 400, `points add up to ${r.all}`);
  must(r.saved.length === 1 && r.saved[0] === r.att, 'recorded ' + JSON.stringify(r));
  must(!r.left, 'a finished round is still offered');
  for (const k of ['review', 'result']) {
    await act(p, k);
    const t = await p.innerText('main');
    must(!/undefined|NaN|\[object/.test(t), k + ': ' + t.match(/.{0,60}(undefined|NaN|\[object).{0,40}/));
  }
  await act(p, 'review');
  const n = await p.evaluate(() => __tc.G.S.history.length);
  for (let k = 0; k < n; k++) {
    await act(p, 'rk', { k });
    must(!/undefined|NaN/.test(await p.innerText('main')), `review of trick ${k + 1}`);
  }
}
async function answerAll(p) {
  await p.evaluate(() => {
    const q = __tc.quiz,
      a = __tc.act;
    q.forEach((x, i) => {
      if (x.q.o) return a.ans({ q: i, j: x.q.a });
      const h = x.q.hand.split(' '),
        n = h.length;
      for (let m = 1; m < 1 << n; m++) {
        x.sel = new Set([...Array(n).keys()].filter(j => (m >> j) & 1));
        const probe = __tc.taskOK(
          x.q,
          [...x.sel].map(j => __tc.parseL(x.q.hand)[j])
        );
        if (probe.ok) return a.tcheck({ q: i });
      }
    });
  });
  must(
    await p.evaluate(() => __tc.quiz.every(x => x.ok)),
    'a question has no right answer: ' + (await p.evaluate(() => (__tc.quiz.find(x => !x.ok) || { q: {} }).q.q))
  );
}
async function clean(p, name = '') {
  must(!p.errs.length, `${name} page error: ${p.errs[0]}`);
  await p.cx.close();
}

(async () => {
  let srv;
  if (own) {
    srv = spawn(process.execPath, [path.join(__dirname, '..', 'serve.js')], { env: { ...process.env, PORT }, stdio: 'ignore' });
    await new Promise(f => setTimeout(f, 700));
  }
  browser = await chromium.launch({ args: ['--no-sandbox'] });
  const todo = Object.entries(TESTS).filter(([n]) => n.includes(only));
  let bad = 0;
  const t0 = Date.now();
  await Promise.all(
    Array.from({ length: +process.env.JOBS || 3 }, async () => {
      for (let x; (x = todo.shift());) {
        const [n, f] = x,
          t = Date.now();
        try {
          const p = await f();
          if (p) await clean(p);
          console.log(`ok    ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)`);
        } catch (e) {
          bad++;
          console.log(`FAIL  ${n}: ${String(e.message || e).slice(0, 700)}`);
        }
      }
    })
  );
  await browser.close();
  if (srv) srv.kill();
  console.log(bad ? `${bad} failed` : 'all passed', `in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(bad ? 1 : 0);
})();
