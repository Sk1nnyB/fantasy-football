import { SEASON_LENGTH_WEEKS, SEASON_START_DATE } from "../constants/league";

const DAY_MS = 86_400_000;

/** Which phase of the season `now` falls in, and the current week if any. */
export function getSeasonState(now = new Date(), startDate = SEASON_START_DATE) {
  const start = new Date(startDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  // Whole days apart, rounded so a clock change (a 23- or 25-hour day) can't
  // tip the count over a boundary.
  const daysFromStart = Math.round((today - firstDay) / DAY_MS);
  const daysUntilStart = -daysFromStart;

  if (daysUntilStart > 0) {
    return {
      phase: "preseason",
      currentWeek: null,
      nextWeek: 1,
      daysUntilStart,
      startDate: firstDay,
    };
  }

  const currentWeek = Math.floor(daysFromStart / 7) + 1;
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

/** The market shuts every Tuesday, when points are entered. */
export function isMarketClosed(now = new Date()) {
  return now.getDay() === 2;
}

/** @returns {import('../types/league').MarketStatus} */
export function getMarketStatus(now = new Date(), startDate = SEASON_START_DATE) {
  const season = getSeasonState(now, startDate);
  const locked = isMarketClosed(now);
  return { ...season, locked, canTrade: !locked && season.phase !== "complete" };
}

/** The week new signings and swaps take effect from. */
export function getActiveWeek(status) {
  return status.currentWeek ?? status.nextWeek ?? SEASON_LENGTH_WEEKS;
}

/** Short status shown in the top bar. */
export function getSeasonLabel(status) {
  if (status.phase === "preseason") return `Pre-season · Week 1 in ${status.daysUntilStart} days`;
  if (status.phase === "complete") return "Season complete";
  return `Week ${status.currentWeek} / ${SEASON_LENGTH_WEEKS}`;
}
