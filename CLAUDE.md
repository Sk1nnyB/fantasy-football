# Five-A-Side League

React 19 + Vite + Firebase, plain JavaScript with JSDoc types. See README.md for the code layout.

## Checks

- `npm run check` runs lint, the Prettier check and the unit tests. Run it before saying work is done.
- Edits you make are auto-formatted and linted by a Claude Code hook (`.claude/hooks/format-and-lint.mjs`). If it reports ESLint problems, fix them straight away.
- Git hooks: pre-commit runs Prettier and ESLint on staged files; pre-push runs `npm run check`. Never bypass them with `--no-verify`; fix the cause instead.
- `npm run lint` uses `--max-warnings=0`, so warnings fail too.

## Conventions

- League rules live in `src/domain` as pure functions with a `*.test.js` beside each. Add or update tests there when rules change.
- Transfer rules live only in `src/domain/transfers.js`. Firestore transactions and demo mode both apply its plans.
- Colours use CSS `light-dark()` so dark mode works; don't add one-theme-only colours.
- Test against the demo league with the `dev-demo` launch config (no Firebase needed).
- When a change is something managers would notice, add a short entry to the top of `src/constants/siteUpdates.js` so it shows in the notification bell (see README, "Announcing site updates"). Never change an existing entry's `id`.
