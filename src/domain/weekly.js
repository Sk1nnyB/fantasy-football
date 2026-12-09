import {
  CURRENT_SEASON,
  SEASON_LENGTH_WEEKS,
  STARTER_COUNT,
  SUBSTITUTE_COUNT,
} from "../constants/league";
import { getHeldPlayerIds, getWeekBreakdown, getWeekPicks, playedInWeek } from "./scoring";
import { pickFormationFor } from "./lineup";
import { managerKey, rankManagers, weeksUpTo } from "./standings";
import { isSeasonArchived } from "./seasonArchive";

/** @typedef {import('../types/league').Player} Player */
/** @typedef {import('../types/league').Manager} Manager */

/** The week drop-down's value for the whole season. */
export const WHOLE_SEASON = "overall";

/** This season first, then any past seasons in managers' history, newest first. */
export function getSeasonOptions(managers) {
  const past = new Set();
  for (const manager of managers || []) {
    for (const season of Object.keys(manager.seasonHistory || {})) {
      if (season !== CURRENT_SEASON) past.add(season);
    }
  }
  return [CURRENT_SEASON, ...[...past].sort().reverse()].map((season) => ({
    value: season,
    label: season,
  }));
}

/** Points a manager scored in `week` of a past season, from their saved history. */
export function pastSeasonPoints(season) {
  return (manager, week) => Number(manager.seasonHistory?.[season]?.weeklyPoints?.[week] || 0);
}

/**
 * How many weeks of a season have results. Saved seasons (including this one,
 * once "End season" has saved it) count what was saved.
 */
export function getSeasonWeekCount(managers, season, liveWeekCount) {
  if (season === CURRENT_SEASON && !isSeasonArchived(managers, season)) return liveWeekCount;
  let last = 0;
  for (const manager of managers || []) {
    for (const week of Object.keys(manager.seasonHistory?.[season]?.weeklyPoints || {})) {
      last = Math.max(last, Number(week) || 0);
    }
  }
  return Math.min(last, SEASON_LENGTH_WEEKS);
}

/** "Whole season", then each week played so far. Weeks still to come are left out. */
export function getWeekOptions(weekCount) {
  return [
    { value: WHOLE_SEASON, label: "Whole season" },
    ...weeksUpTo(weekCount).map((week) => ({ value: String(week), label: `Week ${week}` })),
  ];
}

/** The weeks a drop-down choice covers; empty if that week hasn't been played. */
export function getScopeWeeks(scope, weekCount) {
  if (scope === WHOLE_SEASON) return weeksUpTo(weekCount);
  const week = Number(scope);
  return Number.isInteger(week) && week >= 1 && week <= weekCount ? [week] : [];
}

/**
 * A player's points across the weeks they played in `weeks`, or null if they
 * didn't play in any (no score, or 0 for a no-show).
 * @param {Player} player
 * @param {number[]} weeks
 */
export function getPlayerPoints(player, weeks) {
  let total = null;
  for (const week of weeks) {
    if (!playedInWeek(player, week)) continue;
    total = (total ?? 0) + Number(player.weeklyPoints[week]);
  }
  return total;
}

/** Highest first; players with no score go last; then A–Z. */
function byPoints(a, b) {
  if (a.points == null || b.points == null) {
    if (a.points != null) return -1;
    if (b.points != null) return 1;
  } else if (a.points !== b.points) {
    return b.points - a.points;
  }
  return (a.player.name || "").localeCompare(b.player.name || "");
}

/**
 * Every player's points across `weeks`, with the managers who had them in
 * their squad during those weeks.
 * @param {Player[]} players
 * @param {Manager[]} managers
 * @param {number[]} weeks
 */
export function getPlayerRows(players, managers, weeks) {
  const heldBy = new Map();
  for (const manager of managers || []) {
    const ids = new Set(weeks.flatMap((week) => getHeldPlayerIds(manager, week)));
    for (const id of ids) heldBy.set(id, [...(heldBy.get(id) || []), manager.name || "Manager"]);
  }
  return (players || [])
    .map((player) => ({
      player,
      points: getPlayerPoints(player, weeks),
      managers: heldBy.get(player.id) || [],
    }))
    .sort(byPoints);
}

/** Order for a single week's team: starters, subs who came on, then the bench. */
const ROLE_ORDER = { starter: 0, "subbed-off": 1, "sub-on": 2, "bench-boost": 3, bench: 4 };

/**
 * The players a manager had during `weeks` and what each scored for them,
 * as scored: starters, subs who came on, Bench Boost and the captain's
 * bonus. For a single week each row also says how the player was used
 * (`role`, `captain`, `multiplier`); `stratagem` is the one played that week.
 * `shortWeeks` lists weeks the squad wasn't full, which scored nothing.
 * @param {Manager} manager
 * @param {Player[]} players
 * @param {number[]} weeks
 */
export function getSquadForWeeks(manager, players, weeks) {
  const rows = new Map();
  const shortWeeks = [];
  let stratagem = null;
  for (const week of weeks) {
    const breakdown = getWeekBreakdown(players, manager, week);
    if (!breakdown.full) shortWeeks.push(week);
    if (weeks.length === 1) stratagem = breakdown.stratagem;
    for (const entry of breakdown.rows) {
      const player = players.find((item) => item.id === entry.playerId);
      if (!player) continue;
      const row = rows.get(player.id) || {
        player,
        points: null,
        weeksHeld: 0,
        timesCaptain: 0,
        role: entry.role,
        captain: entry.captain,
        multiplier: entry.multiplier,
        played: false,
      };
      row.weeksHeld += 1;
      if (entry.multiplier > 1) row.timesCaptain += 1;
      if (playedInWeek(player, week)) row.played = true;
      if (entry.counted !== 0 || playedInWeek(player, week)) {
        row.points = (row.points ?? 0) + entry.counted;
      }
      rows.set(player.id, row);
    }
  }
  const list = [...rows.values()];
  list.sort(
    weeks.length === 1
      ? (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || byPoints(a, b)
      : byPoints,
  );
  return { rows: list, shortWeeks, stratagem };
}

/** How many others share this row's points in `rows`. */
function othersOnSamePoints(rows, row) {
  return rows.filter((other) => other !== row && other.points === row.points).length;
}

/**
 * The headline numbers for a week or the whole season: your points and place,
 * the best and worst managers, and the best and worst players who played.
 * Returns null when no week is covered. Leave `players` empty for past
 * seasons, whose player scores weren't kept.
 */
export function getWeeklyOverview({ managers, players, weeks, meKey, pointsFor }) {
  if (weeks.length === 0) return null;
  const table = rankManagers(managers, players, weeks, pointsFor);
  const played = getPlayerRows(players, managers, weeks).filter((row) => row.points != null);
  const best = table[0] ?? null;
  const worst = table.length > 1 ? table.at(-1) : null;
  const bestPlayer = played[0] ?? null;
  const worstPlayer = played.length > 1 ? played.at(-1) : null;
  return {
    table,
    managerCount: table.length,
    me: table.find((row) => managerKey(row.manager) === meKey) ?? null,
    best: best && { ...best, others: othersOnSamePoints(table, best) },
    worst: worst && { ...worst, others: othersOnSamePoints(table, worst) },
    bestPlayer: bestPlayer && { ...bestPlayer, others: othersOnSamePoints(played, bestPlayer) },
    worstPlayer: worstPlayer && { ...worstPlayer, others: othersOnSamePoints(played, worstPlayer) },
  };
}

/** A player's price in `week`, or today's if that week wasn't recorded. */
function priceIn(player, week) {
  return Number(player.valueHistory?.[week] ?? player.value ?? 0);
}

/** What a team's players cost in `week`, to one decimal place. */
function teamCost(items, week) {
  return Math.round(items.reduce((sum, item) => sum + priceIn(item.player, week), 0) * 10) / 10;
}

const ROLE_TAGS = { "sub-on": "On", "subbed-off": "Off", "bench-boost": "BB" };

/**
 * A manager's team on the pitch in the last of `weeks`, in the formation they
 * had locked in for that week.
 * For one week each player shows what counted (a benched or subbed-off
 * player's own score shows faded); over a season, what they earned the
 * manager in all those weeks, with anyone no longer in the team listed in
 * `alsoScored`.
 */
export function getTeamPitch(manager, players, weeks, seasonRows = []) {
  const single = weeks.length === 1;
  const lastWeek = weeks.at(-1);
  const byId = new Map(players.map((player) => [player.id, player]));
  const earned = new Map(seasonRows.map((row) => [row.player.id, row.points]));
  const items = getWeekBreakdown(players, manager, lastWeek)
    .rows.filter((row) => byId.has(row.playerId))
    .map((row) => {
      const player = byId.get(row.playerId);
      const unused = row.role === "bench" || row.role === "subbed-off";
      return {
        player,
        shown: single ? (unused ? row.points : row.counted) : (earned.get(player.id) ?? null),
        faded: single && unused,
        captain: single && row.captain,
        multiplier: row.multiplier,
        tag: single ? (ROLE_TAGS[row.role] ?? null) : null,
      };
    });
  const inTeam = new Set(items.map((item) => item.player.id));
  return {
    formation: getWeekPicks(manager, lastWeek).formation,
    starters: items.slice(0, STARTER_COUNT),
    bench: items.slice(STARTER_COUNT),
    cost: teamCost(items, lastWeek),
    alsoScored: single
      ? []
      : seasonRows.filter((row) => !inTeam.has(row.player.id) && (row.points ?? 0) > 0),
  };
}

/** One week's dream team: the five top scorers who played (top one captain), two subs. */
function weekDreamTeam(players, managers, week) {
  const played = getPlayerRows(players, managers, [week]).filter((row) => (row.points ?? 0) > 0);
  return played.slice(0, STARTER_COUNT + SUBSTITUTE_COUNT).map((row, index) => {
    const starter = index < STARTER_COUNT;
    const captain = index === 0;
    return {
      ...row,
      role: starter ? "starter" : "bench",
      captain,
      counted: starter ? row.points * (captain ? 2 : 1) : 0,
    };
  });
}

/**
 * The best possible team for `weeks` beside the best real one.
 *
 * For one week the dream team is the five top scorers who played, the top
 * one captain on double points, with the next two as subs (who don't count).
 * Over several weeks it's the best possible picks every week: the total adds
 * up each week's dream team, and the rows are the players who earned the most
 * in them (`dreamWeeks` times picked, `timesCaptain` as captain).
 *
 * The best real team is the top manager's squad as it scored (see
 * getSquadForWeeks), each row also giving what the player `scored`, counted
 * or not. Either is null when nobody scored.
 *
 * Each also has a `pitch`: the starters in pitch order for a `formation`
 * (the dream team's fits its positions; the real team's is the manager's
 * own), the bench, and what the seven `cost` in the last of `weeks`.
 * @param {{ managers: Manager[], players: Player[], weeks: number[] }} args
 */
export function getTeamOfTheWeek({ managers, players, weeks }) {
  let dream = null;
  if (weeks.length === 1) {
    const rows = weekDreamTeam(players, managers, weeks[0]);
    if (rows.length) dream = { rows, total: rows.reduce((sum, row) => sum + row.counted, 0) };
  } else {
    const byPlayer = new Map();
    let total = 0;
    for (const week of weeks) {
      for (const row of weekDreamTeam(players, managers, week)) {
        total += row.counted;
        if (row.counted === 0) continue;
        const entry = byPlayer.get(row.player.id) || {
          player: row.player,
          managers: getPlayerRows([row.player], managers, weeks)[0].managers,
          points: 0,
          counted: 0,
          dreamWeeks: 0,
          timesCaptain: 0,
        };
        entry.counted += row.counted;
        entry.points = entry.counted;
        entry.dreamWeeks += 1;
        if (row.captain) entry.timesCaptain += 1;
        byPlayer.set(row.player.id, entry);
      }
    }
    const rows = [...byPlayer.values()]
      .sort(byPoints)
      .slice(0, STARTER_COUNT + SUBSTITUTE_COUNT)
      .map((row) => ({ ...row, role: "starter", captain: false }));
    if (rows.length) dream = { rows, total };
  }
  const lastWeek = weeks.at(-1);
  if (dream) {
    const single = weeks.length === 1;
    const items = dream.rows.map((row) => ({
      player: row.player,
      // A sub's own score shows faded: it didn't count.
      shown: single && row.role === "bench" ? row.points : row.counted,
      faded: single && row.role === "bench",
      captain: row.captain,
      multiplier: row.captain ? 2 : 1,
      tag: null,
    }));
    const { formation, order } = pickFormationFor(
      items.slice(0, STARTER_COUNT).map((item) => ({ ...item, position: item.player.position })),
    );
    dream.pitch = {
      formation,
      starters: order,
      bench: items.slice(STARTER_COUNT),
      cost: teamCost(items, lastWeek),
    };
  }

  const table = rankManagers(managers, players, weeks);
  const top = table[0];
  let best = null;
  if (top && top.points > 0) {
    const squad = getSquadForWeeks(top.manager, players, weeks);
    best = {
      manager: top.manager,
      points: top.points,
      others: othersOnSamePoints(table, top),
      ...squad,
      // `scored` is what the player got, counted or not (a sub's points show faded).
      rows: squad.rows.map((row) => ({ ...row, scored: getPlayerPoints(row.player, weeks) })),
    };
    best.pitch = getTeamPitch(top.manager, players, weeks, squad.rows);
  }
  return { dream, best };
}
