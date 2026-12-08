import { getManagerWeekPoints } from "./scoring";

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
  return `65px minmax(190px,1.5fr) minmax(170px,1.2fr) repeat(${seasonLength},54px) 90px`;
}
