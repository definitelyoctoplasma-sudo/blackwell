# BLACKWELL — Negotiations and reporting update

Use your existing project. This is not a new Next.js project; there are no dependency or package version changes.

## Installation

1. Stop the previous dev server with Ctrl+C.
2. Back up your existing project, and use the same browser and localhost origin to retain your local save. Extract the ZIP directly into the existing project root, next to package.json. Confirm replacements.
3. Run in the existing PowerShell terminal:

```powershell
npx tsc --noEmit
npm run dev
```

4. Open the localhost URL already used by your project, and use the local prototype access phrase as before.

The ZIP contains app/page.tsx, app/globals.css, game/engine.ts, tests/engine.test.mjs, and this guide. All other project files remain unchanged.

## What is new

### Negotiations
- Open Deals > Equity offers, select an open offer, and choose Make counteroffer.
- Enter a whole equity percentage (1–25%, limited by available ownership) and a requested USD amount.
- The fictional counterparty responds after two simulated hours (20 seconds of focused play). Until then, accepting or declining the agreement is blocked.
- The counterparty can accept the proposed terms, return revised terms, or reject the proposal while leaving the previous terms open. Three rounds are available per offer. Offers retain their original expiry deadline.
- No cash or ownership changes until you explicitly accept the final open agreement. All submissions and responses are stored in the local record and the response dispatch links back to the agreement.

### Financial statements
- Open Bank > Financial statements. Choose Daily, Weekly or Monthly, and select a current or completed reporting period.
- Statements contain opening and closing net worth, assets, debt, company valuation, owned equity, portfolio, operating revenue/expenses, cash inflows/outflows, equity sale proceeds and loan repayments.
- Investment performance includes price gains/losses but excludes the cash moved in or out of investments.
- Archived periods are measured from the moment this feature starts: every 24, 168 and 720 active simulated hours. There is no invented retroactive net-worth history.
- Export a statement as CSV. The separate transaction history also has CSV export.
- The new net-worth chart displays retained recorded daily closes plus the current value, including negative values.

### Investment statistics
- Stocks and Bank show realized and unrealized gains using the actual documented buy/sell records.
- Stock details show remaining cost basis, average acquisition price and realized/unrealized position gain/loss, including partial sales using rounded weighted-average cost in integer cents.
- If historical position records cannot reconcile with a saved position, cost-basis results are not shown as reliable.

### Company history
- Seven permanent local milestones: first equity transaction, positive net worth, first management project, debt paid off, first million, member net-worth leader, and the principal ownership objective.
- Qualifying first-time milestones send a dispatch and remain recorded even if financial values later fluctuate.
- Existing qualifying milestones are recorded at migration time without pretending the past dates are known.

## Save behavior
The local save key remains unchanged. Schema-one and schema-two saves are migrated to the new internal save format. Previous cash, debt, holdings, ownership, valuation, equity offers, transaction history and (when present) world state remain intact. New reporting starts at the saved simulated hour. Downgrading to an old build after the new app saves may make it unable to read the newer record format; keep a backup of your local browser save if you need to downgrade.

All activity still occurs only during the focused and unlocked session. No background/offline progression. Easy is still the default difficulty. The arcade remains separate non-wagering skill activities.

## Tests
The standalone tests ran using Node 24.24.0:
```powershell
node --test tests/engine.test.mjs
```
All 28 tests passed, and migration from the actual previous engine was verified separately. The installed Next.js app and its TypeScript compiler were not available in this environment; run the TypeScript check and verify the browser UI in your existing project.

## Try it
1. Confirm the prior balance and ownership from your existing save.
2. Submit a counteroffer in Deals. Wait 20 seconds of active play. Open the response, verify that ownership has not changed, then accept or decline the final offer.
3. Buy and sell a fictional share and review the gain/loss data.
4. Open Bank > Financial statements, export the current daily statement, and compare opening/closing cash against ledger entries.
5. After four active minutes from report activation, select the archived daily statement; refresh and ensure it remains available.
6. Inspect milestone records and the transaction history.

## Remaining work
Live authentication, cloud persistence, multi-tab synchronization, server-side validation/concurrency, and PWA installation remain unimplemented. This is a local, fictional financial/business simulation, not a production bank or real investing activity.
