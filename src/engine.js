/* Tractor rules engine: 4 decks, 6 players, finding friends.
   A card is a "type" 0..53: suit*13+(rank-2) for S,H,D,C; 52 small joker, 53 big joker.
   Copies of a card are identical, so hands are counts by type. */
const T = (() => {
  const NP = 6,
    DECKS = 4,
    KITTY = 6,
    HAND = 35,
    SJ = 52,
    BJ = 53,
    TRUMP = 4;
  const SYM = ['♠', '♥', '♦', '♣'],
    SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  const RN = r => (r <= 10 ? '' + r : { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r]);
  const rankOf = t => (t >= 52 ? 0 : (t % 13) + 2);
  const suitOf = t => (t >= 52 ? -1 : (t / 13) | 0);
  const type = (s, r) => s * 13 + r - 2;
  const PT = Array.from({ length: 54 }, (_, t) => {
    const r = rankOf(t);
    return r === 5 ? 5 : r === 10 || r === 13 ? 10 : 0;
  });
  const name = t => (t === BJ ? 'big joker' : t === SJ ? 'small joker' : RN(rankOf(t)) + SYM[suitOf(t)]);
  const points = cs => {
    let s = 0;
    for (const t of cs) s += PT[t];
    return s;
  };

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (rnd() * (i + 1)) | 0;
      const x = a[i];
      a[i] = a[j];
      a[j] = x;
    }
    return a;
  }

  /* ctx: how cards rank this round */
  /* sub: a long tractor must be answered with a shorter one if that is the best you have */
  function makeCtx(level, trump, sub = true) {
    const es = new Int8Array(54),
      ord = new Int8Array(54),
      nt = trump < 0;
    for (let t = 0; t < 52; t++) {
      const r = rankOf(t),
        s = suitOf(t);
      if (r === level) {
        es[t] = TRUMP;
        ord[t] = nt ? 12 : s === trump ? 13 : 12;
      } else {
        es[t] = s === trump ? TRUMP : s;
        ord[t] = r - 2 - (r > level ? 1 : 0);
      }
    }
    es[SJ] = es[BJ] = TRUMP;
    ord[SJ] = nt ? 13 : 14;
    ord[BJ] = nt ? 14 : 15;
    const by = [[], [], [], [], []];
    for (let t = 0; t < 54; t++) by[es[t]].push(t);
    by.forEach(l => l.sort((a, b) => ord[a] - ord[b] || a - b));
    // slots[suit][order] = types at that order
    const slots = by.map(l => {
      const m = [];
      for (let i = 0; i < 16; i++) m.push([]);
      l.forEach(t => m[ord[t]].push(t));
      return m;
    });
    return { level, trump, sub, es, ord, by, slots };
  }
  const suitCount = (ctx, h, s) => {
    let n = 0;
    for (const t of ctx.by[s]) n += h[t];
    return n;
  };
  const toCounts = cs => {
    const c = new Uint8Array(54);
    for (const t of cs) c[t]++;
    return c;
  };
  const toList = h => {
    const l = [];
    for (let t = 0; t < 54; t++) for (let i = 0; i < h[t]; i++) l.push(t);
    return l;
  };
  const rep = (t, k) => Array(k).fill(t);

  /* All (k,len) shapes in counts h of suit s with top order > min, ascending by top */
  function shapes(ctx, h, s, k, len, min = -1) {
    const out = [],
      sl = ctx.slots[s];
    if (len === 1) {
      for (const t of ctx.by[s]) if (h[t] >= k && ctx.ord[t] > min) out.push({ k, len, top: ctx.ord[t], cards: rep(t, k) });
      return out;
    }
    for (let hi = Math.max(len - 1, min + 1); hi < 16; hi++) {
      const cards = [];
      let ok = true;
      for (let o = hi - len + 1; o <= hi; o++) {
        let pick = -1;
        for (const t of sl[o]) if (h[t] >= k && (pick < 0 || h[t] < h[pick])) pick = t;
        if (pick < 0) {
          ok = false;
          break;
        }
        for (let i = 0; i < k; i++) cards.push(pick);
      }
      if (ok) out.push({ k, len, top: hi, cards });
    }
    return out;
  }

  /* Break same-suit cards into the fewest, largest shapes */
  function decomp(ctx, cs) {
    if (cs.length === 1) return [{ k: 1, len: 1, top: ctx.ord[cs[0]], cards: [cs[0]] }];
    const s = ctx.es[cs[0]],
      h = toCounts(cs),
      sl = ctx.slots[s],
      out = [];
    let left = cs.length;
    while (left > 0) {
      let best = null,
        bs = 0;
      for (let k = 4; k >= 1; k--) {
        let run = 0;
        for (let o = 0; o < 16; o++) {
          let has = false;
          for (const t of sl[o])
            if (h[t] >= k) {
              has = true;
              break;
            }
          run = has ? (k === 1 ? 1 : run + 1) : 0;
          const sz = run * k;
          if (run && (sz > bs || (sz === bs && best.k === k && o > best.top))) {
            best = { k, len: run, top: o };
            bs = sz;
          }
        }
      }
      const cards = [];
      for (let o = best.top - best.len + 1; o <= best.top; o++) {
        let p = -1;
        for (const t of sl[o]) if (h[t] >= best.k && (p < 0 || h[t] < h[p])) p = t;
        for (let i = 0; i < best.k; i++) cards.push(p);
        h[p] -= best.k;
      }
      best.cards = cards;
      out.push(best);
      left -= cards.length;
    }
    return out;
  }
  const uniform = (ctx, cs) => {
    const s = ctx.es[cs[0]];
    for (const t of cs) if (ctx.es[t] !== s) return -1;
    return s;
  };

  /* Every way to pick a shape, including which of several equal level cards to use. Only throws need this. */
  function allShapes(ctx, h, s, k, len) {
    if (len === 1) return shapes(ctx, h, s, k, 1);
    const out = [],
      sl = ctx.slots[s];
    for (let hi = len - 1; hi < 16; hi++) {
      let ways = [[]];
      for (let o = hi - len + 1; o <= hi && ways.length; o++) ways = ways.flatMap(w => sl[o].filter(t => h[t] >= k).map(t => [...w, ...rep(t, k)]));
      for (const cards of ways) out.push({ k, len, top: hi, cards });
    }
    return out;
  }
  /* Highest top the main shape can take when cs covers all comps exactly; -1 if it can't */
  function matchTop(ctx, cs, comps) {
    const n = cs.length;
    if (n === 1) return ctx.ord[cs[0]];
    const h = toCounts(cs),
      s = ctx.es[cs[0]];
    if (comps.length === 1) {
      const l = shapes(ctx, h, s, comps[0].k, comps[0].len);
      return l.length ? l[l.length - 1].top : -1;
    }
    const rec = i => {
      if (i === comps.length || comps[i].k === 1) return true;
      const l = allShapes(ctx, h, s, comps[i].k, comps[i].len);
      for (let j = l.length - 1; j >= 0; j--) {
        for (const t of l[j].cards) h[t]--;
        const ok = rec(i + 1);
        for (const t of l[j].cards) h[t]++;
        if (ok) return i === 0 ? l[j].top + 1 : true;
      }
      return false;
    };
    if (comps[0].k === 1) {
      let m = 0;
      for (const t of cs) m = Math.max(m, ctx.ord[t]);
      return m;
    }
    const r = rec(0);
    return r === false ? -1 : r - 1;
  }

  /* How well counts h (one suit) can match the led shape. Compared left to right. */
  function matchVec(ctx, h, s, comps) {
    const c = Uint8Array.from(h),
      by = ctx.by[s],
      v = [];
    const take = (k, max) => {
      let got = 0;
      while (got < max) {
        let b = -1;
        for (const t of by) if (c[t] >= k && (b < 0 || c[t] < c[b])) b = t;
        if (b < 0) break;
        c[b] -= k;
        got++;
      }
      return got;
    };
    for (const q of comps) {
      if (q.k === 1) continue;
      let got = 0; // groups already matched as part of a tractor
      if (q.len > 1) {
        const l = shapes(ctx, c, s, q.k, q.len);
        if (l.length) {
          for (const t of l[l.length - 1].cards) c[t]--;
          v.push(1);
          for (let j = q.k + (ctx.sub ? q.len - 2 : 0); j > 1; j--) v.push(9);
          continue;
        }
        v.push(0);
        if (ctx.sub)
          for (let len = q.len - 1; len > 1; len--) {
            let m = 0;
            while (q.len - got >= len) {
              const x = shapes(ctx, c, s, q.k, len);
              if (!x.length) break;
              for (const t of x[x.length - 1].cards) c[t]--;
              got += len;
              m++;
            }
            v.push(m);
          }
      }
      if (q.k === 2) v.push(got + take(2, q.len - got));
      else if (q.k === 3) {
        const a = got + take(3, q.len - got);
        v.push(a, take(2, q.len - a));
      } else {
        const a = got + take(4, q.len - got),
          b = take(3, q.len - a);
        v.push(a, b, take(2, 2 * (q.len - a - b)));
      }
    }
    return v;
  }
  const vecCmp = (a, b) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };

  /* Is cs a legal reply? returns {ok, why} */
  function checkFollow(ctx, hand, lead, cs) {
    const n = lead.n,
      s = lead.suit;
    if (cs.length !== n) return { ok: false, why: `Play exactly ${n} card${n > 1 ? 's' : ''}, the same number as the lead.` };
    const c = toCounts(cs);
    for (let t = 0; t < 54; t++) if (c[t] > hand[t]) return { ok: false, why: 'You do not hold those cards.' };
    const have = suitCount(ctx, hand, s),
      used = suitCount(ctx, c, s),
      sn = s === TRUMP ? 'trump' : SUITS[s];
    if (used < Math.min(n, have))
      return {
        ok: false,
        why: `You must follow with ${sn}. You hold ${have}, so play ${have >= n ? `all ${n} cards` : `all ${have} of them`} from ${s === TRUMP ? 'your trumps' : sn}.`
      };
    if (have <= n) return { ok: true };
    const a = matchVec(ctx, hand, s, lead.comps),
      b = matchVec(ctx, c, s, lead.comps);
    if (vecCmp(b, a) >= 0) return { ok: true };
    const q = lead.comps[0];
    let need = 'the closest match you have';
    const subs = q.len > 1 && ctx.sub ? q.len - 2 : 0,
      sub = a.slice(1, 1 + subs).findIndex((x, i) => x > b[1 + i]);
    if (q.len > 1 && a[0] === 1) need = `your ${shapeName(q)}`;
    else if (q.len > 1 && sub >= 0) need = `your shorter tractor (${shapeName({ k: q.k, len: q.len - 1 - sub })})`;
    else {
      const o = q.len > 1 ? 1 + subs : 0;
      if (q.k === 4 && a[o]) need = 'your four of a kind';
      else if (q.k >= 3 && a[o + q.k - 3]) need = 'your triple';
      else {
        const p = a[o + q.k - 2];
        if (p) need = p > 1 ? `${p} pairs` : 'your pair';
      }
    }
    return { ok: false, why: `The lead was ${leadName(lead.comps)}. You must match it as closely as you can, so include ${need} in ${sn}.` };
  }
  function shapeName(q, art) {
    const base = q.len > 1 ? `${q.len}-${['', '', 'pair', 'triple', 'quad'][q.k]} tractor` : ['', 'single', 'pair', 'triple', 'four of a kind'][q.k];
    return art ? (q.k === 4 && q.len === 1 ? base : 'a ' + base) : base;
  }

  /* "a pair", or for a throw "a throw of a pair and two singles" */
  function leadName(comps) {
    if (comps.length === 1) return shapeName(comps[0], true);
    const n = new Map();
    for (const q of comps) {
      const k = shapeName(q);
      n.set(k, (n.get(k) || 0) + 1);
    }
    const l = [...n].map(([k, c]) =>
      c === 1
        ? /^four/.test(k)
          ? k
          : 'a ' + k
        : `${['', '', 'two', 'three', 'four', 'five', 'six'][c] || c} ${/^four/.test(k) ? 'fours of a kind' : k + 's'}`
    );
    return 'a throw of ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]);
  }

  const RULES = { target: 160, band: 80, kittyMult: 'percard', nextDealer: 'rotate', shorter: 'yes', throwPen: 'none' };

  function newRound({ seed, levels, declarer = -1, rules }) {
    const rnd = rng(seed),
      deck = [];
    for (let d = 0; d < DECKS; d++) for (let t = 0; t < 54; t++) deck.push(t);
    shuffle(deck, rnd);
    return {
      seed,
      rules: Object.assign({}, RULES, rules),
      levels: levels ? levels.slice() : Array(6).fill(2),
      phase: 'deal',
      deck,
      dealt: 0,
      fixedDeclarer: declarer,
      starter: declarer >= 0 ? declarer : 0,
      bid: null,
      bids: [],
      ctx: null,
      hands: Array.from({ length: 6 }, () => new Uint8Array(54)),
      handN: Array(6).fill(0),
      kitty: [],
      kittyN: KITTY,
      declarer,
      calls: [],
      friend: Array(6).fill(false),
      played: new Uint8Array(54),
      shown: Array.from({ length: 6 }, () => new Uint8Array(54)),
      voids: Array.from({ length: 6 }, () => [0, 0, 0, 0, 0]),
      maxT: Array.from({ length: 6 }, () => [4, 4, 4, 4, 4]),
      signal: Array(6).fill(0),
      pts: Array(6).fill(0),
      pen: Array(6).fill(0),
      trick: null,
      turn: -1,
      trickNo: 0,
      history: [],
      result: null
    };
  }
  const bidLevel = S => S.levels[S.fixedDeclarer >= 0 ? S.fixedDeclarer : 0];
  function dealOne(S) {
    const p = (S.starter + S.dealt) % 6,
      t = S.deck[S.dealt++];
    S.hands[p][t]++;
    S.handN[p]++;
    if (S.dealt === HAND * 6) {
      S.kitty = S.deck.slice(HAND * 6);
      S.phase = 'finalbid';
    }
    return { p, t };
  }
  const bidScore = b => (b ? b.n * 10 + (b.t === BJ ? 2 : b.t === SJ ? 1 : 0) : 0);
  /* bids a player could make now: {p,t,n,trump} */
  function bidOptions(S, p) {
    const L = bidLevel(S),
      out = [],
      cur = bidScore(S.bid);
    for (const t of [type(0, L), type(1, L), type(2, L), type(3, L), SJ, BJ]) {
      const c = S.hands[p][t];
      if (!c || (t >= 52 && c < 2)) continue;
      if (S.bid && S.bid.p === p && S.bid.t !== t) continue;
      for (let n = t >= 52 ? 2 : 1; n <= c; n++) {
        const b = { p, t, n, trump: t >= 52 ? -1 : suitOf(t) };
        if (bidScore(b) > cur) out.push(b);
      }
    }
    return out;
  }
  function doBid(S, b) {
    S.bid = b;
    S.bids.push(b);
    S.shown[b.p].fill(0);
    S.shown[b.p][b.t] = b.n;
  }
  function closeBids(S) {
    const L = bidLevel(S);
    let trump;
    if (S.bid) trump = S.bid.trump;
    else {
      // turn over the kitty: first level card sets the suit, otherwise the highest card
      const lv = S.kitty.find(t => rankOf(t) === L),
        pool = S.kitty.filter(t => t < 52);
      trump = lv !== undefined ? suitOf(lv) : pool.length ? suitOf(pool.reduce((a, b) => (rankOf(b) > rankOf(a) ? b : a))) : -1;
      S.flipped = true;
    }
    S.declarer = S.fixedDeclarer >= 0 ? S.fixedDeclarer : S.bid ? S.bid.p : 0;
    S.ctx = makeCtx(S.levels[S.declarer], trump, S.rules.shorter !== 'no');
    for (const t of S.kitty) {
      S.hands[S.declarer][t]++;
      S.handN[S.declarer]++;
    }
    S.pickup = S.kitty.slice();
    S.fromKitty = toCounts(S.pickup);
    S.kitty = [];
    S.friend[S.declarer] = true;
    S.phase = 'bury';
    S.turn = S.declarer;
  }
  function bury(S, cs) {
    for (const t of cs) {
      S.hands[S.declarer][t]--;
      S.handN[S.declarer]--;
    }
    S.kitty = cs.slice();
    S.phase = 'call';
  }
  function call(S, calls) {
    S.calls = calls.map(c => ({ t: c.t, by: -1, at: -1 }));
    S.phase = 'play';
    S.turn = S.declarer;
    S.trick = newTrick(S.declarer);
  }
  const newTrick = p => ({ leader: p, plays: [], comps: null, suit: -1, n: 0, best: 0, bestTop: -1, ruffed: false, pts: 0 });

  /* Would cs beat what is on the table? returns top or -1 */
  function beats(S, cs) {
    const tr = S.trick,
      ctx = S.ctx,
      s = uniform(ctx, cs);
    if (s < 0) return -1;
    if (s === tr.suit) {
      if (tr.ruffed || tr.comps.length > 1) return -1;
      const m = matchTop(ctx, cs, tr.comps);
      return m > tr.bestTop ? m : -1;
    }
    if (s !== TRUMP) return -1;
    const m = matchTop(ctx, cs, tr.comps);
    return m >= 0 && (!tr.ruffed || m > tr.bestTop) ? m : -1;
  }
  /* A throw stands only if nobody else can beat any part. Returns the cards actually led. */
  function resolveThrow(S, p, cs) {
    const comps = decomp(S.ctx, cs);
    if (comps.length === 1) return { cards: cs, failed: false };
    const s = S.ctx.es[cs[0]];
    let bad = null;
    for (const q of comps)
      for (let o = 0; o < 6; o++)
        if (o !== p && shapes(S.ctx, S.hands[o], s, q.k, q.len, q.top).length) {
          if (!bad || q.cards.length < bad.q.cards.length || (q.cards.length === bad.q.cards.length && q.top < bad.q.top)) bad = { q, o };
          break;
        }
    return bad ? { cards: bad.q.cards, failed: true, by: bad.o } : { cards: cs, failed: false };
  }

  /* Lead cards that may be a throw. If it fails, only the weak part is led and the house penalty is charged. */
  function lead(S, cs) {
    const p = S.turn,
      r = resolveThrow(S, p, cs),
      k = S.rules.throwPen;
    r.pen = !r.failed ? 0 : k === 'card' ? 10 * (cs.length - r.cards.length) : k === 'flat' ? 10 : 0;
    if (r.pen) S.pen[p] += r.pen;
    r.ev = play(S, r.cards);
    return r;
  }
  /* Points for each side. A player's points stay theirs until they join a side, and then all of them count for it.
     Penalties move points from one side to the other. */
  function totals(S) {
    let att = 0,
      all = 0;
    for (let i = 0; i < 6; i++) {
      all += S.pts[i];
      att += S.friend[i] ? S.pen[i] : S.pts[i] - S.pen[i];
    }
    att = Math.max(0, att);
    return { att, def: Math.max(0, all - att) };
  }

  function play(S, cs) {
    const p = S.turn,
      ctx = S.ctx,
      tr = S.trick,
      h = S.hands[p],
      ev = { p, cards: cs, notes: [] };
    // never let a card be played that the player doesn't hold
    let held = true;
    for (const t of cs) if (!h[t]--) held = false;
    for (const t of cs) h[t]++;
    if (!held || !cs.length) throw new Error(`Player ${p} does not hold ${cs.map(name).join(' ')}`);
    if (!tr.plays.length) {
      tr.comps = decomp(ctx, cs);
      tr.suit = ctx.es[cs[0]];
      tr.n = cs.length;
      tr.best = 0;
      tr.bestTop = matchTop(ctx, cs, tr.comps);
    } else {
      const c = toCounts(cs),
        f = suitCount(ctx, c, tr.suit);
      if (f < tr.n) {
        if (!S.voids[p][tr.suit]) {
          S.voids[p][tr.suit] = 1;
          ev.notes.push({ k: 'void', p, s: tr.suit });
        }
      } else if (tr.comps.length === 1 && tr.comps[0].k > 1) {
        const q = tr.comps[0];
        let m = 4;
        for (let j = q.k; j > 1; j--) {
          let g = 0;
          for (const t of ctx.by[tr.suit]) g += (c[t] / j) | 0;
          if (g < q.len) m = j - 1;
          else break;
        }
        if (m < S.maxT[p][tr.suit]) {
          S.maxT[p][tr.suit] = m;
          ev.notes.push({ k: 'maxT', p, s: tr.suit, m });
        }
      }
      // giving points to the declarer's side hints at friendship
      if (!S.friend[p]) {
        const w = tr.plays[tr.best].p,
          pc = points(cs);
        if (pc && S.friend[w]) S.signal[p] += (pc / 12) * (tr.n > 1 && uniform(ctx, cs) === tr.suit ? 0.35 : 1);
      }
      const b = beats(S, cs);
      if (b >= 0) {
        const w = tr.plays[tr.best].p;
        if (!S.friend[p] && S.friend[w] && tr.pts >= 5) S.signal[p] -= 0.7;
        tr.best = tr.plays.length;
        tr.bestTop = b;
        tr.ruffed = ctx.es[cs[0]] === TRUMP && tr.suit !== TRUMP;
      }
    }
    for (const t of cs) {
      h[t]--;
      S.played[t]++;
      if (S.shown[p][t]) S.shown[p][t]--;
      if (p === S.declarer && S.fromKitty[t]) S.fromKitty[t]--;
      // the first player to show a called card takes that friend spot. A declarer who does it wastes the spot
      for (const c of S.calls)
        if (c.t === t && c.by < 0) {
          c.by = p;
          c.at = S.trickNo;
          ev.notes.push({ k: S.friend[p] ? 'wasted' : 'friend', p, t });
          S.friend[p] = true;
        }
    }
    S.handN[p] -= cs.length;
    tr.plays.push({ p, cards: cs });
    tr.pts += points(cs);
    if (tr.plays.length === 6) {
      const w = tr.plays[tr.best].p;
      S.pts[w] += tr.pts;
      ev.winner = w;
      ev.trickPts = tr.pts;
      S.history.push(tr);
      S.trickNo++;
      if (S.handN[w] === 0) finish(S, w, tr);
      else {
        S.turn = w;
        S.trick = newTrick(w);
      }
    } else S.turn = (p + 1) % 6;
    return ev;
  }
  function finish(S, w, tr) {
    const att = totals(S).att,
      kp = points(S.kitty),
      size = tr.comps[0].cards.length,
      mult = S.rules.kittyMult === 'flat' ? 2 : 2 * size;
    const kb = S.friend[w] ? 0 : kp * mult;
    S.result = Object.assign(score(att + kb, S.rules), { trickPts: att, att: att + kb, kittyPts: kp, mult, kittyBonus: kb, lastWinner: w });
    S.phase = 'done';
    S.turn = -1;
  }
  function score(att, R) {
    if (att === 0) return { win: 'def', up: 3 };
    if (att < R.band && att < R.target) return { win: 'def', up: 2 };
    if (att < R.target) return { win: 'def', up: 1 };
    return { win: 'att', up: Math.floor((att - R.target) / R.band) };
  }
  function nextRound(S) {
    const won = i => (S.result.win === 'def') === S.friend[i],
      lv = S.levels.map((l, i) => (won(i) ? l + S.result.up : l));
    let d = S.declarer;
    if (!(S.rules.nextDealer === 'keep' && S.result.win === 'def'))
      for (let i = 1; i <= 6; i++) {
        const q = (S.declarer + i) % 6;
        if (won(q)) {
          d = q;
          break;
        }
      }
    return { levels: lv.map(l => Math.min(l, 14)), declarer: d, champions: lv.map((l, i) => (l > 14 ? i : -1)).filter(i => i >= 0) };
  }
  function clone(S) {
    const u = a => a.map(x => x.slice()),
      tr = S.trick;
    return Object.assign({}, S, {
      hands: u(S.hands),
      handN: S.handN.slice(),
      played: S.played.slice(),
      shown: u(S.shown),
      voids: u(S.voids),
      maxT: u(S.maxT),
      signal: S.signal.slice(),
      pts: S.pts.slice(),
      pen: S.pen.slice(),
      friend: S.friend.slice(),
      calls: S.calls.map(c => ({ ...c })),
      kitty: S.kitty.slice(),
      fromKitty: S.fromKitty && S.fromKitty.slice(),
      trick: tr && Object.assign({}, tr, { plays: tr.plays.slice() }),
      history: S.history.slice(),
      bids: S.bids.slice()
    });
  }
  return {
    NP,
    HAND,
    KITTY,
    SJ,
    BJ,
    TRUMP,
    SYM,
    SUITS,
    RN,
    PT,
    RULES,
    rankOf,
    suitOf,
    type,
    name,
    points,
    rng,
    shuffle,
    makeCtx,
    suitCount,
    toCounts,
    toList,
    shapes,
    decomp,
    uniform,
    matchTop,
    matchVec,
    vecCmp,
    checkFollow,
    shapeName,
    leadName,
    newRound,
    bidLevel,
    dealOne,
    bidOptions,
    bidScore,
    doBid,
    closeBids,
    bury,
    call,
    newTrick,
    beats,
    resolveThrow,
    lead,
    totals,
    play,
    score,
    nextRound,
    clone
  };
})();
if (typeof module !== 'undefined') module.exports = T;
