# BLACKWELL — Phase 3: World and opportunities

## Install
1. Stop the development server with Ctrl+C.
2. Back up your current project.
3. Extract this archive into the existing BLACKWELL project folder (the one with package.json). Merge the app, game and tests directories and replace matching files.
4. In the same folder's PowerShell terminal, run:
   ```powershell
   npx tsc --noEmit
   npm run dev
   ```
5. Open the local URL printed by Next.js.

No dependency or project version changes are required.

## What's new
- Five independently evolving fictional rivals with actual simulated portfolios, company valuations, acquisitions, activity, and member profiles.
- Leaderboards for net worth, company value, portfolio value, growth and performance.
- Actionable stock allocations, company contracts, procurement partnerships and operating-company acquisitions. Actions update the existing financial state and ledger.
- Linked dispatches and world events, sector-wide market changes, opportunity expiry, rivals taking opportunities, and notification preferences.
- Fictional account reviews and settings for event and opportunity frequency.

The clock advances only during active play. Your previous financial records and save key remain intact; the new rival performance baselines begin when the world extension is initialized. The existing standalone non-wagering games and original design are retained, with new controls only where needed for Phase 3 functionality.

## Try it
- Open Deals > Opportunities and accept an affordable contract or allocation.
- Check Bank for the resulting transaction, then inspect the competing members and world activity.
- Advance active gameplay to see developments, invoice settlement and new offers.
- Refresh the page and confirm state is retained.

## Verification
91 automated engine and standalone-game tests passed (Node.js 24; `node --test tests/*.test.mjs`). Next.js dependencies are not installed in the development environment used for this update, so run the TypeScript check and browser test above on your existing project.

## Remaining phases
4. Simulation modes, progression, challenges, campaign and settings.
5. Database, authentication, security, reporting/PWA and release validation. Local persistence remains in use until database integration.
