# BLACKWELL — Phase 1 financial gameplay completion

Apply this update to the existing Next.js project, not a new project. Stop the dev server, back up your project, and merge the app, game and tests folders (replace the matching files). No package versions, lockfiles, server configuration, save key or existing arcade mechanics are changed. Enter using your existing local access screen.

## Contents
- app/page.tsx: Adds company profiles and market bulletins, the Subsidiaries tab in Deals, and fictional currency and debt recovery panels in Bank.
- app/globals.css: Adds styles for the new controls using the existing palettes.
- game/engine.ts: Central integer-cent ledger, consolidated subsidiary assets and owner-share operating results, internal currency accounts, one-time debt restructuring and insolvency recovery, sector-specific stock movement, save compatibility.
- tests/engine.test.mjs: 42 automated engine tests.

## Run (PowerShell in the existing project root)
```powershell
npx tsc --noEmit
node --experimental-strip-types --test tests/engine.test.mjs
npm run dev
```
Use the same localhost address and browser profile as before to retain your local save. On current Node versions, the experimental-stripping flag may be unnecessary. Do not reset the company just to install the update. If the old save is rejected, do not reset unless you intend to discard it.

## Verify
- Stocks: select any company; market capitalization, industry, volatility and bulletins appear.
- Deals > Subsidiaries: acquire Dispatch Logistics if funds permit, observe cash and company valuation, pause/resume, dispose when appropriate.
- Bank > Currency accounts: convert 100 units from USD to XCR and back; the ledger and net worth reflect the 0.5% fee on each exchange.
- Bank > Financial recovery: options become available only under documented fictional distress conditions. Each can be used once.
- Bank > Financial statements: internal currency balance and conversion costs are included. Existing archived records remain intact.
- Reload: your save should retain transactions, subsidiaries and currency holdings. No progress while the page is closed.

## Scope and verification
This is the local fictional business-management prototype, not a production financial service. Internal currency units have fixed rates; no real currency, crypto or banking connection. Recovery is a simplified fictional mechanism, not a legal or financial procedure. The existing skill arcade is independent of the financial system; no wagering or monetary payouts. The 42 engine tests passed in Node 24. The full Next.js build and visual browser checks were not run because the project dependencies and TypeScript compiler were unavailable in the execution environment. Run the first command above before starting the app.
