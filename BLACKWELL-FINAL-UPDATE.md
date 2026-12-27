# BLACKWELL — Final project update

## Install the update in your existing VS Code project

1. Stop the running Next development server (Ctrl+C).
2. Back up your existing project folder.
3. Extract this ZIP directly into `blackwell-design-reset-phase1` (the folder with your existing `package.json`). Merge the app, game and tests folders and replace matching files. The ZIP also adds lib, public and supabase folders. Do not create a second nested project.
4. In PowerShell, inside the project folder, run:

```powershell
npx tsc --noEmit
npm run dev
```

Open the URL printed by Next. No dependency versions or package files are changed.
If you do not configure Supabase yet, development mode keeps your existing browser save and the development access phrase works as before. It is deliberately not real authentication. Production requires Supabase configuration.

## Carnival changes

- **Crash:** faster, more varied direction changes; larger arrow; scrolling chart at twice the prior visual speed. The reaction gauge fills only while the player matches the visible direction. No future path is shown.
- **Minefield:** press Reveal to see the board for 100 ms. One jester ends the round, and the completed recall score is recorded.
- **Reflex:** 300 ms visible reaction cues on every difficulty; wait between cues; personal score and completed-run records. No hidden outcomes after a press.
- **Cipher:** existing deduction gameplay, new name.
- New animated attraction artwork: racing zigzag, cartoon mine burst, scrolling reaction cues, rotating cipher ring. Hover or keyboard-focus a card to animate it. Reduced-motion settings are respected. No other module design has been replaced.
- These games are independent skill challenges; scores are never linked to account funds.

## Real login and persistent financial records (optional for local development)

1. Create your own Supabase project, or use an existing one you control.
2. In its SQL Editor, paste the entire contents of `supabase/blackwell.sql` and run it once.
3. In Supabase Authentication → Users, create an email/password test account. Confirm the email if required. Use a unique password.
4. Copy `.env.local.example` to `.env.local` in the project root. Fill in the project URL, legacy anon key and legacy service_role key from your Supabase project settings/API keys. Keep the service_role key private and never place it in a NEXT_PUBLIC variable. Do not send it in chat or commit the file to Git. Add .env.local to .gitignore if it is not already ignored.
5. Restart Next (`npm run dev`). The access screen now shows an email plus access phrase. Use your Supabase user's credentials. On the first login, you can import your validated existing browser company into the server account, or start fresh. The local backup remains intact. Historical browser-imported records are marked as legacy, not independently verified.
6. Play a financial action, refresh, and sign out/sign in. Check the same record and balance remain. Use a second test account to confirm it cannot access the first account's records. In Bank, starting a new company archives the old server snapshot and ledger instead of deleting its history.

The backend uses the existing server-side engine, with command shape validation, cash/debt reconciliation, portfolio validation, revision checks, idempotent request IDs and an atomic database update. RLS is enabled for private tables. Clients cannot submit computed balances after initialization. The JSONB save holds the existing financial world and settings; profile, ledger, archive and request records are separate relational tables. This is a compact schema, not a fully normalized table-per-entity migration. The gameplay clock advances only in an active focused session outside Carnival, never while closed. Network latency can slow active-time ticks. An action attempted during a previous update can be rejected with a short prompt to retry. Personal Carnival records remain browser-local, not part of financial accounts. Inactivity locks after 10 minutes. The access tokens use HttpOnly cookies and passwords are handled by Supabase, not stored by BLACKWELL.

## Install as a PWA

For a production check after Supabase setup:
```powershell
npm run build
npm run start
```
Use a modern browser on localhost or an HTTPS-hosted server, then use the browser's Install App / Add to Home Screen action when offered. App icon, manifest, standalone display and offline connection notice are included. A production Next server is required; do not use static-export hosting for the server routes. The service worker caches only public branding and the offline notice, not personal account data. Browser push, native biometrics and offline account mutations are not included.

## Verification

Automated test command (Node 22.18+ or Node 24):
```powershell
node --test tests/*.test.mjs
```
136 tests passed in the build environment. A live Supabase connection, SQL execution, browser animation test and Next project compilation require your installed project/dependencies and your test account. Check these locally before treating this as deployable. No new dependency installation is required for the update.

### Completion status
The local financial gameplay loop and the four separate Carnival games are implemented. This update adds the first server-backed account and PWA implementation. Complete the setup and end-to-end checks above to verify the final phase. It is a personal development project, not a production banking or real-money service.
