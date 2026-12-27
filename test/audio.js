// Renders every sound effect and a stretch of every music track without speakers, then reports how loud each one is.
// Peaks should stay under 1. Loudness (rms, in dB) shows whether the levels sit well together. Set WAV to a folder to keep the recordings.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('./browser.js');
const src =
  fs
    .readFileSync(path.join(__dirname, '../src/audio.js'), 'utf8')
    .replace("ac.state !== 'running' || ", '')
    .replace(/setInterval\(tick, 350\)/, '0')
    .replace('woke = false', 'woke = true')
    .replace('  return {\n    play,', '  return { dbg: { tick, FX }, \n    play,') + '\nwindow.Sound = Sound;';
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }),
    secs = +process.argv[2] || 50;
  const run = async (kind, name) => {
    const p = await b.newPage();
    await p.goto('about:blank');
    const r = await p.evaluate(
      async ({ src, kind, name, secs }) => {
        const len = kind === 'fx' ? 3.5 : secs,
          sr = 32000,
          off = new OfflineAudioContext(2, len * sr, sr);
        off.resume = () => Promise.resolve();
        window.AudioContext = function () {
          return off;
        };
        const S = (0, eval)(src + ';Sound'),
          rs = OfflineAudioContext.prototype.resume;
        if (kind === 'fx') {
          S.set({ sound: 'yes', music: 'no' });
          S.play(name, name === 'deal' ? { n: 6, gap: 0.04 } : name === 'card' ? { n: 3, ruff: true } : {});
        } else {
          S.set({ sound: 'no', music: name, musicVol: 'mid' });
          for (let t = 1; t < secs - 0.5; t++)
            off.suspend(t).then(() => {
              S.dbg.tick();
              rs.call(off);
            });
          S.dbg.tick();
        }
        const o = await off.startRendering(),
          L = o.getChannelData(0),
          R = o.getChannelData(1);
        let pk = 0,
          bad = 0;
        const w = [];
        const step = (sr * 0.4) | 0;
        for (let i = 0; i < L.length; i += step) {
          let e = 0;
          for (let j = i; j < Math.min(L.length, i + step); j++) {
            const x = Math.max(Math.abs(L[j]), Math.abs(R[j]));
            if (!(x < 1)) bad++;
            pk = Math.max(pk, x);
            e += (L[j] ** 2 + R[j] ** 2) / 2;
          }
          w.push(10 * Math.log10(e / step + 1e-12));
        }
        let end = L.length;
        while (end && Math.abs(L[end - 1]) < 1e-3 && Math.abs(R[end - 1]) < 1e-3) end--;
        const pcm = new Int16Array(L.length * 2);
        for (let i = 0; i < L.length; i++) {
          pcm[i * 2] = L[i] * 32767;
          pcm[i * 2 + 1] = R[i] * 32767;
        }
        let s = '';
        const u = new Uint8Array(pcm.buffer);
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
        return {
          pk: +pk.toFixed(3),
          over: bad,
          loud: +Math.max(...w).toFixed(1),
          mid: +w
            .slice()
            .sort((a, b) => a - b)
            [w.length >> 1].toFixed(1),
          secs: +(end / sr).toFixed(2),
          wav: btoa(s)
        };
      },
      { src, kind, name, secs }
    );
    if (process.env.WAV) {
      const d = Buffer.from(r.wav, 'base64'),
        h = Buffer.alloc(44);
      h.write('RIFF');
      h.writeUInt32LE(36 + d.length, 4);
      h.write('WAVEfmt ', 8);
      h.writeUInt32LE(16, 16);
      h.writeUInt16LE(1, 20);
      h.writeUInt16LE(2, 22);
      h.writeUInt32LE(32000, 24);
      h.writeUInt32LE(128000, 28);
      h.writeUInt16LE(4, 32);
      h.writeUInt16LE(16, 34);
      h.write('data', 36);
      h.writeUInt32LE(d.length, 40);
      fs.writeFileSync(path.join(process.env.WAV, `${kind}-${name}.wav`), Buffer.concat([h, d]));
    }
    delete r.wav;
    await p.close();
    console.log(kind.padEnd(6), name.padEnd(9), JSON.stringify(r));
  };
  const names = await (async () => {
    const p = await b.newPage();
    const n = await p.evaluate(s => {
      const S = (0, eval)(s + ';Sound');
      return [Object.keys(S.dbg.FX), S.TRACKS.map(t => t[0])];
    }, src);
    await p.close();
    return n;
  })();
  await Promise.all(names[1].map(n => run('music', n)));
  for (const n of names[0]) await run('fx', n);
  await b.close();
})();
