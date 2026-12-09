import { getMarketStatus } from "./season";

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
 * @property {number | null} [frozenWeek]  Keep the calendar on this week forever (test groups).
 *
 * @typedef {object} League
 * @property {string} id
 * @property {string} groupId
 * @property {string} name
 * @property {string[] | null} managerUids  Members; null means every manager in the group.
 */

const DAY_MS = 86_400_000;
const TUESDAY = 2;

/** `date` as a local "YYYY-MM-DDT00:00:00" string, the format of SEASON_START_DATE. */
function toLocalStartString(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T00:00:00`;
}

/**
 * The start date that puts `now` in `week`: weeks run Tuesday to Monday, so
 * it's the Tuesday on or before today, moved back `week - 1` weeks.
 * @param {number} week
 * @param {Date} [now]
 */
export function startDateForWeek(week, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const sinceTuesday = (today.getDay() - TUESDAY + 7) % 7;
  const start = new Date(today.getTime() - (sinceTuesday + 7 * (week - 1)) * DAY_MS);
  return toLocalStartString(start);
}

/** The group's season start date, slid along for a frozen group so `now` stays in its week. */
export function getGroupStartDate(group, now = new Date()) {
  return group.frozenWeek ? startDateForWeek(group.frozenWeek, now) : group.seasonStartDate;
}

/**
 * The market status for a group at `now`. `lockOverride` forces the Tuesday
 * lock on (true) or off (false), so a test group can try both.
 * @param {Group} group
 * @param {Date} [now]
 * @param {boolean | null} [lockOverride]
 * @returns {import('../types/league').MarketStatus}
 */
export function getGroupMarketStatus(group, now = new Date(), lockOverride = null) {
  const status = getMarketStatus(now, getGroupStartDate(group, now));
  if (lockOverride == null) return status;
  return {
    ...status,
    locked: lockOverride,
    canTrade: !lockOverride && status.phase !== "complete",
  };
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
