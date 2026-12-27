# BLACKWELL — Corporate network update

Install into the existing working BLACKWELL Next.js project. This is not a new project and does not change package versions.

## Installation

1. Stop the dev server with Ctrl+C. Save your current work or make a project backup.
2. Extract the ZIP contents directly into the project's root, next to package.json. Confirm replacement of app/page.tsx, app/globals.css, game/engine.ts and tests/engine.test.mjs.
3. In the same folder, run:

```powershell
npx tsc --noEmit
npm run dev
```

4. Open the same localhost origin as before. Existing compatible local saves migrate when opened; you do not need to start over. Use the same browser and localhost port to access the old save. Do not clear browser storage.

The gate is still a local prototype; enter any nonempty access phrase. No real financial services are connected.

## What changed

- Hub: a compact line of unread dispatches, pending decisions and net-worth rank.
- Deals: existing equity offers plus a Dispatches inbox with unread/action filtering, sender, time, details, stock links and actionable management proposals.
- Bank: six-member rankings (the player plus five competitors), sortable by net worth, valuation or portfolio. Each competitor has a fictional industry, behavior, reputation and tracked Blackwell stake.
- Reputation: company activity and decisions change corporate reputation. It also influences future equity offer pricing.
- Business proposals: expansion, operations modernization, and acquisitions when membership permits. Approval deducts the required capital from the central account. Results settle after the stated active simulation duration, with possible unfavorable outcomes. Successful modernization reduces future operating costs, capped at 25%.
- Corporate events: client contracts, unexpected costs, changing fictional stock outlooks and competitor developments. Consequences update the central ledger or existing price and valuation histories.
- Fictional regulatory reviews: confirm records at no cost within the deadline. Missing a review leads to a simulated administrative charge and reputation impact; any unpaid amount becomes a liability. This is fictional and not an actual government process.
- Membership: first-time promotions produce dispatches and established-or-higher classifications unlock eligibility for acquisition proposals. Current classification is still calculated from net worth and debt.

The existing non-wagering arcade skill challenges are unchanged and separate from the financial economy.

## Simulation schedule

All intervals count only focused, unlocked play. Ten real seconds equals a simulated hour.

| Activity | Interval |
|---|---|
| Fictional prices | Every 2 active seconds |
| Operating settlement and interest | Every simulated hour |
| Independent competitor updates | Every 6 simulated hours |
| Linked financial development | Every 12 simulated hours |
| Fresh equity offer and management proposal | Every 24 simulated hours (when eligible) |
| First routine fictional account review | After 12 simulated hours from network activation |
| Subsequent reviews | Every 72 simulated hours after the first |
| Account review deadline | 48 simulated hours |
| Management proposal deadline | 72 simulated hours |

A project completes after 8, 12 or 16 simulated hours depending on the type. Easy remains the default. Difficulty affects market movement, corporate growth, rival growth, project outcomes and review charges.

## Existing save and verification

The save key is unchanged. Schema 1 saves migrate to schema 2 without rewriting existing balances, debt, valuations, ownership, holdings, transaction records or equity offers. The new corporate world begins at your current simulated hour. The first management proposal is available immediately. New members are fictional estimates and do not reconstruct historical rival finances.

Back up your browser save if you need a downgrade: older builds may not understand schema 2 data. Use only one tab to avoid overwriting a local save.

## Suggested test sequence

1. Enter and check that the previous operating balance, business ownership and debt appear.
2. Open Deals, go to Dispatches and select Regional expansion. Approve it or decline it. Observe the balance and proposal status.
3. If approved, play with the page focused for 2 minutes. Open the results message.
4. Open Bank, check the member leaderboard, change its ranking field, and check transaction history. Competitors should update after an active minute.
5. After two active minutes from network activation, open the fictional review and confirm records. Read status should persist.
6. Refresh. Check finances, proposal statuses, read state and standings. Leave or lock the app; confirm the game clock does not advance while away.

Run the standalone automated engine tests on Node 22.18 or newer:

```powershell
node --test tests/engine.test.mjs
```

All 19 engine tests passed using Node 24.24. A full Next.js compile and visual browser check were not performed here because the installed project/dependencies are on your Windows computer.

## Remaining

The next possible non-wagering phases are richer business negotiations, detailed corporate reports, competitor histories and narrative milestones. Real authentication, database persistence, cross-tab/server concurrency and the PWA wrapper are not implemented. The single-browser local-storage prototype is not a production financial system.
