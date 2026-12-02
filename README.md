# Five-A-Side League

An AI vibe coded private fantasy football league for my friends; built with React, Bootstrap, Firebase Authentication and Cloud Firestore.

## Code layout

- `src/hooks` contains authentication, league subscriptions, and player actions.
- `src/lib` contains Firebase initialization and Firestore repository functions.
- `src/pages` contains the account and league screens.
- `src/constants` and `src/utils` hold shared league rules and pure helpers.
- `src/types/league.d.ts` defines the domain models used by JSDoc annotations in this JavaScript project.

## Run locally

```sh
npm install
npm run dev
```

To use real accounts and shared data, get `.env` from Ben.

Publish the contents of `firestore.rules` in the Firebase console (Firestore Database > Rules). Republish these rules after changing transfer behavior. New accounts are members by default. To grant admin access, change that account's `users/{uid}` document `role` to `admin` in Firestore. Admins can add players and enter each week's value and points. Player documents keep their shared owner list; each manager's `users/{uid}` document stores their personal `squad`, budget, and ownership history. Position is a visual label, not a lineup constraint.

## Season and transfers

Week 1 starts December 16, 2026, following a two-week pre-season. This pre-season is added for development reasons. The season lasts ten weeks. Each manager starts with £100m and fills a seven-player squad: five starters plus two substitutes. All managers choose from the same player pool. Fill open slots during setup; after reaching seven, every transfer is a one-for-one swap and the outgoing player returns to the pool without affecting another manager's squad. Transfers are unavailable on Tuesdays.

Swaps compare the outgoing player's current value with the incoming player's current value, so value changes increase or reduce your remaining budget. The manager profile records purchase value and each ownership period; each player records weekly values and points. Weekly points count only for weeks covered by that manager's ownership period, including past weeks after a player leaves the squad. Admins enter each player's current-week value and points in **Admin data**. Player positions affect their appearance only.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site when you push to `main` or run it manually. In the repository settings, choose **Pages > Build and deployment > Source > GitHub Actions**. Add the six Firebase values from `.env.example` as repository Actions secrets with the same names. The Vite configuration uses `/fantasy-football/` as the project-site base path; if you rename the repository, update that base path in `vite.config.js`.

Firebase web configuration is included in the browser build; it identifies your Firebase project but does not grant database access by itself. Firestore rules enforce member and admin permissions. Never put service-account credentials in this app.
