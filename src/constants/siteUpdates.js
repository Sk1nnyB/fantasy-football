/**
 * News about the website itself, shown in every manager's notification bell.
 *
 * To announce a change, add an entry at the top and deploy. Keep `id`
 * unique and never reuse or change one: it is how the bell remembers who
 * has read it. `date` is when it went live (YYYY-MM-DD). `page` is optional:
 * the page the notification opens ("home", "market", "table", "how").
 *
 * @type {{ id: string, date: string, title: string, body: string, page?: string }[]}
 */
export const SITE_UPDATES = [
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
