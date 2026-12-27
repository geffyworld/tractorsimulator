/* Pixel portraits for the six players. Each is built from parts, so one face can show several moods. */
const Faces = (() => {
  // 12 x 12. h hair, s skin, o outline, c collar, g glasses
  const HAIR = {
    short: ['...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '..hssssssh..'],
    bob: ['...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhssssssHh.'],
    bun: ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hhssssHh..'],
    spiky: ['..h.hh.hh.h.', '..hhhhhhhh..', '..hhhhhhhh..', '..hshshshh..'],
    cap: ['...cccccc...', '..cccccccc..', '..cccccccccc', '..ssssssss..'],
    grey: ['....hhhh....', '..hhhhhhhh..', '..hhsssshh..', '..hssssssh..']
  };
  const WHO = [
    ['short', '#5a3a22', '#f0c39a', '#3f8f6a'],
    ['bob', '#20242e', '#f3cba2', '#c2567d'],
    ['spiky', '#2b2118', '#e6b083', '#d67a06'],
    ['cap', '#33434a', '#efbd92', '#2c7f86'],
    ['bun', '#3a2a24', '#f5d0ab', '#7559b8'],
    ['grey', '#b9c0c4', '#ecc09a', '#7d5a3f']
  ];
  const EYES = {
    ok: ['..sesssses..', '..ssssssss..'],
    happy: ['..seessees..', '..ssssssss..'],
    sad: ['..ssssssss..', '..sesssses..'],
    wow: ['..sesssses..', '..sesssses..']
  };
  const MOUTH = {
    ok: ['..ssssssss..', '..sssmmsss..'],
    happy: ['..smssssms..', '..ssmmmmss..'],
    sad: ['..sssmmsss..', '..ssmssmss..'],
    wow: ['..sssmmsss..', '..sssmmsss..']
  };
  const cache = {};
  function svg(i, mood = 'ok') {
    const id = i + mood;
    if (cache[id]) return cache[id];
    const [hair, h, s, c] = WHO[i],
      fit = l => (l + '............').slice(0, 12),
      rows = [
        ...HAIR[hair],
        ...(EYES[mood] || EYES.ok),
        '..ssssssss..',
        ...(MOUTH[mood] || MOUTH.ok),
        '...ssssss...',
        '..cccccccc..',
        '.cccccccccc.'
      ].map(fit);
    const pal = { h, H: h, s, c, e: '#1b2026', w: '#fff', m: '#8f3b32' };
    let p = '';
    rows.forEach((r, y) => {
      for (let x = 0; x < 12; x++) if (pal[r[x]]) p += `<path fill='${pal[r[x]]}' d='M${x} ${y}h1v1h-1z'/>`;
    });
    return (cache[id] =
      `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' shape-rendering='crispEdges'>${p}</svg>`)}`);
  }
  return { svg };
})();
