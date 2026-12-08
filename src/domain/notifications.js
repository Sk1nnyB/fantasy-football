/**
 * The bell's notifications, worked out from league data the admins already
 * enter (prices, points, players), the season calendar and the site update
 * notes in constants/siteUpdates.js. Nothing is stored except which ids a
 * manager has read, so each id must stay the same for the same piece of news.
 */
import { SEASON_LENGTH_WEEKS, SQUAD_SIZE } from "../constants/league";
import { SITE_UPDATES, SITE_UPDATES_SHOWN } from "../constants/siteUpdates";
import { formatPlayerName, formatPlayerValue, formatValueDifference } from "./format";
import { getManagerWeekPoints } from "./scoring";
import { getSeasonState } from "./season";

/** @typedef {import('../types/league').Player} Player */
/**
 * @typedef {{
 *   id: string,
 *   kind: "update" | "closed" | "injury" | "points" | "prices" | "squad" | "player",
 *   week: number,
 *   title: string,
 *   body: string,
 *   action?: { page: string } | { playerId: string },
 * }} LeagueNotification
 */

/** Within a week, the most urgent kinds come first. */
const KIND_ORDER = ["update", "closed", "injury", "points", "prices", "squad", "player"];

const weeksOf = (record) =>
  Object.keys(record || {})
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

/** The week a player first appeared in the pool, from their value history. */
function firstWeekOf(player) {
  return weeksOf(player.valueHistory)[0] ?? 0;
}

/**
 * How much a player's value changed in `week`, compared with the previous
 * recorded week or, for their first week, the price they were listed at.
 */
export function getValueChange(player, week) {
  const history = player.valueHistory || {};
  if (history[week] == null) return 0;
  const earlier = weeksOf(history).filter((item) => item < week);
  const previous = earlier.length ? history[earlier.at(-1)] : player.listedPrice;
  if (previous == null) return 0;
  const change = Number(history[week]) - Number(previous);
  return Math.abs(change) < 0.001 ? 0 : Math.round(change * 10) / 10;
}

function priceNotifications(players, ownedIds) {
  const weeks = [...new Set(players.flatMap((player) => weeksOf(player.valueHistory)))];
  return weeks.flatMap((week) => {
    const changes = players
      .map((player) => ({ player, change: getValueChange(player, week) }))
      .filter(({ change }) => change !== 0);
    if (changes.length === 0) return [];

    const headline = [...changes].sort((a, b) => b.change - a.change)[0];
    const mover =
      headline.change > 0 ? headline : [...changes].sort((a, b) => a.change - b.change)[0];
    const squadChange = changes
      .filter(({ player }) => ownedIds.has(player.id))
      .reduce((total, { change }) => total + change, 0);
    const count = changes.length === 1 ? "1 player" : `${changes.length} players`;
    const parts = [
      `${count} changed value.`,
      `Biggest ${mover.change > 0 ? "riser" : "faller"}: ${formatPlayerName(mover.player.name)} (${formatValueDifference(mover.change)}).`,
    ];
    if (squadChange !== 0) parts.push(`Your squad: ${formatValueDifference(squadChange)}.`);
    return [
      {
        id: `prices:${week}`,
        kind: "prices",
        week,
        title: `New prices for week ${week}`,
        body: parts.join(" "),
        action: { page: "market" },
      },
    ];
  });
}

/** The game week a date falls in, so site updates sort among league news. */
function weekOfDate(date) {
  const state = getSeasonState(date);
  if (state.phase === "season") return state.currentWeek;
  return state.phase === "complete" ? SEASON_LENGTH_WEEKS : 1;
}

/** The latest site updates that have gone live by `now`. */
function updateNotifications(updates, now) {
  return updates
    .map((update) => ({ update, date: new Date(`${update.date}T00:00:00`) }))
    .filter(({ date }) => date <= now)
    .sort((a, b) => b.date - a.date)
    .slice(0, SITE_UPDATES_SHOWN)
    .map(({ update, date }) => ({
      id: `update:${update.id}`,
      kind: "update",
      week: weekOfDate(date),
      title: update.title,
      body: update.body,
      ...(update.page && { action: { page: update.page } }),
    }));
}

function pointsNotifications(players, manager) {
  const weeks = [
    ...new Set(
      players.flatMap((player) =>
        weeksOf(player.weeklyPoints).filter((week) => Number(player.weeklyPoints[week]) !== 0),
      ),
    ),
  ];
  return weeks.map((week) => {
    const points = manager ? getManagerWeekPoints(players, manager, week) : 0;
    return {
      id: `points:${week}`,
      kind: "points",
      week,
      title: `Week ${week} points are in`,
      body: points
        ? `Your squad scored ${points} points. See where that leaves you.`
        : "See how the league table has moved.",
      action: { page: "table" },
    };
  });
}

/**
 * Every notification for a manager, newest first.
 * @param {{
 *   players: Player[],
 *   owned: Player[],
 *   manager?: { squad?: object, playerHistory?: object } | null,
 *   marketStatus: import('../types/league').MarketStatus,
 *   now?: Date,
 *   updates?: typeof SITE_UPDATES,
 * }} args
 * @returns {LeagueNotification[]}
 */
export function getNotifications({
  players,
  owned,
  manager = null,
  marketStatus,
  now = new Date(),
  updates = SITE_UPDATES,
}) {
  const ownedIds = new Set(owned.map((player) => player.id));
  const thisWeek = marketStatus.currentWeek ?? marketStatus.nextWeek ?? 0;
  /** @type {LeagueNotification[]} */
  const list = [
    ...updateNotifications(updates, now),
    ...priceNotifications(players, ownedIds),
    ...pointsNotifications(players, manager),
  ];

  for (const player of players) {
    if (ownedIds.has(player.id)) {
      if (player.injured) {
        list.push({
          id: `injury:${player.id}`,
          kind: "injury",
          week: thisWeek,
          title: `${formatPlayerName(player.name)} is injured`,
          body: "One of your squad is on the treatment table. A swap might be worth a look.",
          action: { playerId: player.id },
        });
      }
    } else {
      list.push({
        id: `player:${player.id}`,
        kind: "player",
        week: firstWeekOf(player),
        title: `New in the market: ${player.name}`,
        body: `${player.club || "Independent"} · ${formatPlayerValue(player.value)}`,
        action: { playerId: player.id },
      });
    }
  }

  if (marketStatus.locked) {
    const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    list.push({
      id: `closed:${day}`,
      kind: "closed",
      week: thisWeek,
      title: "Transfer window closed today",
      body: "It's Tuesday: points are being entered. Transfers and line-up changes reopen tomorrow.",
    });
  }

  if (marketStatus.phase !== "complete" && owned.length < SQUAD_SIZE) {
    list.push({
      id: `squad:${thisWeek}`,
      kind: "squad",
      week: thisWeek,
      title: `Your squad has ${owned.length} of ${SQUAD_SIZE} players`,
      body: "You won't score points until every place is filled.",
      action: { page: "market" },
    });
  }

  return list.sort(
    (a, b) => b.week - a.week || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind),
  );
}

/**
 * The ids to treat as already read the first time a manager sees the bell,
 * so they aren't greeted by the whole season's history: everything from
 * before the latest week, and every player already in the pool.
 * @param {LeagueNotification[]} notifications
 */
export function getInitiallyReadIds(notifications) {
  const latest = Math.max(0, ...notifications.map((item) => item.week));
  return notifications
    .filter((item) => item.kind === "player" || item.week < latest)
    .map((item) => item.id);
}
