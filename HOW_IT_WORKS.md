# How Courtbook works

This is the tour of the app: where the data lives, why scoring works the way it does, and the questions an interviewer is likely to ask. The code is the source of truth. This file is here so you can explain the project in your own words.

## The shape of the app

Courtbook is a Next.js app. The pages you click around are React components. The rules for a legal score live in plain TypeScript under `src/lib`, with no React in them, so the tests can run them directly.

| Path | What it is |
| --- | --- |
| `/` | Your scorebook: the list of matches on this device |
| `/matches/new` | The form for a new match |
| `/matches/[id]` | One scorecard, with edit and delete |
| `/profile` | Your name, handle, record, and the publish button |
| `/p/[handle]` | The public page for a published handle |
| `POST /api/profiles` | Saves that public page on the server |

The header switches between Scorebook and Profile. A public page has no edit controls.

## Two copies of the data

There are two stores, on purpose.

**Your scorebook** is in `localStorage` under the key `courtbook.v1`. Creating a profile means filling in your name and handle and saving. There is no password and no account server. Come back in the same browser and the book is still there. A different browser, or a cleared site storage, starts empty. That is the tradeoff for running with no signup service.

**The public page** is a JSON file, `data/profiles.json`, on the machine that is running Next.js. Publishing sends the profile and the matches to `POST /api/profiles`. The route checks the body, then writes the file. Anyone with the link can read `/p/your-handle`. They cannot edit it. The file is gitignored, so sample publishes never land in the repository.

Publishing copies a snapshot. If you log another match afterwards, the public page stays on the old copy until you publish again. The profile screen compares a hash of the current book with the last published snapshot and says whether the public page is behind.

Changing the handle and publishing again writes the new handle and deletes the old one, so the previous link stops working.

## What happens when you open the app

The server renders the page first, then React runs in the browser and reads `localStorage`. The first server render does not know what is saved on your device, so the scorebook paints its shell immediately and fills in your matches after that read. An earlier version waited on a flag that never flipped, and the page sat on “Opening your scorebook…”. The hook in `src/hooks/use-scorebook.ts` loads the book inside `useEffect` and the home screen does not block on that flag.

The dev server also refuses to send its scripts to a browser host it does not recognise. `next.config.ts` allows `localhost`, `127.0.0.1`, and the Cursor preview hosts, so the page can hydrate instead of staying on the server HTML.

## Scoring

A match is best of 3. Each game is two whole-number scores from 0 to 99. The higher score wins that game. The scores are not allowed to be equal, because a game has to have a winner.

Official badminton is usually first to 21, win by 2, cap at 30. Courtbook does not enforce that. You asked to stop a game at whatever point the two sides decide, including something like 15–8. The side that is ahead takes the game. 21–19 still works. 15–8 works. 11–11 does not.

If one side wins the first two games, the match is over and a third game is rejected. If the games are split 1–1, the form asks for the deciding game. Two wins ends it, so the result is 2–0 or 2–1.

`src/lib/scoring.ts` is the only place that decides whether a score is legal. The form, the save path, and the publish path all call it. A match that fails the check is not stored, and a corrupt saved match is dropped the next time the book is read (`coerceScorebook` in `src/lib/publish.ts`).

Stats (wins, losses, win rate, points, streak, last eight results) are derived from the matches in `src/lib/stats.ts`. They are not stored separately, so they cannot drift from the scorecards.

## Publishing, step by step

1. The profile form checks the name (required, at most 40 characters) and the handle (3–24 letters, numbers, or single hyphens).
2. Save writes the profile into `localStorage`.
3. Publish posts `{ profile, matches, previousHandle }` to `/api/profiles`.
4. `parsePublishBody` runs the same checks again on the server. The browser is not trusted.
5. `savePublished` writes `data/profiles.json` via a temp file and a rename, so a crash mid-write does not leave a half file.
6. The browser stores the handle and a snapshot, then the share link is `/p/that-handle`.

The public page reads that file on the server. `getPublished` calls `connection()` so Next.js does not freeze an empty “profile not found” page at build time.

There is no login on the publish route. Anyone who can reach the server can publish a handle, and the next publish to that same handle replaces it. That is acceptable for a local or class project. It is the wrong model for a public multi-user host. The fix later is real accounts, and a database instead of one JSON file.

## Why these choices

- **No database.** The private book never leaves the browser, and one JSON file is enough for published pages while you are running `npm run dev` on your laptop. Adding Postgres would mean an account, a host, and a bill, and none of that is required to show the idea.
- **Rules live outside the components.** A scoring bug is a pure function. The tests in `src/lib/*.test.ts` cover a normal finish, an early stop, a level score, and a best-of-3 that is already over.
- **Validate again on the server.** The public file is what strangers read. Checking only in the form would let a hand-written request store a broken match.
- **Snapshot instead of live sync.** The public page is a copy you choose to share. A match you have not published yet stays on your machine.

## Likely interview questions

**Where does a match live before anyone else can see it?**

In `localStorage` on that browser, under `courtbook.v1`. The server does not have it until you publish. Refreshing the page reads the same key. Another laptop does not.

**How do you “sign in” if there is no password?**

You don’t, not in the account sense. The profile is the name and handle saved on this device. Opening the app loads that book. I kept it that way so the project runs with `npm install` and `npm run dev` and no third-party auth.

**What is the rule for ending a game early?**

Any two different scores from 0 to 99 are a finished game, and the higher one wins. We still refuse a tie, because then nobody won the game. A match is still best of 3: stop at 2–0, or play the third game if it is 1–1. I can point at `gameError` and `validateGames` in `src/lib/scoring.ts`, and the tests that pass 15–8 and 1–0.

**Why not code the real BWF scoring system?**

The product request was to stop when the players decide they are done, not only at 21. Enforcing “win by two” would reject a 15–8 game that they agreed to end. The cap at 99 is just a sanity limit so a typo cannot store a huge number.

**How does the share link work?**

Publishing writes your profile and matches into `data/profiles.json`, keyed by the handle. The link `/p/maya-chen` reads that key on the server and renders a read-only page. Publishing again overwrites the same key. If the handle changes, the old key is deleted so two links do not show different eras of the same player.

**What happens if the saved JSON is garbage?**

`coerceScorebook` keeps the fields it can validate and drops the rest. A match with a level score, a bad id, or the wrong number of opponents is left out, and the UI says some saved matches could not be read. The app still opens.

**Why can the home page flash “the book is empty” and then show matches?**

The server cannot see `localStorage`. It sends the empty shell, then the effect reads the book and re-renders. Blocking the whole page on that read is what made an older build look stuck when the client never finished hydrating.

**What breaks if this is deployed as a serverless function?**

`data/profiles.json` is on local disk. A serverless host may use a fresh filesystem per request, so the publish succeeds and the next read finds nothing. I would move `profile-store.ts` to a database before sharing links from a host like that. The browser copy would stay as it is.

**How would you add real accounts?**

A user id on each scorebook, auth in front of `POST /api/profiles`, and a check that you can only replace your own handle. The scoring functions would not change. They already take plain numbers and return a winner.

**How do you know the scoring code works?**

`npm test` runs `node:test` through `tsx` on `src/lib/scoring.test.ts`, `stats.test.ts`, and `publish.test.ts`. They do not need a browser. GitHub Actions runs lint, `tsc`, those tests, and `next build` on every pull request.
