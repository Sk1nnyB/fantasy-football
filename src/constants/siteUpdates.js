/**
 * News about the website itself, shown in every manager's notification bell.
 *
 * To announce a change, add an entry at the top and deploy. Keep `id`
 * unique and never reuse or change one: it is how the bell remembers who
 * has read it. `date` is when it went live (YYYY-MM-DD). `page` is optional:
 * the page the notification opens ("home", "market", "weekly", "table", "how").
 *
 * @type {{ id: string, date: string, title: string, body: string, page?: string }[]}
 */
export const SITE_UPDATES = [
  {
    id: "table-captains-stratagems",
    date: "2026-12-09",
    title: "Captains and stratagems in the table",
    body: "Each played week in the league table now shows a C if the manager had a captain, and TC, BB or UT if they played a stratagem. Hover a badge to see who they captained. Open a manager's squad to see their captain for the coming game.",
    page: "table",
  },
  {
    id: "new-scoring",
    date: "2026-12-09",
    title: "New scoring",
    body: "Turning up is now 2 points and Man of the Match 3. A goal is 1 point; assists, saves and defensive contributions are half a point each. Being late is still -1 and an own goal -2. Yellow cards no longer cost points.",
    page: "how",
  },
  {
    id: "weeks-end-on-game-day",
    date: "2026-12-09",
    title: "Weeks now end on game day",
    body: "Each week now ends with its Tuesday game, so your line-up and captain count for the coming game. Transfers are unlimited until the first game, managers level on points share a place in the table, and the table achievements only count from week 3.",
    page: "how",
  },
  {
    id: "team-of-the-week",
    date: "2026-12-09",
    title: "Team of the week",
    body: "The Weekly page now shows the dream team (the best five who played, top scorer as captain) beside the best real team that week, each on a pitch in its formation with what it cost.",
    page: "weekly",
  },
  {
    id: "captain-percent-and-clear-all",
    date: "2026-12-09",
    title: "Captain % and Clear all",
    body: "See how many managers captained each player in the latest week: sort the market by it, find it in the table view and in each player's details. You can also clear all your notifications at once.",
    page: "market",
  },
  {
    id: "pitch-week-points",
    date: "2026-12-09",
    title: "Points on the pitch",
    body: "Players on your pitch now show what they scored in the current week, instead of a dash.",
    page: "home",
  },
  {
    id: "captains-and-stratagems",
    date: "2026-12-09",
    title: "New: captains and stratagems",
    body: "Only your starting five score now, and your captain scores double. Play Triple Captain, Unlimited Transfers or Bench Boost: each is free once a season, then £5m.",
    page: "how",
  },
  {
    id: "weekly-page",
    date: "2026-12-09",
    title: "New: Weekly page",
    body: "Pick a week, or the whole season, to see the best and worst managers and players, your team as it was, and every player's score.",
    page: "weekly",
  },
  {
    id: "trophy-cabinet",
    date: "2026-12-09",
    title: "New: trophy cabinet and table movement",
    body: "Finish top three for a trophy and unlock achievements like Manager of the week. The table now shows who's climbing and who's slipping.",
  },
  {
    id: "mobile-tidy-up",
    date: "2026-12-09",
    title: "Easier to use on your phone",
    body: "Bigger text and buttons, a menu bar that stays at the top, and a league table that keeps names and points in view while you scroll the weeks.",
    page: "table",
  },
  {
    id: "notifications",
    date: "2026-12-08",
    title: "New: notifications",
    body: "The bell up here now tells you about new prices, points, signings, injuries and site updates like this one.",
  },
  {
    id: "player-details",
    date: "2026-12-08",
    title: "New: player details and fun facts",
    body: "Click any player, including your own, to see their previous games, fun stats and the occasional fun fact.",
    page: "market",
  },
  {
    id: "tuesday-lineup-lock",
    date: "2026-12-08",
    title: "Line-ups now lock on Tuesdays",
    body: "Like transfers, your starting five and formation can't be changed on Tuesdays while points are entered.",
    page: "how",
  },
];

/** How many of the latest site updates the bell shows. */
export const SITE_UPDATES_SHOWN = 5;
