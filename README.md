# Five-A-Side League

An AI vibe coded private fantasy football league for my friends; built with React, Bootstrap, Firebase Authentication and Cloud Firestore.

## Code layout

- `src/domain` holds the league rules as pure functions: scoring, the season calendar, transfers (buy, sell, swap), profiles and formatting. Each has a `*.test.js` beside it.
- `src/hooks` connects those rules to React: authentication, league subscriptions, transfers and admin actions.
- `src/lib` contains Firebase initialization; `src/lib/repository` holds the Firestore reads, writes and transactions.
- `src/pages` contains the screens; each page keeps its own pieces in `components/`, `hooks/` and `utils/`.
- `src/components` holds pieces shared across pages, and `src/constants` the fixed league settings.
- `src/environments` picks the group, league and local data for the real site or the test environment (below); `src/domain/groups.js` describes groups and leagues.
- `src/types/league.d.ts` defines the domain models used by JSDoc annotations in this JavaScript project.

Transfer rules live only in `src/domain/transfers.js`. Firestore transactions and demo mode both apply its plans, so change the rules there.

## Announcing site updates

To tell everyone about a change to the website, add an entry to the top of `src/constants/siteUpdates.js` (a unique `id`, the `date` it goes live, a `title` and a short `body`, and optionally the `page` it should open) and deploy. It appears in every manager's notification bell as unread. Never reuse or change an `id`: the bell uses it to remember who has read the update. The bell shows the five latest updates; a test checks each entry is complete.

## Run locally

```sh
npm install
npm run dev
```

Run the tests with `npm test`, or `npm run test:watch` while working.

To use real accounts and shared data, get `.env` from Ben.

## Test environment

```sh
npm run dev:test
```

This runs the site at http://localhost:5181 as the **Test Group**, whose **Test League** is stuck on week 4 forever: the season's start date slides so today is always in week 4, and picks go into week 5. You're signed in as Tess Tester, an admin with a trophy from "Season 0", several achievements, a transfer, a used Bench Boost and captains picked for each week. Five other managers fill the table, including one who started a player short.

It never connects to Firebase, so nothing is saved. A yellow banner shows on every page, with buttons to fake the Tuesday lock and to reset the data. The data is built in `src/environments/testLeague.js`, and `testLeague.test.js` checks the story it tells (Tess climbing to the top, her honours, and so on).

It's a developer tool only: it runs on the local dev server and never switches on in a built or deployed site.

### Groups and leagues

A **group** owns the player pool (the market), the rules and the season calendar; a **league** is a set of the group's managers with its own table. The real site is one group (`MAIN_GROUP`) with one league (`MAIN_LEAGUE`) in `src/constants/groups.js`, and the rules are still the shared ones in `src/constants/league.js`. Firestore doesn't store groups yet.

Publish the contents of `firestore.rules` in the Firebase console (Firestore Database > Rules). Republish these rules after changing transfer behavior. New accounts are members by default. To grant admin access, change that account's `users/{uid}` document `role` to `admin` in Firestore. Admins can add players and enter each week's value and points. Player documents keep their shared owner list; each manager's `users/{uid}` document stores their personal `squad`, budget, and ownership history. Position is a visual label, not a lineup constraint.

## Season and transfers

The first game is on Tuesday 15 December 2026 (`SEASON_START_DATE`); week 1 is the six days before it plus game day, and before that is pre-season. Transfers are unlimited until the first game. Each week ends on its Tuesday game day, when points are entered, and the next week starts the day after, so the season ends with the tenth game. Picks made during a week count for that week's game. The test group sits the day after week 4's game forever. The season lasts ten weeks. Each manager starts with £100m and fills a seven-player squad: five starters plus two substitutes. All managers choose from the same player pool. Fill open slots during setup; after reaching seven, every transfer is a one-for-one swap and the outgoing player returns to the pool without affecting another manager's squad. Transfers are unavailable on Tuesdays.

Swaps compare the outgoing player's current value with the incoming player's current value, so value changes increase or reduce your remaining budget. The manager profile records purchase value and each ownership period; each player records weekly values and points. Weekly points count only for weeks covered by that manager's ownership period, including past weeks after a player leaves the squad. Admins enter each player's current-week value and points in **Admin data**. Player positions affect their appearance only.

## Ending a season

When the last week is over, an admin opens **Admin data > End of season**:

1. **Save the results.** Every manager's points, final place, weekly scores and squad history, and every player's weekly scores and values, are saved under the season's name (`seasonHistory` on each `users` and `players` document). Trophies and the Weekly page's Season picker read from this. Saving again overwrites it, so correct a score and save again if needed.
2. **Reset.** Empties every squad, sets budgets back to £100m, and clears player owners, weekly scores and value history. A player's current value becomes their starting price. Names, clubs, roles, formations, players and saved seasons are kept.

Then start the next season in code and deploy: set `CURRENT_SEASON` and `SEASON_START_DATE` in `src/constants/league.js`, and change the start day number in `seasonWeek()` in `firestore.rules` to match (days since 1 January 1970, UTC). Republish the rules. `npm test` checks the rules and the start date agree.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site when you push to `main` or run it manually. In the repository settings, choose **Pages > Build and deployment > Source > GitHub Actions**. Add the six Firebase values from `.env.example` as repository Actions secrets with the same names. The Vite configuration uses `/fantasy-football/` as the project-site base path; if you rename the repository, update that base path in `vite.config.js`.

Firebase web configuration is included in the browser build; it identifies your Firebase project but does not grant database access by itself. Firestore rules enforce member and admin permissions. Never put service-account credentials in this app.
