# BLACKWELL — Counter and Carnival speed update

## Install
Stop the development server with Ctrl+C. Extract the archive directly into the existing project folder containing package.json. Replace matching files. Run:
```powershell
npx tsc --noEmit
npm run dev
```
No dependencies or project versions changed.

## Changes
- **Minefield:** the board starts covered. Press Reveal to show the randomized memory board for 300 ms, then it automatically hides. Existing stars, jesters, completed-round best scores, and clue-free recall gameplay are retained.
- **Signal:** the arrow is 2.65 times its previous rendered size. The chart has a rolling viewport at 10 times its former horizontal visual speed, with shorter rising/falling intervals so the reaction exercise remains solvable. No future path is displayed. The reaction progress target remains 100%.
- **Counter:** replaces Precision with a single-button go/no-go reaction exercise. The button waits, then displays a cue for 750 ms (Practice), 600 ms (Standard), or 450 ms (Advanced). The value is known before pressing. Every run has a fixed shuffled deck of 40 cues: seventeen +1, seventeen -1, four 0, one +100 and one -100. Press a positive cue, avoid a negative one, ignore zero. Missing a positive cue subtracts one point; pressing a visible negative cue subtracts its value. Scores are saved only after all cues finish, in a personal leaderboard by difficulty.
- **Spectrum:** unchanged.

All scores remain independent of the financial account. Financial gameplay, active-time pause inside Carnival, login notice and existing financial records are unchanged. There are no hidden score outcomes or cash-outs.

## Testing
134 automated tests passed with Node.js 24 (`node --test tests/*.test.mjs`). This includes fixed cue distribution, timing and one-response enforcement, 300 ms preview configuration, chart speed, local leaderboard logic, financial isolation and all existing engine tests. Full Next.js compilation and browser checks must still be run on the existing local project.

Phase 5 (database, real authentication, security, PWA and completion testing) remains pending.
