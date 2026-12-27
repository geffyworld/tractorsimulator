/* ---------- home and the screen before a round ---------- */
/* what each challenge and drill is, shown before you enter it */
const ROLES = {
  declarer: [
    'Declarer',
    'crown',
    () => 'You lead the defenders. Bury six cards, call two friends, and guide them to victory.',
    () => `Keep the attackers under ${set.target} points`
  ],
  friend: [
    'Friend',
    'mask',
    () => 'You hold a card the declarer called. Play it before anyone else does to join them, then help them win.',
    () => `Keep the attackers under ${set.target} points`
  ],
  attacker: [
    'Attacker',
    'sword',
    () => "You are against the declarer, but you don't know who is on your side yet.",
    () => `Reach ${set.target} points with your team`
  ],
  full: [
    'Full match',
    'trophy',
    () => 'Bid for trump as the cards are dealt. Your level carries over from round to round.',
    () => 'Climb past Ace before anyone else'
  ]
};
const face = (r, tag = 'button') =>
  `<${tag} class="chal ${r}" ${tag === 'button' ? `data-act="brief" data-r="${r}"` : ''}><span class="in">${ico(ROLES[r][1])}<span class="nm">${ROLES[r][0]}</span></span>${tag === 'button' ? cback : ''}</${tag}>`;
function startPage() {
  return `<div class="page home"><div class="title popin"><h1>Tractor</h1>${ico('zh')}</div><div class="chals">${Object.keys(ROLES)
    .map(r => face(r))
    .join(
      ''
    )}</div><nav class="menu panel">${Store.game() || Store.match() ? `<button class="btn cont" data-act="resume">${ico('play')}Continue</button>` : ''}${[
    ['learn', 'Lessons', 'book'],
    ['guide', 'Guide', 'bulb'],
    ['drill', 'Drills', 'target'],
    ['progress', 'Progress', 'chart'],
    ['settings', 'Settings', 'gear']
  ]
    .map(([k, n, i]) => `<button class="btn" data-act="tab" data-k="${k}">${ico(i)}${n}</button>`)
    .join('')}</nav></div>`;
}
const newHere = () => !Object.keys(prog.lessons).length && prog.rounds.length < 3;
/* what a new round would replace, in words */
function atRisk(r) {
  const g = Store.game(),
    m = Store.match();
  if (g)
    return g.role === 'full' && r !== 'full'
      ? 'This replaces the round you are in the middle of. Your match levels are kept.'
      : `This replaces the ${ROLES[g.role] ? ROLES[g.role][0].toLowerCase() + ' ' : ''}round you haven't finished.`;
  return r === 'full' && m && m.round > 1 ? 'A new match starts again from level 2.' : '';
}
function dailyBox() {
  const t = today(),
    d = prog.daily[t.id];
  return `<button class="daily" data-act="daily">${ico('cal')}<span><b>Today's deal: ${ROLES[t.role][0].toLowerCase()}</b><small>${d ? `${d.won ? 'Won' : 'Lost'}, with ${d.of ? pct(d.ok / d.of) : 'no'} good plays` : 'The same cards for everyone, once a day'}</small></span></button>`;
}
function briefPage() {
  if (brief.r) {
    const r = brief.r,
      R = ROLES[r],
      g = Store.game(),
      m = r === 'full' && ((g && g.role === 'full') || Store.match()),
      risk = atRisk(r);
    return `<div class="page mid-page"><div class="wrap brief">${face(r, 'div')}<div><h1>${R[0]}</h1><p>${R[2]()}</p><p class="goal2">${ico('target')}${R[3]()}</p>
    ${newHere() ? `<button class="tip" data-act="tab" data-k="learn"><b>${ico('book')}New to Tractor? Start with the lessons</b></button>` : ''}
    <div class="line"><span>Table help<small>${helpText()}</small></span>${helpStep()}</div>
    ${risk ? `<p class="risk">${risk}</p>` : ''}<div class="qo">${m ? `<button class="btn go lg" data-act="resume">Continue match</button><button class="btn lg" data-act="start" data-r="full">New match</button>` : `<button class="btn go lg" data-act="start" data-r="${r}">Play</button>`}</div>${r === 'full' ? dailyBox() : ''}</div></div></div>`;
  }
  const k = brief.k,
    D = DR[k],
    st = prog.drills[k];
  return `<div class="page mid-page"><div class="wrap brief"><div class="tile big t-${k}">${ico(D[2])}</div><div><h1>${D[0]}</h1><p>${D[1]}</p>${st ? `<p class="goal2">${ico('check')}${st[0]} right out of ${st[1]}</p>` : ''}<div class="qo"><button class="btn go lg" data-act="drill" data-k="${k}">Start</button></div></div></div></div>`;
}

/* ---------- calling friends ---------- */
/* the two called cards, and the window for choosing one */
const callBtn = (c, i) =>
  `<button class="callbtn" data-key="call${i}" data-act="pickcall" data-k="${i}" aria-label="Change ${T.name(c.t)}">${card(c.t, { small: true })}<span>Change</span></button>`;
function callPicker(i) {
  const D = tab === 'drill',
    L = D ? drill.calls : G.calls,
    c = L[i],
    S = D ? drill.S : G.S,
    ctx = S.ctx,
    bur = T.toCounts(S.kitty),
    rk = (D ? [14, 13, 12, 11, 10] : [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]).filter(r => r !== ctx.level);
  modal(
    `<h2>Call a card</h2><div class="pks">${[0, 1, 2, 3]
      .filter(s => s !== ctx.trump)
      .map(
        s =>
          `<div>${rk
            .map(r => {
              const t = T.type(s, r);
              const m = S.hands[0][t],
                no = t === L[1 - i].t || m + bur[t] > 3;
              return `<button class="pk ${t === c.t ? 'on' : ''}" data-act="cset" data-k="${i}" data-t="${t}" ${no ? 'disabled' : ''} aria-label="${T.name(t)}, you hold ${m}" aria-pressed="${t === c.t}">${card(t, { small: true })}${m ? `<b>${m}</b>` : ''}</button>`;
            })
            .join('')}</div>`
      )
      .join(
        ''
      )}</div><p class="pkn">The number is how many you hold. Playing one of those first wastes that friend spot.</p><button class="btn go" data-act="close">Done</button>`,
    'call'
  );
}

/* ---------- the end of a round ---------- */
const ladder = lv =>
  `<div class="ladder" role="img" aria-label="${lv.map((l, i) => `${NAMES[i]} level ${lvl(l)}`).join(', ')}">${Array.from(
    { length: 13 },
    (_, k) => k + 2
  )
    .map(l => {
      const at = lv.map((x, i) => (x === l ? i : -1)).filter(i => i >= 0);
      return `<div class="${at.length ? 'at' : ''}"><span>${at.map(i => `<img class="head ${i ? '' : 'me'}" alt="" title="${NAMES[i]}" src="${Faces.svg(i, 'ok')}">`).join('')}</span><b>${lvl(l)}</b></div>`;
    })
    .join('')}</div>`;
const worstOf = D => D.filter(d => d.grade === 'bad' || d.grade === 'weak').sort((a, b) => b.mine.loss - a.mine.loss)[0];
/* after three strong rounds, suggest doing a little more alone */
function nextHelp() {
  const k = helpNow(),
    to = { full: 'some', some: 'real' }[k],
    l = prog.rounds.slice(-3);
  if (!to || prog.offered[to] || l.length < 3) return '';
  const good = l.every(r => {
    const n = r.g && r.g.best + r.g.good + r.g.weak + r.g.bad;
    return k === 'some' ? r.own && r.own[1] > 3 && r.own[0] / r.own[1] >= 0.7 : n > 4 && (r.g.best + r.g.good) / n >= 0.85;
  });
  if (!good) return '';
  return `<div class="offer"><p><b>Three strong rounds in a row.</b> Ready for less help? ${HELP[to][1]}</p><div class="qo"><button class="btn sm" data-act="lesshelp" data-k="${to}" data-j="1">Try it</button><button class="btn sm" data-act="lesshelp" data-k="${to}" data-j="0">Not yet</button></div></div>`;
}
function resultPage() {
  const S = G.S,
    R = S.result,
    won = wonIt(S),
    nx = T.nextRound(S),
    D = G.dec.filter(d => !d.forced),
    c = count(D),
    of = c.best + c.good + c.weak + c.bad,
    ok = c.best + c.good,
    wait = D.some(d => !d.grade),
    worst = worstOf(D),
    att = !S.friend[0],
    full = G.role === 'full',
    champ = full && nx.champions.length;
  const team = f =>
      [0, 1, 2, 3, 4, 5]
        .filter(i => S.friend[i] === f)
        .map(i => NAMES[i])
        .join(', '),
    up = w => (R.up && R.win === w ? `<span class="up">+${pl(R.up, 'level')}</span>` : ''),
    fine = !won && !wait && of > 4 && ok / of >= 0.8;
  const luck = fine && att && S.rules.target === 160 ? ' At 160, attackers win only a little over 1 round in 3.' : '';
  return `<div class="page mid-page"><div class="wrap result"><h1 class="stamp ${won || fine ? 'won' : 'lost'} popin">${champ ? `${list(nx.champions.map(i => NAMES[i]))} won the match` : won ? 'Round won' : fine ? 'Well played' : 'Round lost'}</h1>${fine ? `<p class="lead">You lost the round, but ${ok} of your ${of} choices were good.${luck}</p>` : ''}
  <div class="score"><span class="num" data-count="${R.att}">${R.att}</span><span>attackers' points<br>${S.rules.target} needed</span></div>${R.kittyBonus ? `<p class="muted">Includes ${R.kittyBonus} from the kitty</p>` : ''}
  <div class="teams"><div class="a">${ico('shield')}<span>${team(true)}</span>${up('def')}</div><div class="z">${ico('sword')}<span>${team(false)}</span>${up('att')}</div></div>
  ${full && !champ ? `<div class="stand">${ladder(nx.levels)}<p>${NAMES[nx.declarer]} ${nx.declarer ? 'declares' : 'declare'} next.</p></div>` : ''}
  ${
    of || wait
      ? `<div class="grades">${[
          ['best', 'Best'],
          ['good', 'Good'],
          ['weak', 'Weak'],
          ['bad', 'Mistakes']
        ]
          .map(([k, n]) => `<div><span class="num gr ${k}">${c[k]}</span>${n}</div>`)
          .join('')}</div>`
      : ''
  }${wait ? '<p class="muted">Still checking some plays<i class="dots"></i></p>' : ''}
  ${worst && !wait ? `<button class="tip" data-act="worst"><b>${ico('bulb')}Next time: ${TIPS[worst.tip][0].toLowerCase()}</b><span>${worst.phase === 'play' ? `Trick ${worst.trick + 1}` : { bury: 'Your bury', call: 'Your call', finalbid: 'Your bid' }[worst.phase]} cost you most. See why.</span></button>` : ''}
  ${G.quick ? '<p class="muted">The computer finished the last tricks for you.</p>' : ''}${G.again ? '<p class="muted">Practice only. This round isn\'t counted in Progress.</p>' : nextHelp()}
  <div class="qo"><button class="btn go lg" data-act="next">${full && !champ ? 'Next round' : full ? 'New match' : 'Play again'}</button><button class="btn" data-act="review">Review</button><button class="btn" data-act="replay">Same cards</button><button class="btn" data-act="quit">Home</button></div></div></div>`;
}

/* ---------- going back over a round ---------- */
/* -1 is everything before the first trick: the bid, the bury and the call */
const decAt = k => G.dec.filter(d => (k < 0 ? d.phase !== 'play' : d.phase === 'play' && d.trick === k)),
  rkFirst = () => (decAt(-1).length ? -1 : 0);
const slips = () =>
  [...new Set(G.dec.filter(d => d.grade === 'bad' || d.grade === 'weak').map(d => (d.phase === 'play' ? d.trick : -1)))].sort((a, b) => a - b);
const tagOf = d =>
  d && !d.forced && d.grade ? `<span class="gr ${d.grade}">${{ best: 'Best', good: 'Good', weak: 'Weak', bad: 'Mistake' }[d.grade]}</span>` : '';
function reviewPage() {
  const S = G.S,
    ctx = S.ctx,
    n = S.history.length,
    k = Math.max(rkFirst(), Math.min(G.rk || 0, n - 1)),
    hands = S.start0.hands.map(h => Uint8Array.from(h));
  for (let i = 0; i < k; i++) for (const x of S.history[i].plays) for (const t of x.cards) hands[x.p][t]--;
  const tr = k < 0 ? null : S.history[k],
    ds = decAt(k),
    sl = slips(),
    prev = sl.filter(x => x < k).pop(),
    next = sl.find(x => x > k),
    PL = phone() ? PLAYS_P : PLAYS,
    SE = phone() ? SEATS_P : SEATS;
  const li = (i, name, q, tag) =>
    `<li><button data-act="rk" data-k="${i}" class="${i === k ? 'on' : ''}" ${i === k ? 'aria-current="true"' : ''}><span class="n">${name}</span><span class="q">${q}</span>${tag}</button></li>`;
  const seats = tr
    ? hands
        .map(
          (h, i) =>
            `<div class="seat ${S.friend[i] ? 'D' : 'A'} ${i === tr.plays[tr.best].p ? 'won' : ''}" style="left:${SE[i][0]}%;top:${SE[i][1]}%"><div class="tok t${S.friend[i] ? 'D' : 'A'}">${ico(S.friend[i] ? 'shield' : 'sword')}${S.declarer === i ? ico('crown') : ''}</div><div><span class="nm">${NAMES[i]}</span>${i === tr.plays[tr.best].p ? `<div class="m">Won ${tr.pts}</div>` : ''}</div></div>`
        )
        .join('')
    : '';
  const about = ds
    .map(
      d =>
        `${
          d.forced
            ? '<p>You had no real choice on this trick.</p>'
            : `${lastBox(d, 1)}${
                d.res
                  ? `${
                      d.phase === 'play' && d.grade !== 'best'
                        ? `<div class="sec"><h3>The best play: ${nameOf(d.res[0])}</h3>${Coach.explain(d.S, ME, d.res)
                            .reasons.map(r => `<p>${r}</p>`)
                            .join('')}</div>`
                        : ''
                    }${optBox(d.S, d.res)}`
                  : ''
              }<button class="btn" data-act="retry" data-k="${G.dec.indexOf(d)}">${ico('play')}Play on from here</button>`
        }`
    )
    .join('');
  return `<div class="page"><div class="wrap"><div class="split"><ul class="dlist">${decAt(-1).length ? li(-1, 'Start', 'Before trick 1', tagOf(worstOf(decAt(-1)) || decAt(-1)[0])) : ''}${S.history.map((x, i) => li(i, `Trick ${i + 1}`, `${NAMES[x.plays[x.best].p]} won ${x.pts}`, tagOf(decAt(i)[0]))).join('')}</ul><div><div class="rhead"><h1>${k < 0 ? 'Before the first trick' : `Trick ${k + 1}`}</h1><button class="btn sm" data-key="pv" data-act="rk" data-k="${k - 1}" aria-label="Previous trick" ${k > rkFirst() ? '' : 'disabled'}>${ico('iL')}</button><button class="btn sm" data-key="nx" data-act="rk" data-k="${k + 1}" aria-label="Next trick" ${k < n - 1 ? '' : 'disabled'}>${ico('iR')}</button></div>
  ${sl.length ? `<div class="slips"><button class="btn sm" data-key="ps" data-act="rk" data-k="${prev}" ${prev === undefined ? 'disabled' : ''}>Previous mistake</button><button class="btn sm" data-key="ns" data-act="rk" data-k="${next}" ${next === undefined ? 'disabled' : ''}>Next mistake</button></div>` : ''}
  ${tr ? `<div class="tray rv" data-key="rv${k}">${seats}${trickCards(S, tr, 'r' + k, PL)}</div>` : ''}${about}
  <h2>${k < 0 ? 'Every hand after the bury' : 'Every hand before this trick'}</h2><table class="plain hands">${hands
    .map(
      (h, i) =>
        `<tr><td><b>${NAMES[i]}</b></td><td>${[4, 0, 1, 3, 2]
          .map(s => {
            const l = T.toList(h).filter(t => ctx.es[t] === s);
            return l.length ? `<div>${s === TRUMP ? 'Trumps: ' : ''}${chips(l.sort((a, b) => a - b))}</div>` : '';
          })
          .join('')}</td></tr>`
    )
    .join('')}</table></div></div></div></div>`;
}

/* ---------- lessons ---------- */
/* A lesson is done once every question is right at the first try. Anything missed comes back later as a quick review */
let quiz = null,
  reviewing = false;
const DAY = 864e5,
  STEPS = [1, 3, 7],
  startQuiz = i => {
    quiz = LESSONS[i].quiz(rules()).map(q => ({ q, sel: new Set(), pick: undefined, ok: null }));
  };
const due = () =>
  Object.entries(prog.review)
    .filter(([k, v]) => v.due <= Date.now() && questionOf(k))
    .map(([k]) => k);
const questionOf = k => {
  const [id, i] = k.split(':'),
    L = LESSONS.find(l => l.id === id);
  return L && L.quiz(rules())[+i];
};
/* right answers wait longer each time, and leave after the third */
const schedule = (k, ok) =>
  track(p => {
    const r = p.review[k];
    if (!ok) p.review[k] = { step: 0, due: Date.now() + DAY * 0.8 };
    else if (r) {
      if (r.step >= 2) delete p.review[k];
      else p.review[k] = { step: r.step + 1, due: Date.now() + DAY * STEPS[r.step + 1] - DAY * 0.2 };
    }
  });
/* a trick with only its lead, for tasks and drills */
const ledTrick = (ctx, cs) => {
  const comps = T.decomp(ctx, cs);
  return {
    leader: 1,
    plays: [{ p: 1, cards: cs }],
    comps,
    suit: ctx.es[cs[0]],
    n: cs.length,
    best: 0,
    bestTop: T.matchTop(ctx, cs, comps),
    ruffed: false,
    pts: T.points(cs)
  };
};
function taskOK(q, cs) {
  const ctx = T.makeCtx(2, 1),
    same = (a, b) =>
      a
        .slice()
        .sort((x, y) => x - y)
        .join() ===
      b
        .slice()
        .sort((x, y) => x - y)
        .join();
  if (q.want) return { ok: same(cs, parseL(q.want)), right: parseL(q.want) };
  if (q.check === 'tractor') {
    const one = cs.length > 3 && T.uniform(ctx, cs) >= 0 && T.decomp(ctx, cs);
    return {
      ok: !!one && one.length === 1 && one[0].len > 1,
      right: T.shapes(ctx, T.toCounts(parseL(q.hand)), 3, 2, 2).concat(
        ...[0, 1, 2, TRUMP].map(s => T.shapes(ctx, T.toCounts(parseL(q.hand)), s, 2, 2))
      )[0].cards
    };
  }
  const tr = ledTrick(ctx, parseL(q.lead)),
    h = T.toCounts(parseL(q.hand)),
    leg = c => T.checkFollow(ctx, h, tr, c);
  if (q.check === 'legal') return leg(cs);
  const l = leg(cs);
  return l.ok ? { ok: T.beats({ ctx, trick: tr }, cs) >= 0, why: "That is legal, but it doesn't beat the lead." } : l;
}
function quizItem(x, i) {
  const q = x.q,
    over = x.ok !== null,
    got = over
      ? `<p class="fb" role="status"><b class="gr ${x.ok ? 'best' : 'bad'}">${x.ok ? 'Right.' : 'Not quite.'}</b> ${x.why && !x.ok ? x.why + ' ' : ''}${rich(q.w)}</p>`
      : '<p class="fb" role="status"></p>';
  let b;
  if (q.hand) {
    const right = over && !x.ok && x.right ? T.toCounts(x.right) : null,
      seen = {};
    b = `<div class="crow task">${parseL(q.hand)
      .map((t, j) => {
        const c = (seen[t] = (seen[t] || 0) + 1);
        return card(t, { small: true, btn: true, act: 'tcard', q: i, i: j, sel: x.sel.has(j), rec: right && c <= right[t] });
      })
      .join(
        ''
      )}</div>${over ? '' : `<div class="qo"><button class="btn go" data-act="tcheck" data-q="${i}" ${x.sel.size ? '' : 'disabled'}>Check</button></div>`}`;
  } else
    b = `<div class="qo">${q.o.map((o, j) => `<button class="btn ${over ? (j === q.a ? 'yes' : j === x.pick ? 'no' : '') : ''}" data-act="ans" data-q="${i}" data-j="${j}" ${over ? 'disabled' : ''}>${rich(o)}</button>`).join('')}</div>`;
  return `<div class="qi" data-key="q${i}"><p>${rich(q.q)}</p>${b}${got}</div>`;
}
/* one answer counts, then the explanation shows */
function answer(i, ok, more = {}) {
  const x = quiz[i];
  if (x.ok !== null) return;
  Object.assign(x, more, { ok });
  Sound.play(ok ? 'right' : 'wrong');
  if (reviewing) schedule(x.key, ok);
  else {
    const L = LESSONS[lesson],
      key = L.id + ':' + i;
    if (!ok) schedule(key, false);
    if (quiz.every(q => q.ok)) {
      const had = prog.lessons[L.id];
      track(p => {
        p.lessons[L.id] = 1;
      });
      if (!had) setTimeout(() => Sound.play('lesson'), 280);
    }
  }
  render();
}
function learnPage() {
  if (lesson === null) {
    const parts = [];
    LESSONS.forEach((l, i) => {
      if (l.group) parts.push([l.group, []]);
      parts[parts.length - 1][1].push([l, i]);
    });
    return `<div class="page"><div class="lgs">${parts.map(([g, l]) => `<h2>${g}</h2><div class="tiles l">${l.map(([x, i]) => `<button class="tile ${prog.lessons[x.id] ? 'done' : ''}" data-act="lesson" data-k="${i}" ${prog.lessons[x.id] ? `aria-label="${x.name}, done"` : ''}><span class="num">${prog.lessons[x.id] ? ico('check') : i + 1}</span>${x.name}</button>`).join('')}</div>`).join('')}</div></div>`;
  }
  const L = LESSONS[lesson],
    nx = lesson + 1 < LESSONS.length,
    over = quiz.every(x => x.ok !== null),
    missed = quiz.filter(x => x.ok === false).length;
  return `<div class="page"><div class="wrap read"><h1>${L.name}</h1>${rich(L.body(rules()))}<div class="quiz"><h2>Check yourself</h2>${quiz.map(quizItem).join('')}${over && missed ? `<div class="qo"><button class="btn" data-act="requiz">Try the quiz again</button><span class="muted">Get them all right to finish this lesson.</span></div>` : ''}</div><button class="btn go lg" data-act="lesson" data-k="${nx ? lesson + 1 : ''}">${nx ? 'Next lesson' : 'All lessons'}</button></div></div>`;
}

/* ---------- guide ---------- */
const links = k => {
  const [l, d] = SKILLS[k] || [],
    i = LESSONS.findIndex(x => x.id === l);
  return `<span class="qo">${i >= 0 ? `<button class="btn sm" data-act="golesson" data-k="${i}">${ico('book')}Lesson</button>` : ''}${d ? `<button class="btn sm" data-act="brief" data-k="${d}">${ico('target')}Drill</button>` : ''}</span>`;
};
const RULESTEXT = R => {
  const b = R.band,
    t = R.target,
    per = R.kittyMult === 'flat' ? 'double' : 'double for each card in the winning shape';
  return `<div class="cols"><section><h2>Setup</h2><ul><li>Six players, four decks, 35 cards each and a six-card kitty.</li><li>In the first round, the highest bidder is the declarer. After that, bids only set trump.</li><li>If nobody can bid, the kitty is turned over. Its first level card sets the trump suit, or its highest card if it has none. In the first round, you become the declarer.</li><li>A pair of jokers bids no trump suit.</li><li>${R.nextDealer === 'keep' ? 'A winning declarer declares again.' : 'After a round, the next player on the winning side declares.'}</li><li>A match ends when somebody wins a round that takes them past Ace.</li></ul></section>
  <section><h2>Play</h2><ul><li>Called cards come from side suits. The first player to play one becomes a friend, even as a discard. If that is the declarer, the spot is wasted. One player can fill both spots.</li><li>Points you win before joining a side stay with you, then count for the side you join.</li><li>A pair lead makes you play a pair, even if you must split a triple.</li><li>${R.shorter === 'no' ? 'If a long tractor is led, any pairs will do unless you can match it.' : 'If a long tractor is led, you must play a shorter one if you hold it.'}</li><li>A failed throw leads only its weak part${{ none: ', with no other penalty', flat: ', and costs your side 10 points', card: ', and costs your side 10 points for each card taken back' }[R.throwPen]}.</li><li>If two players trump a throw, the higher biggest part wins.</li><li>If attackers win the last trick, kitty points count ${per}.</li></ul></section></div>
  <h2>Scoring</h2><table class="plain"><tr><th>Attackers' points</th><th>Result</th></tr><tr><td>0</td><td>Defenders go up 3</td></tr><tr><td>5 to ${b - 5}</td><td>Defenders go up 2</td></tr><tr><td>${b} to ${t - 5}</td><td>Defenders go up 1</td></tr><tr><td>${t} to ${t + b - 5}</td><td>Attackers win, levels stay the same</td></tr><tr><td>${t + b} or more</td><td>Attackers go up 1, plus 1 for each further ${b}</td></tr></table><p class="muted">Families play this game in many ways. Change these in Settings, House rules.</p>`;
};
function guidePage() {
  const R = rules(),
    fill = x => rich(x.replace(/\{target\}/g, R.target).replace(/\{band\}/g, R.band)),
    body = {
      strategy: () =>
        `<div class="cols">${GUIDE.strategy.map(([h, l], i) => `<section><h2>${ico(['crown', 'shield', 'sword', 'play', 'cards', 'trophy'][i])}${h}</h2><ul>${l.map(x => `<li>${fill(x)}</li>`).join('')}</ul></section>`).join('')}</div>`,
      tips: () =>
        `<div class="folds">${Object.entries(TIPS)
          .map(
            ([k, x]) =>
              `<div class="fold ${open.has('g' + k) ? 'on' : ''}"><button data-act="open" data-k="g${k}" aria-expanded="${open.has('g' + k)}"><b>${x[0]}</b>${open.has('g' + k) ? `<span>${x[1]}</span>` : ''}</button>${open.has('g' + k) ? links(k) : ''}</div>`
          )
          .join('')}</div>`,
      words: () =>
        `<p class="muted">Families use different words, so check the Chinese ones with yours.</p><dl class="words">${GUIDE.glossary.map(([a, x, zh, py]) => `<div><dt>${a}${zh ? ` <span class="zhw" lang="zh">${zh}</span> <i>${py}</i>` : ''}</dt><dd>${x}</dd></div>`).join('')}</dl>`,
      rules: () => RULESTEXT(R),
      sheet: () =>
        `<div class="sheet"><h1>Tractor at the table</h1><div class="cols">${GUIDE.sheet(R)
          .map(([h, l]) => `<section><h2>${h}</h2><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`)
          .join('')}</div></div><button class="btn go" data-act="print">Print</button>`
    };
  return `<div class="page">${segs(
    'gtab',
    [
      ['strategy', 'Strategy'],
      ['tips', 'Principles'],
      ['words', 'Words'],
      ['rules', 'Rules'],
      ['sheet', 'Cheat sheet']
    ],
    gtab
  )}<div class="wrap" data-key="g${gtab}">${body[gtab]()}</div></div>`;
}

/* ---------- progress ---------- */
const barRow = (n, a, b, x = '') =>
  `<div class="${b ? '' : 'none0'}"><span>${n}</span><span class="tr"><i style="width:${b ? (a / b) * 100 : 0}%"></i></span><b>${b ? `${a} of ${b}` : 'Not yet'}</b>${x}</div>`;
function progressPage() {
  const r = prog.rounds,
    w = r.filter(x => x.won).length,
    own = r.filter(x => x.own && x.own[1]).slice(-10),
    a = own.reduce((s, x) => s + x.own[0], 0),
    b = own.reduce((s, x) => s + x.own[1], 0);
  const sk = Object.keys(SKILLS)
      .map(k => {
        const s = prog.skills[k] || '';
        return [k, s.split('1').length - 1, s.length];
      })
      .sort((x, y) => !x[2] - !y[2] || x[1] / (x[2] || 1) - y[1] / (y[2] || 1)),
    weak = sk.find(([, g, n]) => n >= 4 && g / n < 0.8),
    nx = weak && SKILLS[weak[0]],
    les = weak ? LESSONS.findIndex(l => l.id === nx[0]) : -1;
  const good = x => {
      const n = x.g && x.g.best + x.g.good + x.g.weak + x.g.bad;
      return n ? pct((x.g.best + x.g.good) / n) : '';
    },
    by = ['Declarer', 'Friend', 'Attacker'].map(k => [k, r.filter(x => x.role === k)]).filter(x => x[1].length);
  return `<div class="page"><div class="wrap"><div class="stats"><div class="lead1"><span class="num">${b ? pct(a / b) : '?'}</span>${b ? 'Good choices on your own' : 'Good choices on your own. Play with "Think first" to see this'}</div><div><span class="num">${w}/${r.length}</span>Rounds won</div><div><span class="num">${Object.keys(prog.lessons).length}/${LESSONS.length}</span>Lessons</div></div>
  ${weak ? `<div class="tip next"><b>${ico('bulb')}Practise next: ${TIPS[weak[0]][0].toLowerCase()}</b><span>${TIPS[weak[0]][1]}</span><span class="qo"><button class="btn sm" data-act="golesson" data-k="${les}">${ico('book')}${LESSONS[les].name}</button><button class="btn sm" data-act="brief" data-k="${nx[1]}">${ico('target')}${DR[nx[1]][0]}</button></span></div>` : ''}
  <h2>Skills</h2><p class="muted">Your last 30 choices of each kind. Only those you made before seeing the answer count.</p><div class="bars">${sk.map(([k, g, n]) => barRow(TIPS[k][0], g, n)).join('')}</div>
  ${
    Object.keys(prog.mem).length
      ? `<h2>Memory</h2><div class="bars">${Object.entries(prog.mem)
          .filter(([k]) => Track.KINDS[k])
          .map(([k, v]) => barRow(Track.KINDS[k], v[0], v[1]))
          .join('')}</div>`
      : ''
  }
  ${by.length ? `<h2>By role</h2><div class="bars">${by.map(([k, l]) => barRow(`${k} rounds won`, l.filter(x => x.won).length, l.length)).join('')}</div>` : ''}
  ${
    r.length
      ? `<h2>Recent rounds</h2><table class="plain"><tr><th>Role</th><th>Result</th><th>Attackers' points</th><th>Good plays</th></tr>${r
          .slice(-8)
          .reverse()
          .map(
            x =>
              `<tr><td>${x.role}</td><td><span class="gr ${x.won ? 'best' : 'bad'}">${x.won ? 'Won' : 'Lost'}</span></td><td>${x.att}</td><td>${good(x)}</td></tr>`
          )
          .join('')}</table>`
      : '<p class="none">Play a round to see how you are doing.</p>'
  }</div></div>`;
}
