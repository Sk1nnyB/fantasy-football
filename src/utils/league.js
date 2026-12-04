import {
  PAGE_TITLES,
  SEASON_LENGTH_WEEKS,
  SEASON_START_DATE,
  SQUAD_SIZE,
  STARTER_COUNT,
} from "../constants/league";

/** @param {number | string | null | undefined} amount */
export function formatPlayerValue(amount) {
  return `£${Number(amount || 0).toFixed(1)}m`;
}

/** @param {string} page */
export function getPageTitle(page) {
  return PAGE_TITLES[page] || PAGE_TITLES.home;
}

/** @param {import('../types/league').Player[]} players @param {string | undefined} uid @param {Record<string, import('../types/league').Acquisition>} [squad] */
export function getOwnedPlayers(players, uid, squad = {}) {
  const squadIds = new Set(Object.keys(squad || {}));
  return players.filter(
    (player) =>
      squadIds.has(player.id) || getPlayerOwnerIds(player).includes(uid),
  );
}

/** @param {Date} [now] */
export function getSeasonState(now = new Date()) {
  const start = new Date(SEASON_START_DATE);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const daysUntilStart = Math.ceil((firstDay - today) / 86_400_000);

  if (daysUntilStart > 0) {
    return {
      phase: "preseason",
      currentWeek: null,
      nextWeek: 1,
      daysUntilStart,
      startDate: firstDay,
    };
  }

  const currentWeek = Math.floor((today - firstDay) / (7 * 86_400_000)) + 1;
  if (currentWeek > SEASON_LENGTH_WEEKS) {
    return {
      phase: "complete",
      currentWeek: null,
      nextWeek: null,
      daysUntilStart: 0,
      startDate: firstDay,
    };
  }

  return {
    phase: "season",
    currentWeek,
    nextWeek: currentWeek,
    daysUntilStart: 0,
    startDate: firstDay,
  };
}

/** @param {Date} [now] */
export function isMarketClosed(now = new Date()) {
  return now.getDay() === 2;
}

/** @param {Date} [now] */
export function getMarketStatus(now = new Date()) {
  const season = getSeasonState(now);
  const locked = isMarketClosed(now);
  return {
    ...season,
    locked,
    canTrade: !locked && season.phase !== "complete",
  };
}

/** @param {import('../types/league').Player[]} players @param {string | undefined} uid @param {Record<string, import('../types/league').Acquisition} [squad] */
export function getMarketPlayers(players, uid, squad = {}) {
  const ownedIds = new Set([
    ...Object.keys(squad || {}),
    ...players
      .filter((player) => getPlayerOwnerIds(player).includes(uid))
      .map((player) => player.id),
  ]);
  return players.filter((player) => !ownedIds.has(player.id));
}

/** @param {import('../types/league').Player} player */
export function getPlayerOwnerIds(player) {
  return [
    ...new Set([
      ...(Array.isArray(player.ownerUids) ? player.ownerUids : []),
      ...(player.ownerUid ? [player.ownerUid] : []),
    ]),
  ];
}

/**
 * Share of league managers who currently have this player in their squad, as a
 * whole-number percentage. Returns null when there are no managers to measure.
 * @param {import('../types/league').Player} player
 * @param {import('../types/league').Manager[]} managers
 */
export function getPlayerPickRate(player, managers = []) {
  if (!managers.length) return null;
  const ownerIds = new Set(getPlayerOwnerIds(player));
  const picks = managers.filter(
    (manager) => ownerIds.has(manager.uid) || Boolean(manager.squad?.[player.id]),
  ).length;
  return Math.round((picks / managers.length) * 100);
}

/** @param {import('../types/league').Player[]} players @param {string} search */
export function searchPlayers(players, search) {
  const term = search.trim().toLowerCase();
  if (!term) return players;
  return players.filter((player) =>
    `${player.name} ${player.club}`
      .toLowerCase()
      .includes(term),
  );
}

/** @param {import('../types/league').Player[]} players */
export function getSquadValue(players) {
  return players.reduce(
    (total, player) => total + Number(player.value || 0),
    0,
  );
}

/** @param {import('../types/league').Player[]} players */
export function getStartingLineup(players) {
  return players.slice(0, STARTER_COUNT);
}

/** @param {import('../types/league').Player[]} players @param {string[]} excludedIds @param {number} limit */
export function getSubstitutes(players, excludedIds, limit) {
  const excluded = new Set(excludedIds);
  return players.filter((player) => !excluded.has(player.id)).slice(0, limit);
}

/** @param {import('../types/league').Player[]} players @param {import('../types/league').Manager} manager @param {number} week */
export function getManagerWeekPoints(players, manager, week) {
  const playerHistory = manager.playerHistory || {};
  const entries =
    Object.keys(playerHistory).length > 0
      ? Object.entries(playerHistory)
      : Object.entries(manager.squad || {}).map(([playerId, acquisition]) => [
          playerId,
          [acquisition],
        ]);
  const ownedThisWeek = entries.filter(([, acquisitions]) =>
    acquisitions.some(
      (acquisition) =>
        Number(acquisition.acquiredWeek || 1) <= week &&
        (acquisition.soldWeek == null || Number(acquisition.soldWeek) >= week),
    ),
  );
  // A manager only scores in weeks where they held a full squad.
  if (ownedThisWeek.length < SQUAD_SIZE) return 0;
  return ownedThisWeek.reduce((total, [playerId]) => {
    const player = players.find((item) => item.id === playerId);
    return total + Number(player?.weeklyPoints?.[week] || 0);
  }, 0);
}

/** @param {import('../types/league').Player} player @param {number} week */
export function getPlayerWeekValue(player, week) {
  return Number(player.valueHistory?.[week] ?? player.value ?? 0);
}

/** @param {import('../types/league').Manager} manager @param {import('../types/league').Player[]} players @param {number} week */
export function getManagerTotalPoints(manager, players, week) {
  let total = 0;
  for (let currentWeek = 1; currentWeek <= week; currentWeek += 1) {
    total += getManagerWeekPoints(players, manager, currentWeek);
  }
  return total;
}

/** @param {string} name */
export function formatPlayerName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || "Player";
  const surname = parts.at(-1);
  return `${parts[0].charAt(0).toUpperCase()}. ${surname}`;
}

const JERSEY_PALETTE = [
  "#D6ED69",
  "#E78668",
  "#78BFA2",
  "#7EA6D8",
  "#D9A7C4",
  "#F2C14E",
  "#A8A0D6",
];

/** @param {import('../types/league').Player} player */
export function getPlayerJerseyColor(player) {
  if (player.jerseyColor) return player.jerseyColor;
  const seed = `${player.id || ""}${player.name || ""}`;
  const hash = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  return JERSEY_PALETTE[hash % JERSEY_PALETTE.length];
}

/** The latest three recorded weekly scores, averaged to 1 decimal place. */
export function getPlayerForm(player) {
  const records = Object.entries(player?.weeklyPoints || {})
    .filter(([, points]) => points != null)
    .sort(([a], [b]) => Number(b) - Number(a))
    .slice(0, 3);
  if (records.length === 0) return null;
  const total = records.reduce((sum, [, points]) => sum + Number(points || 0), 0);
  return Math.round((total / records.length) * 10) / 10;
}

/** Latest week for which weekly points were recorded. */
export function getPlayerLastAppearance(player) {
  const weekNumbers = Object.entries(player?.weeklyPoints || {})
    .filter(([, points]) => points != null)
    .map(([week]) => Number(week));
  if (weekNumbers.length === 0) return null;
  return Math.max(...weekNumbers);
}

/** Format a budget amount as a signed difference string, e.g. "+£2.5m" or "−£1.0m". */
export function formatValueDifference(amount) {
  const difference = Number(amount || 0);
  return `${difference >= 0 ? "+" : "−"}${formatPlayerValue(Math.abs(difference))}`;
}

/** @param {string} hex */
export function getJerseyTextColor(hex) {
  const normalized = String(hex).replace("#", "");
  if (!/^([0-9a-f]{6})$/i.test(normalized)) return "#173829";
  const red = parseInt(normalized.slice(0, 2), 16);
  const green = parseInt(normalized.slice(2, 4), 16);
  const blue = parseInt(normalized.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 100) / 1000 >= 150
    ? "#173829"
    : "#FFFFFF";
}

/**
 * Sort a squad into a manager's chosen line-up order, appending any player
 * the order does not mention (a new signing) at the end, and skipping ids it
 * mentions that are no longer owned.
 *
 * The first STARTER_COUNT places of the result are the pitch, so this order is
 * the team selection itself. Every view of a squad must apply it — the home
 * pitch, the league-table modal — or they show different teams.
 *
 * @param {import('../types/league').Player[]} players
 * @param {string[] | undefined} order
 */
export function applyLineupOrder(players, order) {
  const squad = Array.isArray(players) ? players : [];
  const idToPlayer = new Map(squad.map((player) => [player.id, player]));
  const ordered = [];
  for (const id of Array.isArray(order) ? order : []) {
    const player = idToPlayer.get(id);
    if (player) {
      ordered.push(player);
      idToPlayer.delete(id);
    }
  }
  for (const player of idToPlayer.values()) ordered.push(player);
  return ordered;
}
