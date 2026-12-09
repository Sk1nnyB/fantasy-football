import { getManagerWeekPoints, getWeekPicks } from "./scoring";
import { STRATAGEMS } from "../constants/stratagems";

export const DEFAULT_CLUB = "Sunday League FC";

/** Text columns sort A–Z first; number columns highest first. */
export function defaultSortDirection(key) {
  return key === "name" || key === "club" ? "asc" : "desc";
}

/**
 * Sort the league table. Keys: "name", "club", "points", or "w<week>".
 * Weeks after `weekCount` haven't been played and count as 0.
 */
export function sortStandings(managers, players, { key, direction, weekCount }) {
  const dir = direction === "asc" ? 1 : -1;
  const weekPoints = (manager, week) =>
    week <= weekCount ? getManagerWeekPoints(players, manager, week) : 0;
  const compare = (a, b) => {
    if (key === "name") return (a.name || "").localeCompare(b.name || "");
    if (key === "club") return (a.club || DEFAULT_CLUB).localeCompare(b.club || DEFAULT_CLUB);
    if (key === "points") return Number(a.points || 0) - Number(b.points || 0);
    if (key.startsWith("w")) {
      const week = Number(key.slice(1));
      return weekPoints(a, week) - weekPoints(b, week);
    }
    return 0;
  };
  return [...(managers || [])].sort((a, b) => dir * compare(a, b));
}

export function buildTableColumns(seasonLength) {
  // The CSS variables let narrow screens shrink or hide the fixed columns.
  return `var(--col-rank,65px) var(--col-manager,minmax(190px,1.5fr)) var(--col-club,minmax(170px,1.2fr)) repeat(${seasonLength},var(--col-week,54px)) var(--col-points,90px)`;
}

/** Weeks 1 to `weekCount`. */
export function weeksUpTo(weekCount) {
  return Array.from({ length: Math.max(0, weekCount) }, (_, index) => index + 1);
}

/**
 * Managers ranked by their points across `weeks`, highest first. Managers on
 * the same points share a place (1, 1, 3) and are listed A–Z.
 * `pointsFor` defaults to live scoring; pass another to rank past seasons.
 * @template {{ uid?: string, name?: string }} M
 * @param {M[]} managers
 * @param {import('../types/league').Player[]} players
 * @param {number[]} weeks
 * @param {(manager: M, week: number) => number} [pointsFor]
 * @returns {{ manager: M, points: number, rank: number }[]}
 */
export function rankManagers(managers, players, weeks, pointsFor) {
  const weekPoints = pointsFor ?? ((manager, week) => getManagerWeekPoints(players, manager, week));
  const rows = (managers || [])
    .map((manager) => ({
      manager,
      points: weeks.reduce((total, week) => total + Number(weekPoints(manager, week) || 0), 0),
      rank: 0,
    }))
    .sort(
      (a, b) => b.points - a.points || (a.manager.name || "").localeCompare(b.manager.name || ""),
    );
  rows.forEach((row, index) => {
    row.rank =
      index > 0 && rows[index - 1].points === row.points ? rows[index - 1].rank : index + 1;
  });
  return rows;
}

/** A stable key for a manager in lookups. */
export function managerKey(manager) {
  return manager.uid || manager.name || "";
}

/**
 * Each manager's place in the table by their `points`: managers on the same
 * points share a place (1, 2, 2, 4), whatever order the table is sorted in.
 * @param {{ uid?: string, name?: string, points?: number }[]} managers
 * @returns {Map<string, number>} keyed by `managerKey`
 */
export function getPlaces(managers) {
  const totals = (managers || []).map((manager) => Number(manager.points || 0));
  return new Map(
    (managers || []).map((manager, index) => [
      managerKey(manager),
      1 + totals.filter((points) => points > totals[index]).length,
    ]),
  );
}

/**
 * The table in place order, highest points first; managers sharing a place
 * are listed A–Z.
 * @template {{ name?: string, points?: number }} M
 * @param {M[]} managers
 * @returns {M[]}
 */
export function byPlace(managers) {
  return [...(managers || [])].sort(
    (a, b) =>
      Number(b.points || 0) - Number(a.points || 0) || (a.name || "").localeCompare(b.name || ""),
  );
}

/**
 * Places each manager moved in the overall table in the latest week:
 * positive is up, negative is down. Empty until two weeks have been played.
 * @returns {Record<string, number>} keyed by `managerKey`
 */
export function getRankMovement(managers, players, weekCount) {
  if (weekCount < 2) return {};
  const before = new Map(
    rankManagers(managers, players, weeksUpTo(weekCount - 1)).map((row) => [
      managerKey(row.manager),
      row.rank,
    ]),
  );
  return Object.fromEntries(
    rankManagers(managers, players, weeksUpTo(weekCount)).map((row) => [
      managerKey(row.manager),
      before.get(managerKey(row.manager)) - row.rank,
    ]),
  );
}

/**
 * What a manager chose for a played week, for the league table: their captain
 * (null if they had none) and any stratagem they played. Only call this for
 * weeks already played, so nobody sees a rival's picks before the game.
 * @param {import('../types/league').Manager} manager
 * @param {import('../types/league').Player[]} players
 * @param {number} week
 */
export function getWeekChoices(manager, players, week) {
  const { captainId } = getWeekPicks(manager, week);
  const captain = captainId ? players.find((player) => player.id === captainId) : null;
  const stratagem = STRATAGEMS.find((item) => item.id === manager.stratagems?.[week]) ?? null;
  return {
    captain: captain ? { id: captain.id, name: captain.name } : null,
    stratagem: stratagem
      ? { id: stratagem.id, short: stratagem.short, title: stratagem.title }
      : null,
  };
}
