/* ---------- drawing the page ---------- */
const TITLES = {
  learn: () => (lesson === null ? 'Lessons' : `Lesson ${lesson + 1}`),
  drill: () => (drill ? DR[drill.kind][0] : 'Drills'),
  guide: () => 'Guide',
  progress: () => 'Progress',
  settings: () => 'Settings',
  play: () => 'Review',
  brief: () => ''
};
const PAGES = { brief: briefPage, learn: learnPage, guide: guidePage, progress: progressPage, settings: settingsPage, drill: drillPage };
const inRound = () => tab === 'play' && !!G && !(G.S.phase === 'done' && !G.show && G.stage !== 'final'),
  reviewOpen = () => tab === 'play' && !!G && !inRound() && G.view === 'review';
const gamePage = () =>
  `<section class="game">${hud(G.S)}${table(G.S)}<div class="handbox">${handArea()}</div></section>${phone() ? `<div class="shade ${sheet ? 'up' : ''}" data-act="sheet"></div>` : ''}<aside class="panel ${sheet ? 'up' : ''}" ${phone() && !sheet ? 'inert' : ''} aria-label="Coach"><div class="ptabs">${TABS()
    .map(([k, n]) => `<button data-act="ptab" data-k="${k}" class="${ptab === k ? 'on' : ''}" aria-pressed="${ptab === k}">${n}</button>`)
    .join(
      ''
    )}${phone() ? `<button class="x" data-act="sheet" aria-label="Close">${ico('iX')}</button>` : ''}</div><div class="pbody">${panelBody()}</div></aside>`;
/* sizes and layout classes. Done on every draw, so turning or resizing the screen always takes effect */
function shape() {
  const z = zoomOf(),
    ph = phone(),
    c = document.body.classList,
    on = (k, v) => c.toggle(k, !!v);
  for (const e of [$('header'), $('main'), $('.modal')]) if (e) e.style.zoom = z;
  on('phone', ph);
  on('slate', slate());
  on('touch', coarse());
  on('short', !ph && vh() <= 790);
  on('narrow', !ph && innerWidth / z <= 1220);
  on('four', set.four === 'yes');
  on('safe', set.four === 'safe');
  on('ingame', inRound());
  if (!ph) sheet = false;
  return z;
}
function render() {
  const z = shape(),
    H = $('header'),
    m = $('main'),
    game = inRound(),
    S = G && G.S,
    bare = tab === 'play' && !reviewOpen();
  Pixel.mood(
    tab !== 'play'
      ? 'learn'
      : !G
        ? 'home'
        : S.phase === 'done' && !G.show
          ? wonIt(S)
            ? 'win'
            : 'lose'
          : S.phase === 'play' && AI.beliefs(S, 0).side === 0
            ? 'them'
            : 'us'
  );
  const key = game
    ? 'game'
    : tab +
      (tab === 'learn' ? lesson : '') +
      (tab === 'brief' ? brief.r || brief.k : '') +
      (tab === 'drill' && drill ? drill.kind + drill.id : '') +
      (tab === 'play' && G ? G.view + (G.view === 'review' ? G.rk || 0 : '') : '');
  H.hidden = bare;
  if (!bare) patch(H, `<button class="btn" data-act="back">${ico('iL')}Back</button><h1 tabindex="-1">${TITLES[tab]()}</h1>`);
  if (game) {
    const tk = ptab + S.phase + S.trickNo + S.turn + !!G.show;
    if (render.tk !== tk) {
      open.clear();
      render.top = 1;
    }
    render.tk = tk;
  }
  const html = PAGES[tab] ? PAGES[tab]() : !G ? startPage() : game ? gamePage() : G.view === 'review' ? reviewPage() : resultPage(),
    fresh = render.key !== key;
  m.className = game ? 'play' : '';
  if (!fresh) patch(m, html);
  else {
    const rv = /review/.test(key) && /review/.test(render.key || ''),
      y = rv && m.querySelector('.dlist') ? m.querySelector('.page').scrollTop : 0,
      first = !render.key;
    render.key = key;
    m.innerHTML = html;
    if (!first && !rv) {
      m.classList.add('swap');
      clearTimeout(render.sw);
      render.sw = setTimeout(() => m.classList.remove('swap'), 260);
    }
    if (rv) m.querySelector('.page').scrollTop = Math.min(y, 90);
    else if (!first && !byMouse) arrive(m);
    if (rv) {
      const o = m.querySelector('.dlist .on');
      if (o) o.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!game) countUp(m);
    const seg = m.querySelector('.segs .on');
    if (seg) seg.scrollIntoView({ block: 'nearest', inline: 'center' });
    note();
  }
  if (!game) return;
  if ($('.handbox').clientWidth - 14 !== boxW) renderHand();
  roam();
  if (render.top) {
    $('.pbody').scrollTop = 0;
    render.top = 0;
  }
  if (G.fly) {
    const f = G.fly;
    G.fly = null;
    if (!still())
      document.querySelectorAll('.pl[data-p="0"] .card').forEach(e => {
        const r = (f[e.dataset.c] || []).shift();
        if (!r) return;
        const q = e.getBoundingClientRect();
        e.animate(
          [
            {
              transform: `translate(${(r.x + r.width / 2 - q.x - q.width / 2) / z}px,${(r.y + r.height / 2 - q.y - q.height / 2) / z}px) scale(1.2)`
            },
            { transform: `rotate(${e.style.getPropertyValue('--tilt')})` }
          ],
          { duration: 250, easing: 'cubic-bezier(.2,.8,.3,1)' }
        );
      });
  }
  runScore();
}
/* a new page puts the keyboard and screen reader at its start */
const arrive = m => {
  const h = m.querySelector('h1') || $('header h1');
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true, focusVisible: false });
  }
};
function countUp(m) {
  if (still()) return;
  m.querySelectorAll('[data-count]').forEach(e => {
    const n = +e.dataset.count,
      t0 = performance.now(),
      f = t => {
        const k = Math.max(0, Math.min(1, (t - t0) / 700));
        e.textContent = Math.round(n * (1 - (1 - k) ** 3));
        if (k < 1 && e.isConnected) requestAnimationFrame(f);
      };
    f(t0);
  });
}

/* ---------- windows over the page ---------- */
let mkind = '',
  opener = null;
function modal(html, kind) {
  let e = $('.modal');
  const behind = [$('header'), $('main')];
  if (!html) {
    if (!e) return;
    e.remove();
    mkind = '';
    for (const x of behind) x.inert = false;
    if (opener && opener.isConnected && !byMouse) opener.focus({ preventScroll: true });
    opener = null;
    return;
  }
  if (!e) {
    opener = document.activeElement;
    e = document.createElement('div');
    e.className = 'modal';
    e.style.zoom = zoomOf();
    document.body.append(e);
    for (const x of behind) x.inert = true;
  }
  const nw = mkind !== kind;
  mkind = kind;
  patch(
    e,
    `<div class="panel m-${kind}" data-key="${kind}" role="dialog" aria-modal="true" aria-label="${{ menu: 'Options', mem: 'Memory check', mark: 'Mark a suit', call: 'Call a card', look: 'Look', audio: 'Sound and music', back: 'Restore', drop: 'Quit game' }[kind] || ''}">${html}</div>`
  );
  if (nw) {
    const b = e.querySelector('.on,.btn');
    if (b) b.focus({ focusVisible: false });
  }
}
const lookBox = () =>
  modal(`<div class="scr">${bgGrid(open.has('bgall'))}${cardGrid()}</div><button class="btn go" data-act="close">Done</button>`, 'look');
const audioBox = () => modal(`<h2>Sound and music</h2>${lines('audio')}<button class="btn go" data-act="close">Done</button>`, 'audio');
const menu = () => {
  if (G.S.phase === 'deal') G.paused = true;
  modal(
    `<button class="btn go" data-act="close">Resume</button><div class="mh"><b>Table help</b>${helpStep()}<small>${helpText()}</small></div>${G.settled && G.S.phase === 'play' ? '<button class="btn" data-act="fast">Finish quickly</button>' : ''}<button class="btn" data-act="look">Look</button><button class="btn" data-act="audio">Sound</button><button class="btn" data-act="tab" data-k="guide">Guide</button><button class="btn" data-act="tab" data-k="settings">Settings</button><button class="btn undo" data-act="quit">Save and leave</button><button class="btn undo" data-act="askdrop">Quit game</button>`,
    'menu'
  );
};
/* leaving for good is asked about first */
const dropBox = () => {
  const full = G.role === 'full';
  modal(
    `<h2>${full ? 'Quit this match?' : 'Quit this game?'}</h2><p>${full ? "The whole match will be deleted, and this round won't count in Progress." : `It will be deleted and won't count in Progress.${Store.match() ? ' Your saved full match stays.' : ''}`}</p><button class="btn go" data-act="close">Keep playing</button><button class="btn dang" data-act="dropgame">Quit</button>`,
    'drop'
  );
};

/* ---------- going back ---------- */
/* Every screen past the home page adds one step to the browser's history, so its Back button moves inside the app */
const atHome = () => tab === 'play' && !G;
let steps = 0;
function note() {
  if (atHome() || steps) return;
  steps = 1;
  try {
    history.pushState({ tc: 1 }, '');
  } catch {
    /* not allowed in this frame */
  }
}
addEventListener('popstate', () => {
  steps = 0;
  if ($('.modal')) act.close();
  else if (sheet) act.sheet();
  else if (!atHome()) back(true);
  if (!atHome()) note();
});
function back(browser) {
  if ($('.modal')) return act.close();
  const from = back.from;
  if (tab === 'brief') {
    tab = brief.k ? brief.from || 'drill' : 'play';
    drill = null;
  } else if (tab === 'learn' && lesson !== null) {
    lesson = null;
    quiz = null;
  } else if (tab === 'drill' && drill) stopDrill();
  else if (reviewOpen()) G.view = 'result';
  else if (inRound()) {
    if (browser === true) menu();
    return;
  } else if (tab === 'play') {
    if (G) return act.quit();
    return;
  } else {
    back.from = null;
    return act.tab({ k: 'play' });
  }
  if (from && tab !== 'play') back.from = from;
  render();
}
const hint = () => {
  if (!G || !G.adv || G.show || G.stage || (G.S.turn !== ME && G.S.phase !== 'finalbid')) return;
  const S = G.S,
    a = G.adv;
  if (!canShow()) {
    if (set.coach === 'quiet') return;
    ptab = 'coach';
    a.hint++;
    if (a.hint > 3) {
      a.shown = true;
      if (S.phase === 'call' && a.res) G.calls = null;
    }
    if (phone() && !sheet) sheet = true;
    Sound.play('hint');
    render();
    return;
  }
  if (a.res && (S.phase === 'play' || S.phase === 'bury')) {
    if (sheet) {
      sheet = false;
      render();
    }
    a.held = true;
    selectCards(G.sel, a.res[0].cards);
    Sound.play('hint');
    renderHand();
  }
};

/* ---------- what each button does ---------- */
const act = {
  sheet: () => {
    sheet = !sheet;
    render();
    const e = sheet ? $('aside .on') : $('.cbar');
    if (e) e.focus({ focusVisible: false, preventScroll: true });
  },
  back,
  menu,
  hint,
  usebest: hint,
  undo: takeBack,
  cont,
  stage: nextStage,
  doplay: doPlay,
  fast: () => {
    modal();
    finishFast();
  },
  mark: d => {
    const m = myMarks(+d.k),
      s = +d.j,
      i = m.indexOf(s);
    i < 0 ? m.push(s) : m.splice(i, 1);
    render();
    marker(+d.k);
  },
  marker: d => marker(+d.k),
  markcheck: () => {
    G.markSeen = G.S.trickNo + 1;
    render();
  },
  mem: d => {
    const q = G.mem;
    if (!q || q.pick !== undefined) return;
    q.pick = +d.k;
    memScore(q, q.pick === q.a);
    showMem();
  },
  close: () => {
    const k = mkind;
    modal();
    if (G && G.mem) {
      G.mem = null;
      if (tab === 'play') {
        step();
        render();
      }
      return;
    }
    if (k === 'menu' && inRound()) {
      G.paused = false;
      if (G.adv && set.coach === 'guide') G.adv.shown = true;
      render();
      if (G.S.phase === 'deal') step();
    } else if (tab === 'play') render();
  },
  open: d => {
    open.has(d.k) ? open.delete(d.k) : open.add(d.k);
    if (mkind === 'look') lookBox();
    render();
  },
  /* options */
  opt: d => {
    const l = optOf(d.k)[2],
      i = l.findIndex(x => x[0] === String(set[d.k]));
    set[d.k] = l[(i + +d.j + l.length) % l.length][0];
    saveSet();
    style();
    render();
    if (mkind === 'audio') audioBox();
  },
  help: d => {
    const k = helpNow(),
      i = HL.indexOf(k);
    setHelp(HL[i < 0 ? 0 : (i + +d.j + HL.length) % HL.length]);
    render();
    if (mkind === 'menu') menu();
  },
  lesshelp: d => {
    track(p => {
      p.offered[d.k] = 1;
    });
    if (+d.j) {
      setHelp(d.k);
      toast(`Table help is now: ${HELP[d.k][0]}.`, 1);
    }
    render();
  },
  stab: d => {
    stab = d.k;
    render();
    $('.page').scrollTop = 0;
  },
  gtab: d => {
    gtab = d.k;
    render();
    $('.page').scrollTop = 0;
  },
  ptab: d => {
    ptab = d.k;
    render();
  },
  look: lookBox,
  audio: audioBox,
  full: fullscreen,
  print: () => window.print(),
  relook: () => {
    saveSet();
    look();
    if (mkind === 'look') lookBox();
    if (tab === 'settings') render();
  },
  setface: d => {
    set.face = d.k;
    act.relook();
  },
  setback: d => {
    set.back = d.k;
    act.relook();
  },
  setbg: d => {
    set.bg = d.k;
    Pixel.setBg(d.k);
    act.relook();
  },
  rebind: d => {
    binding = binding === d.k ? null : d.k;
    render();
  },
  resetkeys: () => {
    delete set.keys;
    saveSet();
    render();
  },
  reload: () => {
    persist();
    location.reload();
  },
  backup: () => {
    const f = new File([Store.backup()], `tractor-progress-${today().id}.txt`, { type: 'text/plain' });
    if (coarse() && navigator.canShare && navigator.canShare({ files: [f] })) return void navigator.share({ files: [f] }).catch(() => {});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Backup saved.', 1);
  },
  copybackup: () => {
    const t = Store.backup();
    navigator.clipboard.writeText(t).then(
      () => toast('Copied. Paste it somewhere safe, or into Restore on another device.', 1),
      () => {
        modal(
          `<h2>Copy this text</h2><textarea readonly>${t.replace(/</g, '&lt;')}</textarea><button class="btn go" data-act="close">Done</button>`,
          'back'
        );
        $('.modal textarea').select();
      }
    );
  },
  restore: () =>
    modal(
      '<h2>Restore a backup</h2><p>Choose the backup file, or paste its text here.</p><textarea id="btext" aria-label="Backup text" spellcheck="false"></textarea><div class="qo"><button class="btn go" data-act="dorestore">Restore</button><button class="btn" data-act="pickfile">Choose a file</button><button class="btn" data-act="close">Cancel</button></div>',
      'back'
    ),
  pickfile: () => $('#bfile').click(),
  dorestore: () => {
    const r = Store.restore($('#btext').value);
    if (!r) return toast("That isn't a Tractor backup.");
    Object.assign(prog, r.progress);
    for (const k in DEF) if (typeof r.settings[k] === 'string' && !(k in saved)) set[k] = r.settings[k];
    if (r.settings.names && !set.names) set.names = r.settings.names;
    saveSet();
    setNames();
    style();
    look();
    Pixel.setBg(set.bg);
    modal();
    toast(`Restored. You now have ${pl(prog.rounds.length, 'round')} and ${pl(Object.keys(prog.lessons).length, 'lesson')}.`, 1);
    render();
  },
  /* moving around */
  brief: d => {
    stopDrill();
    brief = d.r ? { r: d.r } : { k: d.k, from: tab === 'brief' ? 'drill' : tab };
    tab = 'brief';
    render();
  },
  golesson: d => {
    stopDrill();
    tab = 'learn';
    act.lesson(d);
  },
  lesson: d => {
    lesson = d.k === '' ? null : +d.k;
    quiz = null;
    if (lesson !== null) startQuiz(lesson);
    render();
  },
  tab: d => {
    modal();
    if (tab === 'play' && G) persist();
    stopDrill();
    tab = d.k;
    lesson = quiz = null;
    clearTimeout(timer);
    render();
    if (tab === 'play' && G && !G.over) step();
  },
  quit: () => {
    modal();
    if (G && !G.over) persist();
    clear();
    G = null;
    tab = 'play';
    sheet = false;
    render();
  },
  askdrop: dropBox,
  dropgame: () => {
    if (!G) return modal();
    Store.drop('game');
    if (G.role === 'full') Store.drop('match');
    G.over = true;
    act.quit();
  },
  resume,
  /* a round */
  start: d => {
    Sound.play('start');
    if (d.r !== 'full') return startGame(d.r);
    Store.drop('match');
    startGame('full');
  },
  daily: () => {
    const t = today(),
      g = Store.game();
    if (g && g.daily === t.id) return resume();
    startGame(t.role, { seed: t.seed, daily: prog.daily[t.id] ? null : t.id });
    if (prog.daily[t.id]) G.again = true;
  },
  card: (d, e) => {
    if (e.detail === 0) pickCard(d.t, d.i);
  },
  clear: () => {
    G.sel.clear();
    renderHand();
  },
  bid: d => {
    const S = G.S,
      t = +d.t,
      b = T.bidOptions(S, 0).find(x => x.t === t && x.n === +d.n);
    if (!b) return;
    if (S.phase === 'finalbid' && G.adv) record({ bid: b });
    T.doBid(S, b);
    G.adv = null;
    G.paused = false;
    G.passed = true;
    render();
    step();
  },
  pass: () => {
    if (G.adv) record({ bid: null });
    G.adv = null;
    G.passed = true;
    step();
  },
  pause: () => {
    G.paused = !G.paused;
    render();
    step();
  },
  skipdeal: () => {
    const S = G.S;
    clearTimeout(timer);
    G.paused = false;
    while (S.phase === 'deal') {
      const e = T.dealOne(S);
      if (e.p) aiBid(S, e.p);
    }
    render();
    step();
  },
  pickcall: d => callPicker(+d.k),
  cset: d => {
    const l = tab === 'drill' ? drill.calls : G.calls,
      i = +d.k;
    if (tab !== 'drill') l.auto = false;
    l[i].t = +d.t;
    render();
    callPicker(i);
  },
  docall: () => {
    const S = G.S,
      c = G.calls.map(x => ({ t: x.t }));
    if (c[0].t === c[1].t) return toast('Call two different cards.');
    if (!G.adv) advise();
    const known = canShow() && G.adv.res,
      same = known && idOf(S, G.adv.res[0]) === idOf(S, { calls: c });
    record({ calls: c });
    T.call(S, c);
    G.adv = null;
    Sound.play('call');
    if (set.coach !== 'quiet' && !same) {
      G.stage = 'mycall';
      ptab = 'coach';
      if (G.last.grade) sheet = phone();
    }
    step();
    render();
  },
  /* after a round */
  review: () => {
    G.view = 'review';
    const s = worstOf(G.dec);
    G.rk = s ? (s.phase === 'play' ? s.trick : -1) : rkFirst();
    render();
  },
  worst: () => act.review(),
  result: () => {
    G.view = 'result';
    render();
  },
  rk: d => {
    G.rk = +d.k;
    render();
  },
  replay,
  retry: d => retry(G.dec[+d.k]),
  next: () => {
    if (G.role !== 'full') return startGame(G.role);
    const n = T.nextRound(G.S);
    startGame('full', n.champions.length ? {} : { levels: n.levels, declarer: n.declarer, round: (G.round || 1) + 1 });
  },
  /* lessons */
  ans: d => {
    const i = +d.q;
    answer(i, +d.j === quiz[i].q.a, { pick: +d.j });
  },
  tcard: d => {
    const x = quiz[+d.q],
      j = +d.i;
    if (x.ok !== null) return;
    x.sel.has(j) ? x.sel.delete(j) : x.sel.add(j);
    Sound.play(x.sel.has(j) ? 'pick' : 'drop');
    render();
  },
  tcheck: d => {
    const x = quiz[+d.q],
      h = parseL(x.q.hand),
      r = taskOK(
        x.q,
        [...x.sel].map(j => h[j])
      );
    answer(+d.q, r.ok, { why: r.why, right: r.right });
  },
  requiz: () => {
    startQuiz(lesson);
    render();
    $('.quiz').scrollIntoView({ block: 'start' });
  },
  /* drills */
  drill: d => {
    tab = 'drill';
    newDrill(d.k);
    render();
  },
  dwin: d => {
    drill.pick = +d.k;
    endDrill(drill.pick === drill.tr.best);
  },
  dhi: d => {
    drill.pick = +d.k;
    endDrill(drill.pick === drill.ans);
  },
  dcount: d => {
    drill.pick = +d.k;
    endDrill(drill.o[drill.pick] === drill.tr.pts);
  },
  dsafe: d => {
    drill.pick = +d.k;
    endDrill(!!drill.pick === drill.x.bad.length > 0);
  },
  dfoe: d => {
    drill.pick = +d.k;
    endDrill(drill.o[drill.pick] === drill.who);
  },
  dcard: d => {
    const j = +d.i;
    if (drill.done) return;
    drill.sel.has(j) ? drill.sel.delete(j) : drill.sel.add(j);
    Sound.play(drill.sel.has(j) ? 'pick' : 'drop');
    render();
  },
  dtr: d => {
    const c = drill;
    if (!+d.k) return endDrill(!c.has);
    const cs = [...c.sel].map(j => c.cards[j]),
      q = T.uniform(c.ctx, cs) >= 0 && T.decomp(c.ctx, cs);
    endDrill(!!q && q.length === 1 && q[0].len > 1);
  },
  djoin: d => {
    drill.join = !!+d.k;
    gradeDrill();
  },
  dbid: d => {
    drill.choice = { bid: drill.cands[+d.k].bid };
    gradeDrill();
  },
  dmem: d => {
    const q = drill.q;
    if (q.pick !== undefined) return;
    q.pick = +d.k;
    const ok = q.pick === q.a;
    if (ok) drill.right++;
    else drill.miss.push(q);
    memScore(q, ok);
    render();
  },
  dnext: () => {
    const d = drill,
      n = d.S.history.length;
    d.i++;
    if (d.i >= n + 4) {
      d.next = Math.max(3, Math.min(10, d.n + (d.right > 2 ? 1 : d.right < 2 ? -1 : 0)));
      set.trackN = d.next;
      saveSet();
      return endDrill(d.right > 2);
    }
    if (d.i >= n) {
      d.q = Track.question(d.S, d.kinds, d.asked) || Track.question(d.S, ['ace', 'joker', 'top'], d.asked) || Track.question(d.S, ['ace', 'joker']);
      d.asked.push(d.q.id);
    }
    render();
  },
  dcheck: () => {
    const d = drill,
      cs = selCards(d.sel),
      c = T.checkFollow(d.S.ctx, d.S.hands[0], d.S.trick, cs);
    d.fb = c.ok
      ? '<p><b class="gr best">Legal.</b> You matched the suit and as much of the shape as you could.</p>'
      : `<p><b class="gr bad">Not legal.</b> ${c.why}</p>`;
    if (!d.counted) {
      d.counted = true;
      drillStat(c.ok);
    } else Sound.play(c.ok ? 'right' : 'wrong');
    d.done = c.ok;
    d.ok = c.ok;
    render();
  },
  dsub: () => {
    const d = drill,
      S = d.S;
    if (d.want) return;
    if (d.kind === 'call') {
      const c = d.calls.map(x => ({ t: x.t }));
      if (c[0].t === c[1].t) return toast('Call two different cards.');
      d.choice = { calls: c };
      return gradeDrill();
    }
    const cs = selCards(d.sel);
    let why = '';
    if (d.kind === 'bury') why = cs.length === 6 ? '' : `Choose 6 cards. You have picked ${cs.length}.`;
    else if (S.trick.plays.length) {
      const c = T.checkFollow(S.ctx, S.hands[0], S.trick, cs);
      why = c.ok ? '' : c.why;
    } else why = T.uniform(S.ctx, cs) < 0 ? 'Lead cards from one suit only.' : '';
    d.fb = why;
    if (why) return render();
    d.choice = { cards: cs };
    gradeDrill();
  }
};
/* what each kind of button sounds like. Those that lead straight to a sound of their own stay quiet. */
const CLICK = {
  card: 0,
  tcard: 0,
  dcard: 0,
  cont: 0,
  start: 0,
  daily: 'start',
  replay: 0,
  retry: 0,
  next: 'start',
  resume: 'start',
  doplay: 0,
  docall: 0,
  undo: 0,
  usebest: 0,
  hint: 0,
  stage: 'tick',
  clear: 'drop',
  opt: 'tick',
  help: 'tick',
  rebind: 'tick',
  stab: 'tick',
  gtab: 'tick',
  ptab: 'tick',
  cset: 'pick',
  setface: 'flip',
  setback: 'flip',
  setbg: 'tick',
  mark: 'tick',
  back: 'back',
  quit: 'back',
  dropgame: 'back',
  menu: 'open',
  marker: 'open',
  pickcall: 'open',
  audio: 'open',
  look: 'open',
  sheet: 'slip',
  close: 'close',
  tab: 'page',
  brief: 'page',
  golesson: 'page',
  lesson: 'page',
  review: 'page',
  worst: 'page',
  result: 'page',
  rk: 'flip',
  drill: 'start',
  ans: 0,
  tcheck: 0,
  mem: 0,
  dmem: 0,
  dwin: 0,
  dhi: 0,
  dcount: 0,
  dsafe: 0,
  dfoe: 0,
  dtr: 0,
  djoin: 0,
  dbid: 0,
  dcheck: 0,
  bid: 'bid'
};
const press = k => {
  const s = CLICK[k] === undefined ? 'btn' : CLICK[k];
  if (s) Sound.play(s);
};
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
}

/* ---------- mouse and touch ---------- */
/* tap to lift a card, slide across several, hold (or double-click) for every copy */
const mySel = () =>
  tab === 'drill'
    ? drill && !drill.done && !drill.want && ['legal', 'best', 'bury'].includes(drill.kind)
      ? drill.sel
      : null
    : tab === 'play' && G && !G.show && !G.stage && G.S.turn === ME && ['play', 'bury'].includes(G.S.phase)
      ? G.sel
      : null;
const redraw = () => (tab === 'drill' ? render() : renderHand()),
  handNow = () => (tab === 'drill' ? drill.S : G.S).hands[0],
  handCard = e => e.target.closest && e.target.closest('button.card[data-act=card]');
function pickCard(t, i, on) {
  const s = mySel();
  if (!s) return;
  const k = t + ':' + i,
    want = on === undefined ? !s.has(k) : on;
  if (want === s.has(k)) return;
  want ? s.add(k) : s.delete(k);
  Sound.play(want ? 'pick' : 'drop');
  redraw();
}
const pickAll = t => {
  const s = mySel();
  if (!s) return;
  const n = handNow()[t];
  for (let i = 0; i < n; i++) s.add(t + ':' + i);
  if (n > 1) Sound.play('pick');
  redraw();
};
let drag = null,
  byMouse = false,
  hold = 0,
  began = null;
const letGo = () => {
  drag = null;
  clearTimeout(hold);
};
document.addEventListener('pointerdown', e => {
  byMouse = true;
  began = e.target;
  const c = handCard(e);
  if (!c || e.button) return;
  const s = mySel();
  if (!s) return;
  if (c.hasPointerCapture && c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
  drag = !s.has(c.dataset.t + ':' + c.dataset.i);
  pickCard(c.dataset.t, c.dataset.i, drag);
  clearTimeout(hold);
  if (e.pointerType !== 'mouse') {
    const t = c.dataset.t,
      x = e.clientX,
      y = e.clientY;
    hold = setTimeout(() => {
      if (drag !== null) {
        drag = null;
        pickAll(t);
      }
    }, 480);
    began.at = [x, y];
  }
});
document.addEventListener('pointermove', e => {
  if (drag === null) return;
  if (!e.buttons) return letGo();
  if (began && began.at && Math.hypot(e.clientX - began.at[0], e.clientY - began.at[1]) > 9) clearTimeout(hold);
  const n = document.elementFromPoint(e.clientX, e.clientY),
    c = n && n.closest('button.card[data-act=card]');
  if (c) pickCard(c.dataset.t, c.dataset.i, drag);
});
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
document.addEventListener('dblclick', e => {
  const c = handCard(e);
  if (c && !coarse() && mySel()) pickAll(c.dataset.t);
});
document.addEventListener('contextmenu', e => {
  if (!e.target.closest('.handbox') || !mySel()) return;
  e.preventDefault();
  if (e.pointerType && e.pointerType !== 'mouse') return;
  if (mySel().size) Sound.play('drop');
  mySel().clear();
  redraw();
});
document.addEventListener('click', e => {
  // a tap that began on a card must never press the button that moved under it
  const from = began;
  began = null;
  if (e.detail && from && from.closest && from.closest('button.card') && !(e.target.closest && e.target.closest('button.card'))) return;
  if (e.target.classList.contains('modal')) return act.close();
  const b = e.target.closest('[data-act]');
  if (binding && !(b && b.dataset.act === 'rebind')) {
    binding = null;
    if (tab === 'settings') render();
  }
  if (!b || b.disabled || !act[b.dataset.act]) return;
  if (!e.detail) byMouse = false;
  press(b.dataset.act);
  if (e.detail && tab === 'play' && G) b.blur();
  act[b.dataset.act](b.dataset, e, b);
});
document.addEventListener('input', e => {
  const i = e.target.dataset && e.target.dataset.name;
  if (!i) return;
  set.names = Object.assign({}, set.names, { [i]: safeName(e.target.value) });
  saveSet();
  setNames();
});
document.addEventListener('change', e => {
  if (e.target.id !== 'bfile' || !e.target.files[0]) return;
  e.target.files[0].text().then(t => {
    const b = $('#btext');
    if (b) {
      b.value = t;
      act.dorestore();
    }
  });
});

/* ---------- keyboard ---------- */
/* One card in the hand is a Tab stop. The arrow keys move from it */
let spot = null;
function roam() {
  const l = [...document.querySelectorAll('.handbox button.card')];
  if (!l.length) return;
  const c = l.find(e => e.dataset.key === spot) || l[0];
  for (const e of l) e.tabIndex = e === c ? 0 : -1;
}
function walk(e) {
  const rows = [...document.querySelectorAll('.handbox .hcards')].map(r => [...r.querySelectorAll('button.card')]).filter(r => r.length),
    y = rows.findIndex(r => r.includes(e.target)),
    x = y < 0 ? -1 : rows[y].indexOf(e.target);
  if (x < 0) return false;
  let to;
  if (e.key === 'ArrowLeft') to = rows[y][x - 1] || (rows[y - 1] && rows[y - 1][rows[y - 1].length - 1]);
  else if (e.key === 'ArrowRight') to = rows[y][x + 1] || (rows[y + 1] && rows[y + 1][0]);
  else if (e.key === 'Home') to = rows[y][0];
  else if (e.key === 'End') to = rows[y][rows[y].length - 1];
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const r = rows[y + (e.key === 'ArrowUp' ? -1 : 1)],
      cx = e.target.getBoundingClientRect().x;
    to = r && r.reduce((a, c) => (Math.abs(c.getBoundingClientRect().x - cx) < Math.abs(a.getBoundingClientRect().x - cx) ? c : a));
  } else return false;
  e.preventDefault();
  if (to) {
    spot = to.dataset.key;
    roam();
    to.focus();
  }
  return true;
}
document.addEventListener('keydown', e => {
  byMouse = false;
  if (binding) return bind(e);
  if (keyIs(e, 'full')) {
    e.preventDefault();
    return fullscreen();
  }
  const esc = e.key === 'Escape',
    typing = /^(INPUT|TEXTAREA)$/.test(e.target.nodeName);
  if ($('.modal')) {
    if (esc || (!typing && keyIs(e, 'menu'))) act.close();
    return;
  }
  if (typing) {
    if (esc) e.target.blur();
    return;
  }
  if (esc && sheet) return act.sheet();
  if (esc && !inRound()) return back();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (keyIs(e, 'mute')) {
    if (!e.repeat) mute();
    return;
  }
  if (walk(e)) return;
  if (reviewOpen() && (keyIs(e, 'prev') || keyIs(e, 'fwd'))) {
    const n = (G.rk || 0) + (keyIs(e, 'fwd') ? 1 : -1);
    if (n >= rkFirst() && n < G.S.history.length) {
      G.rk = n;
      render();
    }
    return;
  }
  if (!inRound()) return;
  const on = e.target.dataset && e.target.dataset.act,
    tap = e.key === 'Enter' || e.key === ' ',
    own = tap && on && on !== 'card'; // a focused button keeps Enter and Space for itself
  if (tap && on === 'marker') {
    e.preventDefault();
    return marker(+e.target.dataset.k);
  }
  if (own) return;
  if ((keyIs(e, 'play') || keyIs(e, 'next')) && G.stage) {
    e.preventDefault();
    nextStage();
  } else if (keyIs(e, 'next') && G.show) {
    e.preventDefault();
    cont();
  } else if (keyIs(e, 'play') && G.sel.size && (on !== 'card' || check().ok)) {
    e.preventDefault();
    doPlay();
  } else if (keyIs(e, 'hint')) hint();
  else if (keyIs(e, 'undo')) takeBack();
  else if (esc || keyIs(e, 'menu')) menu();
});

/* ---------- start ---------- */
let rz,
  wasTurned = turned();
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if ($('main input:focus, .modal textarea:focus')) return shape();
    render();
    const t = turned();
    if (wasTurned && !t && G && !G.over) step();
    wasTurned = t;
  }, 120);
});
/* another tab saved progress: show it here too */
addEventListener('storage', e => {
  if (e.key === 'tc.progress') {
    const p = Store.progress();
    for (const k in p) prog[k] = p[k];
    if (tab !== 'play' && !drill && lesson === null) render();
  }
});
if (navigator.storage && navigator.storage.persist && prog.rounds.length) navigator.storage.persist().catch(() => {});
/* a newer version is waiting: say so in Settings, never in the middle of a round */
addEventListener('tc-update', () => {
  updated = true;
  if (tab === 'settings') render();
});
/* hands at the start of play, kept for the review */
const plainCall = T.call;
T.call = (S, c) => {
  plainCall(S, c);
  S.start0 = { hands: S.hands.map(h => Uint8Array.from(h)) };
};
render();
window.__tc = {
  taskOK,
  parseL,
  feedback: d => lastBox(d),
  get G() {
    return G;
  },
  get drill() {
    return drill;
  },
  get quiz() {
    return quiz;
  },
  set,
  prog,
  act,
  step,
  render
};
