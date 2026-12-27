/* ---------- the coach's panel ---------- */
let boxW = 900;
const tipBox = k => (TIPS[k] ? `<div class="tip"><b>${TIPS[k][0]}</b>${TIPS[k][1]}</div>` : '');
const tipLine = k =>
  TIPS[k]
    ? `<button class="tip" data-act="open" data-k="tip" aria-expanded="${open.has('tip')}"><b>${ico('bulb')}${TIPS[k][0]}</b>${open.has('tip') ? `<span>${TIPS[k][1]}</span>` : ''}</button>`
    : '';
const nameOf = x =>
  x.bid !== undefined
    ? x.bid
      ? `Bid ${chips(Array(x.bid.n).fill(x.bid.t))}`
      : 'Pass'
    : x.calls
      ? x.calls.map(c => chip(c.t)).join(' and ')
      : chips(x.cards);
const five = x => Math.max(1, Math.min(99, Math.round(x * 20) * 5)),
  chance = x => (x > 0.97 ? 'almost certain' : x < 0.03 ? 'almost none' : `about ${five(x)}%`);
/* What each option costs against the best. The number counts card points, winning the round and levels together */
function optRows(S, res, n = 4, full) {
  const tied = new Set(Coach.ties(res));
  return res
    .slice(0, n)
    .map((r, i) => {
      const on = full || open.has('o' + i),
        same = tied.has(r),
        cost = i === 0 ? 'Best' : same ? 'Same' : '−' + Math.max(1, Math.round(r.loss));
      const why =
        i === 0
          ? ''
          : S.phase === 'play'
            ? Coach.whyNot(S, ME, res[0], r)
            : same
              ? 'Just as good.'
              : S.phase === 'bury'
                ? Coach.buryWhy(S, res[0], r).slice(0, 2).join(' ')
                : S.phase === 'call'
                  ? Coach.callWhy(S, res[0], r)[0]
                  : Coach.gap(res[0], r);
      return `<button data-key="o${idOf(S, r)}" data-act="open" data-k="o${i}" aria-expanded="${!!on}" class="opt ${i ? '' : 'first'}"><span class="t"><span>${nameOf(r)}</span><span class="p ${i && !same ? '' : 'gr best'}">${cost}</span></span>${on ? `<span class="w">${why} ${r.win == null ? '' : `Won ${pct(r.win)} of practice deals, with ${Math.round(r.att)} points for the attackers.`}</span>` : ''}</button>`;
    })
    .join('');
}
const optBox = (S, res, done = true) =>
  res.length < 2
    ? ''
    : `<div class="sec opts"><h3>Compared with the best${done ? '' : '<i class="dots"></i>'}</h3>${optRows(S, res)}${res[0].win == null ? '' : `<p class="win">Your chance to win this round: <b>${chance(res[0].win)}</b></p>`}${open.has('how') ? '<p class="muted">The coach plays each option out hundreds of times, with the cards you can\'t see shuffled differently each time. These are the practice deals. The number is what an option costs, counting points, winning and levels.</p>' : '<button class="link" data-act="open" data-k="how">What do the numbers mean?</button>'}</div>`;
function adviceFor(S, res) {
  const best = res[0];
  if (S.phase === 'play') {
    const e = Coach.explain(S, ME, res);
    return { t: e.title, rs: e.reasons, tip: e.tip };
  }
  if (S.phase === 'finalbid') return { t: nameOf(best), rs: Coach.explainBid(S, res), tip: '' };
  if (S.phase === 'bury') {
    const rs = Coach.explainBury(S, ME, best);
    return { t: `Bury ${chips(best.cards)}`, rs, tip: /^Empties/.test(rs[0]) ? 'void' : T.points(best.cards) ? 'lasttrick' : '' };
  }
  return { t: `Call ${nameOf(best)}`, rs: Coach.explainCall(S, best), tip: 'callfriend' };
}
function advicePanel(S, adv) {
  const a = adviceFor(S, adv.res),
    same = Coach.ties(adv.res).length,
    any = same > 1 && S.phase !== 'finalbid',
    all = any && same === adv.res.length && same > 2,
    more = a.rs.length > 2 && !open.has('more');
  return `<div class="sec rec"><h2>${a.t}</h2>${any ? `<p class="any">${ico('check')}${all ? "Any of these is fine, so don't spend long on it." : `${same === 2 ? 'One other option is' : `${same - 1} other options are`} just as good.`}</p>` : ''}${a.rs
    .slice(0, more ? 2 : 9)
    .map(x => `<p>${x}</p>`)
    .join(
      ''
    )}${more ? '<button class="link" data-act="open" data-k="more">Show more</button>' : ''}</div>${a.tip ? tipLine(a.tip) : ''}${optBox(S, adv.res, adv.done)}`;
}

/* ---------- hints that start as a question ---------- */
/* 1 a question about this trick, 2 the principle, 3 the suit or shape, 4 the card itself */
function hints(S, res) {
  const best = res[0],
    ctx = S.ctx,
    l = S.phase === 'play' && S.trick.plays.length ? S.trick : null;
  let q, where;
  if (S.phase === 'finalbid') {
    const r = AI.bidCands(S, ME)
      .filter(c => c.bid)
      .map(c => ({ c, r: AI.bidRead(S, ME, c.bid.trump) }))
      .sort((a, b) => b.r.score - a.r.score)[0].r;
    q = `Count your best trump suit. Do you have more than ${r.avg.toFixed(0)}, the average?`;
    where = best.bid ? 'Your hand is good enough to bid.' : 'Your hand is better off letting someone else choose.';
    return [q, `${TIPS.drawtrump[0]}. More trumps than average means you control the round.`, where];
  }
  if (S.phase === 'bury') {
    const v = [0, 1, 2, 3]
        .map(s => [T.suitCount(ctx, S.hands[0], s), s])
        .filter(x => x[0] && x[1] !== ctx.trump)
        .sort((a, b) => a[0] - b[0])[0],
      b = T.toCounts(best.cards),
      out = [0, 1, 2, 3].filter(s => T.suitCount(ctx, S.hands[0], s) && T.suitCount(ctx, b, s) === T.suitCount(ctx, S.hands[0], s));
    return [
      `Your shortest side suit is ${SUITS[v[1]]}, with ${v[0]}. Could you empty it?`,
      `${TIPS.void[0]}: ${TIPS.void[1]}`,
      out.length ? `Empty your ${list(out.map(Coach.sn))}.` : 'No suit is cheap to empty, so trim low cards without points.'
    ];
  }
  if (S.phase === 'call')
    return [
      'Which strong cards are you missing completely?',
      `${TIPS.callfriend[0]}: ${TIPS.callfriend[1]}`,
      `Look in ${list([...new Set(best.calls.map(c => SUITS[ctx.es[c.t]]))])}.`
    ];
  const e = Coach.explain(S, ME, res),
    s = ctx.es[best.cards[0]],
    n = best.cards.length,
    w = l && l.plays[l.best],
    B = AI.prep(S, ME).B;
  if (!l) {
    q = 'Do you hold a card nobody can beat in its suit? If so, is now the time to play it?';
    where = n > 1 ? `Lead ${T.leadName(T.decomp(ctx, best.cards))} in ${Coach.sn(s)}.` : `Lead a single from ${Coach.sn(s)}.`;
  } else {
    const o = Coach.odds(B, w.p),
      can = res.some(c => T.beats(S, c.cards) >= 0),
      wins = T.beats(S, best.cards) >= 0;
    q = `${NAMES[w.p]} is winning ${l.pts ? `${l.pts} points` : 'an empty trick'} with ${chips(w.cards)}, and is ${{ yes: 'on your side', no: 'against you', likely: 'probably with you', maybe: 'still unknown', unlikely: 'probably against you' }[o]}. ${o === 'yes' || o === 'likely' ? 'Is the trick safe enough to add points?' : can ? 'You can beat that. Is it worth it?' : 'What can you afford to lose?'}`;
    where = wins
      ? `Win it with ${s === TRUMP && l.suit !== TRUMP ? 'trumps' : Coach.sn(s)}.`
      : T.points(best.cards)
        ? 'Add points.'
        : `${o === 'yes' || o === 'likely' ? 'Your side has it' : 'Let it go'}, so play low from ${Coach.sn(s)}.`;
  }
  return [q, `${TIPS[e.tip][0]}: ${TIPS[e.tip][1]}`, where];
}
function thinkPanel(S, adv) {
  const n = adv.hint,
    h = adv.res && n ? hints(S, adv.res) : [];
  return `<div class="sec"><h2>Your move</h2>${n ? '' : '<p>Decide first. The coach will compare your play with its own.</p>'}${n && !adv.res ? '<p>Thinking<i class="dots"></i></p>' : ''}${h
    .slice(0, n)
    .map((x, i) => `<p class="hintl"><b>${i + 1}</b><span>${x}</span></p>`)
    .join(
      ''
    )}${set.coach === 'quiet' ? '' : `<button class="btn hintb" data-act="hint">${['Give me a hint', 'Another hint', 'One more hint', 'Show the best play'][n] || 'Show the best play'}</button>`}</div>`;
}

/* ---------- feedback on what you did ---------- */
function lastBox(d, past) {
  if (!d || d.forced) return '';
  if (!d.grade) return '<div class="sec"><h3>Your last play</h3><p class="muted">Checking it<i class="dots"></i></p></div>';
  const S = d.S,
    best = d.res[0],
    same = idOf(S, best) === idOf(S, d.choice),
    what = { play: 'play', bury: 'bury', call: 'call', finalbid: 'bid' }[S.phase];
  let h = `<div class="sec"><h3>Your ${past ? '' : 'last '}${what}: <span class="gr ${d.grade}">${d.label}</span></h3>`;
  const sh = d.shown && idOf(S, d.shown) !== idOf(S, d.choice) ? d.res.find(r => idOf(S, r) === idOf(S, d.shown)) : null,
    my = nameOf(d.choice),
    its = sh && nameOf(sh);
  const why = b =>
    S.phase === 'play'
      ? Coach.whyNot(S, ME, b, Object.assign({}, d.mine, d.choice, { loss: Math.max(0, d.mine.loss - b.loss) }))
      : S.phase === 'bury'
        ? Coach.buryWhy(S, b, d.mine).slice(0, 3).join('</p><p>')
        : S.phase === 'call'
          ? Coach.callWhy(S, b, d.mine, 1).join('</p><p>')
          : Coach.gap(b, d.mine);
  if (same && sh) {
    if (close(sh))
      h += `<p>You chose ${my}. The coach suggested ${its}. After ${best.n} practice deals the two are too close to separate, so either is fine.</p>`;
    else
      h += `<p>You chose ${my}, and it turned out better than the coach's suggestion of ${its}.${S.phase === 'play' ? '' : ' ' + Coach.gap(best, sh)}</p>${
        S.phase === 'play'
          ? `<p><b>What was wrong with the suggestion:</b> ${Coach.whyNot(S, ME, best, sh)}</p>`
          : S.phase === 'call'
            ? Coach.callWhy(S, best, sh)
                .slice(0, -1)
                .map(x => `<p>${x}</p>`)
                .join('')
            : ''
      }<p class="muted">The suggestion is made from fewer practice deals, so a longer check can overturn it.</p>`;
  } else if (same)
    h +=
      S.phase === 'play' && d.why
        ? `<p>${d.shown || d.aided ? '' : '<b>You found it yourself.</b> '}${d.why}</p>`
        : `<p>${my} was ${d.shown ? "the coach's pick too" : 'the best choice, and you found it yourself'}.</p>`;
  else if (d.grade === 'best') h += `<p>You chose ${my}. ${its ? `The coach suggested ${its}. ` : ''}Yours was as good as anything available.</p>`;
  else {
    const b = sh && close(sh) ? sh : best;
    h += `<p>You chose ${my}. The coach ${sh && sh !== b ? `suggested ${its} at first, but a longer check prefers ${nameOf(b)}` : `preferred ${nameOf(b)}`}.</p><p>${why(b)}</p>`;
    if (past && S.phase === 'play' && d.grade !== 'good') h += tipBox(d.tip);
  }
  return h + '</div>';
}
const roleBox = S => {
  const l = S.calls.filter(c => c.by < 0 && S.hands[0][c.t]).map(c => c.t),
    D = NAMES[S.declarer];
  return `<div class="sec"><h3>${l.length ? `You could join ${D}` : 'You are an attacker'}</h3><p>${l.length ? `You hold ${chips(l)}. The first player to play a called card becomes ${D}'s friend, even if they discard it. If someone else gets there first, you are an attacker.${l.length > 1 ? ' Play only one of them, or you fill both spots and it becomes two against four.' : ''}` : "You hold neither called card, so you can't become a friend."}</p></div>`;
};
function coachPanel() {
  const S = G.S,
    mine = S.turn === ME && !G.show && !G.stage;
  let h = '';
  if (S.auto && (S.phase === 'deal' || S.phase === 'finalbid'))
    return `<div class="sec"><h2>The deal</h2><p>${S.auto.n ? 'You will be the declarer. Watch which suit grows longest, because it will be trump.' : 'Everyone gets 35 cards. Players bid for trump as their cards arrive, and the highest bidder becomes the declarer.'}</p></div>`;
  if (G.stage === 'kitty') {
    const pc = T.points(S.pickup),
      tr = S.pickup.filter(t => S.ctx.es[t] === TRUMP).length;
    return `<div class="sec"><h2>The kitty</h2><p>It holds ${tr ? pl(tr, 'trump') : 'no trumps'} and ${pc ? pl(pc, 'point') : 'no points'}.</p><p>${S.declarer === ME ? 'It joins your hand. You then bury any six cards.' : `${NAMES[S.declarer]} adds it to their hand, then buries any six cards in secret. Remember these: whatever isn't buried is in ${NAMES[S.declarer]}'s hand.`}</p>${S.ctx.trump < 0 ? `<p>There is <b>no trump suit</b> this round. Only ${lvl(S.ctx.level)}s and jokers are trumps, about 4 each, so Aces and long suits are worth more.</p>` : ''}</div>`;
  }
  if (G.stage === 'final') {
    const R = S.result;
    return `<div class="sec"><h2>The buried cards</h2><p>${R.kittyBonus ? `The last trick was won with ${pl(R.mult === 2 ? 1 : R.mult / 2, 'card')}, so the ${R.kittyPts} buried points count ${R.mult} times.` : 'Buried points only count if an attacker wins the last trick.'}</p></div>`;
  }
  if (G.stage === 'called') return roleBox(S);
  if (G.stage === 'mycall')
    return G.last.grade ? lastBox(G.last) + optBox(G.last.S, G.last.res) : '<div class="sec"><h3>Checking your call<i class="dots"></i></h3></div>';
  if (S.phase === 'deal') {
    const a = Coach.bidAdvice(S, 0);
    return set.coach !== 'guide'
      ? '<div class="sec"><h2>Bidding</h2><p>Count your trumps as they arrive. Bid when you have more than average.</p></div>'
      : `<div class="sec rec"><h2>${a.pick ? 'You should bid' : 'Wait for a better hand'}</h2><p>${a.html}</p>${(a.rows || []).map(r => `<p>${r.tx}</p>`).join('')}</div>`;
  }
  if (S.phase === 'play' && S.trickNo === 0 && S.declarer !== 0 && !S.friend[0]) h += roleBox(S);
  if ((mine || S.phase === 'finalbid') && G.adv) {
    if (!canShow()) h += thinkPanel(S, G.adv);
    else h += G.adv.res ? advicePanel(S, G.adv) : '<div class="sec"><h3>Thinking<i class="dots"></i></h3></div>';
  }
  const l = G.last;
  if (set.coach !== 'quiet' && l && !l.forced && (!mine || l.grade === 'weak' || l.grade === 'bad')) h += lastBox(l);
  if (G.take && !mine && (!G.show || G.show.fx === 2))
    h += `<div class="sec"><h3>What you learned</h3>${G.take.items
      .slice(0, 3)
      .map(x => `<p>${x}</p>`)
      .join('')}</div>`;
  return h || `<p class="muted">${set.coach === 'quiet' ? 'The coach will go through your plays after the round.' : ''}</p>`;
}

/* ---------- the other two tabs ---------- */
function trackPanel(S) {
  if (!S.ctx) return '<p class="muted">The tracker starts once trump is set.</p>';
  const { u } = AI.unseen(S, 0),
    ctx = S.ctx,
    p = Track.points(S),
    R = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  const mark = set.outs === 'mark',
    seen = !mark || G.markSeen === S.trickNo + 1,
    all = Track.suits(S),
    side = all.filter(s => s !== TRUMP),
    top = s => ctx.by[s][ctx.by[s].length - 1],
    out = ctx.by[TRUMP].reduce((a, t) => a + u[t], 0),
    dry = Track.finished(S),
    me = S.declarer === ME;
  const v = [1, 2, 3, 4, 5]
    .map(i => [i, all.filter(s => S.voids[i][s]), all.filter(s => !S.voids[i][s] && S.maxT[i][s] < 2)])
    .filter(x => x[1].length || x[2].length);
  const runs = `<div class="sec"><h3>${mark ? 'Your marks' : 'Run out of'}</h3>${mark && !seen ? '<p>Tap a player\'s name to mark a suit they have run out of.</p><button class="btn sm" data-act="markcheck">Check my marks</button>' : mark ? markCheck(S) : v.length ? v.map(([i, l, m]) => `<div class="ro"><b>${NAMES[i]}</b><span>${l.map(s => badge(S, s)).join('')}${m.length ? `<span class="muted">no pairs in ${list(m.map(Track.outOf))}</span>` : ''}</span></div>`).join('') : '<p class="muted">Nobody has shown this yet.</p>'}${seen && dry.length ? `<p class="dry">No ${list(dry.map(Track.outOf))} left outside your hand.</p>` : ''}</div>`;
  const budget = S.calls.length
    ? `<div class="sec"><h3>Points</h3><p>${p.need ? `Attackers need <b>${p.need}</b> more from <b>${p.left}</b> left.` : `Attackers have reached ${S.rules.target}.`}</p><p>You hold <b>${p.own}</b>${me ? ` and buried <b>${p.buried}</b>` : ''}, so <b>${p.out}</b> ${me ? 'are with others' : 'are with others or buried'}.</p></div>`
    : '';
  if (!seen)
    return runs + '<p class="muted">High cards, trumps and points appear after you check your marks. Try to keep them in your head first.</p>';
  return `${runs}<div class="sec"><h3>High cards still out</h3><div class="hi">${side.map(s => `<div>${chip(top(s))}<b>${u[top(s)]}</b></div>`).join('')}<div>${chip(T.BJ).replace('Big joker', 'Big')}<b>${u[T.BJ]}</b></div><div>${chip(T.SJ).replace('Small joker', 'Small')}<b>${u[T.SJ]}</b></div></div><p>Not counting yours. At 0, the next card down is the highest.</p></div>
  <div class="sec"><h3>Trumps</h3><p><b>${out}</b> still out${me ? '' : ' or buried'}, and you hold <b>${T.suitCount(ctx, S.hands[0], TRUMP)}</b>.</p></div>${budget}
  <div class="sec"><button class="link" data-act="open" data-k="all" aria-expanded="${open.has('all')}">${open.has('all') ? 'Hide every card' : 'Show every card'}</button>${
    open.has('all')
      ? `<table class="cnt" style="margin-top:9px"><tr><th></th>${[0, 1, 2, 3].map(s => `<th>${Coach.suit(s)}</th>`).join('')}</tr>${R.map(
          r =>
            `<tr><th>${T.RN(r)}</th>${[0, 1, 2, 3]
              .map(s => {
                const t = T.type(s, r);
                return `<td class="${ctx.es[t] === TRUMP ? 't' : ''} ${u[t] ? '' : 'z'}">${u[t]}</td>`;
              })
              .join('')}</tr>`
        ).join('')}</table>`
      : ''
  }</div>`;
}
function logPanel(S) {
  const l = S.history.slice().reverse();
  return l.length
    ? l
        .map(
          (tr, i) =>
            `<div class="sec"><h3>Trick ${l.length - i}: ${NAMES[tr.plays[tr.best].p]} won ${tr.pts}</h3>${tr.plays.map((x, k) => `<div>${k === tr.best ? '<b>' : ''}${NAMES[x.p]}${k === tr.best ? '</b>' : ''} ${chips(x.cards)}</div>`).join('')}</div>`
        )
        .join('')
    : '<p class="muted">No tricks yet.</p>';
}
const TABS = () => [
  ['coach', 'Coach'],
  ...(set.tracker === 'yes'
    ? [
        ['track', 'Tracker'],
        ['log', 'Tricks']
      ]
    : [])
];
const panelBody = () => {
  if (!TABS().some(x => x[0] === ptab)) ptab = 'coach';
  return G.mem
    ? '<p class="muted">Covered during the memory check.</p>'
    : ptab === 'coach'
      ? coachPanel()
      : ptab === 'track'
        ? trackPanel(G.S)
        : logPanel(G.S);
};
function renderPanel() {
  const e = $('.pbody');
  if (e && G) patch(e, panelBody());
  if (phone()) renderHand();
}
function renderHand() {
  const e = $('.handbox');
  if (e && G && tab === 'play') {
    boxW = e.clientWidth - 14;
    patch(e, handArea());
    roam();
  }
}

/* ---------- your hand and its buttons ---------- */
/* phone: one line from the coach, which opens the full panel */
function coachBar() {
  const S = G.S,
    mine = S.turn === ME && !G.show && !G.stage,
    l = G.last;
  let t = '',
    w = 'Notes';
  if (G.stage || (S.auto && (S.phase === 'deal' || S.phase === 'finalbid'))) {
    t =
      G.stage === 'kitty'
        ? 'About the kitty'
        : G.stage === 'final'
          ? 'The buried cards'
          : G.stage === 'mycall'
            ? l.grade
              ? `Your call: <span class="gr ${l.grade}">${l.label}</span>`
              : 'Checking your call<i class="dots"></i>'
            : G.stage
              ? 'Which side are you on?'
              : 'Dealing the cards';
    w = 'More';
  } else if (S.phase === 'deal') {
    t = set.coach !== 'guide' ? 'Dealing' : Coach.bidAdvice(S, 0).pick ? 'You should bid' : 'Wait for a better hand';
    w = 'Why';
  } else if ((mine || S.phase === 'finalbid') && G.adv) {
    if (!canShow()) {
      t = 'Your move';
      w = set.coach === 'quiet' ? 'Notes' : 'Hint';
    } else if (!G.adv.res) t = 'Thinking<i class="dots"></i>';
    else {
      t = S.phase === 'bury' ? 'The coach has picked six' : adviceFor(S, G.adv.res).t;
      w = 'Why';
    }
  } else if (G.show) {
    if (set.coach !== 'quiet' && l && !l.forced && (l.grade === 'weak' || l.grade === 'bad')) {
      t = `Your play: <span class="gr ${l.grade}">${l.label}</span>`;
      w = 'Why';
    } else t = G.show.fx === 2 ? `${NAMES[G.show.plays[G.show.best].p]} won the trick` : '&nbsp;';
  } else t = `${NAMES[S.turn] || ''} ${S.turn > 0 ? 'is thinking' : ''}`;
  return `<button class="cbar" data-act="sheet"><span>${ico('bulb')}${t}</span><i>${w}</i></button>`;
}
const sameSel = cs =>
  selCards(G.sel).join() ===
  cs
    .slice()
    .sort((a, b) => a - b)
    .join();
/* The row of buttons keeps its shape while you choose cards, so nothing moves under your finger */
function actions(S, mine, active) {
  const ph = phone(),
    msg = (t = '', c = '') => `<div class="msg ${c}">${t}</div>`,
    canUndo = G.snaps.length && (!G.stage || G.stage === 'mycall') && S.phase !== 'done',
    undo =
      ph && S.phase === 'call'
        ? ''
        : `<button class="btn undo" data-act="undo" title="Shortcut: ${keyName(keyFor('undo'))}" ${canUndo ? '' : 'disabled'}>${ph ? 'Undo' : 'Take back'}</button>`;
  const quick = G.settled && S.phase === 'play' ? `<button class="btn" data-act="fast">${ph ? 'Skip to end' : 'Finish quickly'}</button>` : '';
  if (S.auto && (S.phase === 'deal' || S.phase === 'finalbid')) return msg() + '<button class="btn" data-act="skipdeal">Skip the deal</button>';
  if (G.stage)
    return (
      msg() +
      (ph && (set.pause === 'yes' || G.stage === 'mycall')
        ? `<button class="btn go" data-act="stage">${G.stage === 'kitty' && S.declarer === ME ? 'Take the kitty' : 'Continue'}</button>`
        : '')
    );
  if (S.phase === 'deal' || S.phase === 'finalbid') {
    const o = T.bidOptions(S, 0),
      seen = new Set(),
      bids = o
        .filter(b => !seen.has(b.t) && seen.add(b.t))
        .map(b => {
          const m = o.filter(x => x.t === b.t).pop();
          return `<button class="btn" data-act="bid" data-t="${m.t}" data-n="${m.n}">Bid ${chips(Array(m.n).fill(m.t))}</button>`;
        })
        .join('');
    return (
      msg(S.fixedDeclarer >= 0 ? 'Bid to choose the trump suit.' : 'Bid to become the declarer.') +
      bids +
      (S.phase === 'deal'
        ? `<button class="btn" data-act="pause">${G.paused ? 'Resume dealing' : 'Pause'}</button><button class="btn" data-act="skipdeal">Finish the deal</button>`
        : '<button class="btn go" data-act="pass">Pass</button>')
    );
  }
  if (S.phase === 'call' && mine) {
    const known = canShow() && G.adv.res,
      c =
        G.calls && !(G.calls.auto && known)
          ? G.calls
          : (G.calls = known
              ? G.adv.res[0].calls.map(x => ({ t: x.t }))
              : [0, 1].map(i => {
                  const s = [0, 1, 2, 3].filter(s => s !== S.ctx.trump)[i];
                  return { t: T.type(s, S.ctx.level === 14 ? 13 : 14) };
                }));
    if (!known) c.auto = c.auto !== false;
    else if (idOf(S, { calls: c }) === G.adv.pick) G.adv.held = true;
    return msg('Choose the two cards to call.') + c.map(callBtn).join('') + undo + '<button class="btn go" data-act="docall">Call friends</button>';
  }
  if (active) {
    const c = check(),
      shown = canShow(),
      got = shown && G.adv.res && sameSel(G.adv.res[0].cards),
      help =
        set.coach === 'quiet' && !shown
          ? ''
          : `<button class="btn hintb ${got ? 'used' : ''}" data-act="usebest" ${got ? 'disabled' : ''} title="Shortcut: ${keyName(keyFor('hint'))}">${shown ? (ph || document.body.classList.contains('narrow') ? 'Use pick' : "Select coach's pick") : 'Hint'}</button>`;
    return (
      msg(c.ok ? c.warn || (ph ? c.txt : '') : c.why, !c.ok && G.sel.size ? 'bad' : '') +
      undo +
      (ph ? '' : quick) +
      `<button class="btn clr" data-act="clear" ${G.sel.size ? '' : 'disabled'}>Clear</button>` +
      help +
      `<button class="btn go main" data-act="doplay" ${c.ok ? '' : 'disabled'}>${ph ? (S.phase === 'bury' ? 'Bury' : c.warn ? 'Throw' : 'Play') : c.ok ? c.txt : S.phase === 'bury' ? 'Bury 6 cards' : 'Play'}</button>`
    );
  }
  if (ph && G.show && set.pause === 'yes') return msg() + quick + undo + '<button class="btn go main" data-act="cont">Continue</button>';
  return msg(G.show ? '' : S.phase === 'play' && S.turn > 0 ? `${NAMES[S.turn]} is thinking.` : '', 'muted') + undo + quick;
}
function handArea() {
  const S = G.S,
    ctx = S.ctx || T.makeCtx(T.bidLevel(S), S.bid ? S.bid.trump : -1),
    mine = S.turn === ME && !G.show && !G.stage,
    active = mine && (S.phase === 'play' || S.phase === 'bury'),
    known = active && canShow() && G.adv.res;
  const rec = known ? T.toCounts(G.adv.res[0].cards) : null,
    eq =
      known && S.phase === 'play'
        ? new Set(
            Coach.ties(G.adv.res)
              .slice(1)
              .flatMap(r => r.cards)
          )
        : null,
    a = actions(S, mine, active);
  let mh = S.hands[0];
  if (G.stage === 'kitty' && S.declarer === ME) {
    mh = Uint8Array.from(mh);
    for (const t of S.pickup) mh[t]--;
  }
  const l = active && S.phase === 'play' ? lead(S) : null,
    dim = l && T.suitCount(ctx, S.hands[0], l.suit) >= l.n ? t => ctx.es[t] !== l.suit : null,
    fr = S.phase === 'bury' && mine ? T.toCounts(S.pickup) : null;
  return (
    (phone() ? coachBar() : '') +
    `<div class="hand" role="group" aria-label="Your hand">${G.stage === 'final' ? '' : handHTML(ctx, mh, G.sel, { width: boxW, rec, eq, fresh: fr, dim })}</div><div class="act">${a}</div>`
  );
}
