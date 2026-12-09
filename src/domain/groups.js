import { getMarketStatus, isMarketClosed } from "./season";

/**
 * A group owns a player pool (the market), the rules and the season calendar.
 * A league is a set of that group's managers with their own table. Today the
 * site runs one group and one league; the rules (budget, squad size, season
 * length) are still the shared ones in constants/league.js.
 *
 * @typedef {object} Group
 * @property {string} id
 * @property {string} name
 * @property {string} seasonStartDate  Local ISO date the season's week 1 starts.
 * @property {number | null} [frozenWeek]  Keep this week in progress forever, every game before
 *   it played (test groups).
 *
 * @typedef {object} League
 * @property {string} id
 * @property {string} groupId
 * @property {string} name
 * @property {string[] | null} managerUids  Members; null means every manager in the group.
 */

/**
 * The date a frozen group is kept at: midday on the Wednesday after game
 * `frozenWeek - 1`, so week `frozenWeek` is in progress and every game
 * before it has been played. It never reaches game day, so no more weeks
 * count as played.
 * @param {Group} group
 */
export function getFrozenDate(group) {
  const start = new Date(group.seasonStartDate);
  return new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() + 7 * (Number(group.frozenWeek) - 2) + 1,
    12,
  );
}

/**
 * The market status for a group at `now`. A frozen group stays on its week
 * (see getFrozenDate), but still locks on real Tuesdays. `lockOverride`
 * forces the lock on (true) or off (false), so a test group can try both.
 * @param {Group} group
 * @param {Date} [now]
 * @param {boolean | null} [lockOverride]
 * @returns {import('../types/league').MarketStatus}
 */
export function getGroupMarketStatus(group, now = new Date(), lockOverride = null) {
  if (!group.frozenWeek && lockOverride == null) return getMarketStatus(now, group.seasonStartDate);
  const status = getMarketStatus(
    group.frozenWeek ? getFrozenDate(group) : now,
    group.seasonStartDate,
  );
  const locked = lockOverride ?? isMarketClosed(now);
  return { ...status, locked, canTrade: !locked && status.phase !== "complete" };
}

/**
 * The managers who play in `league`.
 * @template {{ uid?: string }} M
 * @param {League} league
 * @param {M[]} managers
 * @returns {M[]}
 */
export function getLeagueManagers(league, managers) {
  if (!league.managerUids) return managers;
  const members = new Set(league.managerUids);
  return managers.filter((manager) => manager.uid && members.has(manager.uid));
}
