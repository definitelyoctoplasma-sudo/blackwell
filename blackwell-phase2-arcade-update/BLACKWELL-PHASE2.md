# BLACKWELL — Phase 2: independent skill arcade

This is a drop-in update for your existing BLACKWELL Next.js project. The previous financial gameplay files are included unchanged so the update remains compatible with Phase 1. Back up the project first. Merge the `app`, `game`, and `tests` folders into the project root, replacing matching files. No new dependencies, no package/version changes and no financial save-key changes.

## What changed
- Pattern: five finite memory sequences, visible preview, input validation, answer review.
- Reflection: eight visual mirror puzzles, vertical/horizontal axes, varying options and review.
- Target: twelve attention/accuracy questions, untimed Practice level or time-limited levels.
- Timing: six coordination questions, moving marker, marked target interval, one attempt per question.
- Independent difficulty controls, finite sessions, accuracy summaries and last completed result for each exercise and level.
- Timers pause when the tab is hidden or unfocused. Each round settles once. No automatic new sessions.
- The arcade stores practice results under a separate local storage key. They can be cleared without affecting the financial simulation.
- The carnival palette and layout are retained. The hub's dice pictograms are now abstract practice symbols.

These exercises have no wagering, financial payouts, casino mechanics or connection to trading or company balances.

## Files
- `app/arcade.tsx`: arcade interface and focused-play timing.
- `game/arcade.ts`: pure independent exercise rules and practice-record validation.
- `app/page.tsx`: imports the new component and retains existing navigation.
- `app/globals.css`: responsive styles for the new exercises.
- `tests/arcade.test.mjs`: 15 exercise tests.
- `game/engine.ts` and `tests/engine.test.mjs`: unchanged Phase 1 files.

## Run from your existing VS Code project (PowerShell)
```powershell
npx tsc --noEmit
node --experimental-strip-types --test tests/engine.test.mjs tests/arcade.test.mjs
npm run dev
```

## Check in browser
Open Arcade, select each exercise, choose difficulty and complete a session. Verify that correct and incorrect answers advance only once, that the summary appears at the end, and that returning to setup allows another session. Return to the hub and Bank to verify that all Phase 1 controls and save history remain. Ordinary financial simulation time may still progress during focused play, but none of the arcade actions write to financial state.

## Verification and limits
All 57 automated engine and exercise tests passed in Node 24. The previous financial engine is identical byte-for-byte. The full Next.js build, browser rendering, and actual TypeScript project check have not been run because project dependencies and TypeScript were unavailable in this execution environment. Run the first command above before starting the dev server. Financial storage remains local for now; Supabase and real account authentication are later phases.
