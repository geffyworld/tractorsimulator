/* Pixel art and moving background. All original and drawn from the data below. */
const Pixel = (() => {
  const A = {
    su0: ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
    su1: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    su2: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    su3: ['...###...', '..#####..', '..#####..', '.##.#.##.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
    aJ: [
      '.........##..',
      '........###..',
      '..########...',
      '.#########...',
      '.##########..',
      '...#######...',
      '...#.###.#...',
      '...#######...',
      '...###.###...',
      '....#####....',
      '..#########..',
      '.####.#.####.',
      '.####.#.####.'
    ],
    aQ: [
      '......#......',
      '..#..###..#..',
      '..##.###.##..',
      '..#########..',
      '..#########..',
      '.##.#####.##.',
      '.##.#.#.#.##.',
      '.##.#####.##.',
      '.##.##.##.##.',
      '.###.###.###.',
      '..#########..',
      '.###.###.###.',
      '.####.#.####.'
    ],
    aK: [
      '#....###....#',
      '##..#####..##',
      '#############',
      '#############',
      '.###########.',
      '.............',
      '..#########..',
      '..##.###.##..',
      '..#########..',
      '..#.......#..',
      '..#########..',
      '...#######...',
      '....#####....'
    ],
    aX: [
      '.##.......##.',
      '####..#..####',
      '##.##.#.##.##',
      '....#####....',
      '..#########..',
      '.###########.',
      '.............',
      '..#########..',
      '..##.###.##..',
      '..#########..',
      '..##.....##..',
      '...#######...',
      '....#####....'
    ]
  };
  Object.assign(A, {
    shield: [
      '######.######',
      '######.######',
      '######.######',
      '######.######',
      '######.######',
      '.............',
      '######.######',
      '######.######',
      '.#####.#####.',
      '.#####.#####.',
      '..####.####..',
      '...###.###...',
      '.....#.#.....'
    ],
    sword: [
      '..........###',
      '.........####',
      '........####.',
      '.......####..',
      '......####...',
      '.....####....',
      '##..####.....',
      '.##.###......',
      '..###........',
      '...###.......',
      '..#.###......',
      '.##...#......',
      '##...........'
    ],
    what: [
      '...######...',
      '..########..',
      '.###....###.',
      '.###....###.',
      '........###.',
      '......####..',
      '.....###....',
      '.....###....',
      '............',
      '.....###....',
      '.....###....',
      '............'
    ],
    crown: ['#....#....#', '##..###..##', '###########', '###########', '.#########.'],
    iBg: [
      '#############',
      '#...........#',
      '#.......##..#',
      '#..#....##..#',
      '#.###.......#',
      '#.####..#...#',
      '#######.###.#',
      '#############',
      '#############'
    ],
    iFs: [
      '####...####',
      '####...####',
      '##.......##',
      '##.......##',
      '...........',
      '...........',
      '...........',
      '##.......##',
      '##.......##',
      '####...####',
      '####...####'
    ],
    iSn: [
      '....#....#..',
      '...##..#..#.',
      '.####...#..#',
      '#####.#..#.#',
      '#####.#..#.#',
      '#####.#..#.#',
      '.####...#..#',
      '...##..#..#.',
      '....#....#..'
    ],
    iMu: [
      '....#.......',
      '...##.......',
      '.####.#...#.',
      '#####..#.#..',
      '#####...#...',
      '#####..#.#..',
      '.####.#...#.',
      '...##.......',
      '....#.......'
    ]
  });
  Object.assign(A, {
    zh: [
      '..#....#............#......#..........#....#####...',
      '..#....#............#......#..........#....#...#...',
      '..#...#########.....#..#########....######.#...#...',
      '#####.#...........#####...............#....#...#...',
      '..#..#....#.........#.................#....#...#...',
      '..#....#..#.##......#...#.....#......###...#...#...',
      '..#....#..##.#......#...#.....#......##.#..#...#...',
      '..###..####..#......###.#....#.......##.#..#...#...',
      '###..###..#..#....###....#...#......#.#....#...#...',
      '..#....#..#.##......#....#...#......#.#....#...#...',
      '..#....#..#.........#.......#.........#...#....#...',
      '..#....#..#.........#.......#.........#...#....#..#',
      '..#....#......#.....#.......#.........#..#.....#..#',
      '.##.....#######....##.###########.....#.#.......###'
    ],
    mask: [
      '##.........##',
      '####.....####',
      '#############',
      '#############',
      '##...###...##',
      '##...###...##',
      '###.#####.###',
      '.#####.#####.',
      '..###...###..'
    ],
    trophy: [
      '..#########..',
      '#############',
      '#.#########.#',
      '#.#########.#',
      '.###########.',
      '...#######...',
      '....#####....',
      '.....###.....',
      '......#......',
      '......#......',
      '....#####....',
      '...#######...'
    ],
    gear: [
      '.....###.....',
      '.##..###..##.',
      '.###########.',
      '..#########..',
      '..###...###..',
      '####.....####',
      '####.....####',
      '####.....####',
      '..###...###..',
      '..#########..',
      '.###########.',
      '.##..###..##.',
      '.....###.....'
    ],
    book: [
      '####.....####',
      '######.######',
      '#....#.#....#',
      '######.######',
      '#....#.#....#',
      '######.######',
      '#....#.#....#',
      '######.######',
      '..####.####..',
      '....##.##....'
    ],
    target: [
      '....#####....',
      '..###...###..',
      '.##.......##.',
      '.#...###...#.',
      '##..#####..##',
      '#...#####...#',
      '##..#####..##',
      '.#...###...#.',
      '.##.......##.',
      '..###...###..',
      '....#####....'
    ],
    bulb: [
      '...#####...',
      '..#######..',
      '.#########.',
      '.#########.',
      '.#########.',
      '..#######..',
      '...#####...',
      '...........',
      '...#####...',
      '...#####...',
      '....###....'
    ],
    chart: [
      '..........###',
      '..........###',
      '.....###..###',
      '.....###..###',
      '.....###..###',
      '###..###..###',
      '###..###..###',
      '###..###..###',
      '.............',
      '#############'
    ],
    iL: ['......#', '....###', '..#####', '#######', '..#####', '....###', '......#'],
    iR: ['#......', '###....', '#####..', '#######', '#####..', '###....', '#......'],
    play: ['##.......', '####.....', '######...', '########.', '#########', '########.', '######...', '####.....', '##.......'],
    check: [
      '..........##',
      '.........###',
      '........###.',
      '##.....###..',
      '###...###...',
      '.###.###....',
      '..#####.....',
      '...###......',
      '....#.......'
    ],
    star: [
      '......#......',
      '......#......',
      '.....###.....',
      '.....###.....',
      '#############',
      '.###########.',
      '..#########..',
      '...#######...',
      '...#######...',
      '..####.####..',
      '..##.....##..',
      '.##.......##.'
    ],
    cards: [
      '#######......',
      '#######......',
      '#####........',
      '####.########',
      '####.########',
      '####.########',
      '####.########',
      '####.########',
      '####.########',
      '.....########',
      '.....########',
      '.....########'
    ],
    up: [
      '.....#.....',
      '....###....',
      '...#####...',
      '..#######..',
      '.#########.',
      '###########',
      '....###....',
      '....###....',
      '....###....',
      '....###....',
      '....###....'
    ],
    down: [
      '.....###.....',
      '.....###.....',
      '.....###.....',
      '...#######...',
      '....#####....',
      '.....###.....',
      '......#......',
      '##.........##',
      '##.........##',
      '#############',
      '#############'
    ],
    pals: ['..###...###..', '..###...###..', '..###...###..', '.............', '.#####.#####.', '######.######', '######.######', '######.######']
  });
  A.eye = [
    '....#####....',
    '..##.....##..',
    '.#...###...#.',
    '#...#####...#',
    '#...##.##...#',
    '#...#####...#',
    '.#...###...#.',
    '..##.....##..',
    '....#####....'
  ];
  A.cal = [
    '..#.....#..',
    '###########',
    '###########',
    '#.........#',
    '#.##.##...#',
    '#.##.##...#',
    '#.........#',
    '#.##......#',
    '#.##......#',
    '###########'
  ];
  A.gavel = [
    '....##.....',
    '...####....',
    '..####.#...',
    '.####.###..',
    '..##.####..',
    '...#####...',
    '..##.##....',
    '.##........',
    '##...######',
    '.....######'
  ];
  A.sum = ['..##.....', '..##.....', '######...', '######...', '..##..###', '..##..#.#', '......###', '......#.#', '......###'];
  A.iX = ['##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##'];
  A.tractor = [
    '..........##....',
    '.#######..##....',
    '.#.....#..##....',
    '.#.....#..##....',
    '.#.....#..##....',
    '.#.....########.',
    '.#.....########.',
    '################',
    '################',
    '##....##########',
    '#.####.####...##',
    '.######.##.###.#',
    '.##..##.##.###.#',
    '.##..##.##.###..',
    '.######....###..',
    '..####..........'
  ];
  let css = ':root{';
  for (const [k, m] of Object.entries(A)) {
    let p = '';
    m.forEach((l, y) => {
      for (let x = 0; x < l.length; x++)
        if (l[x] === '#') {
          let w = 1;
          while (l[x + w] === '#') w++;
          p += `M${x} ${y}h${w}v1h-${w}z`;
          x += w;
        }
    });
    css += `--${k}:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${m[0].length} ${m.length}' shape-rendering='crispEdges'><path d='${p}'/></svg>`)}");`;
  }
  // one tile for the card-back background: four small suits inside a dotted lattice
  {
    let p = '';
    const put = (k, X, Y) =>
      A[k].forEach((l, y) => {
        for (let x = 0; x < l.length; x++) if (l[x] === '#') p += `M${X + x} ${Y + y}h1v1h-1z`;
      });
    put('su0', 3, 3);
    put('su1', 19, 3);
    put('su3', 3, 19);
    put('su2', 19, 19);
    for (let i = 0; i < 32; i += 2) p += `M${i} 15h1v1h-1zM15 ${i}h1v1h-1zM${i} 31h1v1h-1zM31 ${i}h1v1h-1z`;
    css += `--tile:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' shape-rendering='crispEdges'><path d='${p}'/></svg>`)}");`;
  }
  /* card backs: a repeating tile each, tinted in the style sheet */
  const TILE = {
    lattice: [8, 8, (x, y) => (x + y) % 8 === 0 || (x - y + 8) % 8 === 0],
    diamond: [12, 12, (x, y) => Math.floor(Math.abs(x - 5.5) + Math.abs(y - 5.5)) % 4 < 2],
    wave: [
      24,
      12,
      (x, y) => {
        for (let j = 4; j >= 0; j--)
          for (const c of [-12, 0, 12, 24, 36].filter((_, i) => (i + j) % 2 === 0)) {
            const d = Math.hypot(x + 0.5 - c, y + 0.5 - j * 6);
            if (y < j * 6 && d < 12) return Math.floor(d / 2.4) % 2 === 0;
          }
        return false;
      }
    ],
    bloom: [
      16,
      16,
      (x, y) =>
        [
          [4, 4],
          [12, 12]
        ].some(([a, b]) => {
          const u = Math.abs(x - a),
            v = Math.abs(y - b);
          return (u + v <= 3 && !(u + v === 3 && u * v === 0) && !(u + v === 0)) || (u === 2 && v === 2 && false);
        })
    ],
    fret: [8, 8, (x, y) => ['#######.', '#.....#.', '#.###.#.', '#.#...#.', '#.#####.', '#.......', '########', '........'][y][x] === '#'],
    stars: [
      16,
      16,
      (x, y) =>
        [
          [3, 3],
          [2, 3],
          [4, 3],
          [3, 2],
          [3, 4],
          [11, 10],
          [10, 10],
          [12, 10],
          [11, 9],
          [11, 11],
          [12, 2],
          [5, 12],
          [15, 6],
          [1, 9]
        ].some(([a, b]) => a === x && b === y)
    ],
    check: [8, 8, (x, y) => x < 4 !== y < 4],
    stripe: [6, 6, (x, y) => (x + y) % 6 < 3],
    dots: [6, 6, (x, y) => x % 6 < 2 && y % 6 < 2]
  };
  for (const [k, [w, h, f]] of Object.entries(TILE)) {
    let d = '';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) d += `M${x} ${y}h1v1h-1z`;
    css += `--t-${k}:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}' shape-rendering='crispEdges'><path d='${d}'/></svg>`)}");`;
  }
  css +=
    '}' +
    Object.keys(A)
      .map(k => `.ic.${k}{-webkit-mask-image:var(--${k});mask-image:var(--${k})}`)
      .join('');
  const st = document.createElement('style');
  st.textContent = css;
  document.head.append(st);

  /* background: slow paint swirl, drawn small and scaled up so it stays chunky and cheap */
  const MOODS = {
    home: ['#c8433f', '#1c6fb0', '#1c2a3a'],
    us: ['#1f7f86', '#22557f', '#182b33'],
    them: ['#a83a3d', '#6d2f55', '#2a1a26'],
    learn: ['#5a4b9c', '#2f6f8f', '#1e2238'],
    win: ['#d08a1d', '#2f8f63', '#1f3029'],
    lose: ['#7c3340', '#3b3f5c', '#1b1d2a']
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  /* m: shader mode, v: speed, c: colour for the still surfaces */
  /* g: group in the picker, q: drawing scale, f: milliseconds between frames */
  const BGS = {
    swirl: { n: 'Paint swirl', g: 'Moving colours', m: 0, v: 1, q: 0.25 },
    drift: { n: 'Slow drift', g: 'Moving colours', m: 1, v: 0.28, q: 0.25 },
    lava: { n: 'Lava lamp', g: 'Moving colours', m: 20, v: 1, c: '#3b1648', q: 1 / 3 },
    silk: { n: 'Red silk', g: 'Moving colours', m: 21, v: 1, c: '#8c2336', q: 0.5 },
    satin: { n: 'Blue silk', g: 'Moving colours', m: 21, v: 1, c: '#22508c', q: 0.5 },
    plasma: { n: 'Retro plasma', g: 'Moving colours', m: 22, v: 1, c: '#2a2350', q: 0.25 },
    checks: { n: 'Drifting checks', g: 'Moving colours', m: 23, v: 1, c: '#2f7a5b', q: 1 / 3 },
    grid: { n: 'Neon grid', g: 'Moving colours', m: 24, v: 1, c: '#1a1038', q: 0.5 },
    stars: { n: 'Night sky', g: 'Moving scenes', m: 4, v: 1, c: '#141b3a', f: 120 },
    aurora: { n: 'Northern lights', g: 'Moving scenes', m: 7, v: 1, c: '#0a1a2c', q: 0.25 },
    rain: { n: 'Rainy night', g: 'Moving scenes', m: 8, v: 1, c: '#1c2836', q: 1 / 3 },
    embers: { n: 'Embers', g: 'Moving scenes', m: 9, v: 1, c: '#2a1210', q: 1 / 3 },
    koi: { n: 'Koi pond', g: 'Moving scenes', m: 25, v: 1, c: '#17505a', q: 1 / 3 },
    lanterns: { n: 'Sky lanterns', g: 'Moving scenes', m: 26, v: 1, c: '#1a1c40', q: 1 / 3 },
    petals: { n: 'Cherry blossom', g: 'Moving scenes', m: 27, v: 1, c: '#5a3358', q: 1 / 3 },
    snow: { n: 'Snowfall', g: 'Moving scenes', m: 28, v: 1, c: '#2b4260', q: 1 / 3 },
    flies: { n: 'Fireflies', g: 'Moving scenes', m: 29, v: 1, c: '#12342c', q: 1 / 3 },
    reef: { n: 'Under the sea', g: 'Moving scenes', m: 30, v: 1, c: '#0f4f78', q: 1 / 3 },
    sea: { n: 'Sunset sea', g: 'Moving scenes', m: 31, v: 1, c: '#43264f', q: 1 / 3 },
    clouds: { n: 'Drifting clouds', g: 'Moving scenes', m: 32, v: 1, c: '#2f6a9c', q: 1 / 3 },
    warp: { n: 'Space flight', g: 'Moving scenes', m: 33, v: 1, c: '#0d1028', q: 1 / 3 },
    green: { n: 'Casino green', g: 'Felt', m: 2, v: 0, c: '#17704a' },
    blue: { n: 'Midnight blue', g: 'Felt', m: 2, v: 0, c: '#1d4478' },
    red: { n: 'Burgundy', g: 'Felt', m: 2, v: 0, c: '#7a2338' },
    purple: { n: 'Royal purple', g: 'Felt', m: 2, v: 0, c: '#4b2f7d' },
    teal: { n: 'Deep teal', g: 'Felt', m: 2, v: 0, c: '#12616b' },
    coal: { n: 'Charcoal', g: 'Felt', m: 2, v: 0, c: '#33383f' },
    wood: { n: 'Dark wood', g: 'Wood and stone', m: 3, v: 0, c: '#6b4027' },
    cherry: { n: 'Cherry wood', g: 'Wood and stone', m: 3, v: 0, c: '#8a3322' },
    plain: { n: 'Plain slate', g: 'Wood and stone', m: 6, v: 0, c: '#25343c' },
    marble: { n: 'Black marble', g: 'Wood and stone', m: 10, v: 0, c: '#23262d' },
    jade: { n: 'Jade', g: 'Wood and stone', m: 10, v: 0, c: '#1c6b55' },
    rose: { n: 'Red marble', g: 'Wood and stone', m: 10, v: 0, c: '#6e2a2c' },
    suits: { n: 'Four suits', g: 'Patterns and scenes', m: 5, v: 0, c: '#8a2b36' },
    waves: { n: 'Waves', g: 'Patterns and scenes', m: 11, v: 0, c: '#1f4a72' },
    deco: { n: 'Art deco', g: 'Patterns and scenes', m: 12, v: 0, c: '#1b2b3d' },
    dusk: { n: 'Mountains at dusk', g: 'Patterns and scenes', m: 13, v: 0, c: '#3a2747' },
    bamboo: { n: 'Bamboo', g: 'Patterns and scenes', m: 14, v: 0, c: '#1d4a35' },
    city: { n: 'City lights', g: 'Patterns and scenes', m: 15, v: 0, c: '#161a33' }
  };
  let bg = 'swirl',
    dirty = true;
  let want = MOODS.home.map(rgb),
    cur = want.map(x => x.slice()),
    moving = true,
    draw = null;
  const cv = document.createElement('canvas');
  cv.id = 'bg';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (gl) {
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    const HEAD = `precision highp float;uniform vec2 r;uniform float t,md,px;uniform vec3 a,b,c,f;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float ns(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y);}
`;
    const FIRST = `      void main(){vec2 g=gl_FragCoord.xy,u=(g-.5*r)/r.y;float d=length(u);vec3 z;
      if(md<1.5){float soft=step(.5,md),w=atan(u.y,u.x)+2.6*(1.-.75*soft)*exp(-d*1.5)+t*.035;vec2 q=vec2(cos(w),sin(w))*d*mix(4.2,2.4,soft);
        for(int i=0;i<4;i++){float k=float(i)+1.;q+=vec2(sin(q.y*1.25+t*.17+k*1.7),cos(q.x*1.1-t*.13+k*2.3))*.62;}
        float m=.5+.5*sin(q.x+.6*q.y),n=.5+.5*cos(q.y*1.2-q.x*.35);m=mix(smoothstep(.43,.57,m),m,soft);n=mix(smoothstep(.55,.68,n),n*.7,soft);z=mix(mix(a,b,m),c,mix(n*.8,.25+n*.5,soft));z*=1.02-.34*d;}
      else if(md<2.5){vec2 p=floor(g/px*.5);float w=h(p)*.5+h(floor(p*vec2(.5,1.)))*.3+ns(p*.035)*.5;z=f*(.8+.26*w);z*=1.24-.62*d;
        }
      else if(md<3.5){vec2 p=g/px;float row=floor(p.y/58.),o=h(vec2(row,3.))*400.,pl=floor((p.x+o)/420.);float gr=ns(vec2(p.x*.012+o,p.y*.34+pl*17.)),fi=ns(vec2(p.x*.05+o,p.y*1.1));
        z=f*(.52+.3*floor(gr*5.)/5.+.1*fi+.13*h(vec2(row,pl)));if(mod(p.y,58.)<2.||mod(p.x+o,420.)<2.)z*=.5;z*=1.12-.5*d;}
      else if(md<4.5){vec2 p=floor(g/px/3.);z=mix(f*.55,f*1.5,smoothstep(0.,1.,g.y/r.y*.7+.12*ns(p*.02)));vec2 i=floor(p/13.),k=p-i*13.;float q=h(i+7.);vec2 at=floor(vec2(h(i),h(i+3.))*11.);
        float on=step(.52,q)*step(length(k-at),q>.93?1.1:.5);z+=on*vec3(1.,.95,.8)*(.42+.3*sin(t*(.25+q*.5)+q*60.));}
      else if(md<6.5){z=f*(1.12-.5*d);}
      else if(md<7.5){float y=g.y/r.y;z=mix(vec3(.05,.13,.2),vec3(.02,.05,.13),y);for(int i=0;i<3;i++){float k=float(i),x=u.x*1.3+k*.7,e=y-(.3+.13*k+.11*sin(x*1.7+t*.11+k*2.)+.05*sin(x*3.9-t*.08+k));
        z+=mix(vec3(.1,.8,.5),vec3(.42,.3,.85),k*.5)*smoothstep(0.,.07,e)*exp(-max(e,0.)*5.5)*(.6+.5*ns(vec2(x*9.+t*.12,k*5.)))*.42;}}
      else if(md<8.5){vec2 p=floor(g/px/3.);z=f*mix(.6,1.35,g.y/r.y);for(int i=0;i<2;i++){float k=float(i),o=h(vec2(p.x,k+2.)),L=60.+30.*k,e=fract(p.y/L+t*(.55+.35*o)*(1.-.3*k)+o*9.);z+=vec3(.45,.6,.75)*step(.86,h(vec2(p.x,k)))*step(e,.13)*(.34-.14*k)*(1.-e*5.);}z*=1.1-.35*d;}
      else if(md<9.5){vec2 p=floor(g/px/3.);float y=g.y/r.y;z=f*mix(1.9,.55,smoothstep(0.,.8,y+.12*ns(vec2(p.x*.03,t*.15))));for(int i=0;i<2;i++){float k=float(i);vec2 q2=vec2(p.x+floor(4.*sin(t*.4+p.y*.03+k*3.)),p.y-floor(t*(5.+4.*k)));vec2 c2=floor(q2/19.),s=q2-c2*19.;float o=h(c2+k*17.);vec2 at=floor(vec2(h(c2+1.),h(c2+5.))*17.);
        z+=vec3(1.,.5,.14)*step(.68,o)*step(length(s-at),o>.92?1.1:.5)*(1.-y*.85)*(.65+.35*sin(t*2.+o*50.));}}
      else if(md<10.5){vec2 p=g/px*.0034;float w=ns(p*1.3+3.)*2.2+ns(p*3.1)*.9,n=ns(p*2.+w)+.5*ns(p*5.+w*1.3)+.22*ns(p*13.),v=pow(1.-abs(n-.86)*1.5,18.),v2=pow(1.-abs(ns(p*3.4-w)-.5)*1.4,26.);
        z=f*(.68+.42*ns(p*2.6+w))+mix(vec3(.9,.72,.42),vec3(.75,.95,.85),step(f.r,f.g-.05))*(clamp(v,0.,1.)*.27+clamp(v2,0.,1.)*.1);z*=1.12-.55*d;}
      else if(md<11.5){vec2 p=floor(g/px/2.)*2.;float R=44.,b0=floor(p.y/(R*.5))-2.,q3=-1.;for(int i=0;i<4;i++){float j=b0+float(i);vec2 c3=vec2(mod(p.x-mod(j,2.)*R+R,2.*R)-R,p.y-j*R*.5);float e=length(c3)/R;if(q3<0.&&e<1.&&c3.y>=0.)q3=e;}
        z=f*(.82+.3*step(.5,fract(max(q3,0.)*3.5)));z*=1.12-.55*d;}
      else if(md<12.5){vec2 p=floor(g/px/2.)*2.;vec2 c4=abs(mod(p,vec2(96.,144.))-vec2(48.,72.))/vec2(48.,72.);float e=c4.x+c4.y,l=step(fract(e*5.),.14);z=f*(.85+.18*step(1.,e));z=mix(z,vec3(.86,.66,.32),l*.36);z*=1.12-.6*d;}
      else if(md<13.5){vec2 p=floor(g/px/4.)*4.;vec2 s=p*px/r;float x=p.x*px/r.y;z=mix(vec3(.72,.33,.25),vec3(.13,.12,.3),smoothstep(.25,.95,s.y+.02*h(p)));float sd=length(vec2(x-r.x/r.y*.68,s.y-.56));z=mix(z,vec3(.95,.62,.34),step(sd,.085));z+=vec3(.3,.12,.05)*exp(-sd*5.);
        for(int i=0;i<4;i++){float k=float(i),e=.55-.13*k+.2*(ns(vec2(x*(2.+k*.9)+k*9.,k))-.5)+.05*ns(vec2(x*13.+k*5.,k));if(s.y<e)z=mix(vec3(.38,.2,.33),vec3(.07,.07,.14),k/3.);}z*=.92;}
      else if(md<14.5){vec2 p=floor(g/px/3.)*3.;z=f*mix(.5,1.1,g.y/r.y);for(int i=0;i<3;i++){float k=float(i),W=150.-28.*k,c5=floor((p.x+k*61.)/W),o=h(vec2(c5,k+4.)),w5=11.+7.*k,x=p.x+k*61.-c5*W-20.-o*(W-60.);
        if(x>0.&&x<w5*2.){float sh=1.-abs(x/w5-.8)*.6,y=mod(p.y+o*300.,120.+30.*k);z=f*(.62+.32*k)*(.75+.6*sh);if(y<3.)z*=.5;else if(y<7.)z*=1.3;}}z*=1.02-.45*d;}
      else{vec2 p=floor(g/px/4.);float y=p.y*4.*px/r.y;z=mix(vec3(.3,.17,.33),vec3(.05,.06,.17),smoothstep(.1,.9,y));for(int i=0;i<3;i++){float k=float(i),W=20.-3.*k,c6=floor((p.x+k*7.)/W),o=h(vec2(c6,k+8.)),e=(.62-.17*k)*(.5+.5*o);
        if(y<e){vec2 w6=vec2(mod(p.x+k*7.,W),p.y);z=mix(vec3(.16,.14,.28),vec3(.05,.06,.13),k*.5);if(mod(w6.x,3.)==1.&&mod(w6.y,4.)<2.&&w6.x>0.&&w6.x<W-1.)z=mix(z,vec3(1.,.76,.38),step(.66,h(vec2(p.x+k*31.,floor(p.y/4.))))*(.22+.13*k));}}z*=1.05-.3*d;}
      gl_FragColor=vec4(z,1.);}`;
    /* p is the pixel, three screen pixels wide. y runs from 0 at the bottom to 1 at the top. x is centred. */
    const SECOND = `void main(){vec2 g=gl_FragCoord.xy,u=(g-.5*r)/r.y,p=floor(g/px/3.);float d=length(u),y=g.y/r.y,x=u.x,A=r.x/r.y,H=r.y/px/3.;vec3 z=f;
      if(md<20.5){float s=0.;for(int i=0;i<9;i++){float k=float(i),q=.1+.1*h(vec2(k,3.));vec2 at=vec2((h(vec2(k,1.))-.5)*A*.95+.05*sin(t*.13+k),.68*sin(t*(.05+.06*h(vec2(k,2.)))+k*2.4));vec2 e=u-at;e.y*=.8;s+=q*q*.8/dot(e,e);}
        z=mix(f*.6,f*1.25,y);vec3 hot=mix(vec3(.93,.36,.24),vec3(.72,.2,.5),y);z=mix(z,hot*.72,step(1.,s));z=mix(z,hot*.9,step(1.5,s));z=mix(z,hot*1.04,step(2.6,s));z*=1.05-.25*d;}
      else if(md<21.5){vec2 q=u*2.3;for(int i=0;i<4;i++){float k=float(i);q+=.42*vec2(sin(q.y*1.7+t*.11+k*1.9),cos(q.x*1.5-t*.08+k*2.6));}float w=.5+.5*sin(q.x*3.1+q.y*2.2);z=f*(.55+.55*w*w)+vec3(1.,.85,.8)*.13*pow(w,14.);z*=1.12-.4*d;}
      else if(md<22.5){float v=sin(x*4.+t*.27)+sin(u.y*5.-t*.21)+sin((x+u.y)*3.6+t*.17)+sin(d*7.-t*.3);v=floor((v*.125+.5)*12.)/12.;float w=.5+.5*sin(v*9.+t*.12);z=mix(vec3(.15,.13,.38),vec3(.62,.2,.48),w);z=mix(z,vec3(.12,.5,.58),smoothstep(.45,1.,.5+.5*sin(v*6.-t*.09+2.)));z*=1.05-.35*d;}
      else if(md<23.5){vec2 q=mat2(.88,.48,-.48,.88)*u*6.5+vec2(t*.2,t*.11);q+=.16*sin(q.yx*.8+t*.25);float e=mod(floor(q.x)+floor(q.y),2.);z=f*mix(.72,.98,e)*(1.2-.6*d);}
      else if(md<24.5){float hz=.52;if(y<hz){float e=hz-y,Z=.16/e,gx=abs(fract(x*Z*2.6)-.5),gz=abs(fract(Z*1.9+t*.32)-.5),wx=.018*Z*1.6+.012,wz=.02*Z*Z*.55+.02;float l=max(smoothstep(.5-wx,.5,gx),smoothstep(.5-wz,.5,gz));l*=smoothstep(0.,.12,e);z=mix(f*.7,f*1.2,e*2.);z+=mix(vec3(.75,.2,.6),vec3(.2,.55,.85),e*1.9)*l*.55;z+=vec3(.5,.15,.4)*exp(-e*26.)*.6;}
        else{float e=y-hz;z=mix(vec3(.36,.1,.36),f*.55,smoothstep(0.,.36,e));z+=vec3(.8,.85,1.)*step(.9965,h(p+3.))*.5*smoothstep(.05,.2,e)*(.6+.4*sin(t*.8+h(p)*40.));float s=length(vec2(x,e-.09));if(s<.2&&(e>.17||mod(e*46.-t*.25,1.)>.05+.5*(1.-e/.17)))z=mix(vec3(.85,.25,.45),vec3(.95,.66,.32),clamp(e*3.4,0.,1.))*.88;}}
      else if(md<25.5){vec2 v=(p+.5)*3.*px/r.y-.5*r/r.y;z=f*(.74+.3*ns(v*5.+t*.07)+.1*ns(v*16.-t*.12));
        for(int i=0;i<4;i++){float k=float(i),w=t*(.075+.02*k)+k*1.9;vec2 at=vec2(sin(w)*A*.44,cos(w*1.37+k)*.4),dv=normalize(vec2(cos(w)*A*.44,-sin(w*1.37+k)*.55)+.0001),l=v-at;l=vec2(dot(l,dv),dot(l,vec2(-dv.y,dv.x)));vec2 sh=l;l.y+=sin(l.x*34.+t*3.2+k)*.007*smoothstep(.05,-.09,l.x);float n=l.x/.075,bw=.021*sqrt(max(0.,1.-n*n))*(1.-.3*step(n,0.)*-n);
          float body=step(abs(l.y),bw)*step(abs(n),1.),tail=step(-.108,l.x)*step(l.x,-.062)*step(abs(l.y),(-.056-l.x)*.42),fin=step(abs(l.x-.022),.012)*step(abs(l.y),.034-.6*abs(l.x-.03));
          if(max(tail,fin)>.5)z=mix(z,vec3(.93,.8,.72),.62);if(body>.5)z=mix(vec3(.94,.9,.84),k==2.?vec3(.95,.72,.3):vec3(.9,.36,.16),step(.47,ns(vec2(n*2.1+k*7.,l.y*30.+k))));}
        for(int i=0;i<6;i++){float k=float(i),T=t*.13+h(vec2(k,9.)),id=floor(T),e=fract(T);vec2 at=vec2((h(vec2(id,k))-.5)*A,h(vec2(k+3.,id))-.5);float l=length(v-at);z+=vec3(.5,.75,.72)*(1.-e)*.3*(step(abs(l-e*.34),.004)+step(abs(l-e*.2),.003));}
        for(int i=0;i<7;i++){float k=float(i),q=.05+.035*h(vec2(k,4.));vec2 at=vec2((h(vec2(k,6.))-.5)*A*1.05,(h(vec2(k,7.))-.5)*.98);at+=.006*sin(t*.4+vec2(k,k*2.));vec2 e=v-at;float an=atan(e.y,e.x)+k*2.;if(length(e)<q&&abs(sin(an*.5))>.12)z=vec3(.16,.42,.26)*(.8+.28*step(.5,fract(an*1.6))+.2*step(length(e),q*.82));}z*=1.04-.3*d;}
      else if(md<26.5){z=mix(vec3(.24,.17,.33),f*.6,smoothstep(0.,.8,y+.03*h(p)));z+=vec3(.9,.9,1.)*step(.9975,h(p+11.))*.45*y;vec2 v=(p+.5)*3.*px/r.y-vec2(.5*A,0.);
        for(int i=0;i<18;i++){float k=float(i),s=mix(.45,1.25,fract(k*.37+.1)),o=h(vec2(k,2.)),yy=fract(o+t*.011*(.5+s))*1.35-.18;vec2 at=vec2((h(vec2(k,5.))-.5)*A*1.05+.018*sin(t*.3+k*2.),yy),e=(v-at)/(.03*s);float fl=.88+.12*sin(t*2.3+k*5.);z+=vec3(.95,.42,.14)*exp(-dot(e,e)*.22)*.32*s*fl;
          float w=.78+.2*e.y*step(e.y,.6);if(abs(e.x)<w&&abs(e.y)<1.05){z=mix(vec3(1.,.74,.34),vec3(.82,.3,.16),smoothstep(-1.,1.05,e.y))*mix(.62,1.,s*.8)*fl;if(e.y<-.82)z*=.55;}}
        float hl=.1+.1*ns(vec2(v.x*3.,1.))+.02*ns(vec2(v.x*18.,2.));if(y<hl)z=vec3(.055,.05,.11);}
      else if(md<27.5){z=mix(f*.62,f*1.18,y);z+=vec3(.2,.08,.12)*exp(-length(u-vec2(-.45*A,.5))*2.2);for(int i=0;i<4;i++){float k=float(i),S=36.-5.*k;vec2 q=p+vec2(floor(t*(5.-k)+7.*sin(t*.35+p.y*.022+k*2.)),floor(t*(7.5-1.4*k)));vec2 ce=floor(q/S),s=q-ce*S;float o=h(ce+k*13.);vec2 at=floor(vec2(h(ce+1.),h(ce+5.))*(S-9.))+4.;vec2 e=s-at;float w=t*1.3+o*40.,cs=cos(w),sn=sin(w);e=vec2(e.x*cs+e.y*sn,(e.y*cs-e.x*sn)*1.8);
          float sz=4.1-.75*k;z=mix(z,mix(vec3(.98,.7,.79),vec3(.86,.45,.6),step(0.,e.y))*(1.-.13*k),step(.6,o)*step(length(e),sz));}z*=1.06-.3*d;}
      else if(md<28.5){z=mix(f*1.45,f*.55,y);for(int j=0;j<2;j++){float k=float(j),e=.3-.12*k+.16*(ns(vec2(x*(1.8+k)+k*8.,k+2.))-.5);if(y<e)z=mix(vec3(.38,.5,.66),vec3(.6,.7,.82),k)*(.72+.25*smoothstep(e-.16,e,y));
          float W=17.-3.*k,c6=floor((p.x+k*5.)/W),o=h(vec2(c6,k+8.)),mx=(c6+.5)*W-k*5.,xx=(mx*3.*px-.5*r.x)/r.y,b0=.3-.12*k+.16*(ns(vec2(xx*(1.8+k)+k*8.,k+2.))-.5)-.015,th=(.09+.07*o)*(1.-.15*k),v=(y-b0)/th;if(o>.4&&v>0.&&v<1.){float ww=(1.-v)*W*.34*(.72+.28*fract((1.-v)*3.));if(abs(p.x+.5-mx)<ww)z=mix(vec3(.13,.24,.31),vec3(.1,.18,.25),k)+.16*step(.8,fract(v*3.))*step(p.x+.5,mx);}}
        for(int i=0;i<4;i++){float k=float(i),S=25.-4.*k;vec2 q=p+vec2(floor(5.*sin(t*.3+p.y*.02+k*2.)+t*(1.+k)),floor(t*(13.-2.6*k)));vec2 ce=floor(q/S),s=q-ce*S;float o=h(ce+k*19.);vec2 at=floor(vec2(h(ce+1.),h(ce+5.))*(S-4.))+1.;z+=vec3(.8,.88,.95)*step(.45,o)*step(length(s-at),k<1.?1.5:k<2.?1.1:.5)*(.62-.1*k);}z*=1.02-.22*d;}
      else if(md<29.5){z=mix(f*1.35,f*.42,smoothstep(0.,.9,y));for(int i=0;i<3;i++){float k=float(i),W=74.-16.*k,c6=floor((p.x+k*31.)/W),o=h(vec2(c6,k+3.)),xx=p.x+k*31.-c6*W-8.-o*(W-24.),w=4.+3.*k+2.*ns(vec2(p.y*.05,c6))+6.*exp(-y*14.);if(xx>-w*.5&&xx<w)z=f*(.78-.24*k)*(1.-.2*step(w*.4,xx));}
        vec2 v=(p+.5)*3.*px/r.y-vec2(.5*A,0.);for(int i=0;i<20;i++){float k=float(i);vec2 at=vec2((h(vec2(k,1.))-.5)*A+.07*sin(t*.21+k*3.)+.03*sin(t*.53+k),.08+.72*h(vec2(k,2.))+.05*sin(t*.27+k*5.));float l=length(v-at),bl=smoothstep(.1,.9,.5+.5*sin(t*(.6+.5*h(vec2(k,4.)))+k*7.));z+=bl*(vec3(.6,.8,.25)*exp(-l*l*900.)*.42+vec3(.95,1.,.55)*step(l,.0042));}
        float bg=.035+.07*h(vec2(floor(p.x/2.+.6*sin(t*.5+y*20.)),6.))+.04*ns(vec2(p.x*.04,1.));if(y<bg)z=f*.32+f*.35*step(bg-.012,y);}
      else if(md<30.5){z=mix(f*.42,f*1.42,y);float ry=ns(vec2((x+u.y*.35)*6.,t*.14))*ns(vec2((x+u.y*.35)*13.+4.,t*.2));z+=vec3(.35,.6,.6)*smoothstep(.2,.7,ry)*y*.55;
        for(int i=0;i<3;i++){float k=float(i),S=34.-7.*k;vec2 q=p+vec2(floor(2.5*sin(t*1.1+p.y*.05+k*2.)),-floor(t*(9.-2.*k)));vec2 ce=floor(q/S),s=q-ce*S;float o=h(ce+k*23.);vec2 at=floor(vec2(h(ce+1.),h(ce+5.))*(S-10.))+5.;float l=length(s-at),R=4.-k;z+=vec3(.6,.85,.95)*step(.72,o)*(step(abs(l-R),.55)*.34+step(length(s-at-vec2(-R*.3,R*.3)),.7)*.4);}
        for(int i=0;i<5;i++){float k=float(i),dr=mod(k,2.)*2.-1.,L=A+.4,xx=mod(h(vec2(k,3.))*L+dr*t*(.018+.012*h(vec2(k,8.))),L)-L*.5,yy=.3+.55*h(vec2(k,6.))+.015*sin(t*.6+k);vec2 e=(vec2(x,y)-vec2(xx,yy))*vec2(dr,1.)/(.022+.012*h(vec2(k,9.)));float bd=e.x*e.x*.42+e.y*e.y*1.5,tl=step(-2.5,e.x)*step(e.x,-1.25)*step(abs(e.y),(-e.x-1.1)*.6+.08*sin(t*5.+k));vec3 co=mod(k,3.)<1.?vec3(.95,.6,.25):mod(k,3.)<2.?vec3(.95,.82,.4):vec3(.55,.75,.95);if(bd<1.||tl>.5){z=mix(z,co,.78);if(abs(e.x-.35)<.17&&bd<1.)z=mix(z,vec3(1.),.55);if(length(e-vec2(1.,.18))<.17)z=vec3(.06,.1,.18);}}
        float W=26.,c6=floor(p.x/W),o=h(vec2(c6,2.)),sw=p.x-c6*W-W*.5-2.5*sin(t*.7+p.y*.09+c6)*y*5.;if(o>.35&&y<.09+.2*o&&abs(sw+2.*sin(p.y*.35+c6))<2.1-y*3.)z=mix(vec3(.07,.3,.28),vec3(.13,.46,.34),o);float bg=.035+.03*ns(vec2(p.x*.05,3.));if(y<bg)z=vec3(.5,.44,.33)*(.55+.12*h(p));}
      else if(md<31.5){float hz=.45,sx=x-.0;if(y>hz){float e=y-hz;z=mix(vec3(.88,.45,.28),vec3(.42,.2,.4),smoothstep(0.,.22,e));z=mix(z,f*.62,smoothstep(.15,.55,e));float cl=ns(vec2(x*3.+t*.015,floor(e*34.)*.6))*.7+ns(vec2(x*9.+t*.02,floor(e*34.)))*.3;z+=vec3(.3,.12,.1)*step(.62,cl)*smoothstep(.42,.05,e)*.6;float s=length(vec2(sx,e+.02));z+=vec3(.4,.2,.08)*exp(-s*6.);if(s<.15)z=vec3(1.,.78,.42);z*=.9;}
        else{float e=hz-y,rw=floor(pow(e,.62)*42.),dp=rw/42.;z=mix(vec3(.6,.28,.3),f*.5,smoothstep(0.,.55,e));float w=ns(vec2(x*(26.-30.*dp)+rw*7.+t*(.35+.2*h(vec2(rw,1.)))*(mod(rw,2.)*2.-1.),rw*3.));z*=.82+.26*w;float gl2=smoothstep(.1+e*.55,0.,abs(sx+(w-.5)*.1));z=mix(z,vec3(1.,.68,.36)*.9,step(.46,w)*gl2*(.85-e*.7));}}
      else if(md<32.5){z=mix(f*1.4,f*.62,y);for(int i=0;i<4;i++){float k=float(i),S=74.+30.*k;vec2 q=p+vec2(floor(t*(1.+1.3*k)),29.*k);float rw=floor(q.y/(S*.62));q.x+=h(vec2(rw,k+1.))*S*3.;vec2 ce=vec2(floor(q.x/S),rw),s=q-ce*vec2(S,S*.62);float o=h(ce+k*13.);if(o>.5){float bs=S*(.1+.14*h(ce+4.)),up=0.,in1=0.,in2=0.;
          for(int j=0;j<5;j++){float n=float(j),R=S*(.075+.075*h(ce+n*3.+k))*(1.25-.24*abs(n-2.));vec2 at=vec2(S*(.5+(n-2.)*.135),bs+R*.35);float l=length(s-at),l2=length(s-at-vec2(-R*.22,R*.26));in1=max(in1,step(l,R));in2=max(in2,step(l2,R*.8));}
          if(s.y>bs&&in1>.5)z=mix(z,in2>.5?vec3(.86,.91,.95):vec3(.6,.72,.84),.34+.16*k);}}z*=.94-.18*d;}
      else{z=mix(f*1.3,f*.35,smoothstep(0.,.9,d));z+=vec3(.16,.06,.22)*pow(ns(u*2.2+vec2(t*.01,3.)),2.)*.7+vec3(.03,.1,.2)*ns(u*3.+9.);vec2 v=(p+.5)*3.*px/r.y-.5*r/r.y;for(int i=0;i<100;i++){float k=float(i),T=h(vec2(k,3.))+t*.05,id=floor(T),e=1.-fract(T);vec2 at=(vec2(h(vec2(k*1.73+id*3.1,id*2.3+.37*k)),h(vec2(id*1.9+k*.71,k*2.17+5.)))-.5)*vec2(A,1.)*.36/(e+.03);float br=min(1.,1.5*(1.-e));vec2 l=abs(v-at);if(max(l.x,l.y)<.0026+.0065*(1.-e)*(1.-e))z+=mix(vec3(.75,.85,1.),vec3(1.,.85,.65),step(.7,h(vec2(k,8.))))*br;}}
      gl_FragColor=vec4(z,1.);}`;
    const build = body => {
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, HEAD + body));
      gl.bindAttribLocation(pr, 0, 'p');
      gl.linkProgram(pr);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(pr, n);
      return { pr, r: U('r'), t: U('t'), mix: ['a', 'b', 'c'].map(U), md: U('md'), px: U('px'), f: U('f') };
    };
    /* the first program holds the original backgrounds. The second is built only when one of its own is shown. */
    const progs = [build(FIRST), null];
    draw = (t, k = bg, W = innerWidth, H = innerHeight) => {
      const B = BGS[k],
        n = B.m >= 20 ? 1 : 0,
        U = (progs[n] = progs[n] || build(SECOND)),
        q = B.q || Math.min(1, devicePixelRatio || 1),
        w = Math.ceil(W * q),
        h = Math.ceil(H * q);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.useProgram(U.pr);
      gl.uniform2f(U.r, w, h);
      gl.uniform1f(U.t, t);
      gl.uniform1f(U.md, B.m);
      gl.uniform1f(U.px, q);
      gl.uniform3fv(U.f, rgb(B.c || '#000000'));
      cur.forEach((x, i) => gl.uniform3fv(U.mix[i], x));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0,
    clock = 20;
  // with nobody touching the page the background slows right down, to save the battery
  let touched = 0;
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel'])
    addEventListener(
      e,
      () => {
        touched = performance.now();
      },
      { passive: true, capture: true }
    );
  const still = () => !moving || calm.matches;
  function frame(now) {
    requestAnimationFrame(frame);
    const B = BGS[bg];
    if (!draw || document.hidden || now - last < (now - touched > 20000 ? 160 : B.f || 33)) return;
    const dt = Math.min(0.15, (now - last) / 1000);
    last = now;
    let ch = dirty;
    if (B.m < 2)
      cur.forEach((x, i) =>
        x.forEach((v, j) => {
          const d = want[i][j] - v;
          if (Math.abs(d) > 0.002) {
            x[j] += d * (still() ? 1 : 0.055);
            ch = true;
          }
        })
      );
    const size = innerWidth + 'x' + innerHeight + devicePixelRatio;
    if (size !== frame.w) {
      frame.w = size;
      ch = true;
    }
    if (!still() && B.v) {
      clock += dt * B.v;
      ch = true;
    }
    if (ch) {
      dirty = false;
      draw(clock);
    }
  }
  const layer = document.createElement('div');
  layer.id = 'bgs';
  layer.setAttribute('aria-hidden', 'true');
  cv.after(layer);
  function setBg(k) {
    bg = BGS[k] ? k : 'swirl';
    dirty = true;
    layer.hidden = bg !== 'suits';
    document.documentElement.style.background = BGS[bg].c || '#1c2a3a';
  }
  let thumbs = null;
  function thumb(k) {
    if (!draw) return '';
    if (!thumbs) {
      thumbs = {};
      for (const x in BGS) {
        draw(21, x, 480, 300);
        thumbs[x] = cv.toDataURL();
      }
      dirty = true;
      frame.w = '';
      draw(clock);
    }
    return thumbs[k];
  }
  requestAnimationFrame(frame);

  return {
    BGS,
    setBg,
    thumb,
    still,
    mood: m => {
      want = MOODS[m].map(rgb);
    },
    set: o => {
      moving = o.motion;
      document.body.classList.toggle('still', !o.motion);
      document.body.classList.toggle('crt', o.crt);
    }
  };
})();
