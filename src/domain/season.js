import { SEASON_LENGTH_WEEKS, SEASON_START_DATE } from "../constants/league";

const DAY_MS = 86_400_000;

/**
 * Which phase of the season `now` falls in. Each week ends on its game day:
 * week 1's game is on `startDate` (the first game), week 2's seven days later,
 * and so on. A week runs from the day after the previous game up to and
 * including its own game day. Before the first game is pre-season; the day
 * after the last game the season is complete.
 *
 * `currentWeek` is the week in progress (its game still to come, or today);
 * `gameDate` is that game's day and `daysUntilGame` counts down to it.
 */
export function getSeasonState(now = new Date(), startDate = SEASON_START_DATE) {
  const start = new Date(startDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstGame = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  // Whole days apart, rounded so a clock change (a 23- or 25-hour day) can't
  // tip the count over a boundary.
  const daysFromStart = Math.round((today - firstGame) / DAY_MS);
  const gameDateOf = (week) =>
    new Date(firstGame.getFullYear(), firstGame.getMonth(), firstGame.getDate() + 7 * (week - 1));

  if (daysFromStart < 0) {
    return {
      phase: "preseason",
      currentWeek: null,
      nextWeek: 1,
      daysUntilStart: -daysFromStart,
      startDate: firstGame,
      gameDate: firstGame,
      daysUntilGame: -daysFromStart,
    };
  }

  const currentWeek = daysFromStart === 0 ? 1 : Math.ceil(daysFromStart / 7) + 1;
  if (currentWeek > SEASON_LENGTH_WEEKS) {
    return {
      phase: "complete",
      currentWeek: null,
      nextWeek: null,
      daysUntilStart: 0,
      startDate: firstGame,
      gameDate: null,
      daysUntilGame: null,
    };
  }

  return {
    phase: "season",
    currentWeek,
    nextWeek: currentWeek,
    daysUntilStart: 0,
    startDate: firstGame,
    gameDate: gameDateOf(currentWeek),
    daysUntilGame: (currentWeek - 1) * 7 - daysFromStart,
  };
}

/** Whether today is the current week's game day. */
export function isGameDay(status) {
  return status.phase === "season" && status.daysUntilGame === 0;
}

/**
 * Weeks whose game has been played: everything before the current week, and
 * the current week too on its game day, when its points are entered.
 * @param {Pick<import('../types/league').MarketStatus, 'phase' | 'currentWeek' | 'daysUntilGame'>} status
 */
export function getPlayedWeekCount(status) {
  if (status.phase === "complete") return SEASON_LENGTH_WEEKS;
  if (status.phase !== "season" || !status.currentWeek) return 0;
  return isGameDay(status) ? status.currentWeek : status.currentWeek - 1;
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

/** The week new signings and swaps take effect from: the week in progress (1 in pre-season). */
export function getActiveWeek(status) {
  return status.currentWeek ?? status.nextWeek ?? SEASON_LENGTH_WEEKS;
}

/** "in 3 days", "tomorrow" or "today". */
function inDays(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** Short status shown in the top bar. */
export function getSeasonLabel(status) {
  if (status.phase === "preseason")
    return `Pre-season · First game ${inDays(status.daysUntilStart)}`;
  if (status.phase === "complete") return "Season complete";
  const game = status.daysUntilGame === 0 ? "game day" : `game ${inDays(status.daysUntilGame)}`;
  return `Week ${status.currentWeek} / ${SEASON_LENGTH_WEEKS} · ${game}`;
}
