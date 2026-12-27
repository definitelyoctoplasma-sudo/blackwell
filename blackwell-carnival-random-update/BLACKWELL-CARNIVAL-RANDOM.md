# BLACKWELL — Randomized Carnival update

## Install
Stop the dev server (Ctrl+C). Extract the archive into the existing project (the folder containing package.json), and replace matching files.
```powershell
npx tsc --noEmit
npm run dev
```
No dependency/version changes. The fixed Jester component is included.

## Revised games
- **Signal:** fresh randomized chart per new trace. The chart shows its traveled path only. In/Track for rising segments, Out/Rest for falling segments. The bar measures correct reaction time, aiming for 100%. Restart repeats the current route; New trace generates another.
- **Minefield:** randomized memory grid. Study visible stars and jesters, hide the grid, then recall the stars. No number hints. Mistakes are recorded without erasing earned stars. Each round has a fixed number of picks; best completed results save by difficulty.
- **Precision:** randomized visible targets and rotation speeds. Mark the pointer accurately over ten trials; the personal leaderboard records average accuracy. Not a chance-based prize machine.
- **Spectrum:** existing component and engine unchanged.

The games have no wagers, chance-based cash-outs, financial rewards or effect on the company. The financial clock remains paused inside Carnival. The bottom-corner entry notice, $100 billion campaign target, original financial save key and approved module designs remain intact. New memory and timing record keys keep those results separate from previous versions.

## Verification
124 automated tests passed (Node.js 24, `node --test tests/*.test.mjs`). Full Next.js compilation and browser checks remain to be run in your local project.
