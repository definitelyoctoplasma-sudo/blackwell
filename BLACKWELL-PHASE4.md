# BLACKWELL — Phase 4: Campaign and simulation settings

## Install

1. Stop the development server with Ctrl+C.
2. Back up your existing project. (The same local-save key is used.)
3. Extract this archive directly into your existing BLACKWELL project (the directory containing package.json). Merge app, game and tests, and replace matching files.
4. Run in PowerShell:
   ```powershell
   npx tsc --noEmit
   npm run dev
   ```
5. Open the local URL printed by Next.js. Do not create a new project.

No dependencies, project version numbers, module icons, existing themes or standalone-game mechanics were changed.

## What changed

- **Showcase / Survival / Custom** settings under Bank > Settings.
- Survival has Easy, Normal, Hard and Extreme difficulty levels, with different opening capital, loans, future operating results, volatility, competitor behavior and opportunity availability.
- Custom gives independent market favorability/volatility, business growth, negative-development likelihood, rival difficulty and fictional review sensitivity controls. The base difficulty still determines interest, operating expenses and deal terms.
- Switching modes preserves financial history, company ownership, cash, debt and positions. The original debt-based easy opening and credit access are preserved for existing saves. Selecting Showcase from another mode disables new voluntary loan draws, but does not erase outstanding debt or unpaid business liabilities.
- Opening terms (capital, debt, valuation and ownership) can be adjusted in Custom and apply only when explicitly beginning a new company. Survival starts with a small fictional portfolio funded from opening cash.
- Configurable campaign target (default $100 million) requires no outstanding debt and positive company equity. Completion is recorded once per target, and the simulation can continue afterwards.
- Seven optional business objectives and permanent milestone records.
- Adjustable active clock: 20, 10 or 5 seconds per simulated hour, plus manual pause/resume. Closed, locked and unfocused tabs do not progress.
- Optional objectives display and reduced nonessential animation preferences.
- Existing opportunities and notification frequency settings remain available.

## Quick test

Open **Bank > Settings**. Change Showcase to Survival, confirm, then choose Hard or Extreme. Check that your existing balance, debt, portfolio and transaction history have not reset. Set Custom, alter a parameter and look at future simulated values. Select Pause, verify the game clock and market quote history stop, refresh, and confirm the pause remains. Resume from Settings.

Open Bank's Account objectives section to see the campaign and challenges. Achievements remain in the milestone register. To test opening terms, save a custom configuration and use Start new company only if you intend to replace the old local history.

## Verification

106 automated tests passed using Node.js 24 (`node --test tests/*.test.mjs`). The Next.js dependency tree is not installed in the development environment, so TypeScript and browser checks must be run on your existing local project.

## Remaining work

Phase 5: real authentication, database persistence, server-side validation and transactions, security hardening, PWA and final release tests. This version still uses local save storage and the development access gate, not production security.
