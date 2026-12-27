// Bundles src/ into dist/: one page, plus the icons and the files that make it installable and playable offline.
// The files in src/ui share one scope, so their order matters.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'),
  out = path.join(__dirname, 'dist');
const font = n =>
  `@font-face{font-family:"Jersey ${n}";font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, `node_modules/@fontsource/jersey-${n}/files/jersey-${n}-latin-400-normal.woff2`)).toString('base64')}) format("woff2")}`;
const about = 'Learn the Chinese card game Tractor. Play full rounds while a coach suggests each move and explains why.',
  site = 'https://geffyworld.github.io/tractorsimulator/';
const ui = ['state', 'brain', 'cards', 'table', 'game', 'panel', 'pages', 'settings', 'drills', 'app'].map(f => src(`ui/${f}.js`)).join('\n');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="version" content="__VERSION__">
<title>Tractor</title><meta name="description" content="${about}">
<meta property="og:title" content="Tractor"><meta property="og:description" content="${about}"><meta property="og:type" content="website"><meta property="og:url" content="${site}"><meta property="og:image" content="${site}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A pixel art game of Tractor"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#26333a"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="tractor-192.png"><link rel="apple-touch-icon" href="tractor-180.png"><meta name="apple-mobile-web-app-title" content="Tractor">
<style>${font(10)}${font(15)}${src('style.css')}</style></head>
<body><header></header><main></main><div id="live" role="status" aria-live="polite"></div><div id="turn">Turn your phone upright to play</div><noscript>Tractor needs JavaScript to run.</noscript>
<script id="core">${src('engine.js')}\n${src('ai.js')}</script>
<script>${src('coach.js')}\n${src('content.js')}\n${src('store.js')}\n${src('track.js')}</script>
<script>${src('pixel.js')}\n${src('audio.js')}\n${src('faces.js')}\n(() => {\n'use strict';\n${ui}\n})();</script>
<script>if ('serviceWorker' in navigator) addEventListener('load', () => {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { window.__update = true; dispatchEvent(new Event('tc-update')); } });
});</script>
</body></html>
`;

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(__dirname, 'public'), out, { recursive: true });
// a new cache for every build, so an update never mixes with old files
const v = crypto.createHash('sha1').update(html).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(out, 'index.html'), html.replace('__VERSION__', v.slice(0, 6)));
fs.writeFileSync(path.join(out, 'sw.js'), src('sw.js').replace('__VERSION__', v));
console.log(`dist/ built, page ${(html.length / 1024) | 0} KB, version ${v}`);
