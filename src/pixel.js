/* Pixel art, moving background, sound. All original and drawn from the data below. */
const Pixel = (() => {
  const A = {
    su0: ['....#....', '...###...', '..#####..', '.#######.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
    su1: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    su2: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    su3: ['...###...', '..#####..', '..#####..', '.##.#.##.', '#########', '#########', '.##.#.##.', '....#....', '...###...'],
    aJ: ['.........##..', '........###..', '..########...', '.#########...', '.##########..', '...#######...', '...#.###.#...', '...#######...', '...###.###...', '....#####....', '..#########..', '.####.#.####.', '.####.#.####.'],
    aQ: ['......#......', '..#..###..#..', '..##.###.##..', '..#########..', '..#########..', '.##.#####.##.', '.##.#.#.#.##.', '.##.#####.##.', '.##.##.##.##.', '.###.###.###.', '..#########..', '.###.###.###.', '.####.#.####.'],
    aK: ['#....###....#', '##..#####..##', '#############', '#############', '.###########.', '.............', '..#########..', '..##.###.##..', '..#########..', '..#.......#..', '..#########..', '...#######...', '....#####....'],
    aX: ['.##.......##.', '####..#..####', '##.##.#.##.##', '....#####....', '..#########..', '.###########.', '.............', '..#########..', '..##.###.##..', '..#########..', '..##.....##..', '...#######...', '....#####....']
  };
  Object.assign(A, {
    shield: ['######.######', '######.######', '######.######', '######.######', '######.######', '.............', '######.######', '######.######', '.#####.#####.', '.#####.#####.', '..####.####..', '...###.###...', '.....#.#.....'],
    sword: ['..........###', '.........####', '........####.', '.......####..', '......####...', '.....####....', '##..####.....', '.##.###......', '..###........', '...###.......', '..#.###......', '.##...#......', '##...........'],
    what: ['...######...', '..########..', '.###....###.', '.###....###.', '........###.', '......####..', '.....###....', '.....###....', '............', '.....###....', '.....###....', '............'],
    crown: ['#....#....#', '##..###..##', '###########', '###########', '.#########.'],
    iBg: ['#############', '#...........#', '#.......##..#', '#..#....##..#', '#.###.......#', '#.####..#...#', '#######.###.#', '#############', '#############'],
    iFs: ['####...####', '####...####', '##.......##', '##.......##', '...........', '...........', '...........', '##.......##', '##.......##', '####...####', '####...####'],
    iSn: ['....#....#..', '...##..#..#.', '.####...#..#', '#####.#..#.#', '#####.#..#.#', '#####.#..#.#', '.####...#..#', '...##..#..#.', '....#....#..'],
    iMu: ['....#.......', '...##.......', '.####.#...#.', '#####..#.#..', '#####...#...', '#####..#.#..', '.####.#...#.', '...##.......', '....#.......']
  });
  Object.assign(A, {'zh': ['..#....#............#......#..........#....#####...', '..#....#............#......#..........#....#...#...', '..#...#########.....#..#########....######.#...#...', '#####.#...........#####...............#....#...#...', '..#..#....#.........#.................#....#...#...', '..#....#..#.##......#...#.....#......###...#...#...', '..#....#..##.#......#...#.....#......##.#..#...#...', '..###..####..#......###.#....#.......##.#..#...#...', '###..###..#..#....###....#...#......#.#....#...#...', '..#....#..#.##......#....#...#......#.#....#...#...', '..#....#..#.........#.......#.........#...#....#...', '..#....#..#.........#.......#.........#...#....#..#', '..#....#......#.....#.......#.........#..#.....#..#', '.##.....#######....##.###########.....#.#.......###'], 'mask': ['##.........##', '####.....####', '#############', '#############', '##...###...##', '##...###...##', '###.#####.###', '.#####.#####.', '..###...###..'], 'trophy': ['..#########..', '#############', '#.#########.#', '#.#########.#', '.###########.', '...#######...', '....#####....', '.....###.....', '......#......', '......#......', '....#####....', '...#######...'], 'gear': ['.....###.....', '.##..###..##.', '.###########.', '..#########..', '..###...###..', '####.....####', '####.....####', '####.....####', '..###...###..', '..#########..', '.###########.', '.##..###..##.', '.....###.....'], 'book': ['####.....####', '######.######', '#....#.#....#', '######.######', '#....#.#....#', '######.######', '#....#.#....#', '######.######', '..####.####..', '....##.##....'], 'target': ['....#####....', '..###...###..', '.##.......##.', '.#...###...#.', '##..#####..##', '#...#####...#', '##..#####..##', '.#...###...#.', '.##.......##.', '..###...###..', '....#####....'], 'bulb': ['...#####...', '..#######..', '.#########.', '.#########.', '.#########.', '..#######..', '...#####...', '...........', '...#####...', '...#####...', '....###....'], 'chart': ['..........###', '..........###', '.....###..###', '.....###..###', '.....###..###', '###..###..###', '###..###..###', '###..###..###', '.............', '#############'], 'iL': ['......#', '....###', '..#####', '#######', '..#####', '....###', '......#'], 'iR': ['#......', '###....', '#####..', '#######', '#####..', '###....', '#......'], 'play': ['##.......', '####.....', '######...', '########.', '#########', '########.', '######...', '####.....', '##.......'], 'check': ['..........##', '.........###', '........###.', '##.....###..', '###...###...', '.###.###....', '..#####.....', '...###......', '....#.......'], 'star': ['......#......', '......#......', '.....###.....', '.....###.....', '#############', '.###########.', '..#########..', '...#######...', '...#######...', '..####.####..', '..##.....##..', '.##.......##.'], 'cards': ['#######......', '#######......', '#####........', '####.########', '####.########', '####.########', '####.########', '####.########', '####.########', '.....########', '.....########', '.....########'], 'up': ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '....###....', '....###....', '....###....', '....###....', '....###....'], 'down': ['.....###.....', '.....###.....', '.....###.....', '...#######...', '....#####....', '.....###.....', '......#......', '##.........##', '##.........##', '#############', '#############'], 'pals': ['..###...###..', '..###...###..', '..###...###..', '.............', '.#####.#####.', '######.######', '######.######', '######.######']});
A.iX = ['##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##'];
A.tractor = ['..........##....', '.#######..##....', '.#.....#..##....', '.#.....#..##....', '.#.....#..##....', '.#.....########.', '.#.....########.', '################', '################', '##....##########', '#.####.####...##', '.######.##.###.#', '.##..##.##.###.#', '.##..##.##.###..', '.######....###..', '..####..........'];
  let css = ':root{';
  for (const [k, m] of Object.entries(A)) { let p = ''; m.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === '#') { let w = 1; while (l[x + w] === '#') w++; p += `M${x} ${y}h${w}v1h-${w}z`; x += w; } }); css += `--${k}:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${m[0].length} ${m.length}' shape-rendering='crispEdges'><path d='${p}'/></svg>`)}");`; }
  // one tile for the card-back background: four small suits inside a dotted lattice
  { let p = ''; const put = (k, X, Y) => A[k].forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === '#') p += `M${X + x} ${Y + y}h1v1h-1z`; }); put('su0', 3, 3); put('su1', 19, 3); put('su3', 3, 19); put('su2', 19, 19); for (let i = 0; i < 32; i += 2) p += `M${i} 15h1v1h-1zM15 ${i}h1v1h-1zM${i} 31h1v1h-1zM31 ${i}h1v1h-1z`; css += `--tile:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='32' height='32' shape-rendering='crispEdges'><path d='${p}'/></svg>`)}");`; }
  /* card backs: a repeating tile each, tinted in the style sheet */
  const TILE = {
    lattice: [8, 8, (x, y) => (x + y) % 8 === 0 || (x - y + 8) % 8 === 0], diamond: [12, 12, (x, y) => Math.floor(Math.abs(x - 5.5) + Math.abs(y - 5.5)) % 4 < 2],
    wave: [24, 12, (x, y) => { for (let j = 4; j >= 0; j--) for (const c of [-12, 0, 12, 24, 36].filter((_, i) => (i + j) % 2 === 0)) { const d = Math.hypot(x + .5 - c, y + .5 - j * 6); if (y < j * 6 && d < 12) return Math.floor(d / 2.4) % 2 === 0; } return false; }],
    bloom: [16, 16, (x, y) => [[4, 4], [12, 12]].some(([a, b]) => { const u = Math.abs(x - a), v = Math.abs(y - b); return u + v <= 3 && !(u + v === 3 && u * v === 0) && !(u + v === 0) || (u === 2 && v === 2 && false); })],
    fret: [8, 8, (x, y) => ['#######.', '#.....#.', '#.###.#.', '#.#...#.', '#.#####.', '#.......', '########', '........'][y][x] === '#'],
    stars: [16, 16, (x, y) => [[3, 3], [2, 3], [4, 3], [3, 2], [3, 4], [11, 10], [10, 10], [12, 10], [11, 9], [11, 11], [12, 2], [5, 12], [15, 6], [1, 9]].some(([a, b]) => a === x && b === y)],
    check: [8, 8, (x, y) => (x < 4) !== (y < 4)], stripe: [6, 6, (x, y) => (x + y) % 6 < 3], dots: [6, 6, (x, y) => x % 6 < 2 && y % 6 < 2]
  };
  for (const [k, [w, h, f]] of Object.entries(TILE)) { let d = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) d += `M${x} ${y}h1v1h-1z`; css += `--t-${k}:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}' shape-rendering='crispEdges'><path d='${d}'/></svg>`)}");`; }
  css += '}' + Object.keys(A).map(k => `.ic.${k}{-webkit-mask-image:var(--${k});mask-image:var(--${k})}`).join('');
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  /* background: slow paint swirl, drawn small and scaled up so it stays chunky and cheap */
  const MOODS = { home: ['#c8433f', '#1c6fb0', '#1c2a3a'], us: ['#1f7f86', '#22557f', '#182b33'], them: ['#a83a3d', '#6d2f55', '#2a1a26'], learn: ['#5a4b9c', '#2f6f8f', '#1e2238'], win: ['#d08a1d', '#2f8f63', '#1f3029'], lose: ['#7c3340', '#3b3f5c', '#1b1d2a'] };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  /* m: shader mode, v: speed, c: colour for the still surfaces */
  /* g: group in the picker, q: drawing scale, f: milliseconds between frames */
  const BGS = {
    swirl: { n: 'Paint swirl', g: 'Moving', m: 0, v: 1, q: .25 }, drift: { n: 'Slow drift', g: 'Moving', m: 1, v: .28, q: .25 }, stars: { n: 'Night sky', g: 'Moving', m: 4, v: 1, c: '#141b3a', f: 120 },
    aurora: { n: 'Northern lights', g: 'Moving', m: 7, v: 1, c: '#0a1a2c', q: .25 }, rain: { n: 'Rainy night', g: 'Moving', m: 8, v: 1, c: '#1c2836', q: 1 / 3 }, embers: { n: 'Embers', g: 'Moving', m: 9, v: 1, c: '#2a1210', q: 1 / 3 },
    green: { n: 'Casino green', g: 'Felt', m: 2, v: 0, c: '#17704a' }, blue: { n: 'Midnight blue', g: 'Felt', m: 2, v: 0, c: '#1d4478' }, red: { n: 'Burgundy', g: 'Felt', m: 2, v: 0, c: '#7a2338' },
    purple: { n: 'Royal purple', g: 'Felt', m: 2, v: 0, c: '#4b2f7d' }, teal: { n: 'Deep teal', g: 'Felt', m: 2, v: 0, c: '#12616b' }, coal: { n: 'Charcoal', g: 'Felt', m: 2, v: 0, c: '#33383f' },
    wood: { n: 'Dark wood', g: 'Wood and stone', m: 3, v: 0, c: '#6b4027' }, cherry: { n: 'Cherry wood', g: 'Wood and stone', m: 3, v: 0, c: '#8a3322' }, plain: { n: 'Plain slate', g: 'Wood and stone', m: 6, v: 0, c: '#25343c' },
    marble: { n: 'Black marble', g: 'Wood and stone', m: 10, v: 0, c: '#23262d' }, jade: { n: 'Jade', g: 'Wood and stone', m: 10, v: 0, c: '#1c6b55' }, rose: { n: 'Red marble', g: 'Wood and stone', m: 10, v: 0, c: '#6e2a2c' },
    suits: { n: 'Four suits', g: 'Patterns and scenes', m: 5, v: 0, c: '#8a2b36' }, waves: { n: 'Waves', g: 'Patterns and scenes', m: 11, v: 0, c: '#1f4a72' }, deco: { n: 'Art deco', g: 'Patterns and scenes', m: 12, v: 0, c: '#1b2b3d' },
    dusk: { n: 'Mountains at dusk', g: 'Patterns and scenes', m: 13, v: 0, c: '#3a2747' }, bamboo: { n: 'Bamboo', g: 'Patterns and scenes', m: 14, v: 0, c: '#1d4a35' }, city: { n: 'City lights', g: 'Patterns and scenes', m: 15, v: 0, c: '#161a33' }
  };
  let bg = 'swirl', dirty = true;
  let want = MOODS.home.map(rgb), cur = want.map(x => x.slice()), moving = true, draw = null;
  const cv = document.createElement('canvas'); cv.id = 'bg'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t,md,px;uniform vec3 a,b,c,f;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float ns(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y);}
      float box(vec2 p,vec2 s,float q){vec2 d=abs(p)-s+q;return length(max(d,0.))+min(max(d.x,d.y),0.)-q;}
      void main(){vec2 g=gl_FragCoord.xy,u=(g-.5*r)/r.y;float d=length(u);vec3 z;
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
      gl_FragColor=vec4(z,1.);}`));
    gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n), ur = U('r'), ut = U('t'), uc = ['a', 'b', 'c'].map(U), um = U('md'), up = U('px'), uf = U('f');
    draw = (t, k = bg, W = innerWidth, H = innerHeight) => {
      const B = BGS[k], q = B.q || Math.min(1, devicePixelRatio || 1), w = Math.ceil(W * q), h = Math.ceil(H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
      gl.uniform2f(ur, w, h); gl.uniform1f(ut, t); gl.uniform1f(um, B.m); gl.uniform1f(up, q); gl.uniform3fv(uf, rgb(B.c || '#000000')); cur.forEach((x, i) => gl.uniform3fv(uc[i], x)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let last = 0, clock = 20;
  const still = () => !moving || calm.matches;
  function frame(now) {
    requestAnimationFrame(frame); const B = BGS[bg]; if (!draw || document.hidden || now - last < (B.f || 33)) return; const dt = Math.min(.15, (now - last) / 1000); last = now; let ch = dirty;
    if (B.m < 2) cur.forEach((x, i) => x.forEach((v, j) => { const d = want[i][j] - v; if (Math.abs(d) > .002) { x[j] += d * (still() ? 1 : .055); ch = true; } }));
    const size = innerWidth + 'x' + innerHeight + devicePixelRatio; if (size !== frame.w) { frame.w = size; ch = true; }
    if (!still() && B.v) { clock += dt * B.v; ch = true; } if (ch) { dirty = false; draw(clock); }
  }
  const layer = document.createElement('div'); layer.id = 'bgs'; layer.setAttribute('aria-hidden', 'true'); cv.after(layer);
  function setBg(k) { bg = BGS[k] ? k : 'swirl'; dirty = true; layer.hidden = bg !== 'suits'; document.documentElement.style.background = BGS[bg].c || '#1c2a3a'; }
  let thumbs = null;
  function thumb(k) { if (!draw) return ''; if (!thumbs) { thumbs = {}; for (const x in BGS) { draw(21, x, 480, 300); thumbs[x] = cv.toDataURL(); } dirty = true; frame.w = ''; draw(clock); } return thumbs[k]; }
  requestAnimationFrame(frame);

  /* sound: short synthesised blips */
  let ac = null, on = true;
  const tone = (f, len, type, vol, at = 0, to = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); };
  function sound(k, n = 0) {
    if (!on || !navigator.userActivation || !navigator.userActivation.hasBeenActive) return; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
    if (k === 'card') tone(190, .07, 'triangle', .13, 0, 90); else if (k === 'pick') tone(420, .045, 'triangle', .07, 0, 560); else if (k === 'chip') tone(392 * Math.pow(2, Math.min(n, 14) / 12), .11, 'square', .03); else if (k === 'btn') tone(260, .05, 'square', .025, 0, 200);
    else if (k === 'reveal') [440, 660, 880].forEach((f, i) => tone(f, .16, 'square', .035, i * .07)); else if (k === 'sweep') tone(150, .16, 'triangle', .09, 0, 320); else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'square', .035, i * .09)); else if (k === 'lose') [330, 277, 220].forEach((f, i) => tone(f, .26, 'triangle', .09, i * .14));
  }
  return { BGS, setBg, thumb, still, mood: m => { want = MOODS[m].map(rgb); }, set: o => { moving = o.motion; on = o.sound; document.body.classList.toggle('still', !o.motion); document.body.classList.toggle('crt', o.crt); }, sound };
})();
