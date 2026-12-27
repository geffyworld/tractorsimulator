/* ---------- keyboard shortcuts ---------- */
const KEYS = {
  play: ['Play', 'enter'],
  next: ['Next trick', ' '],
  hint: ['Hint', 'h'],
  undo: ['Take back', 'u'],
  menu: ['Options', 'escape'],
  mute: ['Mute', 'm'],
  prev: ['Review: back', 'arrowleft'],
  fwd: ['Review: forward', 'arrowright'],
  full: ['Full screen', 'f11']
};
let binding = null;
const keyFor = a => (set.keys && set.keys[a]) || KEYS[a][1],
  keyIs = (e, a) => e.key.toLowerCase() === keyFor(a);
const keyName = k =>
  ({
    ' ': 'Space',
    escape: 'Esc',
    arrowleft: 'Left',
    arrowright: 'Right',
    arrowup: 'Up',
    arrowdown: 'Down',
    pageup: 'Page Up',
    pagedown: 'Page Down',
    backspace: 'Backspace',
    delete: 'Delete'
  })[k] || k[0].toUpperCase() + k.slice(1);
/* the next key pressed belongs to the chosen action. If something else had it, the two swap. */
function bind(e) {
  e.preventDefault();
  e.stopPropagation();
  const k = e.key.toLowerCase(),
    a = binding;
  if (/^(shift|control|alt|altgraph|meta|capslock|dead|process|unidentified|fn|numlock)$/.test(k)) return;
  if (k === 'tab' || e.ctrlKey || e.metaKey || e.altKey) return toast('Choose a single key other than Tab.');
  binding = null;
  if (k === 'escape' && a !== 'menu') return render();
  const o = Object.keys(KEYS).find(x => x !== a && keyFor(x) === k),
    old = keyFor(a);
  if (o && old === 'escape') {
    toast(`${keyName(k)} is already used for ${KEYS[o][0].toLowerCase()}. Change that one first.`);
    return render();
  }
  set.keys = Object.assign({}, set.keys, { [a]: k }, o ? { [o]: old } : {});
  saveSet();
  Sound.play('pick');
  render();
  if (o) toast(`${KEYS[o][0]} now uses ${keyName(old)}.`, 1);
}
const pairsOf = l => `<div class="keys">${l.map(([a, x]) => `<div><kbd>${a}</kbd>${x}</div>`).join('')}</div>`;
const TOUCH = [
  ['Tap', 'Lift a card'],
  ['Slide', 'Lift several'],
  ['Press and hold', 'Lift every copy'],
  ['Tap the table', 'Next trick'],
  ['Tap the coach', 'See why']
];
const keysPage = () =>
  `${coarse() ? `<h3 class="gh">Touch</h3>${pairsOf(TOUCH.filter(x => phone() || !/coach/.test(x[0])))}` : ''}${
    phone()
      ? ''
      : `<h3 class="gh">Keyboard</h3><div class="keys">${Object.keys(KEYS)
          .map(
            a =>
              `<div><button class="kbd ${binding === a ? 'on' : ''}" data-act="rebind" data-k="${a}" aria-label="${KEYS[a][0]}: ${keyName(keyFor(a))}. Change key">${binding === a ? 'Press a key' : keyName(keyFor(a))}</button>${KEYS[a][0]}</div>`
          )
          .join(
            ''
          )}<div><kbd>Arrows</kbd>Move along your hand</div></div><div class="kfoot"><span class="muted">Select a key to change it.</span><button class="btn sm" data-act="resetkeys" ${Object.keys(KEYS).some(a => keyFor(a) !== KEYS[a][1]) ? '' : 'disabled'}>Reset keys</button></div>`
  }${
    coarse()
      ? ''
      : `<h3 class="gh">Mouse</h3>${pairsOf([
          ['Click', 'Lift a card'],
          ['Drag', 'Lift several'],
          ['Double-click', 'Lift every copy'],
          ['Right-click', 'Put them down']
        ])}`
  }`;

/* ---------- settings ---------- */
const YN = [
  ['yes', 'On'],
  ['no', 'Off']
];
const OPTS = {
  game: [
    [
      'coach',
      'Coach',
      [
        ['guide', 'Every move'],
        ['think', 'Think first'],
        ['quiet', 'After the round']
      ]
    ],
    [
      'foes',
      'Opponents',
      [
        ['easy', 'Relaxed'],
        ['solid', 'Solid'],
        ['sharp', 'Sharp']
      ]
    ],
    [
      'speed',
      'Speed',
      [
        ['slow', 'Slow'],
        ['normal', 'Normal'],
        ['fast', 'Fast']
      ]
    ],
    ['pause', 'Pause after each trick', YN]
  ],
  aids: [
    [
      'outs',
      'Suits players are out of',
      [
        ['yes', 'Shown'],
        ['mark', 'I mark them'],
        ['no', 'Hidden']
      ]
    ],
    ['reads', 'Who may be an ally', YN],
    ['tracker', 'Tracker', YN],
    ['quiz', 'Memory checks', YN],
    ['marks', 'Mark point cards', YN]
  ],
  display: [
    [
      'size',
      'Text and card size',
      [
        ['auto', 'Automatic'],
        ['1', 'Normal'],
        ['1.15', 'Large'],
        ['1.3', 'Extra large']
      ]
    ],
    [
      'four',
      'Suit colours',
      [
        ['no', 'Standard'],
        ['yes', 'High contrast'],
        ['safe', 'Colour-blind']
      ]
    ],
    ['heads', 'Player faces', YN],
    ['motion', 'Movement', YN],
    ['crt', 'Screen lines', YN]
  ],
  audio: [
    [
      'sound',
      'Sound effects',
      [
        ['no', 'Off'],
        ['low', 'Quiet'],
        ['yes', 'Normal'],
        ['high', 'Loud']
      ]
    ],
    ['music', 'Music', [['no', 'Off'], ...Sound.TRACKS]],
    [
      'musicVol',
      'Music volume',
      [
        ['low', 'Quiet'],
        ['mid', 'Normal'],
        ['high', 'Loud']
      ]
    ]
  ],
  rules: [
    [
      'target',
      'Attackers need',
      [
        ['120', '120, an even game'],
        ['140', '140, a bit easier'],
        ['160', '160, standard'],
        ['200', '200, very hard']
      ]
    ],
    [
      'throwPen',
      'Failed throw',
      [
        ['none', 'No penalty'],
        ['flat', 'Lose 10 points'],
        ['card', '10 per card back']
      ]
    ],
    ['shorter', 'Must play a shorter tractor', YN],
    [
      'kittyMult',
      'Kitty bonus',
      [
        ['percard', 'Double per card'],
        ['flat', 'Double']
      ]
    ],
    [
      'nextDealer',
      'After a win',
      [
        ['rotate', 'Next winner declares'],
        ['keep', 'Same declarer']
      ]
    ]
  ]
};
const RULE_NOTE = {
  target: {
    120: 'Computer attackers win about 6 rounds in 10.',
    140: 'Computer attackers win nearly half the time.',
    160: 'Computer attackers win a little over 1 round in 3.',
    200: 'Computer attackers win about 1 round in 7.'
  },
  throwPen: {
    none: 'You lead only the part that can be beaten.',
    flat: 'The points go to the other side.',
    card: 'For every card you take back. The points go to the other side.'
  },
  shorter: { yes: 'When a long tractor is led and you hold a shorter one.', no: 'Any pairs will do.' }
};
const optOf = k =>
  Object.values(OPTS)
    .flat()
    .find(o => o[0] === k);
function stepper(k) {
  const [, n, l] = optOf(k),
    i = Math.max(
      0,
      l.findIndex(x => x[0] === String(set[k]))
    );
  if (l === YN)
    return `<button class="sw ${i ? '' : 'on'}" role="switch" aria-checked="${!i}" aria-label="${n}" data-act="opt" data-k="${k}" data-j="1"><i></i></button>`;
  return `<div class="stp" role="group" aria-label="${n}"><button data-act="opt" data-k="${k}" data-j="-1" aria-label="Previous">${ico('iL')}</button><span aria-live="polite">${l[i][1]}</span><button data-act="opt" data-k="${k}" data-j="1" aria-label="Next">${ico('iR')}</button></div>`;
}
const HL = Object.keys(HELP);
const helpStep = () => {
  const k = helpNow();
  return `<div class="stp" role="group" aria-label="Table help"><button data-act="help" data-j="-1" aria-label="Less or more help, previous">${ico('iL')}</button><span aria-live="polite">${k === 'own' ? 'My own mix' : HELP[k][0]}</span><button data-act="help" data-j="1" aria-label="Next">${ico('iR')}</button></div>`;
};
const helpText = () => {
  const k = helpNow();
  return k === 'own' ? 'You have chosen your own mix in Settings.' : HELP[k][1];
};
const lines = g =>
  OPTS[g]
    .map(([k, n]) => `<div class="line"><span>${n}${RULE_NOTE[k] ? `<small>${RULE_NOTE[k][set[k]] || ''}</small>` : ''}</span>${stepper(k)}</div>`)
    .join('');
const namesBox = () =>
  `<h3 class="gh">Player names</h3><div class="names">${[1, 2, 3, 4, 5].map(i => `<label><img class="head" alt="" src="${Faces.svg(i, 'happy')}"><input data-name="${i}" maxlength="8" autocomplete="off" spellcheck="false" aria-label="Name for ${REAL[i]}" placeholder="${REAL[i]}" value="${safeName(set.names && set.names[i])}"></label>`).join('')}</div>`;
const VERSION = (document.querySelector('meta[name=version]') || {}).content || '';
let updated = !!window.__update;
const dataPage = () =>
  `<h3 class="gh">Backup</h3><p>Your progress is kept only in this browser. Save a copy, or move it to another device.</p><div class="qo"><button class="btn go" data-act="backup">Save a backup</button><button class="btn" data-act="copybackup">Copy it</button><button class="btn" data-act="restore">Restore</button></div><p class="muted">Restoring adds to what is here. It never removes anything.</p><input type="file" id="bfile" accept=".txt,.json,text/plain,application/json" hidden><h3 class="gh">Version</h3>${updated ? '<p>A new version is ready.</p><button class="btn go" data-act="reload">Update now</button>' : `<p class="muted">${VERSION ? `You have version ${VERSION}, the latest this device has seen.` : 'Up to date.'}</p>`}`;
/* a few favourites first, and the rest when asked */
const FAV = ['green', 'swirl', 'suits', 'snow', 'koi', 'lanterns', 'ocean', 'forest', 'night'];
const bgCard = ([k, b]) =>
  `<button data-act="setbg" data-k="${k}" aria-pressed="${set.bg === k}" class="${set.bg === k ? 'on' : ''}"><span class="th ${k}" style="background-image:url(${k === 'suits' ? '' : Pixel.thumb(k)});background-color:${b.c || ''}"></span><span class="big">${b.n}</span></button>`;
function bgGrid(all) {
  const E = Object.entries(Pixel.BGS);
  if (!all) {
    const f = FAV.filter(k => Pixel.BGS[k]).slice(0, 6);
    if (!f.includes(set.bg)) f[f.length - 1] = set.bg;
    for (const [k] of E) if (f.length < 6 && !f.includes(k)) f.push(k);
    return `<h3 class="gh">Background</h3><div class="bgs">${f
      .filter(k => Pixel.BGS[k])
      .map(k => bgCard([k, Pixel.BGS[k]]))
      .join('')}</div><button class="btn sm allb" data-act="open" data-k="bgall">Show all ${E.length}</button>`;
  }
  return [...new Set(E.map(x => x[1].g))]
    .map(
      g =>
        `<h3 class="gh">${g}</h3><div class="bgs">${E.filter(x => x[1].g === g)
          .map(bgCard)
          .join('')}</div>`
    )
    .join('');
}
const cardGrid = () =>
  `<h3 class="gh">Card faces</h3><div class="faces">${Object.entries(FACES)
    .map(
      ([k, n]) =>
        `<button data-act="setface" data-k="${k}" aria-pressed="${set.face === k}" class="${set.face === k ? 'on' : ''}"><span class="smp f-${k}">${[T.type(0, 14), T.type(1, 13), T.type(3, 10), T.type(2, 12)].map((t, i) => card(t, { small: true, ml: i ? -9 : 0, tilt: (i - 1.5) * 4 })).join('')}</span><span class="big">${n}</span></button>`
    )
    .join('')}</div><h3 class="gh">Card backs</h3><div class="faces backs">${Object.entries(BACKS)
    .map(
      ([k, n]) =>
        `<button data-act="setback" data-k="${k}" aria-pressed="${set.back === k}" class="${set.back === k ? 'on' : ''}"><span class="smp b-${k}"><span class="bcard">${cback}</span></span><span class="big">${n}</span></button>`
    )
    .join('')}</div>`;
const STABS = [
  ['game', 'Game'],
  ['look', 'Look'],
  ['audio', 'Sound'],
  ['rules', 'House rules'],
  ['keys', 'Controls'],
  ['data', 'Backup']
];
function settingsPage() {
  const b =
    {
      game: () =>
        `<div class="line"><span>Table help<small>${helpText()}</small></span>${helpStep()}</div>${lines('game')}<h3 class="gh">Choose each aid yourself</h3>${lines('aids')}${namesBox()}`,
      look: () =>
        `${lines('display')}${phone() || !document.documentElement.requestFullscreen ? '' : '<div class="line"><span>Full screen</span><button class="btn sm" data-act="full">Switch</button></div>'}${bgGrid(open.has('bgall'))}${cardGrid()}`,
      audio: () => lines('audio') + (coarse() ? '<p class="muted">On an iPhone or iPad, turn off silent mode to hear sound.</p>' : ''),
      rules: () => lines('rules') + ((G && !G.over) || Store.game() ? '<p class="muted">Changes apply from the next round.</p>' : ''),
      keys: keysPage,
      data: dataPage
    }[stab] || (() => '');
  return `<div class="page">${segs('stab', STABS, stab)}<div class="wrap set" data-key="s${stab}">${b()}</div></div>`;
}
const segs = (a, l, cur) =>
  `<div class="segs">${l.map(([k, n]) => `<button data-act="${a}" data-k="${k}" class="${k === cur ? 'on' : ''}" aria-pressed="${k === cur}">${n}${a === 'stab' && k === 'data' && updated ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
/* M silences everything, and brings back what was on before */
function mute() {
  const on = set.sound !== 'no' || set.music !== 'no';
  if (on) {
    set.was = [set.sound, set.music];
    set.sound = set.music = 'no';
  } else [set.sound, set.music] = set.was || [DEF.sound, DEF.music];
  saveSet();
  style();
  if (tab === 'settings') render();
}
