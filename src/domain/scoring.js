import { SQUAD_SIZE } from "../constants/league";

/** @typedef {import('../types/league').Acquisition} Acquisition */

function isHeldIn(acquisition, week) {
  return (
    Number(acquisition.acquiredWeek || 1) <= week &&
    (acquisition.soldWeek == null || Number(acquisition.soldWeek) >= week)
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

/** A manager's points for one week. They only score with a full squad. */
export function getManagerWeekPoints(players, manager, week) {
  const held = getHeldPlayerIds(manager, week);
  if (held.length < SQUAD_SIZE) return 0;
  return held.reduce((total, playerId) => {
    const player = players.find((item) => item.id === playerId);
    return total + Number(player?.weeklyPoints?.[week] || 0);
  }, 0);
}

/** A manager's points from week 1 up to and including `week`. */
export function getManagerTotalPoints(manager, players, week) {
  let total = 0;
  for (let currentWeek = 1; currentWeek <= week; currentWeek += 1) {
    total += getManagerWeekPoints(players, manager, currentWeek);
  }
  return total;
}
