# BLACKWELL — Phase 2 standalone games

This replacement update builds four standalone non-gambling games in the existing Arcade department. Install into the same existing Next.js project. It includes the original Phase 1 financial engine and prior automated tests unchanged, plus the new game code.

## Four games
1. Signal — Rotate pipe tiles until input and output are connected. Difficulty changes grid size, and New puzzle changes the layout.
2. Minefield — A traditional Minesweeper-style deduction puzzle. Reveal safe tiles, read adjacent-mine counts, and mark mines with flags. The first reveal is protected. There are no payouts, multipliers or cash-outs.
3. Peg Course — Directly steer a ball with arrow keys, WASD, or the on-screen controls. Physical pegs and walls block/bounce the ball; navigate through three checkpoints in order before reaching the goal. There are no random drop outcomes or landing slots. The physical simulation pauses when the page is unfocused.
4. Spectrum — Deduce the hidden symbol arrangement using exact-position and misplaced-symbol clues. Difficulty changes arrangement length, number of symbols, and attempt limit.

All games have three difficulty settings, restart and new-puzzle controls. Last completed results are stored separately in local browser storage. Active puzzle sessions are not saved if you leave the arcade. The prior skill-practice records are not overwritten. None of these actions changes cash, debt, stocks, equity, reputation or the financial ledger.

## Design and files
- Existing hub, icons, colors, card shapes, decorative art, animations, navigation and all other departments remain unchanged from the last delivered Phase 2 update.
- Only the four arcade card titles/descriptions and game interiors change, with responsive puzzle-control styling appended to the existing stylesheet.
- `app/arcade.tsx` contains new game interaction components.
- `game/puzzles.ts` contains independent rules and collision physics.
- `app/page.tsx` updates the four names and imports the new room type.
- `app/globals.css` contains new game-only styles.
- `tests/puzzles.test.mjs` adds 15 tests.
- Existing `game/engine.ts`, `game/arcade.ts` and prior tests are unchanged.

## Install
1. Stop your running dev server using Ctrl+C.
2. Back up your existing project, then merge the app, game and tests folders into it, replacing matching files.
3. From the project root in VS Code:
```powershell
npx tsc --noEmit
node --experimental-strip-types --test tests/engine.test.mjs tests/arcade.test.mjs tests/puzzles.test.mjs
npm run dev
```
Use the same browser profile and localhost address as before. No package versions, dependencies, or existing financial save keys change.

## Verification
All 72 automated tests pass (42 financial, 15 previous independent practice-engine tests, 15 new puzzle tests). Generated circuit solutions, minefield first-reveal protection, checkpoint reachability/collisions, deduction clues, and completion states have been checked. The full Next.js build and browser rendering were not run because the existing project dependencies and TypeScript compiler were not available in this workspace. Run the TypeScript check and try all four games in the browser before moving on.
