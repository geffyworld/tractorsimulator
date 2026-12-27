/* Sound effects and background music. Everything is synthesised here, so there are no audio files to load. */
const Sound = (() => {
  let ac = null, out, fx, mus, verb, noise, room, vol = 0, mvol = 0, track = 'no', timer = 0, last = {}, quiet = 0, woke = false;
  const LEVEL = { no: 0, low: 1, yes: 2.2, high: 3.6 }, MLEVEL = { low: .28, mid: .52, high: .95 };
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0];

  /* ---------- plumbing ---------- */
  function boot() {
    if (!woke) return false;
    try {
      if (!ac) {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // on an iPhone, mix with other apps and obey the silent switch
        ac = new (window.AudioContext || window.webkitAudioContext)(); build();
      }
      if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => { });
    } catch (e) { return false; }
    return true;
  }
  function build() {
    out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 5; out.attack.value = .004; out.release.value = .18; out.connect(ac.destination);
    fx = ac.createGain(); fx.gain.value = vol; fx.connect(out);
    const n = ac.sampleRate; noise = ac.createBuffer(1, n * 2, n); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a small room for the music
    const len = n * 1.8 | 0, ir = ac.createBuffer(2, len, n); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { y += (Math.random() * 2 - 1 - y) * .35; b[i] = y * (1 - i / len) ** 3.2; } }
    room = ir; stage();
  }
  /* each track gets its own output, so notes already booked for the old one go quiet with it */
  function stage() { if (mus) mus.disconnect(); mus = ac.createGain(); mus.gain.value = 0; mus.connect(out); verb = ac.createConvolver(); verb.buffer = room; const w = ac.createGain(); w.gain.value = .5; verb.connect(w).connect(mus); }
  /* an envelope into a bus, placed left or right */
  function amp(bus, t, a, len, v, pan = 0, wet = 0) {
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, Math.max(.004, (len - a) / 5.5));
    let o = g; if (pan && ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(bus); if (wet) { const s = ac.createGain(); s.gain.value = wet; o.connect(s).connect(verb); } return g;
  }
  function osc(type, f, t, len, to, dest, det = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + len + .02); return o; }
  function filt(type, f, q, dest) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }
  function hiss(t, len, dest) { const s = ac.createBufferSource(); s.buffer = noise; s.connect(dest); s.start(t, Math.random() * 1.5, len + .02); return s; }

  /* ---------- effects ---------- */
  const tone = (at, f, len, type, v, to, pan) => { const t = ac.currentTime + at; osc(type, f, t, len, to, amp(fx, t, .003, len, v, pan)); };
  /* paper: a short band of noise that can sweep */
  const paper = (at, len, f, v, to = 0, pan = 0, q = .9, a = .002) => { const t = ac.currentTime + at, b = filt('bandpass', f, q, amp(fx, t, a, len, v, pan)); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); hiss(t, len, b); };
  const thud = (at, v, pan = 0, f = 150) => tone(at, f, .09, 'sine', v, f * .45, pan);
  const flick = (at, v = 1, pan = 0) => { const k = rnd(.88, 1.14); paper(at, .045, 3300 * k, .2 * v, 1900 * k, pan, .8); paper(at + .018, .035, 5200 * k, .09 * v, 0, pan); };
  const slap = (at, v = 1, pan = 0) => { const k = rnd(.9, 1.1); paper(at, .06, 2300 * k, .34 * v, 900 * k, pan, .7, .001); thud(at, .2 * v, pan, 165 * k); };
  const slide = (at, len, v = 1, pan = 0) => paper(at, len, 1500, .16 * v, 4200, pan, 1.1, len * .5);
  const bell = (at, m, v = .05, len = .5, pan = 0) => { const f = hz(m); tone(at, f, len, 'triangle', v, 0, pan); tone(at, f * 2, len * .5, 'sine', v * .5, 0, pan); tone(at, f * 4.02, len * .18, 'sine', v * .3, 0, pan); };
  const blip = (at, m, v = .028, len = .11) => tone(at, hz(m), len, 'square', v);
  const FX = {
    // the deck
    shuffle: () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) flick(r * .5 + i * .022 + rnd(0, .008), .34 + i * .022, (i % 2 ? .25 : -.25)); slide(.98, .2, .9); slap(1.17, .55); },
    deal: o => { const n = o.n || 1; for (let i = 0; i < n; i++) flick(i * (o.gap || 0), i ? .42 : .75, o.pan ? o.pan[i] : 0); },
    take: () => { slide(0, .1, .8); flick(.07, .8); },
    flip: o => { const at = o.at || 0; paper(at, .07, 1300, .16, 3600, 0, 1, .03); slap(at + .07, .5); },
    bury: () => { for (let i = 0; i < 6; i++) flick(i * .06, .6, -.1 + i * .04); thud(.4, .24, 0, 110); slap(.4, .5); },
    slide: () => { for (let i = 0; i < 6; i++) flick(i * .06, .5); slide(.08, .3, .8); },
    // your hand
    pick: () => { flick(0, .8); tone(0, 430, .06, 'triangle', .1, 610); },
    drop: () => { flick(0, .7); tone(0, 520, .065, 'triangle', .085, 340); },
    hint: () => { flick(0, .5); bell(.02, 79, .03, .25); bell(.09, 84, .03, .35); },
    // a play: heavier with more cards, brighter when a side suit is trumped
    card: o => { const n = Math.min(o.n || 1, 5), p = o.pan || 0; for (let i = 0; i < n; i++) slap(i * .035, (i ? .5 : .85) + (i === n - 1 ? .15 : 0), p); if (n > 2) thud(n * .035, .2, p, 95); if (o.ruff) { tone(.03, 220, .2, 'sawtooth', .035, 440, p); bell(.08, 76, .04, .35, p); } },
    tractor: () => { for (let i = 0; i < 9; i++) { tone(i * .085, 78 + (i % 2) * 14, .075, 'sawtooth', .05, 60, -.6 + i * .15); paper(i * .085, .05, 380, .11, 0, -.6 + i * .15); } bell(.1, 72, .03, .3); bell(.5, 79, .035, .4); },
    turn: () => { bell(.26, 76, .026, .3); bell(.36, 81, .026, .4); },
    sweep: () => { slide(0, .24, 1.1); for (let i = 0; i < 4; i++) flick(.05 + i * .035, .4); thud(.24, .13); },
    mine: () => { bell(0, 72, .035, .25); bell(.07, 76, .035, .25); bell(.14, 79, .04, .45); },
    chip: o => { const m = 67 + Math.min(o.i || 0, 14); blip(0, m, .034, .14); tone(0, hz(m + 12), .1, 'sine', .05); },
    // turning points
    bid: () => { slap(0, .7); blip(.03, 67, .026, .09); blip(.11, 74, .026, .16); },
    reveal: () => [69, 76, 81].forEach((m, i) => { blip(i * .08, m, .024, .16); bell(i * .08, m, .03, .3); }),
    call: () => { slap(0, .7); slap(.12, .7); [64, 71, 76].forEach((m, i) => bell(.2 + i * .1, m, .045, .5)); },
    friend: () => { [60, 64, 67, 72, 76].forEach((m, i) => { blip(i * .075, m, .022, .13); bell(i * .075, m + 12, .035, .45); }); duck(1.1); },
    wasted: () => { [67, 63, 60, 54].forEach((m, i) => tone(i * .12, hz(m), .2, 'triangle', .1)); duck(.9); },
    // coach and lessons
    best: () => { bell(0, 81, .032, .3); bell(.06, 85, .032, .3); bell(.12, 88, .036, .5); },
    good: () => { bell(0, 76, .034, .25); bell(.08, 81, .03, .35); },
    weak: () => { tone(0, 294, .13, 'triangle', .07); tone(.12, 262, .18, 'triangle', .07); },
    bad: () => { tone(0, 247, .15, 'triangle', .09, 233); tone(.14, 185, .26, 'triangle', .1, 165); },
    right: () => { blip(0, 72, .024, .08); blip(.07, 79, .024, .16); bell(.07, 91, .025, .35); },
    wrong: () => { tone(0, 208, .13, 'square', .028); tone(.13, 156, .22, 'square', .028); },
    lesson: () => { [67, 71, 74, 79, 83].forEach((m, i) => bell(i * .09, m, .045, .55)); duck(1); },
    // the end of a round
    win: () => { [60, 64, 67, 72, 67, 72, 76, 79].forEach((m, i) => { const at = [0, .11, .22, .33, .55, .66, .77, .9][i]; blip(at, m, .026, i === 7 ? .5 : .12); bell(at, m + 12, .04, i === 7 ? 1.2 : .35); }); [48, 53, 55, 60].forEach((m, i) => tone([0, .33, .55, .9][i], hz(m), .3, 'triangle', .12)); for (let i = 0; i < 8; i++) bell(1.05 + i * .06, 84 + [0, 4, 7, 12][i % 4] + (i > 3 ? 3 : 0), .015, .4, i % 2 ? .4 : -.4); duck(2.2); },
    lose: () => { [67, 65, 63, 60, 55].forEach((m, i) => { const at = i * .2; tone(at, hz(m), i === 4 ? .7 : .26, 'triangle', .1); tone(at, hz(m - 12), i === 4 ? .7 : .26, 'sine', .08); }); duck(2); },
    // buttons and pages
    btn: () => { tone(0, 270, .045, 'square', .036, 205); paper(0, .025, 2600, .13); },
    tick: () => { tone(0, 540, .04, 'square', .028, 620); paper(0, .02, 3500, .1); },
    back: () => { tone(0, 300, .07, 'square', .034, 180); },
    open: () => { slide(0, .11, .6); tone(.02, 320, .08, 'triangle', .05, 480); },
    close: () => { slide(0, .09, .5); tone(0, 440, .08, 'triangle', .045, 290); },
    slip: () => slide(0, .13, .7),
    page: () => { paper(0, .15, 900, .13, 3000, 0, .8, .06); flick(.12, .4); },
    start: () => { [57, 64, 69].forEach((m, i) => blip(i * .06, m, .024, .1)); },
    undo: () => { slide(0, .13, .6); tone(.02, 480, .13, 'triangle', .05, 240); },
    no: () => { tone(0, 175, .08, 'square', .028); tone(.1, 150, .13, 'square', .028); }
  };
  function play(k, o = {}) {
    if (!vol || document.hidden || !FX[k] || !boot()) return; const now = performance.now(); if (now - (last[k] || -99) < 28) return; last[k] = now; FX[k](o);
  }
  /* the music steps back for a moment behind a fanfare */
  function duck(s) { if (!mvol || track === 'no') return; const t = ac.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(mvol * .3, t, .06); mus.gain.setTargetAtTime(mvol, t + s, .5); }

  /* ---------- instruments ---------- */
  /* t is a time, d a length in seconds, m a note number (60 is middle C) */
  const strings = {};
  function string(m) { // a plucked string, worked out once for each note
    if (strings[m]) return strings[m]; const sr = ac.sampleRate, p = sr / hz(m), n = Math.ceil(p - 1.5), fr = n + 1.5 - p, len = sr * 2.6 | 0, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(n + 1); let lp = 0;
    for (let i = 0; i <= n; i++) { lp += (Math.random() * 2 - 1 - lp) * .55; ring[i] = lp; } const damp = .9985 - Math.max(0, m - 60) * .00006; let k = 0, prev = 0, peak = 0;
    for (let i = 0; i < len; i++) { const x = ring[k], nx = ring[(k + 1) % (n + 1)], v = x * (1 - fr) + nx * fr; ring[k] = (v + prev) * .5 * damp; prev = v; d[i] = v; peak = Math.max(peak, Math.abs(v)); k = (k + 1) % (n + 1); }
    for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / (sr * .3)) / peak; return strings[m] = b;
  }
  const I = {
    pluck: (t, m, d, v, pan = 0, bend = 0) => { const s = ac.createBufferSource(), g = amp(mus, t, .002, 2.4, v * 1.9, pan, .5); s.buffer = string(m); if (bend) { s.playbackRate.setValueAtTime(2 ** (-bend / 12), t); s.playbackRate.setTargetAtTime(1, t + .05, .035); } s.connect(filt('lowpass', 3600, .3, g)); s.start(t); s.stop(t + 2.5); },
    flute: (t, m, d, v, pan = 0) => { const g = ac.createGain(), f = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v *= 1.9, t + .09); g.gain.setValueAtTime(v, t + Math.max(.1, d - .12)); g.gain.linearRampToValueAtTime(0, t + d + .1); const s = ac.createGain(); s.gain.value = .7; g.connect(mus); g.connect(s).connect(verb); const o = osc('triangle', f * .985, t, d + .1, 0, g); o.frequency.linearRampToValueAtTime(f, t + .07); osc('sine', f * 2, t, d + .1, 0, filt('lowpass', 2000, .2, g)); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + Math.min(d, .6)); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + .12); },
    keys: (t, m, d, v, pan = 0) => { const f = hz(m), g = amp(mus, t, .006, d + .9, v * 1.9, pan, .35), c = ac.createOscillator(), md = ac.createOscillator(), mg = ac.createGain(); c.frequency.value = f; md.frequency.value = f; mg.gain.setValueAtTime(f * 1.3, t); mg.gain.exponentialRampToValueAtTime(f * .12, t + .5); md.connect(mg).connect(c.frequency); c.connect(g); for (const o of [c, md]) { o.start(t); o.stop(t + d + .95); } osc('sine', f * 7, t, .07, 0, amp(mus, t, .002, .07, v * .12, pan)); },
    vibes: (t, m, d, v, pan = 0) => { osc('sine', hz(m), t, 1.5, 0, amp(mus, t, .004, 1.5, v * 1.9, pan, .6)); osc('sine', hz(m) * 4, t, .28, 0, amp(mus, t, .002, .28, v * .22, pan, .3)); },
    bass: (t, m, d, v) => { const g = amp(mus, t, .008, d + .12, v * .5); osc('sine', hz(m), t, d + .12, 0, g); osc('triangle', hz(m), t, d + .12, 0, filt('lowpass', 1100, .4, g)); },
    pulse: (t, m, d, v, pan = 0) => { osc('square', hz(m), t, d, 0, filt('lowpass', 1900, .5, amp(mus, t, .005, d, v * 1.9, pan, .25))); },
    pad: (t, m, d, v, pan = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d * 1.25); const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; const f = filt('lowpass', 900, .3, g); g.connect(p); p.connect(mus); p.connect(verb); osc('sawtooth', hz(m), t, d * 1.25, 0, f, -6); osc('triangle', hz(m), t, d * 1.25, 0, f, 6); },
    kick: (t, v) => osc('sine', 105, t, .16, 44, amp(mus, t, .003, .17, v * .55)),
    snare: (t, v) => { hiss(t, .13, filt('bandpass', 1900, .6, amp(mus, t, .002, .13, v, .08, .2))); osc('triangle', 190, t, .07, 140, amp(mus, t, .002, .07, v * .5)); },
    hat: (t, v, d = .035) => hiss(t, d, filt('highpass', 7200, .4, amp(mus, t, .002, d, v, .15))),
    brush: (t, v, d = .2) => hiss(t, d, filt('bandpass', 4200, .5, amp(mus, t, d * .35, d, v, -.12))),
    block: (t, v) => osc('sine', 780, t, .05, 640, amp(mus, t, .001, .05, v, -.25, .5))
  };

  /* ---------- tracks ---------- */
  /* Tunes are written out in eighth notes: a note name, "." to rest, "-" to hold the note before it. */
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, num = s => { const x = /^([A-G])([#b]?)(\d)$/.exec(s); return NOTE[x[1]] + (x[2] === '#' ? 1 : x[2] === 'b' ? -1 : 0) + (+x[3] + 1) * 12; };
  const tune = s => { let held = null; return s.trim().split('|').map(b => { const l = []; b.trim().split(/\s+/).forEach((x, i) => { if (x === '-') held && held.d++; else if (x !== '.') l.push(held = { i, m: num(x), d: 1 }); else held = null; }); return l; }); };
  const chord = s => s.trim().split('|').map(b => b.trim().split(/\s+/).map(num));
  const TRACKS = {
    tea: {
      n: 'Tea house', bpm: 76, swing: 0, gain: 1.15,
      ch: chord('D3 A3 D4 F#4 A4|B2 F#3 B3 D4 F#4|G2 D3 G3 B3 D4|A2 E3 A3 B3 E4|D3 A3 D4 F#4 A4|G2 D3 G3 B3 D4|E3 B3 E4 F#4 B4|A2 E3 A3 D4 E4'),
      tunes: [tune('A4 - B4 D5 - B4 A4 -|F#4 - A4 - . . F#4 E4|D4 - E4 F#4 A4 - - -|B4 A4 F#4 E4 - - . .|A4 - B4 D5 - E5 D5 -|B4 - D5 B4 A4 - - -|F#4 A4 B4 A4 F#4 E4 D4 -|E4 - - - D4 - - -'), tune('D5 - - E5 F#5 - E5 D5|B4 - - - . . A4 B4|D5 - B4 A4 - F#4 A4 -|B4 - - - . . . .|F#5 - E5 D5 - B4 D5 -|E5 - D5 B4 A4 - - -|B4 - D5 B4 A4 F#4 E4 -|A4 - - - - - . .')],
      bar(t, e, c, mel, r) {
        const pat = [0, 1, 2, 3, 4, 3, 2, 1]; I.bass(t, c[0], e * 5, .13); pat.forEach((k, i) => (i === 0 || Math.random() < (mel ? .55 : .85)) && I.pluck(t + i * e, c[k], e, i ? .085 : .13, -.25 + k * .06));
        if (mel) for (const x of mel) r % 4 < 2 ? I.pluck(t + x.i * e, x.m, x.d * e, .2, .15, x.d > 1 && Math.random() < .4 ? 2 : 0) : I.flute(t + x.i * e, x.m, x.d * e, .021, .15); else if (Math.random() < .3) [0, 1, 2, 3, 4].forEach(i => I.pluck(t + 6 * e + i * .055, [74, 76, 78, 81, 83][i], e, .06, .3));
        I.block(t + 4 * e, .025);
      }
    },
    lounge: {
      n: 'Lounge', bpm: 92, swing: .16, gain: 1,
      ch: chord('D2 F3 A3 C4 E4|G2 F3 A3 B3 E4|C2 E3 G3 B3 D4|A2 G3 C#4 F4 Bb4|D2 F3 A3 C4 E4|G2 F3 A3 B3 D#4|C2 E3 G3 A3 D4|A2 G3 C#4 E4 B4'),
      tunes: [tune('. . A4 C5 - E5 - D5|- - B4 - . . . .|. . G4 B4 - D5 - C5|- - A4 - . . . .|. . F4 A4 - C5 - E5|D#5 D5 B4 - G4 - . .|E4 - G4 - A4 - - -|. . . . . . . .'), tune('E5 - D5 C5 - A4 - -|. . B4 - D5 - B4 -|G4 - - - . . E4 G4|A4 - Bb4 A4 G4 - . .|F4 - A4 - C5 - D5 -|- - B4 - Ab4 - G4 -|E4 - - - - - . .|. . . . . . . .')],
      bar(t, e, c, mel, r, b) {
        const w = [c[0], c[0] + 7, c[0] + 12, this.ch[(b + 1) % 8][0] + (r % 2 ? 1 : -1)]; w.forEach((m, i) => I.bass(t + i * 2 * e, m, e * 1.5, i ? .17 : .22));
        const hits = any([[0, 5], [1, 4], [0, 3], [3]]); for (const h of hits) c.slice(1).forEach((m, i) => I.keys(this.at(t, h, e), m, e * 1.3, .036, -.2 + i * .1));
        for (let i = 0; i < 4; i++) { I.brush(t + i * 2 * e, .05, e * 1.4); if (i % 2) I.hat(t + i * 2 * e, .05); I.hat(this.at(t, i * 2 + 1, e), .025); } if (mel) for (const x of mel) I.vibes(this.at(t, x.i, e), x.m, x.d * e, .085, .2);
      }
    },
    lofi: {
      n: 'Lo-fi', bpm: 78, swing: .12, gain: 1,
      ch: chord('F2 E3 A3 C4 G4|E2 D3 G3 B3 F#4|D2 C3 F3 A3 E4|C2 E3 G3 B3 D4|F2 E3 A3 C4 G4|G2 F3 A3 C4 E4|A2 G3 C4 E4 B4|A2 G3 C#4 E4 A4'),
      tunes: [tune('C5 - - A4 - - G4 -|. . B4 - - G4 - -|A4 - - F4 - - E4 -|G4 - - - . . . .|C5 - - A4 - C5 D5 -|E5 - - D5 - C5 - -|B4 - - - G4 - E4 -|A4 - - - - - . .'), tune('. . . . E5 - D5 -|B4 - - - . . . .|. . . . C5 - A4 -|G4 - - - . . . .|. . A4 C5 - G4 - -|. . A4 C5 - D5 - -|E5 - - - - - B4 -|C#5 - - - - - . .')],
      bar(t, e, c, mel, r, b) {
        c.slice(1).forEach((m, i) => I.keys(t + i * .018, m, e * 3.4, .05, -.2 + i * .12)); if (Math.random() < .6) c.slice(2).forEach(m => I.keys(this.at(t, 5, e), m, e * 1.4, .03)); I.bass(t, c[0], e * 2.6, .24); I.bass(this.at(t, 5, e), c[0] + (b % 2 ? 12 : 7), e * 1.4, .16);
        I.kick(t, .26); I.kick(this.at(t, any([3, 5]), e), .18); I.snare(t + 2 * e, .075); I.snare(t + 6 * e, .075); for (let i = 0; i < 8; i++) I.hat(this.at(t, i, e), i % 2 ? .018 : .03); if (mel) for (const x of mel) I.vibes(this.at(t, x.i, e), x.m, x.d * e, .07, .15);
      }
    },
    arcade: {
      n: 'Arcade', bpm: 104, swing: 0, gain: 1.15,
      ch: chord('A2 E3 A3 C4 E4|A2 E3 G3 C4 E4|D2 D3 F3 A3 C4|E2 D3 E3 G3 B3|F2 C3 F3 A3 E4|C2 C3 E3 G3 B3|D2 D3 F3 A3 E4|E2 B2 E3 G#3 D4'),
      tunes: [tune('A4 - C5 E5 - D5 C5 -|A4 - G4 - . . E4 G4|A4 - F4 A4 - C5 D5 -|B4 - - - . . . .|C5 - A4 C5 - E5 F5 -|E5 - D5 C5 - G4 - -|A4 - D5 C5 - A4 F4 -|G#4 - B4 - E4 - . .'), tune('E5 - - - D5 - C5 -|D5 - C5 - A4 - - -|F5 - - - E5 - D5 -|E5 - B4 - - - . .|A4 - C5 - F5 - E5 -|G5 - E5 - C5 - - -|D5 - F5 - A5 - F5 -|E5 - - - . . . .')],
      bar(t, e, c, mel, r) {
        for (let i = 0; i < 8; i++) { I.pulse(t + i * e, c[1 + [0, 1, 2, 3, 2, 1, 3, 2][i]] + 12, e * .7, .026, i % 2 ? .35 : -.35); I.hat(t + i * e, i % 2 ? .014 : .022, .025); } [0, 3, 4, 6].forEach(i => I.bass(t + i * e, c[0] + (i === 6 ? 12 : 0), e * .9, .11)); I.kick(t, .14); I.kick(t + 4 * e, .12); I.snare(t + 2 * e, .04); I.snare(t + 6 * e, .04);
        if (mel) for (const x of mel) I.pulse(t + x.i * e, x.m, Math.max(.16, x.d * e * .95), .07, .08);
      }
    },
    night: {
      n: 'Night drift', bpm: 56, swing: 0, gain: 1.5,
      ch: chord('D2 A3 D4 F#4 C#5|B2 A3 D4 F#4 B4|G2 B3 D4 F#4 A4|G2 Bb3 D4 E4 A4|D2 A3 C#4 F#4 A4|F#2 A3 C#4 E4 A4|G2 B3 D4 F#4 D5|A2 G3 B3 D4 E4'),
      tunes: [tune('. . F#5 - - - - -|. . . . A5 - - -|. . D5 - - - E5 -|- - - - . . . .|. . C#5 - - - - -|. . . . E5 - - -|. . B4 - D5 - - -|. . . . . . . .'), tune('A5 - - - F#5 - - -|. . . . . . . .|B4 - - - D5 - - -|. . E5 - - - . .|. . . . . . F#5 -|E5 - - - C#5 - - -|. . . . . . . .|B4 - - - - - . .')],
      bar(t, e, c, mel) { I.bass(t, c[0] + 12, e * 7, .1); c.slice(1).forEach((m, i) => I.pad(t, m, e * 8, .016, -.45 + i * .3)); if (mel) for (const x of mel) I.vibes(t + x.i * e, x.m, x.d * e, .06, rnd(-.4, .4)); for (let i = 0; i < 2; i++) if (Math.random() < .4) I.vibes(t + (Math.random() * 8 | 0) * e, any(c.slice(2)) + 24, e, .014, rnd(-.7, .7)); }
    }
  };
  for (const k in TRACKS) TRACKS[k].at = function (t, i, e) { return t + i * e + (i % 2 ? e * this.swing * 2 : 0); };

  /* one bar at a time, booked a little ahead. A run through the chords either rests the tune or plays one of the two. */
  let pos = 0, next = 0, live = 0;
  const FORM = [-1, 0, 1, -1, 0, 0, 1, -1];
  function tick() {
    if (!ac || ac.state !== 'running' || track === 'no') return; const T0 = TRACKS[track], e = 60 / T0.bpm / 2; if (next < ac.currentTime) next = ac.currentTime + .12;
    while (next < ac.currentTime + 1.3) { const r = pos / 8 | 0, b = pos % 8, f = FORM[r % FORM.length]; T0.bar(next, e, T0.ch[b], f < 0 ? null : T0.tunes[f][b], r, b); next += e * 8; pos++; }
  }
  function music() {
    if (!ac) return; const t = ac.currentTime, want = track; if (live === want) { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(gain(), t, .1); return; }
    clearInterval(timer); clearTimeout(quiet); const was = live; live = want; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(0, t, .07);
    const go = () => { if (live !== want) return; if (was && was !== 'no') stage(); if (want === 'no') return; pos = 0; next = 0; mus.gain.setTargetAtTime(gain(), ac.currentTime, .5); tick(); timer = setInterval(tick, 350); };
    was && was !== 'no' ? quiet = setTimeout(go, 330) : go();
  }
  const gain = () => track === 'no' ? 0 : mvol;
  /* pages in the background are silent */
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume().catch(() => { }); });
  /* browsers allow sound only after the first tap or key */
  const wake = () => { woke = true; if ((vol || track !== 'no') && boot()) music(); };
  for (const e of ['pointerup', 'click', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true, capture: true });
  return {
    play, TRACKS: Object.entries(TRACKS).map(([k, t]) => [k, t.n]),
    set(o) { vol = LEVEL[o.sound] === undefined ? 1 : LEVEL[o.sound]; track = TRACKS[o.music] ? o.music : 'no'; mvol = (MLEVEL[o.musicVol] || MLEVEL.mid) * (track === 'no' ? 1 : TRACKS[track].gain); if (ac) fx.gain.setTargetAtTime(vol, ac.currentTime, .02); if (boot()) music(); },
    get state() { return { ctx: ac && ac.state, track, live, pos, fx: vol }; }
  };
})();
