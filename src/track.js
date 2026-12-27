/* Keeping track: what the table has shown, and questions about it. Nothing here touches the page. */
const Track = (() => {
  const { TRUMP, SUITS } = T,
    any = l => l[(Math.random() * l.length) | 0],
    mix = l => T.shuffle(l.slice(), Math.random);
  const outOf = s => (s === TRUMP ? 'trumps' : SUITS[s]),
    up = x => x[0].toUpperCase() + x.slice(1);
  const suits = S => [0, 1, 3, 2].filter(s => s !== S.ctx.trump).concat(TRUMP);
  /* the trick on which somebody first failed to follow */
  const outAt = (S, i, s) => {
    const n = S.history.findIndex(t => t.suit === s && t.plays.some(x => x.p === i && x.cards.some(c => S.ctx.es[c] !== s)));
    return n < 0 ? S.trickNo + 1 : n + 1;
  };
  /* suits with no card left outside your hand. A declarer knows what is buried, others can't tell */
  const finished = S => {
    const { u } = AI.unseen(S, 0);
    return suits(S).filter(s => S.ctx.by[s].length && S.ctx.by[s].every(t => !u[t]));
  };
  /* points: won by each side, in your hand, buried by you, and still to come */
  function points(S) {
    const t = T.totals(S),
      own = T.points(T.toList(S.hands[0])),
      won = T.points(T.toList(S.played)),
      buried = S.declarer === 0 ? T.points(S.kitty) : 0;
    return { ...t, own, buried, left: 400 - won, out: 400 - won - own - buried, need: Math.max(0, S.rules.target - t.att) };
  }
  /* Is the winner certain, whatever happens? Kitty points are counted at their worst */
  function settled(S) {
    if (S.phase !== 'play' || S.trick.plays.length) return null;
    const t = T.totals(S),
      hands = S.hands.reduce((a, h) => a + T.points(T.toList(h)), 0),
      known = S.calls.every(c => c.by >= 0);
    if (known && t.att >= S.rules.target) return 'att';
    return t.att + hands + T.points(S.kitty) * 8 + (S.rules.throwPen === 'none' ? 0 : 60) < S.rules.target ? 'def' : null;
  }

  const KINDS = {
    out: 'Who has run out of what',
    ace: 'Aces played',
    joker: 'Jokers played',
    top: 'Highest card left',
    trump: 'Trumps left',
    pts: "Attackers' points"
  };
  /* questions a player at a real table should be able to answer. o: options, a: right answer, w: why */
  function question(S, kinds, asked = []) {
    const { u } = AI.unseen(S, 0),
      ctx = S.ctx,
      sides = [0, 1, 2, 3].filter(s => s !== ctx.trump),
      others = [1, 2, 3, 4, 5],
      { chip, pl, list } = Coach;
    const where = t => {
      const o = [];
      S.history.forEach((tr, i) => {
        for (const x of tr.plays) {
          const n = x.cards.filter(c => c === t).length;
          if (n) o.push(`${NAMES[x.p]} played ${n > 1 ? n : 'one'} on trick ${i + 1}`);
        }
      });
      return o;
    };
    const count = (id, t, more) => {
      const n = S.played[t];
      return {
        id,
        q: `How many ${chip(t)}${t >= 52 ? 's' : ''} have been played?`,
        o: ['0', '1', '2', '3', '4'],
        a: n,
        w: n ? `${list(where(t))}.${n === 4 ? more : ''}` : 'None has appeared yet.'
      };
    };
    const make = {
      out: () => {
        // when nothing is left outside your hand everyone is out, so there would be more than one right answer
        const live = suits(S).filter(s => ctx.by[s].some(t => u[t])),
          l = [];
        for (const i of others) for (const s of live) if (S.voids[i][s]) l.push([i, s]);
        const none = !l.length || Math.random() < 0.15,
          free = live.filter(s => !others.some(i => S.voids[i][s]));
        if (none && !free.length) return null;
        const s = none ? any(free) : any(l)[1],
          yes = others.filter(i => S.voids[i][s]),
          no = others.filter(i => !S.voids[i][s]),
          w = yes.length ? any(yes) : -1,
          o = [...(w < 0 ? [] : [w]), ...mix(no).slice(0, w < 0 ? 3 : 2)].sort((a, b) => a - b),
          at = w < 0 ? 0 : outAt(S, w, s),
          tr = S.history[at - 1];
        return {
          id: 'out' + s,
          q: `Which of these players has <b>shown</b> they are out of ${outOf(s)}?`,
          o: [...o.map(i => NAMES[i]), 'None of them'],
          a: w < 0 ? o.length : o.indexOf(w),
          w:
            w < 0
              ? `Everyone has followed ${outOf(s)} so far, or it hasn't been led.`
              : `${up(outOf(s))} were led on trick ${at} and ${NAMES[w]} didn't follow with ${tr && tr.n > 1 ? 'enough of them' : 'one'}.`
        };
      },
      ace: () => {
        const s = any(sides);
        return count('ace' + s, ctx.by[s][ctx.by[s].length - 1], ' The next card down is now the highest.');
      },
      joker: () => {
        const t = any([T.BJ, T.SJ]);
        return count('jk' + t, t, '');
      },
      top: () => {
        const s = any(sides),
          l = ctx.by[s].slice().reverse(),
          k = l.findIndex(t => u[t]);
        if (k < 0) return null;
        const st = Math.max(0, Math.min(k - 1, l.length - 4)),
          o = l.slice(st, st + 4),
          n = u[l[k]];
        return {
          id: 'top' + s,
          q: `What is the highest ${SUITS[s].slice(0, -1)} that someone else could still hold?`,
          o: o.map(t => chip(t)),
          a: o.indexOf(l[k]),
          w: `${n} ${n === 1 ? 'copy' : 'copies'} of ${chip(l[k])} ${n === 1 ? 'is' : 'are'} neither played nor in your hand${k ? ', and everything higher is accounted for' : ''}.`
        };
      },
      trump: () => {
        const n = ctx.by[TRUMP].reduce((a, t) => a + u[t], 0),
          mine = T.suitCount(ctx, S.hands[0], TRUMP),
          all = ctx.by[TRUMP].length * 4,
          gone = ctx.by[TRUMP].reduce((a, t) => a + S.played[t], 0),
          bur = all - n - mine - gone,
          gap = all > 40 ? 12 : 5,
          pos = n < gap ? 0 : (Math.random() * 3) | 0;
        return {
          id: 'trump',
          q: 'About how many trumps are still out, not counting yours?',
          o: [0, 1, 2].map(i => String(n + (i - pos) * gap)).map(x => Math.max(0, x)),
          a: pos,
          w: `There are ${all} trumps in total. ${gone} have been played${bur ? `, you buried ${bur}` : ''} and you hold ${mine}, so ${n} are left.`
        };
      },
      pts: () => {
        const n = T.totals(S).att,
          pos = Math.min((n / 15) | 0, (Math.random() * 3) | 0);
        return {
          id: 'pts',
          q: `How many points has everyone outside the declarer's known side won?`,
          o: [0, 1, 2].map(i => String(n + (i - pos) * 15)),
          a: pos,
          w: `They have won ${pl(n, 'point')}. Attackers need ${S.rules.target}.`
        };
      }
    };
    for (let k = 0; k < 40; k++) {
      const kd = any(kinds),
        q = make[kd]();
      if (q && new Set(q.o.map(String)).size === q.o.length && !asked.includes(q.id)) return Object.assign(q, { kind: kd });
    }
    return null;
  }
  /* marks: suits you think each player is out of. Compare them with what the table has shown */
  function checkMarks(S, marks) {
    const missed = [],
      early = [];
    let ok = 0,
      all = 0;
    for (const i of [1, 2, 3, 4, 5])
      for (const s of suits(S)) {
        const m = (marks[i] || []).includes(s),
          v = !!S.voids[i][s];
        if (v) all++;
        if (m && v) ok++;
        else if (v) missed.push([i, s, outAt(S, i, s)]);
        else if (m) early.push([i, s]);
      }
    return { ok, all, missed, early };
  }
  return { KINDS, outOf, suits, outAt, finished, points, settled, question, checkMarks };
})();
if (typeof module !== 'undefined') module.exports = Track;
