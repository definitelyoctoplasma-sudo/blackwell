# BLACKWELL — Carnival and goal update (before Phase 5)

## Install
1. Stop the development server with Ctrl+C.
2. Back up your existing project.
3. Extract this archive directly into the existing project folder that contains package.json. Merge app, game and tests and replace matching files.
4. Run in PowerShell:
   ```powershell
   npx tsc --noEmit
   npm run dev
   ```
5. Open the local URL printed by Next.js.

No dependencies or version numbers changed.

## Changes
- Hub and interior now use Carnival, with decorative dice on the existing card. Other module cards and themes are unchanged.
- Signal is a visible-path, deterministic tracking challenge. Track rising sections and rest on falling sections to fill the progress gauge to 100%. The entire path is visible before play.
- Minefield retains deduction clues and flags, adds stars on safe tiles, uses the existing jester artwork on revealed mines, and records best safe-tile counts by difficulty. Leaving the attraction is allowed any time. No financial reward or cash-out.
- Precision replaces Peg Course in the visible module. There is a rotating pointer, a single visible target, ten timing trials and a local personal leaderboard for average accuracy. No random prize outcomes.
- Spectrum is unchanged. All four attractions are independent of the financial ledger.
- Campaign default is $100 billion, while the separate existing membership thresholds remain unchanged. Existing saves with the previous $100 million default migrate once; other custom targets and past completions stay intact. A deliberately selected $100 million target in an older save cannot be distinguished from the old default, so it migrates too. You can still set it explicitly in Settings.
- Repetitive fictional/simulation wording in the interface and newly issued developments is reduced. A concise disclosure remains at entry and in the shared account header. Historical messages and transactions are not rewritten.
- The original financial save key and local access gate remain in use.

## Checks
115 automated tests passed on Node.js 24 (`node --test tests/*.test.mjs`). Run the TypeScript check and inspect the browser locally; Next.js dependencies are not installed in the development workspace.

Phase 5 remains: database, actual authentication, security, PWA and final release tests.
