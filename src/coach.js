/* Turns positions and evaluations into plain-language advice. */
const NAMES = ['You', 'Ann', 'Ben', 'Cai', 'Dee', 'Eli'];
const Coach = (() => {
  const { TRUMP, PT, SUITS, SYM } = T;
  const sn = s => (s === TRUMP ? 'trumps' : SUITS[s]);
  const kls = t => (t === T.BJ ? 'kb' : t === T.SJ ? 'kj' : 'k' + T.suitOf(t)),
    suit = s => `<i class="ic su${s}" role="img" aria-label="${SUITS[s]}"></i>`;
  const chip = t =>
    `<span class="chip ${kls(t)}">${t >= 52 ? (t === T.BJ ? 'Big joker' : 'Small joker') : T.RN(T.rankOf(t)) + suit(T.suitOf(t))}</span>`;
  const chips = cs => {
    const c = T.toCounts(cs),
      o = [];
    for (let t = 53; t >= 0; t--) if (c[t]) o.push([t, c[t]]);
    return o.map(([t, n]) => (n > 1 ? `<span class="nb">${n} × ${chip(t)}</span>` : chip(t))).join(' ');
  };
  const pct = x => {
    const p = Math.round(x * 100);
    return p < 1 ? 'under 1%' : p > 99 ? 'over 99%' : p + '%';
  };
  const ab = x => (x < 0.01 ? 'under 1%' : x > 0.99 ? 'over 99%' : 'about ' + pct(x));
  const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const Cap = x => x[0].toUpperCase() + x.slice(1);
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  function facts(S, p, cs) {
    const { B, U } = AI.prep(S, p),
      ctx = S.ctx,
      h = S.hands[p],
      tr = S.trick,
      lead = !tr.plays.length,
      f = { cs, lead, B, U, pc: T.points(cs), n: cs.length };
    const c = T.toCounts(cs);
    f.breaks = [];
    for (let t = 0; t < 54; t++) if (c[t] && h[t] > c[t]) f.breaks.push(t);
    f.voids = [0, 1, 2, 3].filter(s => {
      const a = T.suitCount(ctx, h, s);
      return a && a === T.suitCount(ctx, c, s);
    });
    f.spend = AI.keepSum(ctx, h, cs);
    f.trumpsUsed = T.suitCount(ctx, c, TRUMP);
    f.reveals = S.calls.filter(k => k.by < 0 && c[k.t] && p !== S.declarer && !S.friend[p]);
    const fr = Math.min(1, S.handN[(p + 1) % 6] / U.n);
    if (lead) {
      const s = ctx.es[cs[0]],
        comps = T.decomp(ctx, cs),
        q = comps[0];
      f.s = s;
      f.comps = comps;
      f.boss = comps.every(x => !AI.canBeat(ctx, U.u, s, x));
      f.higher = 0;
      if (cs.length === 1) for (const t of ctx.by[s]) if (ctx.ord[t] > q.top) f.higher += U.u[t];
      const th = AI.threat(S, p, U, s, comps, q.top, false, fr);
      let no = 1;
      for (let r = 0; r < 6; r++) if (r !== p) no *= 1 - th(r) * (1 - B.pd2[r]);
      f.pe = 1 - no;
      f.known = [1, 2, 3, 4, 5].map(i => (p + i) % 6).filter(r => s !== TRUMP && S.voids[r][s] && !S.voids[r][TRUMP]);
    } else {
      const s = tr.suit;
      f.s = s;
      f.have = T.suitCount(ctx, h, s);
      f.top = T.beats(S, cs);
      f.wins = f.top >= 0;
      f.w = tr.plays[tr.best].p;
      f.left = 5 - tr.plays.length;
      f.ruff = f.wins && ctx.es[cs[0]] === TRUMP && s !== TRUMP;
      f.ally = B.ally[f.w];
      const th = AI.threat(S, p, U, s, tr.comps, f.wins ? f.top : tr.bestTop, f.wins ? f.ruff : tr.ruffed, fr);
      let no = 1;
      for (let j = 1; j <= f.left; j++) {
        const r = (p + j) % 6;
        no *= 1 - th(r) * (1 - B.pd2[r]);
      }
      f.pe = 1 - no;
    }
    return f;
  }
  /* how likely another player is to be with you, in words. Exact percentages would claim more than anyone can know */
  const odds = (B, q) => {
    const x = (B.ally[q] + 1) / 2;
    return x >= 0.99 ? 'yes' : x <= 0.01 ? 'no' : x >= 0.58 ? 'likely' : x <= 0.36 ? 'unlikely' : 'maybe';
  };
  const side = (S, p, q, B) => {
    if (q === p) return 'That is your own trick';
    if (S.friend[q] && S.friend[p]) return `${NAMES[q]} is on your side`;
    const o = odds(B, q);
    if (o === 'yes') return `${NAMES[q]} is on your side`;
    if (o === 'no') return `${NAMES[q]} is an opponent`;
    if (q === S.declarer)
      return B.my >= 0.5 ? `${NAMES[q]} is the declarer, and you expect to join them` : `${NAMES[q]} is the declarer, and you are against them`;
    return `${NAMES[q]}'s side is still hidden, and ${{ likely: 'they are probably with you', maybe: 'they may or may not be with you', unlikely: 'they are probably against you' }[o]}`;
  };

  const openCalls = (S, p) => S.calls.filter(c => c.by < 0 && S.hands[p][c.t]);
  function joins(S, p, f) {
    const t = f.reveals[0].t,
      other = openCalls(S, p).find(c => c.t !== t);
    return `This is a called card, so playing it makes you ${NAMES[S.declarer]}'s friend, even as a discard. ${f.U.u[t] ? 'Other players may hold one too, and only the first to play it joins.' : 'Yours are the last copies, so nobody else can take the place.'}${other ? ` You also hold ${chip(other.t)}. Once you have joined, keep it back if you can, because showing both leaves two against four.` : ''}`;
  }
  /* could this hand lead something nobody can beat in its suit? */
  function sureLead(S, p, U) {
    const ctx = S.ctx,
      h = S.hands[p];
    for (const s of [0, 1, 2, 3, TRUMP])
      for (const t of ctx.by[s].slice().reverse())
        if (h[t] && !S.calls.some(c => c.by < 0 && c.t === t)) {
          if (!ctx.by[s].some(x => ctx.ord[x] > ctx.ord[t] && U.u[x])) return t;
          break;
        }
    return -1;
  }
  const lowly = (S, cs) => cs.every(t => !PT[t] && S.ctx.es[t] !== TRUMP && S.ctx.ord[t] < 10);
  /* options that can't be told apart from the pick */
  const ties = res => res.filter((r, i) => !i || r.loss <= 3 || r.loss < Math.min(8, r.se || 0));
  /* When several plays are equally good, suggest the one that best fits the principles: usually the cheapest card, or an Ace you don't hold */
  function prefer(res) {
    const t = ties(res);
    if (t.length < 2) return res;
    const b = t.reduce((a, x) => (x.v > a.v + 0.01 ? x : a));
    if (b === res[0]) return res;
    return [Object.assign({}, b, { loss: 0 }), ...res.filter(r => r !== b).map(r => Object.assign({}, r, { loss: Math.max(0, r.loss - b.loss) }))];
  }
  /* the size of the difference, in words */
  function gap(best, alt) {
    if (alt.win == null || best.win == null || alt.loss <= 3) return '';
    const w = Math.round((best.win - alt.win) * 100);
    if (w >= 3) return `Won ${pct(alt.win)} of practice deals, against ${pct(best.win)}.`;
    if (best.lv - alt.lv > 0.12) return 'About the same chance to win the round, but it tends to cost levels.';
    return alt.loss > 5 ? 'About the same chance to win the round, but by a worse margin.' : '';
  }

  function explain(S, p, cands) {
    const best = cands[0],
      f = facts(S, p, best.cards),
      ctx = S.ctx,
      r = [];
    let tip = 'duck',
      title,
      key = null;
    const nm = chips(best.cards),
      tr = S.trick,
      main = x => {
        r.push(x);
        if (key === null) key = x;
      };
    const own = p === S.declarer && S.calls.find(k => k.by < 0 && best.cards.includes(k.t));
    if (own)
      r.push(
        `Careful: you called ${chip(own.t)}. If you play one before anyone else does, you become your own friend and lose a teammate. Your other plays look worse still.`
      );
    if (f.lead) {
      title = `Lead ${nm}`;
      const q = f.comps[0],
        shape = f.comps.length > 1 ? 'throw' : T.shapeName(q),
        sure = f.boss ? -1 : sureLead(S, p, f.U);
      const callHere = p === S.declarer && f.B.open.find(c => ctx.es[c.t] === f.s);
      if (f.reveals.length) {
        tip = 'hidden';
        main(joins(S, p, f));
      }
      if (f.boss) {
        if (f.comps.length > 1) {
          tip = 'throw';
          main(
            f.s === TRUMP
              ? `Every part of this throw is unbeatable, so you can lead all ${f.n} trumps at once.`
              : `Every part of this throw is unbeatable in ${sn(f.s)}, so you can lead all ${f.n} cards at once and give opponents fewer chances to trump.`
          );
        } else {
          if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : f.n > 1 ? 'shape' : 'boss';
          main(
            f.s === TRUMP
              ? `Nobody can hold a better ${shape} in trumps, so this is certain to win.`
              : `No higher ${shape} in ${sn(f.s)} is still out. Only a trump can beat it.`
          );
        }
        if (f.s !== TRUMP) {
          const left = ctx.by[f.s].reduce((a, t) => a + f.U.u[t], 0);
          r.push(
            f.known.length
              ? `Careful: ${list(f.known.map(i => NAMES[i]))} ${f.known.length > 1 ? 'have' : 'has'} no ${sn(f.s)} left and could trump it.`
              : `There are ${left} unseen ${sn(f.s)}. ${left > 14 ? 'Most players can still follow, so play it now, before they run out.' : 'Players are running short, so it gets riskier every trick.'}`
          );
        }
      } else if (f.n > 1) {
        if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : 'shape';
        main(
          `A ${shape} makes everyone answer with ${f.n} cards. It can be beaten, but only by a higher ${shape}${f.s === TRUMP ? '' : ` or a trump ${shape}`}, and few hands hold one.`
        );
      } else if (f.higher) {
        const small = lowly(S, best.cards);
        if (small && sure < 0) {
          if (tip === 'duck') tip = 'exit';
          main(
            `You have nothing certain to win with, so this gives up the lead cheaply. ${pl(f.higher, 'higher card')} in ${sn(f.s)} ${f.higher === 1 ? 'is' : 'are'} still unseen.`
          );
        } else if (small) {
          if (tip === 'duck') tip = 'exit';
          main(
            `This gives up the lead cheaply. You could win a trick with ${chip(sure)}, but the practice deals do ${cands.some(c => c.cards.includes(sure) && c.loss < 8) ? 'slightly ' : ''}better when you keep it for now.`
          );
        } else {
          if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : 'exit';
          main(
            `${pl(f.higher, 'higher card')} in ${sn(f.s)} ${f.higher === 1 ? 'is' : 'are'} still unseen. The chance of an opponent winning this is ${ab(f.pe)}.`
          );
        }
      } else if (key === null) {
        if (tip === 'duck') tip = f.s === TRUMP ? 'drawtrump' : 'boss';
        main(`No higher card in ${sn(f.s)} is still out.`);
      }
      if (callHere && f.U.u[callHere.t] && f.n === 1 && !f.boss && ctx.ord[best.cards[0]] < ctx.ord[callHere.t])
        r.push(
          `Whoever holds the ${chip(callHere.t)} you called may win this and join you. That is a bonus, not a reason to lead low cards in general.`
        );
      if (f.s === TRUMP && f.B.side) r.push('Each trump lead also strips trumps from the attackers, which protects your side-suit winners later.');
      else if (f.s === TRUMP) r.push('Leading trumps usually helps the declarer, but here your other leads are worse.');
      if (f.pc && f.pe > 0.35) r.push(`The ${f.pc} points in this lead are at some risk, but the alternatives cost more.`);
      if (f.voids.length && f.s !== TRUMP && T.suitCount(ctx, S.hands[p], TRUMP) > 2)
        r.push(`It empties your ${sn(f.voids[0])}, so you can trump that suit next time.`);
    } else {
      title = `Play ${nm}`;
      const W = NAMES[f.w],
        win = tr.plays[tr.best],
        joined = f.reveals.length;
      const forced = cands.length === 1,
        pts = tr.pts ? `${pl(tr.pts, 'point')} ${tr.pts === 1 ? 'is' : 'are'} on the table` : 'there are no points on the table yet';
      const min = Math.min(...cands.map(c => AI.keepSum(ctx, S.hands[p], c.cards))),
        cheap = f.spend <= min + 0.8 && best.cards.every(t => ctx.es[t] !== TRUMP && ctx.ord[t] < 10);
      if (forced) {
        main(
          f.have === f.n
            ? `You hold exactly ${f.n} in ${sn(f.s)}, so you have no choice here.`
            : 'The follow-suit rule leaves you only one sensible play.'
        );
        tip = 'follow';
      }
      r.push(`${W} is winning with ${chips(win.cards)}, and ${pts}. ${side(S, p, f.w, f.B)}.`);
      if (joined) {
        main(joins(S, p, f));
        tip = 'hidden';
      }
      if (f.wins) {
        if (f.ruff) {
          if (!joined) tip = 'ruff';
          r.push(`You have no ${sn(f.s)}, so you may trump.${f.n > 1 ? ' Your trumps must copy the shape that was led, and these do.' : ''}`);
        } else if (!joined) tip = 'cheapwin';
        main(
          f.left === 0
            ? `You play last, so this takes all ${tr.pts + f.pc} points for certain.`
            : `${pl(f.left, 'player')} still to act. The chance of an opponent beating you is ${ab(f.pe)}.`
        );
        const others = cands.filter(c => c !== best && T.beats(S, c.cards) >= 0);
        if (others.some(c => AI.keepSum(ctx, S.hands[p], c.cards) > f.spend + 1))
          r.push('You have stronger winners too, but this one does the job and saves them.');
        if (f.ally > 0.3 && f.left) r.push('Overtaking a teammate can look wasteful, but it protects the trick from the players still to come.');
      } else if (f.ally > 0.3) {
        if (f.pc) {
          if (!joined) tip = 'feed';
          main(
            `Your side is winning, so add points: this gives them ${f.pc}. ${f.left ? `The chance of an opponent stealing it is ${ab(f.pe)}.` : 'You play last, so the points are safe.'}`
          );
        } else {
          const can = cands.some(c => T.points(c.cards) > 0);
          if (!joined) tip = can && f.pe >= 0.08 ? 'hold' : 'duck';
          main(
            can && f.pe < 0.08
              ? 'The trick looks safe, but your point cards are worth more later than here, by a small margin.'
              : can
                ? `You could add points, but an opponent could still steal the trick (${ab(f.pe)} likely). Keep them for a safer one.`
                : cheap
                  ? 'You have no spare points to add, so let go of your least useful cards.'
                  : 'You have no spare points to add.'
          );
        }
      } else {
        const can = cands.find(c => T.beats(S, c.cards) >= 0);
        if (Math.abs(f.ally) <= 0.3) {
          tip = 'hidden';
          main(
            f.pc
              ? `You can't be sure whose side ${W} is on. These points are a gamble that ${W} is with you.`
              : `Until you know whose side ${W} is on, don't hand over points.`
          );
        } else {
          if (!joined) tip = 'duck';
          if (!can)
            main(
              `You can't beat it, so lose as little as possible${f.pc ? `. The ${f.pc} points are unavoidable or cheaper than the alternatives.` : cheap ? ': no points, and nothing you need later.' : ': no points.'}`
            );
        }
        if (can)
          main(
            `You could win with ${chips(can.cards)}, but ${tr.pts + T.points(can.cards) < 10 ? 'there is too little here to justify it' : 'it costs more strength than you would gain'}.`
          );
      }
      if (f.voids.length && f.voids[0] !== f.s && T.suitCount(ctx, S.hands[p], TRUMP) > 2) {
        r.push(`It also empties your ${sn(f.voids[0])}, so you can trump that suit later.`);
        if (tip === 'duck') tip = 'void';
      }
    }
    const kp = p === S.declarer ? T.points(S.kitty) : -1;
    if (S.handN[p] <= 9 && kp) {
      r.push(
        kp > 0
          ? `The end is close and you buried ${kp} points. Keep your strongest shape for the last trick.`
          : 'The end is close. Whoever wins the last trick decides who gets any buried points, so think about what you will have left.'
      );
    }
    return { title, reasons: r, tip, key: key || r[0], ties: ties(cands).length };
  }

  function whyNot(S, p, best, alt) {
    const a = facts(S, p, alt.cards),
      b = facts(S, p, best.cards),
      d = [],
      ctx = S.ctx;
    const top = cs => Math.max(...cs.map(t => (ctx.es[t] === TRUMP ? 100 : 0) + ctx.ord[t])),
      stronger = top(alt.cards) > top(best.cards),
      n = a.breaks.length ? S.hands[p][a.breaks[0]] : 0;
    const split = () => `Breaks up your ${['', '', 'pair', 'triple', 'four'][n]} of ${chip(a.breaks[0])}.`,
      breaks = a.breaks.length > b.breaks.length;
    if (a.lead) {
      if (a.boss && !b.boss) d.push('A sure winner in its suit, but leading it now gained less than the best lead.');
      else if (!a.boss && b.boss) d.push(`It can be beaten: an opponent wins it ${ab(a.pe)} of the time.`);
      if (a.pc > b.pc && a.pe > 0.3) d.push(`Puts ${a.pc} points at risk.`);
      if (a.s === TRUMP && b.s !== TRUMP)
        d.push(a.B.side ? 'Uses trumps you may need for control later.' : "Leading trumps does the declarer's work for them.");
      if (breaks) d.push(split());
      if (a.n < b.n && !d.length) d.push('A smaller shape leaves points uncollected.');
    } else {
      if (b.wins && !a.wins)
        d.push(
          a.ally > 0.3
            ? 'Leaves the trick open for opponents still to play.'
            : `Lets ${NAMES[a.w]} keep the trick${S.trick.pts ? ` and its ${S.trick.pts} points` : ''}.`
        );
      if (a.wins && !b.wins)
        d.push(
          a.ally > 0.3
            ? `${NAMES[a.w]} is already winning for your side, so this spends strength for nothing.`
            : `Wins, but spends ${a.trumpsUsed ? 'trumps' : 'strong cards'} on a trick worth ${S.trick.pts + a.pc}.`
        );
      if (a.wins && b.wins && stronger && a.spend > b.spend + 1) d.push('Also wins, but uses stronger cards than you need.');
      if (a.wins && b.wins && !stronger && a.spend < b.spend - 1 && a.left)
        d.push(`Cheaper, but easier for a later player to beat (${pct(a.pe)} against ${pct(b.pe)}).`);
      if (!a.wins && a.pc > b.pc) d.push(a.ally > 0.3 ? `Adds ${a.pc} points, but they could still be stolen.` : `Gives away ${a.pc} points.`);
      if (!a.wins && !b.wins && a.pc < b.pc && a.ally > 0.3) d.push(`Misses the chance to add ${b.pc - a.pc} more points.`);
      if (breaks) d.push(split());
      if (!d.length && stronger && a.spend > b.spend + 1) d.push('Lets go of stronger cards.');
    }
    const mine = p === S.declarer && S.calls.find(k => k.by < 0 && alt.cards.includes(k.t) && !best.cards.includes(k.t));
    if (mine) d.unshift(`You called ${chip(mine.t)}, so playing it first makes you your own friend and costs you a teammate.`);
    if (b.reveals.length && !a.reveals.length)
      d.unshift(`Holds back the called ${chip(b.reveals[0].t)}, so someone else could play one first and take your place.`);
    else if (a.reveals.length && !b.reveals.length) d.unshift(`Makes you ${NAMES[S.declarer]}'s friend, but you did better by not joining yet.`);
    const same = (alt.loss || 0) <= 3,
      g = gap(best, alt);
    if (same) return 'Just as good.';
    if (!d.length) d.push(g ? '' : 'Close to the best, and only the practice deals separate them.');
    return [...d.slice(0, 2), g].filter(Boolean).join(' ');
  }

  function grade(loss, se) {
    if (loss <= 5) return { g: 'best', label: 'Best play' };
    if (loss <= 13 || loss < 1.3 * se) return { g: 'good', label: 'Good' };
    if (loss <= 28) return { g: 'weak', label: 'Could be better' };
    return { g: 'bad', label: 'Mistake' };
  }

  /* what a trick told you */
  function takeaways(S, tr, notes, p) {
    const o = [],
      W = tr.plays[tr.best].p; // who won is already on the table, so only real inferences are listed
    for (const n of notes) {
      if (n.k === 'friend')
        o.push(
          n.p === p
            ? `<b>You are now revealed as ${NAMES[S.declarer]}'s friend.</b>`
            : `<b>${NAMES[n.p]} played ${chip(n.t)} and is now ${S.declarer === p ? 'your' : NAMES[S.declarer] + "'s"} friend.</b>${n.p !== p && p !== S.declarer && !S.friend[p] && S.hands[p][n.t] ? ` You hold ${chip(n.t)} too, but only the first player to show one joins.` : ''}`
        );
      if (n.k === 'wasted' && n.p === S.declarer)
        o.push(
          `<b>${n.p === p ? 'You' : NAMES[n.p]} played the called ${chip(n.t)} first,</b> so that friend spot is used up. The declarer's side is a player short.`
        );
      else if (n.k === 'wasted')
        o.push(
          `${n.p === p ? 'You' : NAMES[n.p]} played the called ${chip(n.t)} but ${n.p === p ? 'were' : 'was'} already on the declarer's side, so nobody new joins. That makes it two against four.`
        );
    }
    const G = {};
    for (const n of notes)
      if (n.p !== p && (n.k === 'void' || n.k === 'maxT')) {
        const k = n.k + n.s + (n.m || '');
        const q = (G[k] = G[k] || { ...n, who: [], ids: [] });
        q.who.push(NAMES[n.p]);
        q.ids.push(n.p);
      }
    for (const g of Object.values(G)) {
      const w = list(g.who),
        h = g.who.length > 1 ? 'have' : 'has';
      if (g.k === 'maxT') o.push(`${w} ${h} no ${g.m === 1 ? 'pairs' : g.m === 2 ? 'triples' : 'fours of a kind'} left in ${sn(g.s)}.`);
      else if (g.s === TRUMP) o.push(`${w} ${h} <b>no trumps left</b> and can't trump anything again.`);
      else {
        // running out of a suit only matters to a player who still has trumps
        const dry = g.ids.filter(i => S.voids[i][TRUMP]),
          wet = g.ids.filter(i => !S.voids[i][TRUMP]),
          nm = l => list(l.map(i => NAMES[i])),
          hv = l => (l.length > 1 ? 'have' : 'has');
        if (wet.length) o.push(`${nm(wet)} ${hv(wet)} <b>no ${SUITS[g.s]} left</b> and can trump them from now on.`);
        if (dry.length)
          o.push(
            `${nm(dry)} ${hv(dry)} <b>no ${SUITS[g.s]} and no trumps</b>, so ${dry.length > 1 ? 'they' : NAMES[dry[0]]} can't win a trick in ${SUITS[g.s]}.`
          );
      }
    }
    if (S.friend[W] && S.calls.some(k => k.by < 0)) {
      const l = tr.plays.filter(x => x.p !== p && !S.friend[x.p] && T.points(x.cards) >= 10).map(x => `${NAMES[x.p]} gave ${T.points(x.cards)}`);
      if (l.length)
        o.push(
          `${list(l)} points to ${W === p ? 'you' : NAMES[W]}. ${tr.n > 1 ? 'Matching the shape may have forced this, so it is only a weak hint of a hidden friend.' : l.length > 1 ? `Hidden friends do this on purpose, but at most ${S.calls.filter(k => k.by < 0).length === 1 ? 'one' : 'two'} of them can be a friend.` : 'A hidden friend does this on purpose, unless they had no choice.'}`
        );
    }
    return o;
  }

  const suitName = t => (t < 0 ? 'no trump suit' : SUITS[t]);
  function bidAdvice(S, p) {
    const opts = T.bidOptions(S, p),
      pick = AI.chooseBid(S, p),
      L = T.bidLevel(S),
      fixed = S.fixedDeclarer >= 0;
    if (!opts.length)
      return {
        pick: null,
        html:
          S.handN[p] < 1
            ? 'Cards are being dealt.'
            : `You need a ${T.RN(L)} to bid${S.bid ? ', and more copies than the current bid' : ''}. A pair of jokers also works, and means there is no trump suit.`
      };
    const seen = new Set(),
      rows = opts
        .filter(b => !seen.has(b.t) && seen.add(b.t))
        .map(b => {
          const r = AI.bidRead(S, p, b.trump);
          return {
            b,
            r,
            tx: `<b>${Cap(suitName(b.trump))}${b.trump < 0 ? '' : ' as trump'}</b>: ${r.n} trumps in ${r.N} cards. Average is ${r.avg.toFixed(0)}.`
          };
        })
        .sort((a, b) => b.r.score - a.r.score);
    const gain = fixed
      ? S.fixedDeclarer === p
        ? 'You are the declarer this round, so your bid only chooses the trump suit.'
        : `${NAMES[S.fixedDeclarer]} is the declarer this round whatever happens. Your bid only chooses the trump suit.`
      : "If you win the bid you get the kitty and two friends, so you won't be playing alone.";
    const h = pick
      ? `Bid ${chips(Array(pick.n).fill(pick.t))}. ${pick.trump < 0 ? 'You hold plenty of jokers and level cards, and they are the only trumps when there is no trump suit.' : `You have more trumps than average with ${SUITS[pick.trump]}.`} ${gain}`
      : S.handN[p] < 9
        ? 'Too early to judge. Wait until you can see which suit is growing.'
        : `Hold off for now, and bid once you have more trumps than average. ${gain}`;
    return { pick, html: h, rows };
  }
  /* after simulating the whole round for each bid */
  function explainBid(S, res) {
    const b = res[0],
      pass = res.find(r => !r.bid),
      best = res.filter(r => r.bid)[0],
      l = [];
    if (b.bid) l.push(`Bidding won ${pct(b.win)} of the practice deals, against ${pct(pass.win)} for passing.`);
    else l.push(`Passing won ${pct(b.win)} of the practice deals${best ? `, against ${pct(best.win)} for the best bid` : ''}.`);
    const r = b.bid || (best && best.bid);
    if (r) {
      const q = AI.bidRead(S, 0, r.trump);
      l.push(
        r.trump < 0
          ? `With no trump suit, only jokers and level cards are trumps. You hold ${q.n}, and the average is ${q.avg.toFixed(0)}.`
          : `You hold ${q.n} trumps with ${SUITS[r.trump]}. The average is ${q.avg.toFixed(0)}.`
      );
    }
    l.push(
      S.fixedDeclarer >= 0
        ? 'The declarer is already settled this round, so a bid only chooses the trump suit.'
        : "The declarer gets the kitty and two friends, so you don't need a huge hand."
    );
    return l;
  }
  function explainBury(S, p, o) {
    const ctx = S.ctx,
      r = [],
      c = T.toCounts(o.cards),
      v = [0, 1, 2, 3].filter(s => {
        const n = T.suitCount(ctx, S.hands[p], s);
        return n && n === T.suitCount(ctx, c, s);
      });
    const pre = [0, 1, 2, 3].filter(s => s !== ctx.trump && !T.suitCount(ctx, S.hands[p], s)),
      pc = T.points(o.cards),
      tb = T.suitCount(ctx, c, TRUMP);
    if (v.length)
      r.push(`Empties your ${list(v.map(sn))}. When ${v.length > 1 ? 'those suits are' : 'that suit is'} led, you can trump and take the points.`);
    else {
      const one = [0, 1, 2, 3].find(s => T.suitCount(ctx, c, s) === 6);
      r.push(
        one !== undefined
          ? `Cuts your ${sn(one)} down to ${T.suitCount(ctx, S.hands[p], one) - 6}, so you run out of that suit sooner and can start trumping it.`
          : "You can't empty a whole suit cheaply, so it trims low cards from several suits."
      );
    }
    if (pre.length) r.push(`You already have no ${list(pre.map(sn))}.`);
    r.push(
      pc
        ? `Buries ${pc} points. If the attackers win the last trick, those count at least double, so keep a strong finish.`
        : 'Buries no points, so losing the last trick costs nothing extra.'
    );
    r.push(tb ? `It does bury ${pl(tb, 'trump')}, which is unusual.` : 'Keeps all your trumps.');
    return r;
  }
  /* what a different bury gives up, most important first */
  function buryWhy(S, best, mine) {
    const p = S.declarer,
      ctx = S.ctx,
      h = S.hands[p],
      out = o => {
        const c = T.toCounts(o.cards);
        return [0, 1, 2, 3].filter(s => {
          const n = T.suitCount(ctx, h, s);
          return n && n === T.suitCount(ctx, c, s);
        });
      };
    const c = T.toCounts(mine.cards),
      b = T.toCounts(best.cards),
      va = out(mine),
      vb = out(best),
      l = [],
      lost = vb.filter(s => !va.includes(s)),
      high = [],
      sets = [];
    if (lost.length)
      l.push(
        `You kept ${list(lost.map(s => `${T.suitCount(ctx, h, s) - T.suitCount(ctx, c, s)} of your ${sn(s)}`))}, so you can't trump ${lost.length > 1 ? 'those suits' : 'that suit'}. The coach emptied ${lost.length > 1 ? 'them' : 'it'}.`
      );
    const tr = T.suitCount(ctx, c, TRUMP) - T.suitCount(ctx, b, TRUMP);
    if (tr > 0)
      l.push(`You buried ${pl(tr, 'trump')}${T.suitCount(ctx, b, TRUMP) ? ' more than the coach' : ''}, which weakens your control of the round.`);
    for (let t = 0; t < 52; t++) {
      if (c[t] > b[t] && ctx.es[t] !== TRUMP && ctx.ord[t] >= 11) high.push(chip(t));
      if (c[t] && c[t] < h[t] && h[t] > 1 && !(b[t] && b[t] < h[t])) sets.push(chip(t));
    }
    if (high.length) l.push(`You buried ${list(high)}, a card that usually wins a trick.`);
    const dp = T.points(mine.cards) - T.points(best.cards);
    if (dp > 0) l.push(`You buried ${dp} more points, which count at least double if the attackers win the last trick.`);
    if (sets.length && l.length < 2) l.push(`You split your set of ${sets[0]}.`);
    const g = gap(best, mine);
    if (g) l.push(g);
    return l.length ? l : ['It did slightly worse in the practice deals, with no single clear reason.'];
  }
  /* ---- calling friends ---- */
  const callCard = (S, c) => {
    const t = c.t,
      ctx = S.ctx,
      h = S.hands[S.declarer],
      s = ctx.es[t],
      b = T.toCounts(S.kitty)[t],
      m = h[t];
    let over = 0;
    for (const x of ctx.by[s]) if (ctx.ord[x] > ctx.ord[t]) over += 4 - h[x];
    return {
      t,
      s,
      m,
      out: 4 - m - b,
      over,
      len: T.suitCount(ctx, h, s),
      top: ctx.ord[t] === ctx.ord[ctx.by[s][ctx.by[s].length - 1]],
      rank: T.rankOf(t)
    };
  };
  const half = x => x.toFixed(0),
    rankName = r => ({ 14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack' })[r] || T.RN(r);
  /* why the coach likes this call: one line for each card, then what the practice deals showed */
  function explainCall(S, o) {
    const l = o.calls.map(c => callCard(S, c)),
      r = [],
      none = l.every(f => f.out === 4);
    if (none && l.every(f => f.top))
      r.push('Both are the highest in their suit, and you hold neither. Someone else is sure to bring each one, along with a trick.');
    else
      for (const f of l)
        r.push(
          `<b>${chip(f.t)}</b> ${f.top ? `is the highest ${SUITS[f.s].slice(0, -1)}` : `can be beaten by ${pl(f.over, 'card')} others hold, but did as well as the Aces here`}${f.out === 4 ? ', and you hold none' : f.m ? `. You hold ${f.m}, so keep ${f.m > 1 ? 'them' : 'it'} back until someone else plays one` : `. You buried ${4 - f.out}, so ${f.out} ${f.out === 1 ? 'is' : 'are'} with other players`}.`
        );
    for (const f of l) if (!f.len) r.push(`You have no ${SUITS[f.s]}, so you can give your friend points when they win one.`);
    if (o.found)
      r.push(
        `Both cards had appeared by about trick ${half(o.found)}, and you had two different friends in ${pct(o.two)} of practice deals.${o.two < 0.85 ? ' In the others you were two against four.' : ''}`
      );
    r.push("Don't hunt for them with low leads. Play your winners first, and friends will show up.");
    return r;
  }
  /* what makes one call weaker than another, most important first */
  function callWhy(S, best, mine, full) {
    const has = (o, t) => o.calls.some(c => c.t === t),
      A = mine.calls.filter(c => !has(best, c.t)).map(c => callCard(S, c)),
      B = best.calls.filter(c => !has(mine, c.t)).map(c => callCard(S, c)),
      d = [];
    if (!A.length) return ['The same call as the coach.'];
    // match cards that share a suit first, so like is compared with like
    const pairs = A.map(a => {
      let k = B.findIndex(b => b.s === a.s);
      if (k < 0) k = 0;
      return [a, B.splice(k, 1)[0]];
    });
    for (const [a, b] of pairs) {
      const l = [],
        sa = SUITS[a.s];
      if (a.rank < b.rank)
        l.push([
          a.over && !b.over ? 30 : 12,
          a.over
            ? `${pl(a.over, 'higher card')} in ${sa} ${a.over === 1 ? 'is' : 'are'} with other players, so your friend's ${rankName(a.rank)} can be beaten${b.over ? `. ${chip(b.t)} is stronger` : `. ${chip(b.t)} can't be, except by a trump`}.`
            : `You hold every higher ${sa.slice(0, -1)} yourself, so this brings in a weaker card than ${chip(b.t)} would.`
        ]);
      if (PT[a.t] && !PT[b.t]) l.push([8, `A ${rankName(a.rank)} is also worth ${PT[a.t]} points, which the attackers win if they beat it.`]);
      if (a.m > b.m)
        l.push([
          40 + a.m,
          `You hold ${['', 'one', 'two', 'three', 'four'][a.m]} yourself. If you play one before anyone else does, you become your own friend and end up a teammate short, so ${a.m > 1 ? 'they are' : 'it is'} stuck in your hand until then.${a.len - a.m < 3 ? ` With only ${pl(a.len - a.m, 'other card')} in ${sa}, you could be forced to play it.` : ''} ${b.m ? `You hold only ${b.m} of ${chip(b.t)}.` : `You hold no ${chip(b.t)}, so that can't happen.`}`
        ]);
      if (a.len > 8 && a.len > b.len + 1)
        l.push([
          (a.len - b.len) * 3,
          `You hold ${a.len} ${sa} but ${b.len ? `only ${b.len}` : 'no'} ${SUITS[b.s]}. Others run out of your long suit sooner and can then trump your friend's card.`
        ]);
      if (b.len === 0 && a.len)
        l.push([5, `You have no ${SUITS[b.s]}, so you could give your friend points whenever they win one. In ${sa} you have to follow.`]);
      l.sort((x, y) => y[0] - x[0]);
      const up = a.rank > b.rank ? `${chip(a.t)} is the stronger card, but there is a catch. ` : '';
      d.push(
        l.length
          ? [
              l[0][0],
              `<b>${chip(a.t)} instead of ${chip(b.t)}:</b> ${up}${l
                .slice(0, 2)
                .map(x => x[1])
                .join(' ')}`
            ]
          : [
              1,
              `<b>${chip(a.t)} instead of ${chip(b.t)}:</b> ${a.rank > b.rank ? 'Yours is the stronger card' : a.rank === b.rank ? 'They are equally strong' : 'The two are close'}${a.out > b.out ? `, and you hold fewer of them` : ''}. There is no clear flaw in it, so only the practice deals separate them.`
            ]
      );
    }
    d.sort((x, y) => y[0] - x[0]);
    const o = d.map(x => x[1]);
    if (mine.n >= 20 && best.win != null && mine.found) {
      const w = Math.round((best.win - mine.win) * 100),
        later = mine.found - best.found;
      let x = `<b>In ${mine.n} practice deals</b> with your hand, you won ${pct(mine.win)}, `;
      x +=
        w > 1
          ? `against ${pct(best.win)} for the coach's call.`
          : w < -1
            ? `more often than the coach's call, at ${pct(best.win)}, but by fewer points and levels.`
            : `about the same as the coach's call${(mine.loss || 0) > 13 ? ', but by fewer points and levels' : ''}.`;
      if (later >= 0.7) x += ` Your friends also took longer to appear, until about trick ${half(mine.found)} instead of ${half(best.found)}.`;
      else if (later <= -0.7 && w > 1)
        x += ` Your friends did appear sooner, by about trick ${half(mine.found)} instead of ${half(best.found)}, but that didn't make up for it.`;
      if (best.two - mine.two > 0.06)
        x += ` You ended up without two different friends in ${pct(1 - mine.two)} of them, against ${pct(1 - best.two)}.`;
      o.push(x);
    }
    const same = mine.calls.filter(c => has(best, c.t));
    if (full && same.length) o.unshift(`${chip(same[0].t)} was a good choice. The coach called it too.`);
    return o;
  }
  return {
    odds,
    prefer,
    ties,
    gap,
    suitName,
    explainBid,
    buryWhy,
    suit,
    kls,
    chip,
    chips,
    pct,
    list,
    pl,
    sn,
    facts,
    explain,
    whyNot,
    grade,
    takeaways,
    bidAdvice,
    explainBury,
    explainCall,
    callWhy,
    side
  };
})();
if (typeof module !== 'undefined') module.exports = { Coach, NAMES };
