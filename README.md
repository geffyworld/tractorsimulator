# Tractor

A website that teaches the Chinese card game Tractor (拖拉机), in the finding friends version with four decks and six players. Play full rounds against computer players while a coach suggests each move and explains why. It also has lessons, drills and a strategy guide.

It works on computers and phones, needs no account or server, and keeps progress in the player's own browser. After the first visit it also works offline.

Play it at https://geffyworld.github.io/tractorsimulator/

## Run it on your computer

    npm install
    npm start

Then open http://localhost:8080.

## Publish it

`.github/workflows/pages.yml` tests, builds and publishes the site to GitHub Pages on every push to `main`. In the repository, open Settings, then Pages, and set Source to GitHub Actions once. Any static host also works: upload the contents of `dist/` after `npm run build`.

## What is where

| File | What it does |
| --- | --- |
| `src/engine.js` | Rules, dealing, following, scoring |
| `src/ai.js` | Computer players, and the simulated deals behind the coach |
| `src/coach.js` | Turns the results into explanations |
| `src/content.js` | Lessons, tips and guide text |
| `src/ui.js`, `src/style.css`, `src/pixel.js` | Screens, looks, pixel art and backgrounds |
| `src/audio.js` | Sound effects and music, all synthesised in the browser (`node test/audio.js` measures their levels) |
| `src/sw.js` | Offline support |
| `test/` | `npm test` checks the rules. The other scripts drive the real page and need [Playwright](https://playwright.dev). |

The fonts are Jersey 10 and Jersey 15, used under the SIL Open Font License.
