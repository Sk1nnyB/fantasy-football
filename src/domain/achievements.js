import { CURRENT_SEASON, SQUAD_SIZE } from "../constants/league";
import { getHeldPlayerIds, getManagerWeekPoints } from "./scoring";
import { managerKey, rankManagers, weeksUpTo } from "./standings";
import { getSeasonSnapshot, isSeasonArchived } from "./seasonArchive";
import { getSeasonWeekCount } from "./weekly";

/** @typedef {import('../types/league').Player} Player */
/** @typedef {import('../types/league').Manager} Manager */

/** Weeks a season needs before the "every week" achievements can be earned. */
export const MIN_WEEKS_FOR_STREAKS = 3;

/**
 * The first week the table counts for achievements. Places after one or two
 * games are mostly luck, so leading the table, climbing it and holding the
 * record score only count from here.
 */
export const FIRST_TABLE_WEEK = 3;

/**
 * Every achievement a manager can earn, in the order the cabinet shows them.
 * `repeatable` ones show how many times they were won.
 */
export const ACHIEVEMENTS = [
  {
    id: "manager-of-the-week",
    title: "Manager of the week",
    description: "Top score in a gameweek.",
    repeatable: true,
  },
  {
    id: "back-to-back",
    title: "Back to back",
    description: "Top score two weeks running.",
  },
  {
    id: "top-of-the-table",
    title: "Top of the table",
    description: `Led the league after any week from week ${FIRST_TABLE_WEEK} on.`,
  },
  {
    id: "on-the-up",
    title: "On the up",
    description: `Climbed two or more places in a week, from week ${FIRST_TABLE_WEEK} on.`,
  },
  {
    id: "record-breaker",
    title: "Record breaker",
    description: `Holds the season's highest single-week score, once ${FIRST_TABLE_WEEK} weeks are played.`,
  },
  {
    id: "full-house",
    title: "Full house",
    description: `A full squad in every week, ${MIN_WEEKS_FOR_STREAKS} weeks or more.`,
  },
  {
    id: "set-and-forget",
    title: "Set and forget",
    description: `No transfers after week 1, ${MIN_WEEKS_FOR_STREAKS} weeks or more.`,
  },
  {
    id: "shrewd-buy",
    title: "Shrewd buy",
    description: "Own a player now worth £1m more than you paid.",
  },
  {
    id: "wooden-spoon",
    title: "Wooden spoon",
    description: "Lowest score in a gameweek. Someone has to.",
    repeatable: true,
  },
];

/** Keys of everyone on the top (or bottom) score of a ranked list, if anyone scored. */
function keysOn(rows, points) {
  return new Set(rows.filter((row) => row.points === points).map((row) => managerKey(row.manager)));
}

/**
 * How many times `manager` earned each achievement in one season.
 * @returns {Record<string, number>}
 */
function countAchievements(manager, managers, players, weekCount) {
  const key = managerKey(manager);
  const counts = Object.fromEntries(ACHIEVEMENTS.map((achievement) => [achievement.id, 0]));
  const weeks = weeksUpTo(weekCount);
  let wonLastWeek = false;
  let previousRank = null;
  let bestWeek = 0;
  let recordWeek = 0;

  for (const week of weeks) {
    const weekTable = rankManagers(managers, players, [week]);
    const top = weekTable[0]?.points ?? 0;
    const bottom = weekTable.at(-1)?.points ?? 0;
    // A week where nobody scored hasn't really been played yet.
    const played = top > 0;
    const won = played && keysOn(weekTable, top).has(key);
    if (won) counts["manager-of-the-week"] += 1;
    if (won && wonLastWeek) counts["back-to-back"] = 1;
    wonLastWeek = won;
    if (played && weekTable.length > 1 && bottom < top && keysOn(weekTable, bottom).has(key)) {
      counts["wooden-spoon"] += 1;
    }

    const table = rankManagers(managers, players, weeksUpTo(week));
    const rank = table.find((row) => managerKey(row.manager) === key)?.rank ?? null;
    const tableCounts = week >= FIRST_TABLE_WEEK;
    if (tableCounts && played && rank === 1) counts["top-of-the-table"] = 1;
    if (tableCounts && previousRank != null && rank != null && previousRank - rank >= 2) {
      counts["on-the-up"] = 1;
    }
    previousRank = rank;

    bestWeek = Math.max(bestWeek, getManagerWeekPoints(players, manager, week));
    recordWeek = Math.max(recordWeek, top);
  }

  if (weekCount >= FIRST_TABLE_WEEK && recordWeek > 0 && bestWeek === recordWeek) {
    counts["record-breaker"] = 1;
  }

  if (weekCount >= MIN_WEEKS_FOR_STREAKS) {
    if (weeks.every((week) => getHeldPlayerIds(manager, week).length >= SQUAD_SIZE)) {
      counts["full-house"] = 1;
    }
    const acquisitions = Object.values(manager.playerHistory || {}).flat();
    if (
      acquisitions.length > 0 &&
      acquisitions.every(
        (acquisition) => Number(acquisition.acquiredWeek || 1) <= 1 && acquisition.soldWeek == null,
      )
    ) {
      counts["set-and-forget"] = 1;
    }
  }

  const shrewd = Object.entries(manager.squad || {}).some(([playerId, acquisition]) => {
    const player = players.find((item) => item.id === playerId);
    return player && Number(player.value) - Number(acquisition.purchasePrice) >= 1;
  });
  if (shrewd) counts["shrewd-buy"] = 1;

  return counts;
}

/**
 * Season trophies for finishing 1st, 2nd or 3rd. Saved seasons come from the
 * manager's history; this season counts once it is over, until it is saved.
 * @returns {{ season: string, place: 1 | 2 | 3 }[]}
 */
export function getTrophies(manager, managers, players, { weekCount, seasonComplete }) {
  const trophies = Object.entries(manager.seasonHistory || {})
    .filter(([, record]) => record.rank >= 1 && record.rank <= 3)
    .map(([season, record]) => ({ season, place: /** @type {1|2|3} */ (record.rank) }));
  if (seasonComplete && !isSeasonArchived(managers, CURRENT_SEASON)) {
    const row = rankManagers(managers, players, weeksUpTo(weekCount)).find(
      (entry) => managerKey(entry.manager) === managerKey(manager),
    );
    if (row && row.rank <= 3 && row.points > 0) {
      trophies.push({ season: CURRENT_SEASON, place: /** @type {1|2|3} */ (row.rank) });
    }
  }
  return trophies.sort((a, b) => b.season.localeCompare(a.season) || a.place - b.place);
}

/**
 * Each season to count achievements from: every saved season that kept
 * player scores, rebuilt from its archive, plus the live season until it is
 * saved. So achievements build up over a manager's whole time in the league.
 */
function seasonsToCount(manager, managers, players, weekCount) {
  const key = managerKey(manager);
  const saved = new Set((managers || []).flatMap((item) => Object.keys(item.seasonHistory || {})));
  const seasons = [...saved].flatMap((name) => {
    const snapshot = getSeasonSnapshot(managers, players, name);
    const them = snapshot.managers.find((item) => managerKey(item) === key);
    if (!them || !snapshot.hasPlayerScores) return [];
    return [
      {
        manager: them,
        managers: snapshot.managers,
        players: snapshot.players,
        weekCount: getSeasonWeekCount(managers, name, 0),
      },
    ];
  });
  if (!isSeasonArchived(managers, CURRENT_SEASON)) {
    seasons.push({ manager, managers, players, weekCount });
  }
  return seasons;
}

/**
 * A manager's trophy cabinet: season trophies and every achievement, with how
 * many times each was earned across all their seasons (0 if not yet).
 * @param {Manager} manager
 * @param {Manager[]} managers
 * @param {Player[]} players
 * @param {{ weekCount: number, seasonComplete: boolean }} season
 */
export function getHonours(manager, managers, players, season) {
  const counts = Object.fromEntries(ACHIEVEMENTS.map((achievement) => [achievement.id, 0]));
  for (const entry of seasonsToCount(manager, managers, players, season.weekCount)) {
    const seasonCounts = countAchievements(
      entry.manager,
      entry.managers,
      entry.players,
      entry.weekCount,
    );
    for (const id of Object.keys(counts)) counts[id] += seasonCounts[id];
  }
  return {
    trophies: getTrophies(manager, managers, players, season),
    achievements: ACHIEVEMENTS.map((achievement) => ({
      ...achievement,
      count: counts[achievement.id],
    })),
  };
}
