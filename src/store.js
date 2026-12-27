/* Saving. Nothing here touches the page, so test/store.js can run it in Node.
   Every change to progress re-reads what is stored first, so two open tabs add to each other's work. */
const Store = (() => {
  const enc = o => JSON.stringify(o, (k, v) => (v instanceof Uint8Array ? { _u: [...v] } : v instanceof Int8Array ? { _i: [...v] } : v));
  const dec = s => JSON.parse(s, (k, v) => (v && Array.isArray(v._u) ? Uint8Array.from(v._u) : v && Array.isArray(v._i) ? Int8Array.from(v._i) : v));
  let box = null,
    warn = () => {},
    warned = false;
  try {
    box = globalThis.localStorage || null;
  } catch {
    /* storage is blocked */
  }

  const read = k => {
    try {
      return box ? box.getItem('tc.' + k) : null;
    } catch {
      return null;
    }
  };
  function load(k, d) {
    try {
      const s = read(k);
      return s ? dec(s) : d;
    } catch {
      return d;
    }
  }
  function save(k, v) {
    try {
      if (!box) throw Error('no storage');
      box.setItem('tc.' + k, enc(v));
      return true;
    } catch {
      if (!warned) {
        warned = true;
        warn();
      }
      return false;
    }
  }
  function drop(k) {
    try {
      if (box) box.removeItem('tc.' + k);
    } catch {
      /* storage is blocked */
    }
  }

  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const num = x => typeof x === 'number' && isFinite(x);
  const pairs = x => Object.fromEntries(Object.entries(obj(x)).filter(([, v]) => Array.isArray(v) && num(v[0]) && num(v[1])));
  /* whatever was stored, return something every page can draw */
  function cleanProgress(p) {
    p = obj(p);
    const g = x => (x && ['best', 'good', 'weak', 'bad'].every(k => num(x[k])) ? x : null);
    const rounds = (Array.isArray(p.rounds) ? p.rounds : [])
      .filter(r => r && typeof r === 'object' && num(r.att))
      .map((r, i) => ({
        ...r,
        id: r.id || 'old' + i,
        role: String(r.role || ''),
        g: g(r.g),
        own: Array.isArray(r.own) && num(r.own[0]) && num(r.own[1]) ? r.own : null
      }));
    return {
      lessons: obj(p.lessons),
      rounds,
      tips: pairs(p.tips),
      drills: pairs(p.drills),
      mem: pairs(p.mem),
      skills: Object.fromEntries(
        Object.entries(obj(p.skills))
          .filter(([, v]) => typeof v === 'string')
          .map(([k, v]) => [k, v.replace(/[^01]/g, '').slice(-30)])
      ),
      review: Object.fromEntries(Object.entries(obj(p.review)).filter(([, v]) => v && num(v.due) && num(v.step))),
      daily: Object.fromEntries(Object.entries(obj(p.daily)).filter(([, v]) => v && num(v.of))),
      offered: obj(p.offered)
    };
  }
  const progress = () => cleanProgress(load('progress', {}));
  /* change progress safely: fresh copy in, changed copy out */
  function update(into, f) {
    const p = progress();
    f(p);
    save('progress', p);
    for (const k in p) into[k] = p[k];
    return p;
  }

  /* combine two histories, such as a PC's and an iPad's. Rounds are joined by id; running totals keep the longer one */
  function merge(a, b) {
    a = cleanProgress(a);
    b = cleanProgress(b);
    const seen = new Set(a.rounds.map(r => (r.id.startsWith('old') ? enc(r) : r.id))),
      rounds = [...a.rounds, ...b.rounds.filter(r => !seen.has(r.id.startsWith('old') ? enc(r) : r.id))];
    const most = (x, y, size) => {
        const o = { ...x };
        for (const k in y) if (!o[k] || size(y[k]) > size(o[k])) o[k] = y[k];
        return o;
      },
      total = v => v[1];
    return {
      lessons: { ...a.lessons, ...b.lessons },
      rounds: rounds.sort((x, y) => (x.at || 0) - (y.at || 0)),
      tips: most(a.tips, b.tips, total),
      drills: most(a.drills, b.drills, total),
      mem: most(a.mem, b.mem, total),
      skills: most(a.skills, b.skills, v => v.length),
      review: { ...b.review, ...a.review },
      daily: { ...b.daily, ...a.daily },
      offered: { ...a.offered, ...b.offered }
    };
  }

  /* a saved round, or null if it can't be played */
  function cleanGame(g) {
    const S = g && g.S,
      phases = ['deal', 'finalbid', 'bury', 'call', 'play', 'done'];
    const hands =
      S && Array.isArray(S.hands) && S.hands.length === 6 && S.hands.every(h => h instanceof Uint8Array && h.length === 54 && h.every(n => n <= 4));
    if (!hands || !phases.includes(S.phase) || !Array.isArray(S.calls) || !Array.isArray(S.history) || !Array.isArray(S.pts) || !g.start) return null;
    if (
      (S.phase === 'deal' && !Array.isArray(S.deck)) ||
      (S.phase !== 'deal' && S.phase !== 'finalbid' && !S.ctx) ||
      (S.phase === 'play' && !S.trick)
    )
      return null;
    for (const X of [S, g.start, ...(g.snaps || []).map(s => s.S)]) {
      // rounds saved by older versions
      X.fromKitty = X.fromKitty || new Uint8Array(54);
      X.pen = X.pen || Array(6).fill(0);
      X.rules = Object.assign({ shorter: 'yes', throwPen: 'none' }, X.rules);
      X.calls = X.calls.filter((c, i) => X.calls.findIndex(x => x.t === c.t) === i);
    }
    return g;
  }
  function game() {
    const raw = read('game');
    if (!raw) return null;
    const g = cleanGame(load('game', null));
    if (!g) drop('game');
    return g;
  }
  function match() {
    const m = load('match', null);
    return m && Array.isArray(m.levels) && m.levels.length === 6 && m.levels.every(num) && num(m.declarer) ? m : null;
  }

  /* everything worth keeping, as text */
  const backup = () => enc({ app: 'tractor', v: 1, progress: progress(), settings: load('settings', {}), match: load('match', null) });
  function restore(text) {
    let d;
    try {
      d = dec(String(text).trim());
    } catch {
      return null;
    }
    if (!d || d.app !== 'tractor' || !d.progress) return null;
    const p = merge(progress(), d.progress);
    save('progress', p);
    if (d.match && !match()) save('match', d.match);
    return { progress: p, settings: obj(d.settings) };
  }
  return {
    enc,
    dec,
    load,
    save,
    drop,
    progress,
    update,
    merge,
    cleanProgress,
    cleanGame,
    game,
    match,
    backup,
    restore,
    onFail: f => {
      warn = f;
    },
    use: b => {
      box = b;
      warned = false;
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Store;
