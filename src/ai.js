/* Computer players, and the evaluator behind the coach.
   Everything here uses only what player p could legitimately know. */
const AI = (() => {
  const { TRUMP, PT, SJ, BJ } = T;
  const NCK = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];
  const ch = (n, k) => (n >= k ? NCK[n][k] : 0);

  /* unseen counts from p's seat */
  function unseen(S, p) {
    const u = new Uint8Array(54),
      h = S.hands[p],
      own = p === S.declarer;
    let n = 0;
    for (let t = 0; t < 54; t++) u[t] = 4 - S.played[t] - h[t];
    if (own) for (const t of S.kitty) u[t]--;
    for (let t = 0; t < 54; t++) n += u[t];
    return { u, n };
  }

  /* who is probably on the declarer's side? */
  const HOLD = 0.55; // how often holding one copy of a called card ends with you claiming the spot
  function beliefs(S, p) {
    const open = S.calls.filter(c => c.by < 0),
      pd = Array(6).fill(0);
    let my = S.friend[p] ? 1 : 0,
      taken = 0;
    // anyone holding an open called card can join by showing it first
    if (p !== S.declarer)
      for (const c of open) {
        const m = S.hands[p][c.t];
        if (!m) continue;
        const q = 4 - S.played[c.t] - m > 0 ? HOLD : 0.9;
        taken += q;
        if (!S.friend[p]) my = 1 - (1 - my) * (1 - q);
      }
    const slots = Math.max(0, open.length - taken),
      unk = [],
      can = open.filter(c => S.played[c.t] + S.hands[p][c.t] < 4);
    for (let q = 0; q < 6; q++)
      if (q === p) pd[q] = my;
      else if (S.friend[q]) pd[q] = 1;
      else if (slots > 0 && can.some(c => !S.voids[q][S.ctx.es[c.t]])) unk.push(q);
    if (unk.length) {
      const w = unk.map(q => Math.exp(Math.max(-2, Math.min(2, S.signal[q] * 0.6)))),
        sum = w.reduce((a, b) => a + b, 0);
      unk.forEach((q, i) => (pd[q] = Math.min(0.93, (slots * w[i]) / sum)));
    }
    const side = my >= 0.5 ? 1 : 0;
    return { my, side, pd, ally: pd.map(x => (side ? 2 * x - 1 : 1 - 2 * x)), open };
  }

  const keepT = [2.5, 2.7, 2.9, 3.1, 3.4, 3.7, 4, 4.4, 4.9, 5.6, 6.6, 8.2, 9.2, 10.2, 12, 14.5];
  const keep = (ctx, t) => {
    const o = ctx.ord[t];
    if (ctx.es[t] === TRUMP) return keepT[ctx.trump < 0 && o > 11 ? o + 1 : o];
    return o >= 11 ? 7 : o === 10 ? 3.5 : o === 9 ? 2 : 0.4 + o * 0.13;
  };
  function keepSum(ctx, h, cs) {
    // cost of parting with cs, including broken sets
    let c = 0,
      prev = -1,
      n = 0;
    const end = () => {
      if (n) {
        const have = h[prev];
        if (have > n) c += (have - 1) * 1.6 * (n >= 1 ? 1 : 0) * (n / have + 0.35);
      }
    };
    for (const t of cs) {
      c += keep(ctx, t);
      if (t === prev) n++;
      else {
        end();
        prev = t;
        n = 1;
      }
    }
    end();
    return c;
  }

  /* cheapest legal reply under a per-card cost */
  function build(S, p, cost, tupleBreak = 1.6) {
    const ctx = S.ctx,
      tr = S.trick,
      h = S.hands[p],
      s = tr.suit,
      n = tr.n,
      have = T.suitCount(ctx, h, s),
      out = [];
    if (have <= n) {
      for (const t of ctx.by[s]) for (let i = 0; i < h[t]; i++) out.push(t);
      if (out.length < n) {
        const pool = [];
        for (let t = 0; t < 54; t++)
          if (h[t] && ctx.es[t] !== s) {
            const c = cost(t) + (h[t] - 1) * tupleBreak * 0.6;
            for (let i = 0; i < h[t]; i++) pool.push([c - i * tupleBreak * 0.3, t]);
          }
        pool.sort((a, b) => a[0] - b[0]);
        for (let i = 0; out.length < n; i++) out.push(pool[i][1]);
      }
      return out.sort((a, b) => a - b);
    }
    const c = Uint8Array.from(h);
    const pickK = (k, max) => {
      let g = 0;
      while (g < max) {
        let b = -1,
          bc = 1e9;
        for (const t of ctx.by[s])
          if (c[t] >= k) {
            const x = k * cost(t) + (c[t] - k) * tupleBreak * 2;
            if (x < bc) {
              bc = x;
              b = t;
            }
          }
        if (b < 0) break;
        for (let i = 0; i < k; i++) out.push(b);
        c[b] -= k;
        g++;
      }
      return g;
    };
    for (const q of tr.comps) {
      if (q.k === 1) continue;
      const run = len => {
        const l = T.shapes(ctx, c, s, q.k, len);
        let b = null,
          bc = 1e9;
        for (const x of l) {
          let y = 0;
          for (const t of x.cards) y += cost(t);
          if (y < bc) {
            bc = y;
            b = x;
          }
        }
        if (b)
          for (const t of b.cards) {
            c[t]--;
            out.push(t);
          }
        return !!b;
      };
      let got = 0;
      if (q.len > 1) {
        if (run(q.len)) continue;
        if (ctx.sub) for (let len = q.len - 1; len > 1; len--) while (q.len - got >= len && run(len)) got += len;
      }
      if (q.k === 2) pickK(2, q.len - got);
      else if (q.k === 3) {
        const a = got + pickK(3, q.len - got);
        pickK(2, q.len - a);
      } else {
        const a = got + pickK(4, q.len - got),
          b = pickK(3, q.len - a);
        pickK(2, 2 * (q.len - a - b));
      }
    }
    if (out.length < n) {
      const pool = [];
      for (const t of ctx.by[s]) for (let i = 0; i < c[t]; i++) pool.push([cost(t) + (c[t] - 1 - i) * tupleBreak, t]);
      pool.sort((a, b) => a[0] - b[0]);
      for (let i = 0; out.length < n; i++) out.push(pool[i][1]);
    }
    return out.sort((a, b) => a - b);
  }

  const key = cs => cs.join(',');
  function genFollow(S, p) {
    const ctx = S.ctx,
      tr = S.trick,
      h = S.hands[p],
      s = tr.suit,
      n = tr.n,
      have = T.suitCount(ctx, h, s),
      seen = new Set(),
      out = [];
    const add = (cs, tag) => {
      const k = key(cs);
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ cards: cs, tag });
      }
    };
    const cnt = have < n ? [0, 1, 2, 3, 4].map(x => T.suitCount(ctx, h, x)) : null;
    add(
      build(S, p, t => keep(ctx, t) + PT[t] * 3),
      'duck'
    );
    if (have === n) return out;
    if (points(h) > 0)
      add(
        build(S, p, t => keep(ctx, t) * 0.35 - PT[t] * 3),
        'feed'
      );
    if (cnt)
      add(
        build(S, p, t => keep(ctx, t) + PT[t] * 2 + (ctx.es[t] === TRUMP ? 6 : cnt[ctx.es[t]] * 0.5)),
        'void'
      );
    // showing a called card claims the friend spot, even as a discard
    if (p !== S.declarer && !S.friend[p])
      for (const c of S.calls)
        if (c.by < 0 && h[c.t]) {
          const cs = build(S, p, t => (t === c.t ? -500 : keep(ctx, t) + PT[t] * 3), 0);
          if (cs.includes(c.t)) add(cs, 'join');
        }
    if (tr.comps.length === 1 && tr.comps[0].len === 1 && have > n)
      for (const c of S.calls) if (c.by < 0 && ctx.es[c.t] === s && h[c.t] >= n) add(Array(n).fill(c.t), 'call');
    if (have > n || (have === 0 && s !== TRUMP)) {
      const ws = have ? s : TRUMP;
      if (tr.comps.length === 1) {
        const q = tr.comps[0];
        let l = [];
        if (have) {
          if (!tr.ruffed) l = T.shapes(ctx, h, s, q.k, q.len, tr.bestTop);
        } else l = T.shapes(ctx, h, TRUMP, q.k, q.len, tr.ruffed ? tr.bestTop : -1);
        if (l.length) {
          add(
            l[0].cards.slice().sort((a, b) => a - b),
            'win'
          );
          let low = l[0],
            lc = 1e9;
          for (const x of l) {
            const c = keepSum(ctx, h, x.cards);
            if (c < lc) {
              lc = c;
              low = x;
            }
          }
          add(
            low.cards.slice().sort((a, b) => a - b),
            'win'
          );
          if (l.length > 2)
            add(
              l[l.length >> 1].cards.slice().sort((a, b) => a - b),
              'win'
            );
          add(
            l[l.length - 1].cards.slice().sort((a, b) => a - b),
            'winhigh'
          );
          let bp = null,
            bv = 0;
          for (const x of l) {
            const v = T.points(x.cards);
            if (v > bv) {
              bv = v;
              bp = x;
            }
          }
          if (bp)
            add(
              bp.cards.slice().sort((a, b) => a - b),
              'winpts'
            );
        }
      } else if (!have && T.suitCount(ctx, h, TRUMP) >= n) {
        // ruff a throw
        const r = ruffThrow(S, h);
        if (r) add(r, 'win');
      }
    }
    return out;
    function points(h) {
      let s = 0;
      for (let t = 0; t < 54; t++) if (h[t]) s += PT[t];
      return s;
    }
  }
  function ruffThrow(S, h) {
    const ctx = S.ctx,
      tr = S.trick,
      c = Uint8Array.from(h),
      out = [];
    for (let i = 0; i < tr.comps.length; i++) {
      const q = tr.comps[i],
        l = T.shapes(ctx, c, TRUMP, q.k, q.len, i === 0 && tr.ruffed ? tr.bestTop : -1);
      if (!l.length) return null;
      for (const t of l[0].cards) {
        c[t]--;
        out.push(t);
      }
    }
    out.sort((a, b) => a - b);
    return T.beats(S, out) >= 0 ? out : null;
  }

  /* Rough chance that one later player beats the current best */
  function threat(S, p, U, suit, comps, top, ruffed, f) {
    const ctx = S.ctx,
      q = comps[0],
      u = U.u;
    let lam = 0,
      lamT = 0,
      us = 0;
    const shape = (s, min) => {
      let l = 0;
      if (q.len === 1) {
        for (const t of ctx.by[s]) if (ctx.ord[t] > min) l += ch(u[t], q.k) * Math.pow(f, q.k);
      } else
        for (let hi = Math.max(q.len - 1, min + 1); hi < 16; hi++) {
          let pr = 1;
          for (let o = hi - q.len + 1; o <= hi && pr; o++) {
            let x = 0;
            for (const t of ctx.slots[s][o]) x += ch(u[t], q.k) * Math.pow(f, q.k);
            pr *= Math.min(1, x);
          }
          l += pr;
        }
      return l;
    };
    if (!ruffed && comps.length === 1) lam = shape(suit, top);
    if (suit !== TRUMP) {
      lamT = shape(TRUMP, ruffed ? top : -1);
      if (comps.length > 1) lamT *= 0.4;
      for (const t of ctx.by[suit]) us += u[t];
    }
    const pv = suit === TRUMP ? 0 : Math.pow(1 - f, us),
      pin = 1 - Math.exp(-lam),
      pr = 1 - Math.exp(-lamT);
    return r => {
      const v = S.voids[r][suit] ? 1 : pv,
        a = v === 1 || S.maxT[r][suit] < q.k ? 0 : pin,
        b = suit === TRUMP || S.voids[r][TRUMP] || S.maxT[r][TRUMP] < q.k ? 0 : pr;
      return Math.min(1, (1 - v) * a + v * b);
    };
  }

  function scoreFollow(S, p, cand, B, U) {
    const ctx = S.ctx,
      tr = S.trick,
      h = S.hands[p],
      cs = cand.cards,
      i = tr.plays.length,
      top = i ? T.beats(S, cs) : -1;
    const wins = top >= 0,
      w = wins ? p : tr.plays[tr.best].p,
      a = wins ? 1 : B.ally[w],
      pc = T.points(cs),
      f = Math.min(1, S.handN[(p + 1) % 6] / U.n),
      left = 5 - i;
    let pe = 0;
    if (left) {
      const th = threat(S, p, U, tr.suit, tr.comps, wins ? top : tr.bestTop, wins ? ctx.es[cs[0]] === TRUMP && tr.suit !== TRUMP : tr.ruffed, f);
      let no = 1;
      for (let j = 1; j <= left; j++) {
        const r = (p + j) % 6;
        no *= 1 - th(r) * (1 - B.pd2[r]) * 0.92;
      }
      pe = 1 - no;
    }
    const total = tr.pts + pc + left * tr.n * 1.4;
    let v = (1 - pe) * a * total - pe * total * (a > 0 ? 1 : 0.8) - keepSum(ctx, h, cs) * (S.trickNo > 24 ? 0.8 : 1);
    if (wins) v += 3 * (1 - pe);
    if (B.my >= 0.5 && !S.friend[p]) for (const c of B.open) if (cs.includes(c.t)) v += JOIN;
    v -= burns(S, p, cs);
    cand.info = { wins, pe, w, a, pc, total };
    return v;
  }

  /* a declarer who shows a called card first uses up that friend spot */
  const JOIN = 16,
    BURN = 100,
    burns = (S, p, cs) => (p !== S.declarer ? 0 : S.calls.reduce((a, c) => a + (c.by < 0 && cs.includes(c.t) ? BURN : 0), 0));
  function genLead(S, p, U) {
    const ctx = S.ctx,
      h = S.hands[p],
      out = [],
      seen = new Set();
    const add = (cs, tag) => {
      cs = cs.slice().sort((a, b) => a - b);
      const k = key(cs);
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ cards: cs, tag });
      }
    };
    for (let s = 0; s < 5; s++) {
      const l = [];
      for (const t of ctx.by[s]) for (let i = 0; i < h[t]; i++) l.push(t);
      if (!l.length) continue;
      const comps = T.decomp(ctx, l),
        boss = [];
      for (const q of comps) {
        if (q.k > 1 || q.len > 1) add(q.cards, 'shape');
        if (!canBeat(ctx, U.u, s, q)) boss.push(...q.cards);
      }
      if (boss.length) {
        const bc = T.decomp(ctx, boss);
        if (bc.length > 1) add(boss, 'throw');
      }
      add([l[l.length - 1]], 'high');
      add([l[0]], 'low');
      const np = l.find(t => !PT[t] && h[t] === 1);
      if (np !== undefined) add([np], 'low');
      const pr = ctx.by[s].filter(t => h[t] === 2);
      if (pr.length) {
        add([pr[0], pr[0]], 'shape');
      }
      for (const c of S.calls)
        if (c.by < 0 && ctx.es[c.t] === s && h[c.t]) {
          add(Array(Math.min(h[c.t], 4)).fill(c.t), 'call');
          add([c.t], 'call');
        }
    }
    return out;
  }
  const canBeat = (ctx, u, s, q) => T.shapes(ctx, u, s, q.k, q.len, q.top).length > 0;

  function scoreLead(S, p, cand, B, U) {
    const ctx = S.ctx,
      h = S.hands[p],
      cs = cand.cards,
      s = ctx.es[cs[0]],
      comps = T.decomp(ctx, cs),
      n = cs.length,
      pc = T.points(cs),
      f = Math.min(1, S.handN[(p + 1) % 6] / U.n);
    const th = threat(S, p, U, s, comps, comps[0].top, false, f);
    let no = 1,
      nE = 1,
      eAll = 0,
      eAlly = 0;
    for (let j = 1; j < 6; j++) {
      const r = (p + j) % 6,
        x = th(r) * 0.95;
      no *= 1 - x;
      nE *= 1 - x * (1 - B.pd2[r]);
      eAll += x;
      eAlly += x * B.pd2[r];
    }
    const total = pc + n * 7.5,
      pMine = no,
      al = eAll ? eAlly / eAll : 0;
    let v = pMine * (total + 3) + (1 - pMine) * total * (2 * al - 1) * 0.75 - keepSum(ctx, h, cs) * (p === S.declarer ? 0.35 : 0.7); // measured: a declarer gains by leading strong cards sooner
    if (B.my >= 0.5 && !S.friend[p]) for (const c of B.open) if (cs.includes(c.t)) v += 7;
    if (s === TRUMP) {
      const mine = T.suitCount(ctx, h, TRUMP),
        avg = U.uT * f;
      if (B.side && mine > avg * 1.2) v += n > 1 ? 5 : 1;
      else v -= 4;
    } else if (T.suitCount(ctx, h, s) === n && T.suitCount(ctx, h, TRUMP) > 3) v += 2.5;
    v -= burns(S, p, cs);
    cand.info = { pMine, pe: 1 - nE, pc, comps, suit: s, total };
    return v;
  }

  function prep(S, p) {
    const B = beliefs(S, p),
      U = unseen(S, p);
    B.pd2 = B.ally.map(a => (a + 1) / 2); // probability each player is on my side
    let uT = 0;
    for (const t of S.ctx.by[TRUMP]) uT += U.u[t];
    U.uT = uT;
    return { B, U };
  }
  /* All sensible options, best first, by rule of thumb */
  function options(S, p) {
    const { B, U } = prep(S, p),
      lead = !S.trick.plays.length,
      l = lead ? genLead(S, p, U) : genFollow(S, p);
    for (const c of l) c.v = lead ? scoreLead(S, p, c, B, U) : scoreFollow(S, p, c, B, U);
    return l.sort((a, b) => b.v - a.v);
  }
  /* the coach's shortlist: also every plain single, pair, triple or four a person might try */
  function wide(S, p, max) {
    const { B, U } = prep(S, p),
      tr = S.trick,
      lead = !tr.plays.length,
      l = lead ? genLead(S, p, U) : genFollow(S, p),
      h = S.hands[p],
      seen = new Set(l.map(c => key(c.cards)));
    const add = cs => {
      const k = key(cs);
      if (!seen.has(k)) {
        seen.add(k);
        l.push({ cards: cs, tag: 'try' });
      }
    };
    for (let t = 0; t < 54; t++)
      if (h[t]) {
        if (lead) {
          add([t]);
          if (h[t] > 1) add([t, t]);
          if (h[t] > 2) add(Array(h[t]).fill(t));
        } else if (h[t] >= tr.n) {
          const cs = Array(tr.n).fill(t);
          if (T.checkFollow(S.ctx, h, tr, cs).ok) add(cs);
        }
      }
    for (const c of l) c.v = lead ? scoreLead(S, p, c, B, U) : scoreFollow(S, p, c, B, U);
    l.sort((a, b) => b.v - a.v);
    const top = l.slice(0, max);
    // joining the declarer changes everything, so the best way to do it is always compared
    if (p !== S.declarer && !S.friend[p]) {
      const joins = c => S.calls.some(k => k.by < 0 && c.cards.includes(k.t));
      if (!top.some(joins)) {
        const j = l.find(joins);
        if (j) top.push(j);
      }
    }
    return top;
  }
  function choose(S, p, rnd, noise = 0) {
    const l = options(S, p);
    if (l.length === 1 || !noise) return l[0].cards;
    let b = l[0],
      bv = -1e9;
    for (const c of l) {
      const v = c.v + (rnd() + rnd() - 1) * noise;
      if (v > bv) {
        bv = v;
        b = c;
      }
    }
    return b.cards;
  }

  /* ---- bidding ---- */
  function bidRead(S, p, trump) {
    const h = S.hands[p],
      ctx = T.makeCtx(T.bidLevel(S), trump),
      n = T.suitCount(ctx, h, TRUMP),
      N = S.handN[p] || 1,
      avg = (N * ctx.by[TRUMP].length) / 54;
    let hi = 0,
      sets = 0;
    for (const t of ctx.by[TRUMP]) {
      if (ctx.ord[t] >= 12) hi += h[t];
      if (h[t] > 1) sets += h[t] - 1;
    }
    return { n, avg, N, hi, sets, score: n / avg + hi * 0.025 + sets * 0.012 - 0.04 };
  }
  const NTX = 0.8,
    BID0 = 1.25;
  function chooseBid(S, p) {
    if (S.handN[p] < 9) return null;
    const o = T.bidOptions(S, p);
    let best = null,
      bs = 0;
    // with only 24 trumps in no trump, a few jokers look like a long holding. Ask for clearly more before giving up a trump suit
    for (const b of o) {
      const r = bidRead(S, p, b.trump);
      const x = r.score - (b.n - 1) * 0.03 - (b.trump < 0 ? NTX : 0);
      if (!best || x > bs) {
        best = b;
        bs = x;
      }
    }
    if (!best) return null;
    const fixed = S.fixedDeclarer;
    let need = BID0 - S.handN[p] * 0.004 + (S.bid ? 0.06 : 0);
    if (fixed >= 0 && fixed !== p) need += 0.12;
    if (S.phase === 'finalbid' && !S.bid) need = fixed >= 0 && fixed !== p ? 1.1 : 0.85;
    return bs >= need ? best : null;
  }

  /* ---- burying six ---- */
  const TOPN = 4;
  function buryOptions(S, p, max = TOPN) {
    const ctx = S.ctx,
      h = S.hands[p],
      out = [],
      seen = new Set();
    const cost = t => {
      const o = ctx.ord[t],
        n = h[t];
      return (ctx.es[t] === TRUMP ? 25 + o * 2 : o >= 11 ? 16 : o === 10 ? 5 : o * 0.22) + PT[t] * 0.75 + (n - 1) * 2.4;
    };
    const cnt = [0, 1, 2, 3].map(s => T.suitCount(ctx, h, s));
    for (let m = 0; m < 16; m++) {
      let k = 0,
        bad = false;
      for (let s = 0; s < 4; s++)
        if ((m >> s) & 1) {
          if (!cnt[s]) bad = true;
          k += cnt[s];
        }
      if (bad || k > 6) continue;
      const cs = [];
      let c = 0;
      const voids = [];
      for (let s = 0; s < 4; s++)
        if ((m >> s) & 1) {
          voids.push(s);
          for (const t of ctx.by[s])
            for (let i = 0; i < h[t]; i++) {
              cs.push(t);
              c += cost(t);
            }
          c -= 13;
        }
      const pool = [];
      for (let t = 0; t < 54; t++)
        if (h[t] && (ctx.es[t] === TRUMP || !((m >> ctx.es[t]) & 1)))
          for (let i = 0; i < h[t]; i++) pool.push([cost(t) + (ctx.es[t] === TRUMP ? 0 : cnt[ctx.es[t]] * 0.35), t]);
      pool.sort((a, b) => a[0] - b[0]);
      for (let i = 0; cs.length < 6; i++) {
        cs.push(pool[i][1]);
        c += pool[i][0];
      }
      cs.sort((a, b) => a - b);
      const id = key(cs);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ cards: cs, v: -c, voids, pts: T.points(cs) });
    }
    // more ways to trim, one leaning on each suit, so there is always something to compare
    for (let s = 0; s < 4; s++)
      if (cnt[s]) {
        const pool = [];
        for (let t = 0; t < 54; t++)
          if (h[t] && ctx.es[t] !== TRUMP) for (let i = 0; i < h[t]; i++) pool.push([cost(t) - (ctx.es[t] === s ? 4 : 0), t, cost(t)]);
        if (pool.length < 6) continue;
        pool.sort((a, b) => a[0] - b[0]);
        const six = pool.slice(0, 6),
          cs = six.map(x => x[1]).sort((a, b) => a - b),
          id = key(cs);
        if (!seen.has(id)) {
          seen.add(id);
          out.push({ cards: cs, v: -six.reduce((a, x) => a + x[2], 0) - 4, voids: [], pts: T.points(cs) });
        }
      }
    return out.sort((a, b) => b.v - a.v).slice(0, max);
  }

  /* ---- calling friends ---- */
  /* weights measured with test/calls.js: about 6,500 calls over 180 deals. Holding a copy risks becoming your own friend, most of all with few other cards in the suit to play instead */
  const callValue = (i, m, len) => [0, -15, -6][i] - [0, 12, 45, 90, 150][m] - (m && len - m < 2 ? 14 : 0) - Math.max(0, len - 8) * 2 + (len ? 0 : 7);
  function callList(S) {
    const ctx = S.ctx,
      h = S.hands[S.declarer],
      l = [],
      used = T.toCounts(S.kitty);
    for (let s = 0; s < 4; s++) {
      if (s === ctx.trump) continue;
      const len = T.suitCount(ctx, h, s),
        hi = ctx.by[s].slice().reverse();
      for (let i = 0; i < 3; i++) {
        const t = hi[i],
          m = h[t];
        if (m + used[t] >= 4) continue;
        const lows = ctx.by[s].reduce((a, x) => a + (ctx.ord[x] < ctx.ord[t] ? h[x] : 0), 0);
        const out = 4 - m - used[t],
          v = callValue(i, m, len);
        l.push({ t, v, m, out, lows, len, i, s });
      }
    }
    return l.sort((a, b) => b.v - a.v);
  }
  function callOptions(S, max = 6) {
    const l = callList(S).slice(0, 6),
      out = [];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) out.push({ calls: [l[i], l[j]], v: l[i].v + l[j].v });
    return out.sort((a, b) => b.v - a.v).slice(0, max);
  }

  /* ---- imagining the hidden hands ---- */
  const KPT = 0.12; // how much likelier a pointless side card is to be buried than one worth points
  function sample(S, p, rnd) {
    const W = T.clone(S),
      { u } = unseen(S, p),
      ctx = S.ctx,
      own = p === S.declarer && S.phase !== 'bury',
      cap = S.handN.slice();
    cap[p] = 0;
    const keepK = own || p === S.declarer;
    for (let q = 0; q < 6; q++) if (q !== p) W.hands[q] = new Uint8Array(54);
    const give = (q, t) => {
      W.hands[q][t]++;
      cap[q]--;
      u[t]--;
    };
    if (!keepK) {
      // everyone saw the kitty, so those cards are still with the declarer or buried. The other buried cards are most likely cheap side cards
      const like = t => (ctx.es[t] === TRUMP ? 0.03 : ctx.ord[t] >= 11 ? 0.12 : PT[t] ? KPT : 1),
        pool = [],
        fk = S.fromKitty;
      W.kitty = [];
      // a kitty card in a suit the declarer has run out of can only have been buried
      if (fk)
        for (let t = 0; t < 54; t++)
          if (S.voids[S.declarer][ctx.es[t]])
            for (let i = 0; i < fk[t] && u[t] && W.kitty.length < 6; i++) {
              W.kitty.push(t);
              u[t]--;
            }
      if (fk)
        for (let t = 0; t < 54; t++)
          if (!S.voids[S.declarer][ctx.es[t]])
            for (let i = 0; i < fk[t] && u[t]; i++)
              if ((W.kitty.length < 6 && rnd() < like(t) * 0.6) || !cap[S.declarer]) {
                if (W.kitty.length < 6) {
                  W.kitty.push(t);
                  u[t]--;
                }
              } else give(S.declarer, t);
      for (let t = 0; t < 54; t++) {
        const w = like(t);
        for (let i = 0; i < u[t]; i++) pool.push([Math.pow(rnd(), 1 / w), t]);
      }
      pool.sort((a, b) => b[0] - a[0]);
      for (const x of pool.slice(0, 6 - W.kitty.length)) {
        W.kitty.push(x[1]);
        u[x[1]]--;
      }
    }
    for (let q = 0; q < 6; q++) if (q !== p) for (let t = 0; t < 54; t++) for (let i = 0; i < S.shown[q][t] && u[t] && cap[q]; i++) give(q, t);
    // declarers usually call cards they do not hold
    const lacks = p !== S.declarer && rnd() < 0.85 ? S.calls.filter(c => c.by < 0).map(c => c.t) : [];
    const cards = [];
    for (let t = 0; t < 54; t++) for (let i = 0; i < u[t]; i++) cards.push(t);
    T.shuffle(cards, rnd);
    const open = [0, 1, 2, 3, 4].map(s => {
      let k = 0;
      for (let q = 0; q < 6; q++) if (q !== p && !S.voids[q][s]) k++;
      return k;
    });
    cards.sort((a, b) => open[ctx.es[a]] - open[ctx.es[b]]);
    for (const t of cards) {
      const s = ctx.es[t];
      let no = lacks.includes(t) ? S.declarer : -1,
        tot = 0,
        sets = true;
      for (let q = 0; q < 6; q++) if (cap[q] > 0 && !S.voids[q][s] && q !== no && W.hands[q][t] < S.maxT[q][s]) tot += cap[q];
      // nobody can take it without holding a set they have shown they lack: let that go rather than break the deal
      if (!tot) {
        sets = false;
        for (let q = 0; q < 6; q++) if (cap[q] > 0 && !S.voids[q][s] && q !== no) tot += cap[q];
      }
      if (!tot && no >= 0) {
        no = -1;
        if (cap[S.declarer] > 0 && !S.voids[S.declarer][s]) tot = cap[S.declarer];
      }
      let pick = -1;
      if (tot) {
        let r = rnd() * tot;
        for (let q = 0; q < 6; q++)
          if (cap[q] > 0 && !S.voids[q][s] && q !== no && (!sets || W.hands[q][t] < S.maxT[q][s])) {
            r -= cap[q];
            if (r < 0) {
              pick = q;
              break;
            }
          }
      }
      if (pick < 0) {
        // only a player known to be void has room: swap with someone who can take it
        let z = -1;
        for (let q = 0; q < 6; q++) if (cap[q] > 0) z = q;
        if (z < 0) break;
        pick = z;
        for (let q = 0; q < 6 && pick === z; q++)
          if (q !== p && q !== z && !S.voids[q][s])
            for (let x = 0; x < 54; x++)
              if (W.hands[q][x] && !S.voids[z][ctx.es[x]] && ctx.es[x] !== s) {
                W.hands[q][x]--;
                W.hands[z][x]++;
                cap[z]--;
                cap[q]++;
                pick = q;
                break;
              }
      }
      W.hands[pick][t]++;
      cap[pick]--;
    }
    return W;
  }
  /* a full deal that fits what p can see before the bidding ends */
  function sampleDeal(S, p, rnd) {
    const W = T.clone(S),
      left = new Uint8Array(54).fill(4),
      pool = [],
      need = Array(6).fill(35);
    need[p] = 35 - S.handN[p];
    for (let t = 0; t < 54; t++) left[t] -= S.hands[p][t];
    for (let q = 0; q < 6; q++)
      if (q !== p) {
        W.hands[q] = new Uint8Array(54);
        for (let t = 0; t < 54; t++)
          for (let i = 0; i < S.shown[q][t]; i++) {
            W.hands[q][t]++;
            left[t]--;
            need[q]--;
          }
      }
    for (let t = 0; t < 54; t++) for (let i = 0; i < left[t]; i++) pool.push(t);
    T.shuffle(pool, rnd);
    for (let q = 0; q < 6; q++) {
      for (let i = 0; i < need[q]; i++) W.hands[q][pool.pop()]++;
      W.handN[q] = 35;
    }
    W.kitty = pool;
    W.phase = 'finalbid';
    return W;
  }
  /* passing, and the smallest bid in each suit */
  function bidCands(S, p) {
    const seen = new Set(),
      o = [{ bid: null, cards: [], v: 0 }];
    for (const b of T.bidOptions(S, p)) {
      const k = b.trump < 0 ? 'nt' : b.t;
      if (!seen.has(k)) {
        seen.add(k);
        o.push({ bid: b, cards: Array(b.n).fill(b.t), v: 0 });
      }
    }
    return o;
  }
  function finishBids(W, p) {
    for (let ch = true; ch;) {
      ch = false;
      for (let i = 0; i < 6; i++)
        if (i !== p) {
          const b = chooseBid(W, i);
          if (b) {
            T.doBid(W, b);
            ch = true;
          }
        }
    }
    T.closeBids(W);
    T.bury(W, buryOptions(W, W.declarer, 1)[0].cards);
    T.call(W, callOptions(W, 1)[0].calls);
  }
  function rollout(W, rnd, noise) {
    while (W.phase === 'play') T.play(W, choose(W, W.turn, rnd, noise));
    return W.result;
  }
  /* result as seen by p. Crossing the target or a level band matters more than raw points.
     Zero is a round on the edge, so a win is worth the same to either side. That matters when a play decides which side you are on. */
  function utility(W, p) {
    const R = W.result,
      def = W.friend[p],
      lv = R.win === 'def' ? -R.up : R.up + 1,
      x = (R.att - W.rules.target) * 0.55 + lv * 30 + (R.win === 'att' ? 60 : -60);
    return def ? -x : x;
  }
  const levelsFor = (W, p) => ((W.result.win === 'def') === W.friend[p] ? 1 : -1) * W.result.up;

  /* Play each option out over many imagined deals. All options face the same deals. */
  const newStats = cands => cands.map(() => ({ n: 0, u: 0, win: 0, att: 0, lv: 0, us: [], one: 0, all: 0, two: 0, out: false }));
  /* paired difference between two options over the deals both have faced. parts: one block of statistics per worker */
  function paired(parts, a, b) {
    let n = 0,
      m = 0,
      q = 0;
    for (const st of parts) {
      const x = st[a].us,
        y = st[b].us,
        k = Math.min(x.length, y.length);
      for (let j = 0; j < k; j++) {
        const d = x[j] - y[j];
        n++;
        const e = d - m;
        m += e / n;
        q += e * (d - m);
      }
    }
    return { n, m, se: n > 1 ? Math.sqrt(q / (n - 1) / n) : 99 };
  }
  /* turn raw statistics into a ranked list */
  function readStats(cands, parts) {
    const sum = (i, k) => parts.reduce((a, st) => a + st[i][k], 0);
    const r = cands.map((c, i) => {
      const n = Math.max(1, sum(i, 'n'));
      return {
        cards: c.cards,
        calls: c.calls,
        bid: c.bid,
        tag: c.tag,
        v: c.v,
        i,
        n,
        out: parts.every(st => st[i].out),
        u: sum(i, 'u') / n,
        win: sum(i, 'win') / n,
        att: sum(i, 'att') / n,
        lv: sum(i, 'lv') / n,
        one: sum(i, 'one') / n,
        found: sum(i, 'all') / n,
        two: sum(i, 'two') / n
      };
    });
    // blend in the rule of thumb while the sample is small
    const s0 = x => x.u + ((x.v - cands[0].v) * 12) / (x.n + 8),
      most = Math.max(...r.map(x => x.n)),
      b = r.filter(x => x.n > most * 0.7).reduce((a, x) => (s0(x) > s0(a) ? x : a));
    for (const x of r) {
      const d = x === b ? { m: 0, se: 0 } : paired(parts, b.i, x.i);
      x.loss = x === b ? 0 : Math.max(0, d.m + ((b.v - x.v) * 12) / (x.n + 8));
      x.se = d.se;
      x.s = s0(b) - x.loss;
    }
    return r.sort((a, c) => a.loss - c.loss || (a === b ? -1 : c === b ? 1 : 0));
  }
  function makeEval(S, p, cands, seed) {
    const rnd = T.rng(seed || 1),
      st = newStats(cands);
    let steps = 0;
    const step = () => {
      const bidding = S.phase === 'deal' || S.phase === 'finalbid',
        base = bidding ? sampleDeal(S, p, rnd) : sample(S, p, rnd),
        rs = (rnd() * 1e9) | 0;
      steps++;
      cands.forEach((c, i) => {
        if (st[i].out) return;
        const W = T.clone(base),
          r = T.rng(rs);
        if (bidding) {
          if (c.bid) T.doBid(W, c.bid);
          finishBids(W, p);
        } else if (S.phase === 'bury') {
          T.bury(W, c.cards);
          T.call(W, callOptions(W, 1)[0].calls);
        } else if (S.phase === 'call') T.call(W, c.calls);
        else if (!W.trick.plays.length && c.cards.length > 1) T.lead(W, c.cards);
        else T.play(W, c.cards);
        rollout(W, r, 2.5);
        const u = utility(W, p),
          z = st[i];
        z.n++;
        z.u += u;
        z.us.push(u);
        z.att += W.result.att;
        z.lv += levelsFor(W, p);
        if ((W.result.win === 'def') === W.friend[p]) z.win++;
        if (S.phase === 'call') {
          const at = W.calls.map(k => (k.by < 0 ? W.trickNo : k.at + 1));
          z.one += Math.min(...at);
          z.all += Math.max(...at);
          if (W.friend.filter(x => x).length === 3) z.two++;
        }
      });
      // stop spending time on options that are clearly worse
      if (steps % 12 === 0 && steps >= 24) {
        const live = st.map((x, i) => i).filter(i => !st[i].out),
          b = live.reduce((a, i) => (st[i].u / st[i].n > st[a].u / st[a].n ? i : a));
        for (const i of live)
          if (i !== b) {
            const d = paired([st], b, i);
            if (d.m - 2.5 * d.se > (steps < 60 ? 28 : 13)) st[i].out = true;
          }
      }
    };
    return { step, stats: () => st, read: () => readStats(cands, [st]), left: () => st.filter(x => !x.out).length };
  }
  /* used by the strongest computer players. They stop early when one play stands clear, or when time runs out */
  function think(S, p, worlds, seed, maxc = 6, ms = 1e9) {
    const l = wide(S, p, maxc);
    if (l.length === 1 || l[0].v - l[1].v > 25) return l[0].cards;
    const e = makeEval(S, p, l, seed),
      t0 = Date.now();
    for (let i = 0; i < worlds && Date.now() - t0 < ms && e.left() > 1; i++) e.step();
    return e.read()[0].cards;
  }
  return {
    unseen,
    beliefs,
    prep,
    options,
    wide,
    choose,
    think,
    chooseBid,
    bidRead,
    buryOptions,
    callOptions,
    callList,
    callTop: (S, s) => S.ctx.by[s][S.ctx.by[s].length - 1],
    sample,
    sampleDeal,
    bidCands,
    rollout,
    utility,
    makeEval,
    readStats,
    canBeat,
    threat,
    keepSum
  };
})();
if (typeof module !== 'undefined') module.exports = AI;
