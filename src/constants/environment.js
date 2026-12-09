/**
 * The test environment is a developer tool: `npm run dev:test` runs the dev
 * server in "test-league" mode, with the test group stuck on week 4, local
 * test data and no Firebase. It never switches on in a built site, so the
 * deployed league can't show it. Anything else is the real site (or, without
 * Firebase settings, the demo).
 */
export const IS_TEST_ENVIRONMENT = import.meta.env.DEV && import.meta.env.MODE === "test-league";
