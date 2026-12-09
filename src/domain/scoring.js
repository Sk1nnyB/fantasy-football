import { SQUAD_SIZE, STARTER_COUNT, SUBSTITUTE_COUNT } from "../constants/league";
import { BENCH_BOOST, TRIPLE_CAPTAIN } from "../constants/stratagems";
import { resolveFormation } from "./lineup";

/** @typedef {import('../types/league').Acquisition} Acquisition */

/**
 * Whether a spell covers `week`. Transfers happen before a week's game, so a
 * player scores from the week they were bought in, and not in the week they
 * were sold in.
 */
function isHeldIn(acquisition, week) {
  return (
    Number(acquisition.acquiredWeek || 1) <= week &&
    (acquisition.soldWeek == null || Number(acquisition.soldWeek) > week)
  );
}

/**
 * Ids of the players a manager held in `week`. Uses their purchase history,
 * or the current squad for profiles that predate history.
 * @param {import('../types/league').Manager} manager
 */
export function getHeldPlayerIds(manager, week) {
  const playerHistory = manager.playerHistory || {};
  /** @type {[string, Acquisition[]][]} */
  const entries =
    Object.keys(playerHistory).length > 0
      ? Object.entries(playerHistory)
      : Object.entries(manager.squad || {}).map(([playerId, acquisition]) => [
          playerId,
          [acquisition],
        ]);
  return entries
    .filter(([, acquisitions]) => acquisitions.some((acquisition) => isHeldIn(acquisition, week)))
    .map(([playerId]) => playerId);
}

/**
 * Whether a player played in `week`. Admins enter 0 for players who didn't
 * turn up (turning up alone is worth 5), so 0 counts as not playing.
 */
export function playedInWeek(player, week) {
  const points = player?.weeklyPoints?.[week];
  return points != null && points !== "" && Number(points) !== 0;
}

/**
 * The line-up order, captain and formation a manager picked for `week`:
 * their latest picks made for that week or an earlier one, else their
 * current line-up. Picks saved before formations were recorded use the
 * manager's current formation.
 * @param {import('../types/league').Manager} manager
 * @returns {{ lineupOrder: string[], captainId: string | null, formation: string }}
 */
export function getWeekPicks(manager, week) {
  const picks = manager.weeklyPicks || {};
  const latest = Object.keys(picks)
    .map(Number)
    .filter((pickWeek) => pickWeek <= week)
    .sort((a, b) => b - a)[0];
  const chosen = latest != null ? picks[latest] : manager;
  return {
    lineupOrder: Array.isArray(chosen?.lineupOrder) ? chosen.lineupOrder : [],
    captainId: chosen?.captainId ?? null,
    formation: resolveFormation(chosen?.formation ?? manager.formation),
  };
}

/**
 * @typedef {"starter" | "subbed-off" | "sub-on" | "bench-boost" | "bench"} WeekRole
 * @typedef {{ playerId: string, role: WeekRole, captain: boolean, multiplier: number, points: number | null, counted: number }} WeekRow
 */

/**
 * How each player a manager held counted in `week`. Only the starting five
 * score. A starter who didn't play is replaced by the highest-scoring
 * substitute who did. The captain scores double (triple with Triple Captain)
 * if they score for you. Bench Boost makes both substitutes score too. With
 * fewer than seven players nobody scores.
 * @param {import('../types/league').Player[]} players
 * @param {import('../types/league').Manager} manager
 * @param {number} week
 * @returns {{ rows: WeekRow[], total: number, full: boolean, stratagem: string | null, captainId: string | null }}
 */
export function getWeekBreakdown(players, manager, week) {
  const held = getHeldPlayerIds(manager, week);
  const full = held.length >= SQUAD_SIZE;
  const stratagem = manager.stratagems?.[week] ?? null;
  const { lineupOrder, captainId } = getWeekPicks(manager, week);
  const byId = new Map((players || []).map((player) => [player.id, player]));
  // Players the picks don't mention follow in pool order, as on the pitch
  // (see applyLineupOrder).
  const poolIndex = new Map((players || []).map((player, index) => [player.id, index]));
  const unpicked = held
    .filter((id) => !lineupOrder.includes(id))
    .sort((a, b) => (poolIndex.get(a) ?? Infinity) - (poolIndex.get(b) ?? Infinity));
  const order = [
    ...lineupOrder.filter((id, index) => held.includes(id) && lineupOrder.indexOf(id) === index),
    ...unpicked,
  ];
  const starters = order.slice(0, STARTER_COUNT);
  const bench = order.slice(STARTER_COUNT, STARTER_COUNT + SUBSTITUTE_COUNT);
  const played = (id) => playedInWeek(byId.get(id), week);
  const scoreOf = (id) => Number(byId.get(id)?.weeklyPoints?.[week] || 0);

  const scorers = new Set(starters);
  const subsOn = new Set();
  if (stratagem === BENCH_BOOST) {
    bench.forEach((id) => scorers.add(id));
  } else {
    const ready = bench.filter(played).sort((a, b) => scoreOf(b) - scoreOf(a));
    for (const id of starters) {
      if (played(id) || ready.length === 0) continue;
      const sub = ready.shift();
      scorers.delete(id);
      scorers.add(sub);
      subsOn.add(sub);
    }
  }

  const captainScores = Boolean(captainId) && scorers.has(captainId) && played(captainId);
  const captainMultiplier = stratagem === TRIPLE_CAPTAIN ? 3 : 2;
  // In a swap week both players count as held, but only the seven picked
  // were in the team; a signing made after the picks waits for next week.
  const rows = order.slice(0, SQUAD_SIZE).map((id) => {
    const isStarter = starters.includes(id);
    const scores = scorers.has(id);
    const multiplier = captainScores && id === captainId ? captainMultiplier : 1;
    const raw = byId.get(id)?.weeklyPoints?.[week];
    /** @type {WeekRole} */
    let role = "bench";
    if (isStarter) role = scores ? "starter" : "subbed-off";
    else if (subsOn.has(id)) role = "sub-on";
    else if (scores) role = "bench-boost";
    return {
      playerId: id,
      role,
      captain: id === captainId,
      multiplier,
      points: raw == null || raw === "" ? null : Number(raw),
      counted: full && scores ? scoreOf(id) * multiplier : 0,
    };
  });
  return {
    rows,
    total: rows.reduce((sum, row) => sum + row.counted, 0),
    full,
    stratagem,
    captainId,
  };
}

/** A manager's points for one week (see getWeekBreakdown). */
export function getManagerWeekPoints(players, manager, week) {
  return getWeekBreakdown(players, manager, week).total;
}

/** A manager's points from week 1 up to and including `week`. */
export function getManagerTotalPoints(manager, players, week) {
  let total = 0;
  for (let currentWeek = 1; currentWeek <= week; currentWeek += 1) {
    total += getManagerWeekPoints(players, manager, currentWeek);
  }
  return total;
}
