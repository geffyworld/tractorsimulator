/* Turns positions and evaluations into plain-language advice. */
const NAMES = ['You', 'Ann', 'Ben', 'Cai', 'Dee', 'Eli'];
const Coach = (() => {
  const { TRUMP, PT, SUITS, SYM } = T;
  const sn = s => s === TRUMP ? 'trumps' : SUITS[s];
  const kls = t => t === T.BJ ? 'kb' : t === T.SJ ? 'kj' : 'k' + T.suitOf(t), suit = s => `<i class="ic su${s}" role="img" aria-label="${SUITS[s]}"></i>`;
  const chip = t => `<span class="chip ${kls(t)}">${t >= 52 ? (t === T.BJ ? 'Big joker' : 'Small joker') : T.RN(T.rankOf(t)) + suit(T.suitOf(t))}</span>`;
  const chips = cs => { const c = T.toCounts(cs), o = []; for (let t = 53; t >= 0; t--) if (c[t]) o.push([t, c[t]]); return o.map(([t, n]) => n > 1 ? `<span class="nb">${n} × ${chip(t)}</span>` : chip(t)).join(' '); };
  const pct = x => { const p = Math.round(x * 100); return p < 1 ? 'under 1%' : p > 99 ? 'over 99%' : p + '%'; };
  const ab = x => x < .01 ? 'under 1%' : x > .99 ? 'over 99%' : 'about ' + pct(x);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  function facts(S, p, cs) {
    const { B, U } = AI.prep(S, p), ctx = S.ctx, h = S.hands[p], tr = S.trick, lead = !tr.plays.length, f = { cs, lead, B, U, pc: T.points(cs), n: cs.length };
    const c = T.toCounts(cs); f.breaks = []; for (let t = 0; t < 54; t++) if (c[t] && h[t] > c[t]) f.breaks.push(t);
    f.voids = [0, 1, 2, 3].filter(s => { const a = T.suitCount(ctx, h, s); return a && a === T.suitCount(ctx, c, s); });
    f.spend = AI.keepSum(ctx, h, cs); f.trumpsUsed = T.suitCount(ctx, c, TRUMP); f.reveals = S.calls.filter(k => k.by < 0 && c[k.t] && p !== S.declarer && !S.friend[p]);
    const fr = Math.min(1, S.handN[(p + 1) % 6] / U.n);
    if (lead) {
      const s = ctx.es[cs[0]], comps = T.decomp(ctx, cs), q = comps[0]; f.s = s; f.comps = comps; f.boss = comps.every(x => !AI.canBeat(ctx, U.u, s, x));
      f.higher = 0; if (cs.length === 1) for (const t of ctx.by[s]) if (ctx.ord[t] > q.top) f.higher += U.u[t];
      const th = AI.threat(S, p, U, s, comps, q.top, false, fr); let no = 1; for (let r = 0; r < 6; r++) if (r !== p) no *= 1 - th(r) * (1 - B.pd2[r]); f.pe = 1 - no;
      f.known = [1, 2, 3, 4, 5].map(i => (p + i) % 6).filter(r => s !== TRUMP && S.voids[r][s] && !S.voids[r][TRUMP]);
    } else {
      const s = tr.suit; f.s = s; f.have = T.suitCount(ctx, h, s); f.top = T.beats(S, cs); f.wins = f.top >= 0; f.w = tr.plays[tr.best].p; f.left = 5 - tr.plays.length; f.ruff = f.wins && ctx.es[cs[0]] === TRUMP && s !== TRUMP;
      f.ally = B.ally[f.w]; const th = AI.threat(S, p, U, s, tr.comps, f.wins ? f.top : tr.bestTop, f.wins ? f.ruff : tr.ruffed, fr); let no = 1; for (let j = 1; j <= f.left; j++) { const r = (p + j) % 6; no *= 1 - th(r) * (1 - B.pd2[r]); } f.pe = 1 - no;
    }
    return f;
  }
  const side = (S, p, q, B) => { // how sure am I about q?
    if (q === p) return 'That is your own trick';
    if (q === S.declarer && !S.friend[p]) return B.my >= .5 ? `${NAMES[q]} is the declarer, and you expect to be their friend` : `${NAMES[q]} is the declarer, and you are against them`;
    if (S.friend[q] && S.friend[p]) return `${NAMES[q]} is on your side`;
    const a = B.ally[q], d = q === S.declarer; if (a >= .99) return `${NAMES[q]} is on your side`; if (a <= -.99) return `${NAMES[q]} is an opponent`;
    if (d) return B.my >= .5 ? `${NAMES[q]} is the declarer, and you expect to be their friend` : `${NAMES[q]} is the declarer, and you are against them`;
    const m = Math.round((a + 1) * 50); return `${NAMES[q]}'s side is still hidden (about ${m}% likely to be with you)`;
  };

  const joins = (S, f) => { const t = f.reveals[0].t; return `This is a called card, so playing it makes you ${NAMES[S.declarer]}'s friend. ${f.U.u[t] ? 'Other players may hold one too, and only the first to play it joins.' : 'Yours are the last copies, so nobody else can take the place.'}`; };
  function explain(S, p, cands) {
    const best = cands[0], f = facts(S, p, best.cards), ctx = S.ctx, r = []; let tip = 'duck', title;
    const nm = chips(best.cards), tr = S.trick;
    const own = p === S.declarer && S.calls.find(k => k.by < 0 && best.cards.includes(k.t));
    if (own) r.push(`Careful: you called ${chip(own.t)}. If you play one before anyone else does, you become your own friend and lose a teammate. Your other plays look worse still.`);
    if (f.lead) {
      title = `Lead ${nm}`; const q = f.comps[0], shape = f.comps.length > 1 ? 'throw' : T.shapeName(q);
      const callHere = p === S.declarer && f.B.open.find(c => ctx.es[c.t] === f.s);
      if (callHere && f.U.u[callHere.t] && f.n === 1 && ctx.ord[best.cards[0]] < ctx.ord[callHere.t]) { tip = 'callfriend'; r.push(`You called ${chip(callHere.t)}. A low card in ${sn(f.s)} gives whoever holds one the chance to win the trick and join you.`); }
      if (f.reveals.length) { tip = 'hidden'; r.push(joins(S, f)); }
      if (f.boss) {
        if (f.comps.length > 1) { tip = 'throw'; r.push(`Every part of this throw is unbeatable in ${sn(f.s)}, so you can lead all ${f.n} cards at once and give opponents fewer chances to trump.`); }
        else { if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : f.n > 1 ? 'shape' : 'boss'; r.push(f.s === TRUMP ? `Nobody can hold a better ${shape} in trumps, so this is certain to win.` : `No higher ${shape} in ${sn(f.s)} is still out. Only a trump can beat it.`); }
        if (f.s !== TRUMP) { const left = ctx.by[f.s].reduce((a, t) => a + f.U.u[t], 0); r.push(f.known.length ? `Careful: ${list(f.known.map(i => NAMES[i]))} ${f.known.length > 1 ? 'have' : 'has'} no ${sn(f.s)} left and could trump it.` : `There are ${left} unseen ${sn(f.s)}. ${left > 14 ? 'Most players can still follow, so cash it now before they run out.' : 'Players are running short, so it gets riskier every trick.'}`); }
      } else if (f.n > 1) { if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : 'shape'; r.push(`A ${shape} makes everyone answer with ${f.n} cards. It can be beaten, but only by a higher ${shape}${f.s === TRUMP ? '' : ` or a trump ${shape}`}, and few hands hold one.`); }
      else if (f.higher && tip === 'duck') { tip = 'exit'; r.push(`You have nothing certain to win with here, so this gives up the lead cheaply. ${pl(f.higher, 'higher card')} in ${sn(f.s)} ${f.higher === 1 ? 'is' : 'are'} still unseen.`); }
      if (f.s === TRUMP && f.B.side) r.push('Each trump lead also strips trumps from the attackers, which protects your side-suit winners later.');
      else if (f.s === TRUMP) r.push('Leading trumps usually helps the declarer, but here your other leads are worse.');
      if (f.pc && f.pe > .35) r.push(`The ${f.pc} points in this lead are at some risk, but the alternatives cost more.`);
      if (f.voids.length && f.s !== TRUMP && T.suitCount(ctx, S.hands[p], TRUMP) > 2) r.push(`It empties your ${sn(f.voids[0])}, so you can trump that suit next time.`);
    } else {
      title = `Play ${nm}`; const W = NAMES[f.w], win = tr.plays[tr.best];
      const forced = cands.length === 1; const pts = tr.pts ? `${tr.pts} points are on the table` : 'there are no points on the table yet';
      if (forced) { r.push(f.have === f.n ? `You hold exactly ${f.n} in ${sn(f.s)}, so you have no choice here.` : 'The follow-suit rule leaves you only one sensible play.'); tip = 'follow'; }
      r.push(`${W === 'You' ? 'You are' : W + ' is'} winning with ${chips(win.cards)}, and ${pts}. ${side(S, p, f.w, f.B)}.`);
      if (f.wins) {
        if (f.ruff) { tip = 'ruff'; r.push(`You have no ${sn(f.s)}, so you may trump. ${f.n > 1 ? `Your trumps must copy the shape that was led, and this does.` : ''}`); } else tip = 'cheapwin';
        r.push(f.left === 0 ? `You play last, so this takes all ${tr.pts + f.pc} points for certain.` : `${pl(f.left, 'player')} still to act. The chance of an opponent beating you is ${ab(f.pe)}.`);
        const others = cands.filter(c => c !== best && T.beats(S, c.cards) >= 0); if (others.some(c => AI.keepSum(ctx, S.hands[p], c.cards) > f.spend + 1)) r.push('You have stronger winners too, but this one does the job and saves them.');
        if (f.ally > .3 && f.left) r.push(`Overtaking a teammate can look wasteful, but it protects the trick from the players still to come.`);
      } else if (f.ally > .3) {
        if (f.pc) { tip = 'feed'; r.push(`Your side is winning, so add points: this gives them ${f.pc}. ${f.left ? `The chance of an opponent stealing it is ${ab(f.pe)}.` : 'You play last, so the points are safe.'}`); }
        else { const can = cands.some(c => T.points(c.cards) > 0); tip = can && f.pe >= .08 ? 'hold' : 'duck'; r.push(can && f.pe < .08 ? 'The trick looks safe, but your point cards are worth more later than here, by a small margin.' : can ? `You could add points, but an opponent could still steal the trick (${ab(f.pe)} likely). Keep them for a safer one.` : 'You have no spare points to add, so let go of your least useful cards.'); }
      } else {
        const can = cands.find(c => T.beats(S, c.cards) >= 0);
        if (Math.abs(f.ally) <= .3) { tip = 'hidden'; r.push(f.pc ? `You can't be sure whose side ${W} is on. These points are a gamble that ${W} is with you.` : `Until you know whose side ${W} is on, don't hand over points.`); }
        else { tip = 'duck'; if (!can) r.push(`You can't beat it, so lose as little as possible${f.pc ? `. The ${f.pc} points are unavoidable or cheaper than the alternatives.` : ': no points, and nothing you need later.'}`); }
        if (can) r.push(`You could win with ${chips(can.cards)}, but ${tr.pts + T.points(can.cards) < 15 ? 'there is too little here to justify it' : 'it costs too much strength for what you would gain'}.`);
      }
      if (f.voids.length && f.voids[0] !== f.s && T.suitCount(ctx, S.hands[p], TRUMP) > 2) { r.push(`It also empties your ${sn(f.voids[0])}, so you can trump that suit later.`); if (tip === 'duck') tip = 'void'; }
      if (f.reveals.length) r.push(joins(S, f));
    }
    const kp = p === S.declarer ? T.points(S.kitty) : -1; if (S.handN[p] <= 9 && kp) { r.push(kp > 0 ? `The end is close and you buried ${kp} points. Keep your strongest shape for the last trick.` : 'The end is close. Whoever wins the last trick decides who gets the buried points, so think about what you will have left.'); }
    return { title, reasons: r, tip };
  }

  function whyNot(S, p, best, alt) {
    const a = facts(S, p, alt.cards), b = facts(S, p, best.cards), d = [];
    if (a.lead) {
      if (a.boss && !b.boss) d.push('A safe winner, but it will probably still be there later, while the best lead does a job now.');
      else if (!a.boss && b.boss) d.push(`It can be beaten: an opponent wins it ${ab(a.pe)} of the time.`);
      if (a.pc > b.pc && a.pe > .3) d.push(`Puts ${a.pc} points at risk.`);
      if (a.s === TRUMP && b.s !== TRUMP) d.push(a.B.side ? 'Uses trumps you may need for control later.' : "Leading trumps does the declarer's work for them.");
      if (a.breaks.length && !b.breaks.length) d.push(`Breaks up your set of ${chip(a.breaks[0])}.`);
      if (a.n < b.n && !d.length) d.push('A smaller shape leaves points uncollected.');
    } else {
      if (b.wins && !a.wins) d.push(a.ally > .3 ? 'Leaves the trick open for opponents still to play.' : `Lets ${NAMES[a.w]} keep the trick${S.trick.pts ? ` and its ${S.trick.pts} points` : ''}.`);
      if (a.wins && !b.wins) d.push(a.ally > .3 ? `${NAMES[a.w]} is already winning for your side, so this spends strength for nothing.` : `Wins, but spends ${a.trumpsUsed ? 'trumps' : 'strong cards'} on a trick worth ${S.trick.pts + a.pc}.`);
      if (a.wins && b.wins && a.spend > b.spend + 1) d.push('Also wins, but uses stronger cards than you need.');
      if (a.wins && b.wins && a.spend < b.spend - 1 && a.left) d.push(`Cheaper, but easier for a later player to beat (${pct(a.pe)} against ${pct(b.pe)}).`);
      if (!a.wins && a.pc > b.pc) d.push(a.ally > .3 ? `Adds ${a.pc} points, but they could still be stolen.` : `Gives away ${a.pc} points.`);
      if (!a.wins && !b.wins && a.pc < b.pc && a.ally > .3) d.push(`Misses the chance to add ${b.pc - a.pc} more points.`);
      if (a.breaks.length > b.breaks.length && !d.length) d.push(`Breaks up your set of ${chip(a.breaks[0])}.`);
      if (!d.length && a.spend > b.spend + 1) d.push('Lets go of more useful cards.');
    }
    const mine = p === S.declarer && S.calls.find(k => k.by < 0 && alt.cards.includes(k.t) && !best.cards.includes(k.t)); if (mine) d.unshift(`You called ${chip(mine.t)}, so playing it first makes you your own friend and costs you a teammate.`);
    if (b.reveals.length && !a.reveals.length) d.unshift(`Holds back the called ${chip(b.reveals[0].t)}, so someone else could play one first and take your place.`); else if (a.reveals.length && !b.reveals.length) d.unshift(`Makes you ${NAMES[S.declarer]}'s friend, but at a poor moment.`);
    if (!d.length) d.push((alt.loss || 0) < 4 ? 'Practically as good.' : 'Close in style, but it did worse across the simulated deals.');
    return d.slice(0, 2).join(' ');
  }

  function grade(loss, se) {
    if (loss <= 5) return { g: 'best', label: 'Best play' }; if (loss <= 13 || loss < 1.3 * se) return { g: 'good', label: 'Good' };
    if (loss <= 28) return { g: 'weak', label: 'Could be better' }; return { g: 'bad', label: 'Mistake' };
  }

  /* what a trick told you */
  function takeaways(S, tr, notes, p) {
    const o = [], W = tr.plays[tr.best].p;
    o.push(`${NAMES[W]} won ${tr.pts ? pl(tr.pts, 'point') : 'no points'} with ${chips(tr.plays[tr.best].cards)}.`);
    for (const n of notes) {
      if (n.k === 'friend') o.push(n.p === p ? `<b>You are now revealed as ${NAMES[S.declarer]}'s friend.</b>` : `<b>${NAMES[n.p]} played ${chip(n.t)} and is now ${S.declarer === p ? 'your' : NAMES[S.declarer] + "'s"} friend.</b>${n.p !== p && p !== S.declarer && !S.friend[p] && S.hands[p][n.t] ? ` You hold ${chip(n.t)} too, but only the first player to show one joins.` : ''}`);
      if (n.k === 'wasted' && n.p === S.declarer) o.push(`<b>${n.p === p ? 'You' : NAMES[n.p]} played the called ${chip(n.t)} first,</b> so that friend spot is used up and nobody new joins.`);
      else if (n.k === 'wasted') o.push(`${n.p === p ? 'You' : NAMES[n.p]} played the called ${chip(n.t)} but ${n.p === p ? 'were' : 'was'} already on the declarer's side, so that call adds no new friend.`);
    }
    const G = {}; for (const n of notes) if (n.p !== p && (n.k === 'void' || n.k === 'maxT')) { const k = n.k + n.s + (n.m || ''); (G[k] = G[k] || { ...n, who: [] }).who.push(NAMES[n.p]); }
    for (const g of Object.values(G)) {
      const w = list(g.who), h = g.who.length > 1 ? 'have' : 'has';
      if (g.k === 'maxT') o.push(`${w} ${h} no ${g.m === 1 ? 'pairs' : g.m === 2 ? 'triples' : 'fours of a kind'} left in ${sn(g.s)}.`);
      else o.push(g.s === TRUMP ? `${w} ${h} <b>no trumps left</b> and can't trump anything again.` : `${w} ${h} <b>no ${SUITS[g.s]} left</b> and can trump them from now on.`);
    }
    if (S.friend[W] && S.calls.some(k => k.by < 0)) {
      const l = tr.plays.filter(x => x.p !== p && !S.friend[x.p] && T.points(x.cards) >= 10).map(x => `${NAMES[x.p]} gave ${T.points(x.cards)}`);
      if (l.length) o.push(`${list(l)} points to ${W === p ? 'you' : NAMES[W]}. ${tr.n > 1 ? 'Matching the shape may have forced this, so it is only a weak hint of a hidden friend.' : 'Hidden friends do this on purpose, unless they had no choice.'}`);
    }
    return o;
  }

  function bidAdvice(S, p) {
    const opts = T.bidOptions(S, p), pick = AI.chooseBid(S, p), L = T.bidLevel(S);
    if (!opts.length) return { pick: null, html: S.handN[p] < 1 ? 'Cards are being dealt.' : `You need a ${T.RN(L)} to bid${S.bid ? ', and more copies than the current bid' : ''}. A pair of jokers also works.` };
    const seen = new Set(), rows = opts.filter(b => !seen.has(b.t) && seen.add(b.t)).map(b => { const r = AI.bidRead(S, p, b.trump); return { b, r, tx: `<b>${b.trump < 0 ? 'No trump suit' : SUITS[b.trump][0].toUpperCase() + SUITS[b.trump].slice(1) + ' as trump'}</b>: ${r.n} trumps out of ${r.N} cards. Average is ${r.avg.toFixed(0)}.` }; }).sort((a, b) => b.r.score - a.r.score);
    let h = pick ? `Bid ${chips(Array(pick.n).fill(pick.t))}. ${pick.trump < 0 ? 'Your jokers dominate a round with no trump suit.' : `You are clearly longer than average in trumps with ${SUITS[pick.trump]}.`}` : S.handN[p] < 9 ? 'Too early to judge. Wait until you can see which suit is growing.' : `Hold off for now. You want clearly more trumps than average before you take on five other players.`;
    return { pick, html: h, rows };
  }
  function explainBury(S, p, o) {
    const ctx = S.ctx, r = [], c = T.toCounts(o.cards), v = [0, 1, 2, 3].filter(s => { const n = T.suitCount(ctx, S.hands[p], s); return n && n === T.suitCount(ctx, c, s); });
    const pre = [0, 1, 2, 3].filter(s => s !== ctx.trump && !T.suitCount(ctx, S.hands[p], s)), pc = T.points(o.cards), tb = T.suitCount(ctx, c, TRUMP);
    if (v.length) r.push(`Empties your ${list(v.map(sn))}. When ${v.length > 1 ? 'those suits are' : 'that suit is'} led, you can trump and take the points.`); else { const one = [0, 1, 2, 3].find(s => T.suitCount(ctx, c, s) === 6); r.push(one !== undefined ? `Cuts your ${sn(one)} down to ${T.suitCount(ctx, S.hands[p], one) - 6}, so you run out of that suit sooner and can start trumping it.` : 'You can\'t empty a whole suit cheaply, so it trims low cards from several suits.'); }
    if (pre.length) r.push(`You already have no ${list(pre.map(sn))}.`);
    r.push(pc ? `Buries ${pc} points. If the attackers win the last trick, those count at least double, so keep a strong finish.` : 'Buries no points, so losing the last trick costs you nothing extra.');
    r.push(tb ? `It does bury ${pl(tb, 'trump')}, which is unusual.` : 'Keeps all your trumps.');
    return r;
  }
  /* ---- calling friends ---- */
  const callCard = (S, c) => { const t = c.t, ctx = S.ctx, h = S.hands[S.declarer], s = ctx.es[t], b = T.toCounts(S.kitty)[t], m = h[t]; let over = 0; for (const x of ctx.by[s]) if (ctx.ord[x] > ctx.ord[t]) over += 4 - h[x]; return { t, s, m, out: 4 - m - b, over, len: T.suitCount(ctx, h, s), top: ctx.ord[t] === ctx.ord[ctx.by[s][ctx.by[s].length - 1]], rank: T.rankOf(t) }; };
  const half = x => x.toFixed(0), rankName = r => ({ 14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack' }[r] || T.RN(r));
  /* why the coach likes this call: one line for each card, then what the practice deals showed */
  function explainCall(S, o) {
    const r = o.calls.map(c => {
      const f = callCard(S, c), l = [];
      l.push(f.top ? `It is the highest ${SUITS[f.s].slice(0, -1)}, so your friend arrives with a card that wins tricks.` : `It isn't the highest ${SUITS[f.s].slice(0, -1)}, and ${pl(f.over, 'higher card')} ${f.over === 1 ? 'is' : 'are'} with other players. It still did better than the alternatives in the practice deals.`);
      l.push(f.out === 4 ? 'You hold none, so all four copies are with other players and it adds strength you don\'t have.' : f.m ? `You hold ${f.m}. Keep ${f.m > 1 ? 'them' : 'it'} back until someone else plays one, or you become your own friend and lose a teammate.` : `You buried ${4 - f.out}, so ${f.out} ${f.out === 1 ? 'is' : 'are'} with other players.`);
      if (!f.len) l.push(`You have no ${SUITS[f.s]}, so when your friend wins one you can give them points from another suit.`); else if (f.len > 8) l.push(`You hold ${f.len} ${SUITS[f.s]}, so others will run out and start trumping that suit sooner.`);
      return `<b>${chip(f.t)}</b> ${l.join(' ')}`;
    });
    if (o.found) r.push(`In the coach's ${o.n} practice deals, both cards had appeared by about trick ${half(o.found)}, and you ended up with two different friends in ${pct(o.two)} of them.`);
    r.push('There is no hurry to hunt for them. Play your winners first, because leading low cards just to find a friend often hands the lead to the attackers.');
    return r;
  }
  /* what makes one call weaker than another, most important first */
  function callWhy(S, best, mine, full) {
    const has = (o, t) => o.calls.some(c => c.t === t), A = mine.calls.filter(c => !has(best, c.t)).map(c => callCard(S, c)), B = best.calls.filter(c => !has(mine, c.t)).map(c => callCard(S, c)), d = [];
    if (!A.length) return ['The same call as the coach.'];
    // match cards that share a suit first, so like is compared with like
    const pairs = A.map(a => { let k = B.findIndex(b => b.s === a.s); if (k < 0) k = 0; return [a, B.splice(k, 1)[0]]; });
    for (const [a, b] of pairs) {
      const l = [], sa = SUITS[a.s];
      if (a.rank < b.rank) l.push([a.over && !b.over ? 30 : 12, a.over ? `${pl(a.over, 'higher card')} in ${sa} ${a.over === 1 ? 'is' : 'are'} with other players, so your friend's ${rankName(a.rank)} can be beaten${b.over ? `. ${chip(b.t)} is stronger` : `. ${chip(b.t)} can't be, except by a trump`}.` : `You hold every higher ${sa.slice(0, -1)} yourself, so this brings in a weaker card than ${chip(b.t)} would.`]);
      if (PT[a.t] && !PT[b.t]) l.push([8, `A ${rankName(a.rank)} is also worth ${PT[a.t]} points, which the attackers win if they beat it.`]);
      if (a.m > b.m) l.push([40 + a.m, `You hold ${['', 'one', 'two', 'three', 'four'][a.m]} yourself. If you play one before anyone else does, you become your own friend and end up a teammate short, so ${a.m > 1 ? 'they are' : 'it is'} stuck in your hand until then.${a.len - a.m < 3 ? ` With only ${pl(a.len - a.m, 'other card')} in ${sa}, you could be forced to play it.` : ''} ${b.m ? `You hold only ${b.m} of ${chip(b.t)}.` : `You hold no ${chip(b.t)}, so that can't happen.`}`]);
      if (a.len > 8 && a.len > b.len + 1) l.push([(a.len - b.len) * 3, `You hold ${a.len} ${sa} but ${b.len ? `only ${b.len}` : 'no'} ${SUITS[b.s]}. Others run out of your long suit sooner and can then trump your friend's card.`]);
      if (b.len === 0 && a.len) l.push([5, `You have no ${SUITS[b.s]}, so you could give your friend points whenever they win one. In ${sa} you have to follow.`]);
      l.sort((x, y) => y[0] - x[0]); const up = a.rank > b.rank ? `${chip(a.t)} is the stronger card, but there is a catch. ` : '';
      d.push(l.length ? [l[0][0], `<b>${chip(a.t)} instead of ${chip(b.t)}:</b> ${up}${l.slice(0, 2).map(x => x[1]).join(' ')}`] : [1, `<b>${chip(a.t)} instead of ${chip(b.t)}:</b> ${a.rank > b.rank ? 'Yours is the stronger card' : a.rank === b.rank ? 'They are equally strong' : 'The two are close'}${a.out > b.out ? `, and you hold fewer of them` : ''}. There is no clear flaw in it, so only the practice deals separate them.`]);
    }
    d.sort((x, y) => y[0] - x[0]); const o = d.map(x => x[1]);
    if (mine.n >= 20 && best.win != null && mine.found) {
      const w = Math.round((best.win - mine.win) * 100), later = mine.found - best.found; let x = `<b>In ${mine.n} practice deals</b> with your hand, you won ${pct(mine.win)}, `;
      x += w > 1 ? `against ${pct(best.win)} for the coach's call.` : `about the same as the coach's call${(mine.loss || 0) > 13 ? ', but by fewer points and levels' : ''}.`;
      if (later >= .7) x += ` Your friends also took longer to appear, until about trick ${half(mine.found)} instead of ${half(best.found)}.`; else if (later <= -.7 && w > 1) x += ` Your friends did appear sooner, by about trick ${half(mine.found)} instead of ${half(best.found)}, but that didn't make up for it.`;
      if (best.two - mine.two > .06) x += ` You ended up without two different friends in ${pct(1 - mine.two)} of them, against ${pct(1 - best.two)}.`;
      o.push(x);
    }
    const same = mine.calls.filter(c => has(best, c.t)); if (full && same.length) o.unshift(`${chip(same[0].t)} was a good choice. The coach called it too.`);
    return o;
  }
  return { suit, kls, chip, chips, pct, list, pl, sn, facts, explain, whyNot, grade, takeaways, bidAdvice, explainBury, explainCall, callWhy, side };
})();
if (typeof module !== 'undefined') module.exports = { Coach, NAMES };
