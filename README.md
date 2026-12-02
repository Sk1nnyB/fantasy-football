# Sunday League

A private fantasy football league for friends, built with React, Bootstrap, Firebase Authentication and Cloud Firestore.

## Run locally

```sh
npm install
npm run dev
```

Without Firebase settings, the app opens in demo mode so you can explore the screens. To use real accounts and shared data, copy `.env.example` to `.env` and add your Firebase web app configuration. Enable Email/Password sign-in in Firebase Authentication and create a Firestore database. Add your deployed GitHub Pages URL to Firebase Authentication's authorized domains.

Publish the contents of `firestore.rules` in the Firebase console (Firestore Database > Rules). New accounts are members by default. To grant admin access, change that account's `users/{uid}` document `role` to `admin` in the Firestore console. Admins can add and remove player records in the app. Players require a `name`, `position`, `club`, `number`, `value`, `ownerUid`, and `listed` field. Create a user account for each manager before assigning their `ownerUid` to players.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys the site when you push to `main` or run it manually. In the repository settings, choose **Pages > Build and deployment > Source > GitHub Actions**. Add the six Firebase values from `.env.example` as repository Actions secrets with the same names. The Vite configuration uses `/fantasy-football/` as the project-site base path; if you rename the repository, update that base path in `vite.config.js`.

Firebase web configuration is included in the browser build; it identifies your Firebase project but does not grant database access by itself. Firestore rules enforce member and admin permissions. Never put service-account credentials in this app.