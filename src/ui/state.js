/* Settings, progress and what is on screen. The files in this folder share one scope: build.js joins them in order. */
const $ = s => document.querySelector(s),
  { chip, chips, pct, pl, list } = Coach,
  { TRUMP, PT, SUITS } = T,
  ME = 0;
const DEF = {
  bg: 'swirl',
  face: 'classic',
  back: 'ruby',
  size: 'auto',
  motion: 'yes',
  crt: 'yes',
  sound: 'yes',
  music: 'tea',
  musicVol: 'mid',
  coach: 'guide',
  speed: 'normal',
  pause: 'yes',
  foes: 'solid',
  four: 'no',
  marks: 'yes',
  reads: 'yes',
  outs: 'yes',
  quiz: 'no',
  tracker: 'yes',
  heads: 'yes',
  target: '160',
  kittyMult: 'percard',
  nextDealer: 'rotate',
  throwPen: 'none',
  shorter: 'yes'
};
const saved = Store.load('settings', {}),
  set = Object.assign({}, DEF, saved && typeof saved === 'object' ? saved : {});
if (set.coach === 'hint') set.coach = 'think'; // its old name
const prog = Store.progress(),
  saveSet = () => Store.save('settings', set),
  track = f => Store.update(prog, f);
Store.onFail(() => setTimeout(() => toast('Your browser is not letting this site save. Your progress will be lost when you close it.'), 600));

let tab = 'play',
  G = null,
  ptab = 'coach',
  sheet = false,
  lesson = null,
  brief = null,
  stab = 'game',
  gtab = 'strategy',
  open = new Set(),
  drill = null,
  toastT = 0;
const FACES = {
  classic: 'Classic',
  duo: 'Two colour',
  large: 'Large print',
  porcelain: 'Porcelain',
  antique: 'Antique',
  midnight: 'Midnight',
  neon: 'Neon',
  block: 'Colour block'
};
const BACKS = {
  ruby: 'Ruby lattice',
  sapphire: 'Blue diamonds',
  jade: 'Jade waves',
  tractor: 'Tractor',
  gold: 'Gold fret',
  night: 'Starry night',
  plum: 'Plum check',
  orange: 'Orange stripe',
  ink: 'Black dots',
  bloom: 'Blossom'
};
const look = () => {
  const c = document.body.classList;
  for (const x of [...c]) if (/^[fb]-/.test(x)) c.remove(x);
  c.add('f-' + (FACES[set.face] ? set.face : 'classic'), 'b-' + (BACKS[set.back] ? set.back : 'ruby'));
};
const cback = '<span class="cb"><i class="ic tractor"></i></span>',
  ico = k => `<i class="ic ${k}"></i>`;
const style = () => {
  Pixel.set({ motion: set.motion === 'yes', crt: set.crt === 'yes' });
  Sound.set(set);
};
const rules = () => ({
  target: +set.target,
  band: +set.target / 2,
  kittyMult: set.kittyMult,
  nextDealer: set.nextDealer,
  throwPen: set.throwPen,
  shorter: set.shorter
});
const newSeed = () => (Math.random() * 2 ** 31) | 0,
  Cap = x => x[0].toUpperCase() + x.slice(1),
  still = () => set.motion === 'no' || Pixel.still();

/* the other players can carry your family's names */
const safeName = x =>
    String(x || '')
      .replace(/[<>&"'`]/g, '')
      .trim()
      .slice(0, 8),
  REAL = NAMES.slice();
const setNames = () => {
  for (let i = 1; i < 6; i++) NAMES[i] = safeName(set.names && set.names[i]) || REAL[i];
};
style();
look();
setNames();
Pixel.setBg(set.bg);

/* ---------- how much help ---------- */
/* One dial for all the training aids. Settings can still change each one alone. */
const HELP = {
  full: [
    'Full',
    'The coach suggests every move and the table keeps track for you.',
    { coach: 'guide', outs: 'yes', reads: 'yes', tracker: 'yes', quiz: 'no' }
  ],
  some: [
    'Some',
    'You play first, then the coach compares. You mark who is out of what.',
    { coach: 'think', outs: 'mark', reads: 'yes', tracker: 'yes', quiz: 'no' }
  ],
  real: [
    'Real table',
    'Nothing is tracked for you. The coach waits until the round is over.',
    { coach: 'quiet', outs: 'no', reads: 'no', tracker: 'no', quiz: 'yes' }
  ]
};
const helpNow = () => Object.keys(HELP).find(k => Object.entries(HELP[k][2]).every(([a, b]) => set[a] === b)) || 'own';
const setHelp = k => {
  Object.assign(set, HELP[k][2]);
  saveSet();
};

/* ---------- screen shape ---------- */
const coarse = () => matchMedia('(pointer: coarse)').matches;
/* phones, tablets held upright and split view get their own layout */
const phone = () => innerWidth <= 900;
/* a tablet on its side: the computer layout, with cards wide enough for a finger */
const slate = () => !phone() && coarse();
const turned = () => matchMedia('(orientation:landscape) and (max-height:480px) and (hover:none)').matches;
const zoomOf = () => {
  const own = set.size === 'auto' ? 1 : +set.size;
  if (phone()) return Math.max(1, Math.floor(Math.min(innerWidth / 460, innerHeight / 740) * 20) / 20) * (1 + (own - 1) * 0.6);
  return set.size !== 'auto' ? own : Math.max(1, Math.min(2, Math.floor(Math.min(innerWidth / 1360, innerHeight / 860) * 20) / 20));
};
const vh = () => innerHeight / zoomOf();

/* ---------- drawing without rebuilding: update only what changed, so things can glide ---------- */
const keyOf = n => {
  const d = n.dataset;
  return !d ? '' : d.key || (n.nodeName === 'BUTTON' && d.act ? 'act:' + [d.act, d.k, d.q, d.j, d.t, d.r] : '');
};
function sync(a, b) {
  const old = [...a.childNodes],
    keyed = new Map(),
    loose = {},
    used = new Set();
  for (const n of old) {
    const k = keyOf(n);
    if (k) keyed.set(k, n);
    else (loose[n.nodeName] = loose[n.nodeName] || []).push(n);
  }
  const pairs = [...b.childNodes].map(n => {
    const k = keyOf(n);
    let m = k ? keyed.get(k) : (loose[n.nodeName] || []).shift();
    if (m && (used.has(m) || m.nodeName !== n.nodeName)) m = null;
    if (m) used.add(m);
    return [n, m];
  });
  for (const n of old) if (!used.has(n)) n.remove();
  pairs.forEach(([n, m], i) => {
    const at = a.childNodes[i] || null;
    if (!m) {
      a.insertBefore(n, at);
      return;
    }
    if (at !== m) a.insertBefore(m, at);
    if (m.nodeType === 3) {
      if (m.data !== n.data) m.data = n.data;
      return;
    }
    if (m.nodeType !== 1) return;
    for (const x of [...m.attributes]) if (!n.hasAttribute(x.name)) m.removeAttribute(x.name);
    for (const x of n.attributes) if (m.getAttribute(x.name) !== x.value) m.setAttribute(x.name, x.value);
    sync(m, n);
  });
}
const patch = (el, html) => {
  const t = document.createElement('template');
  t.innerHTML = html;
  sync(el, t.content);
};
/* spoken by screen readers, never shown */
const say = t => {
  const e = $('#live');
  if (e) e.textContent = t.replace(/<[^>]+>/g, '');
};
