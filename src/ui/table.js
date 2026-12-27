/* ---------- table ---------- */
const SEATS = [
    [50, 93],
    [88, 70],
    [86, 15],
    [50, 9],
    [14, 15],
    [12, 70]
  ],
  PLAYS = [
    [50, 74],
    [71, 51],
    [72, 31],
    [50, 28],
    [28, 31],
    [29, 51]
  ];
const SEATS_P = [
    [50, 95],
    [84, 58],
    [84, 9],
    [50, 9],
    [16, 9],
    [16, 58]
  ],
  PLAYS_P = [
    [50, 74],
    [83, 80],
    [83, 32],
    [50, 32],
    [17, 32],
    [17, 80]
  ];
const PAN = [0, 0.5, 0.45, 0, -0.45, -0.5]; // where each seat is heard, left to right
const FROM = [
  [0, 90],
  [120, 20],
  [110, -40],
  [0, -90],
  [-110, -40],
  [-120, 20]
];
const lvl = l => T.RN(l),
  plate = c =>
    c.trump < 0
      ? `No trump suit: only ${lvl(c.level)}s and jokers`
      : `${Coach.suit(c.trump)} ${Cap(SUITS[c.trump])} are trump, level ${lvl(c.level)}`;
const SIDE = { D: ['shield', 'Defender'], A: ['sword', 'Attacker'], '': ['what', 'Side unknown'] };
const bidText = S => (S.bid ? `${NAMES[S.bid.p]} bid ${chips(Array(S.bid.n).fill(S.bid.t))}` : 'No bids yet');
/* while a trick is being counted, its points are not in the totals yet */
function scoreNow(S) {
  const w = G.show && G.show.fx !== 2 ? G.show : null;
  if (!w || !w.pts) return Track.points(S);
  const V = Object.assign({}, S, { pts: S.pts.slice() });
  V.pts[w.plays[w.best].p] -= w.pts;
  const p = Track.points(V);
  p.left += w.pts;
  return p;
}
function hud(S) {
  const c = S.ctx,
    L = c ? c.level : T.bidLevel(S),
    tr = c ? c.trump : S.bid ? S.bid.trump : -2,
    inPlay = S.phase === 'play' || S.phase === 'done',
    ph = phone(),
    trick = Math.max(1, S.trickNo + (G.show || S.phase === 'done' ? 0 : 1));
  const name = tr >= 0 ? Cap(SUITS[tr]) : tr === -1 ? 'No trump suit' : 'No bid',
    under = tr === -1 ? `Only ${lvl(L)}s and jokers` : `${c ? 'Trump, level' : tr > -2 ? 'Bid, level' : 'Level'} ${lvl(L)}`;
  const blind = `<div class="blind ${tr === -1 ? 'nt' : ''}"><div class="disc ${tr >= 0 ? 'k' + tr : 'kj'}">${tr >= 0 ? Coach.suit(tr) : tr === -1 ? ico('aX') : '<span class="big" style="text-shadow:none">?</span>'}</div><div><div class="big">${name}</div>${under}</div></div>`;
  let race = '';
  if (inPlay) {
    const p = scoreNow(S),
      sure = S.phase === 'done' || S.calls.every(k => k.by >= 0),
      tg = S.rules.target,
      b = S.rules.band,
      top = tg + b,
      w = x => Math.min(100, (x / top) * 100),
      ticks = [];
    for (let x = b; x < top; x += b) ticks.push(`<b class="${x === tg ? 'goalt' : ''}" style="left:${w(x)}%"></b>`);
    const next = p.att >= tg ? `${(Math.floor((p.att - tg) / b) + 1) * b + tg - p.att} more for a level` : `${p.need} more needed`;
    race = `<div class="race ${sure ? '' : 'unk'}" aria-label="${sure ? 'Attackers' : 'Everyone not yet known as a defender'}: ${p.att} of ${tg} points"><div class="rt">${sure ? ico('sword') + 'Attackers' : ico('what') + 'Others'}</div><div class="rn"><span class="num" data-side="a">${p.att}</span><span class="of">/ ${tg}</span></div><div class="bar"><i style="width:${w(p.att)}%"></i>${ticks.join('')}</div><div class="rf">${ph || S.phase === 'done' ? '' : `${next}. ${p.left} left`}</div></div>`;
    if (!ph) race += `<div class="box defs">${ico('shield')}Defenders <span class="num" data-side="d">${p.def}</span></div>`;
  }
  if (ph)
    return `<div class="hud panel">${blind}${race || `<div class="say">${S.phase === 'bury' || S.phase === 'call' ? `${NAMES[S.declarer]} ${S.declarer ? 'is' : 'are'} the declarer` : bidText(S)}</div>`}<button class="btn" data-act="menu" aria-label="Options">${ico('gear')}</button></div>${inPlay ? `<div class="calls">${S.calls.map(k => `<span>${chip(k.t)} ${k.by >= 0 ? `<b class="ok">${NAMES[k.by]}</b>` : 'not played'}</span>`).join('')}<span>Trick ${trick}</span></div>` : ''}`;
  const mid = inPlay
    ? race +
      `<div class="box fr">${S.calls.map(k => `<div>${card(k.t, { small: true })}${k.by >= 0 ? `<span class="ok">${NAMES[k.by]} played it</span>` : 'Not played yet'}</div>`).join('')}</div>`
    : `<div class="box goal">${S.phase === 'deal' || S.phase === 'finalbid' ? bidText(S) : `${NAMES[S.declarer]} ${S.declarer ? 'is' : 'are'} the declarer`}</div>`;
  return `<div class="hud panel">${blind}${mid}<div class="two">${inPlay ? `<div class="box">Trick<span class="num">${trick}</span></div>` : ''}<button class="btn" data-act="menu">${ico('gear')}Options</button></div></div>`;
}

const ODDS = { likely: 'Likely ally', maybe: 'Maybe ally', unlikely: 'Unlikely ally' };
/* how each face feels about the trick that just ended */
function mood(i) {
  const s = G.show;
  if (!s || s.fx !== 2) return G.S.phase === 'done' && G.stage !== 'final' ? 'ok' : 'ok';
  const w = s.plays[s.best].p,
    S = G.S;
  if (i === w) return 'happy';
  if (S.friend[i] && S.friend[w]) return s.pts ? 'happy' : 'ok';
  const gave = s.plays.find(x => x.p === i);
  return gave && T.points(gave.cards) >= 10 && S.friend[i] !== S.friend[w] ? 'sad' : s.ruffed && s.pts >= 20 ? 'wow' : 'ok';
}
function seat(S, i, SE, B) {
  const show = G.show,
    sure = S.phase === 'done' || (S.calls.length && S.calls.every(c => c.by >= 0)),
    pl2 = S.phase === 'play' || S.phase === 'done';
  let role = '',
    k = '';
  if (S.declarer === i && S.phase !== 'deal' && S.phase !== 'finalbid') {
    role = 'Declarer';
    k = 'D';
  } else if (S.friend[i]) {
    role = 'Friend';
    k = 'D';
  } else if (sure) {
    role = 'Attacker';
    k = 'A';
  } else if (!i && S.phase === 'play') {
    const open = S.calls.some(c => c.by < 0 && S.hands[0][c.t]);
    role = open ? 'Friend?' : 'Attacker';
    k = open ? '' : 'A';
  }
  const m = pl2
    ? B && !role && i
      ? ODDS[Coach.odds(B, i)] || (S.pts[i] ? pl(S.pts[i], 'point') : '')
      : role === 'Friend?'
        ? 'Could join'
        : S.pts[i]
          ? pl(S.pts[i], 'point')
          : ''
    : S.bid && S.bid.p === i
      ? `Bid ${chips(Array(S.bid.n).fill(S.bid.t))}`
      : S.phase === 'deal'
        ? pl(S.handN[i], 'card')
        : `Level ${lvl(S.levels[i])}`;
  const mark = i && set.outs === 'mark' && S.phase === 'play',
    n = Math.ceil(S.handN[i] / 7),
    at = `left:${SE[i][0]}%;top:${SE[i][1]}%`,
    crown = S.declarer === i && k === 'D';
  const held =
    i && S.handN[i]
      ? `<div data-key="held${i}" class="held" aria-hidden="true" style="${at}">${Array.from({ length: n }, (_, j) => `<span data-key="b${j}" class="bcard mini" style="--tilt:${((j - (n - 1) / 2) * 7).toFixed(1)}deg;--dy:${Math.abs(j - (n - 1) / 2) * -1.5}px">${cback}</span>`).join('')}</div>`
      : '';
  return `${held}<div data-key="seat${i}" ${mark ? `data-act="marker" data-k="${i}" role="button" tabindex="0" aria-label="Mark what ${NAMES[i]} has run out of"` : ''} class="seat ${k} ${set.heads === 'yes' ? 'hd' : ''} ${show && show.plays[show.best].p === i ? 'won' : ''} ${!show && S.turn === i ? 'turn' : ''}" style="${at}">${set.heads === 'yes' ? `<img class="head" alt="" src="${Faces.svg(i, mood(i))}">` : ''}<div class="tok t${k || 'U'}" data-key="tok${k}" role="img" aria-label="${crown ? 'Declarer' : SIDE[k][1]}" title="${crown ? 'Declarer' : SIDE[k][1]}">${ico(SIDE[k][0])}${crown ? ico('crown') : ''}</div><div><span class="nm">${NAMES[i]}</span>${m ? `<div class="m">${m}</div>` : ''}</div>${outBadges(S, i)}</div>`;
}
/* the cards of one trick, in front of the players who played them */
function trickCards(S, tr, no, PL, { live, show } = {}) {
  const ph = phone(),
    np = show && show.pts ? tr.plays.reduce((a, x) => a + x.cards.filter(t => PT[t]).length, 0) : 0,
    gap = Math.min(150, 1300 / Math.max(1, np));
  let sc = 0;
  if (live) tr.gap = gap;
  return tr.plays
    .map((x, k) => {
      const n = x.cards.length,
        sm = vh() <= 790 ? 5 : 0,
        ov = n < 2 ? 0 : ph ? Math.min(-13, 74 / (n - 1) - 37) : n > 8 ? -33 + sm : n > 4 ? -28 + sm : -21 + sm,
        key = no + '.' + k;
      if (live && k === tr.plays.length - 1 && G.entered !== key) {
        G.entered = key;
        const l = tr.plays[0];
        if (!show || show.fx !== 2)
          Sound.play('card', { n, pan: PAN[x.p], ruff: k > 0 && k === tr.best && S.ctx.es[x.cards[0]] === TRUMP && S.ctx.es[l.cards[0]] !== TRUMP });
      }
      return `<div data-key="pl${key}" data-p="${x.p}" class="pl ${k === tr.best ? 'best' : ''} ${x.p && live ? 'enter' : ''}" style="left:${PL[x.p][0]}%;top:${PL[x.p][1]}%;--fx:${FROM[x.p][0]}px;--fy:${FROM[x.p][1]}px">${x.cards
        .slice()
        .sort(byPower(S.ctx))
        .map((t, j) =>
          card(t, {
            small: true,
            n: j,
            ml: j ? ov : 0,
            under: j < n - 1,
            tilt: n > 1 ? ((j - (n - 1) / 2) * Math.min(4, 14 / n)).toFixed(1) : 0,
            sd: show && show.fx !== 2 && PT[t] ? 560 + sc++ * gap : undefined
          })
        )
        .join('')}${k === 0 ? '<span class="led">Led</span>' : ''}</div>`;
    })
    .join('');
}
/* cards shown to everyone: the kitty, the call, and the buried cards at the end */
function stageHTML(S) {
  const k = G.stage,
    D = NAMES[S.declarer],
    me = S.declarer === ME,
    R = S.result,
    cs = (k === 'kitty' ? S.pickup : k === 'final' ? S.kitty : S.calls.map(c => c.t)).slice();
  if (k === 'kitty' || k === 'final') cs.sort(byPower(S.ctx));
  const held = S.calls.filter(c => S.hands[0][c.t]).map(c => c.t),
    title = { kitty: 'The kitty', final: `${me ? 'You' : D} buried` }[k] || (me ? 'You called' : `${D} calls`);
  const text =
    k === 'kitty'
      ? me
        ? 'You are the declarer, so it is yours'
        : `${D} is the declarer and picks it up`
      : k === 'final'
        ? R.kittyBonus
          ? `Attackers won the last trick: <span class="bonus">${R.kittyPts} × ${R.mult} = +${R.kittyBonus}</span>`
          : R.kittyPts
            ? `Defenders won the last trick and kept these ${R.kittyPts} points safe`
            : 'No points were buried, so there is no bonus'
        : k === 'mycall'
          ? G.last && G.last.grade
            ? ''
            : "Comparing it with the coach's call"
          : held.length
            ? `You hold ${chips(held)}. Play ${held.length > 1 ? 'one' : 'it'} first and you join ${D}`
            : 'You hold neither, so you are an attacker';
  return `<div class="kshow ${k}"><span class="big">${title}</span><div class="crow">${cs.map((t, i) => `<span class="kc" style="--i:${i}"><span class="bcard">${cback}</span>${card(t, { small: true, n: i })}</span>`).join('')}</div><p>${text}</p>${(set.pause === 'yes' || k === 'mycall') && !phone() ? `<button class="btn go" data-act="stage">${k === 'kitty' && me ? 'Take the kitty' : 'Continue'}</button>` : ''}</div>`;
}
function table(S) {
  const ph = phone(),
    SE = ph ? SEATS_P : SEATS,
    show = G.show,
    tr = show || (G.stage === 'final' ? null : S.trick),
    B = S.phase === 'play' && S.calls.some(c => c.by < 0) && set.reads === 'yes' ? AI.prep(S, 0).B : null,
    last = tr && tr.plays.length && !S.handN[tr.plays[0].p];
  let h = '',
    mid = '';
  for (let i = 0; i < 6; i++) h += seat(S, i, SE, B);
  if (S.phase !== 'bury' && S.phase !== 'done' && G.stage !== 'kitty')
    h += `<div data-key="kitty" class="kpile" title="The kitty: six cards face down"><span class="bcard mini">${cback}</span><span class="bcard mini">${cback}</span><span class="bcard mini">${cback}</span><b>Kitty</b></div>`;
  if (tr && !G.stage) h += trickCards(S, tr, S.trickNo - (show ? 1 : 0), ph ? PLAYS_P : PLAYS, { live: true, show });
  if (last) h += '<div class="lastt">Last trick</div>';
  if (G.stage) mid = stageHTML(S);
  else if (S.phase === 'deal')
    mid = `<span class="bcard deck" id="deck">${cback}</span><span class="big">Dealing</span><span class="num">${S.dealt}</span>`;
  else if (S.phase === 'finalbid') mid = '<span class="big">Last chance to bid</span>';
  else if (S.phase === 'bury' || S.phase === 'call')
    mid = S.turn
      ? `<span class="big">${NAMES[S.turn]} is ${S.phase === 'bury' ? 'burying six cards' : 'choosing two cards to call'}</span>`
      : S.phase === 'bury'
        ? '<span class="big">Bury six cards</span>Kitty cards have a green edge'
        : '<span class="big">Call your two friends</span>';
  else if (show) {
    const over = show.fx === 2;
    mid = `${ph ? '' : `<span class="big">${over ? NAMES[show.plays[show.best].p] + ' won' : '&nbsp;'}</span>`}${show.pts ? `<span class="num ${over || show.sum ? '' : 'wait'}" id="tally">${over ? show.pts : show.sum || 0}</span><br>` : ''}${set.pause === 'yes' && !ph ? `<button class="btn go" data-act="cont">Continue</button>${showSpace() ? `<small>or press ${keyName(keyFor('next'))}</small>` : ''}` : ''}`;
  } else if (tr && tr.plays.length) mid = tr.pts ? `<span class="num">${tr.pts}</span>` : '';
  else if (tr) mid = `<span class="big">${S.turn ? NAMES[S.turn] + ' leads' : 'Your lead'}</span>`;
  return `<div class="tray" ${show ? 'data-act="cont"' : G.stage ? 'data-act="stage"' : ''}><div class="mid ${G.stage ? 'stage' : S.phase === 'play' ? '' : 'wide'}">${mid}</div>${h}</div>`;
}
const showSpace = () => !coarse() && prog.rounds.length < 2 && G.S.trickNo < 5;
/* once every card is down, count the trick's points up, one card at a time */
function runScore() {
  const sh = G && G.show;
  if (!sh || sh.fx) return;
  sh.fx = 1;
  const g = G,
    S = G.S,
    l = [],
    here = () => G === g && G.show === sh;
  for (const x of sh.plays) for (const t of x.cards.slice().sort(byPower(S.ctx))) if (PT[t]) l.push(PT[t]);
  const w = sh.plays[sh.best].p,
    end = () => {
      sh.fx = 2;
      if (w === ME) Sound.play('mine');
      render();
      const o = $(`[data-side=${S.friend[w] ? 'd' : 'a'}]`);
      if (o && l.length) {
        o.classList.remove('hit');
        void o.offsetWidth;
        o.classList.add('hit');
      }
    };
  if (still())
    return setTimeout(() => {
      if (here()) end();
    }, 0);
  if (!l.length)
    return setTimeout(() => {
      if (here()) end();
    }, 320);
  let sum = 0;
  l.forEach((v, i) =>
    setTimeout(
      () => {
        if (!here()) return;
        sum += v;
        sh.sum = sum;
        const e = $('#tally');
        if (e) {
          e.classList.remove('wait', 'hit');
          e.textContent = sum;
          void e.offsetWidth;
          e.classList.add('hit');
        }
        Sound.play('chip', { i });
        if (i === l.length - 1)
          setTimeout(() => {
            if (here()) end();
          }, 220);
      },
      600 + i * sh.gap
    )
  );
}

/* ---------- keeping track ---------- */
const outIcon = (S, s) => (s === TRUMP ? (S.ctx.trump < 0 ? ico('aX') : Coach.suit(S.ctx.trump)) : Coach.suit(s));
const myMarks = i => (G.marks = G.marks || {})[i] || (G.marks[i] = []);
const badge = (S, s, on) =>
  `<span class="ob ${s === TRUMP ? 'tr k' + (S.ctx.trump < 0 ? 'j' : S.ctx.trump) : 'k' + s} ${on ? '' : 'off'}">${outIcon(S, s)}</span>`;
function outBadges(S, i, always) {
  if ((set.outs === 'no' && !always) || !S.ctx || S.phase !== 'play') return '';
  const own = set.outs === 'mark' && !always,
    l = Track.suits(S).filter(s => (own ? i && myMarks(i).includes(s) : S.voids[i][s]));
  return l.length
    ? `<div class="outs" role="img" aria-label="${own ? 'You marked: ' : ''}out of ${list(l.map(Track.outOf))}">${l.map(s => badge(S, s)).join('')}</div>`
    : '';
}
function marker(i) {
  const S = G.S,
    m = myMarks(i);
  modal(
    `<h2>What has ${NAMES[i]} run out of?</h2><div class="mks">${Track.suits(S)
      .map(
        s =>
          `<button data-act="mark" data-k="${i}" data-j="${s}" class="btn ${m.includes(s) ? 'on' : ''}" aria-pressed="${m.includes(s)}">${badge(S, s, !m.includes(s))}${Cap(Coach.sn(s))}</button>`
      )
      .join('')}</div><button class="btn go" data-act="close">Done</button>`,
    'mark'
  );
}
function markCheck(S) {
  const c = Track.checkMarks(S, G.marks || {}),
    l = [
      ...c.missed.map(([i, s, at]) => `<li><b>Missed:</b> ${NAMES[i]} has no ${Track.outOf(s)}. Trick ${at} showed it.</li>`),
      ...c.early.map(([i, s]) => `<li><b>Not shown yet:</b> ${NAMES[i]} hasn't failed to follow ${Track.outOf(s)}.</li>`)
    ];
  return `<p>${c.all ? `You have ${c.ok} of ${c.all}.` : 'Nobody has run out of anything yet.'}</p>${l.length ? `<ul>${l.join('')}</ul>` : ''}`;
}
const memScore = (q, ok) => {
  track(p => {
    const m = (p.mem[q.kind] = p.mem[q.kind] || [0, 0]);
    m[1]++;
    if (ok) m[0]++;
  });
  Sound.play(ok ? 'right' : 'wrong');
};
const memHTML = (q, act) =>
  `<div class="qo mem">${q.o.map((x, i) => `<button class="btn ${q.pick === undefined ? '' : i === q.a ? 'yes' : i === q.pick ? 'no' : ''}" data-act="${act}" data-k="${i}" ${q.pick === undefined ? '' : 'disabled'}>${x}</button>`).join('')}</div>${q.pick === undefined ? '' : `<p class="fb" role="status"><b class="gr ${q.pick === q.a ? 'best' : 'bad'}">${q.pick === q.a ? 'Right.' : 'Not quite.'}</b> ${q.w}</p>`}`;
/* a quick question every third trick. The panel beside it is covered, because it holds the answer */
function memCheck() {
  const q = Track.question(G.S, ['out', 'out', 'ace', 'ace', 'top', 'joker', 'trump', 'pts'], G.asked || []);
  if (!q) return false;
  G.asked = [...(G.asked || []), q.id].slice(-3);
  G.mem = q;
  showMem();
  return true;
}
const showMem = () => {
  const q = G.mem;
  modal(
    `<h2>Memory check</h2><p class="mq">${q.q}</p>${memHTML(q, 'mem')}<button class="btn ${q.pick === undefined ? '' : 'go'}" data-act="close">${q.pick === undefined ? 'Skip' : 'Continue'}</button>`,
    'mem'
  );
};
