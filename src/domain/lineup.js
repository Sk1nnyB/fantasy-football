import { STARTER_COUNT, SUBSTITUTE_COUNT } from "../constants/league";
import { DEFAULT_FORMATION, FORMATIONS } from "../constants/formations";

/**
 * Sort a squad into a manager's chosen line-up order, appending any player
 * the order does not mention (a new signing) at the end, and skipping ids it
 * mentions that are no longer owned.
 *
 * The first STARTER_COUNT places of the result are the pitch, so this order is
 * the team selection itself. Every view of a squad must apply it — the home
 * pitch, the league-table modal — or they show different teams.
 */
export function applyLineupOrder(players, order) {
  const squad = Array.isArray(players) ? players : [];
  const idToPlayer = new Map(squad.map((player) => [player.id, player]));
  const ordered = [];
  for (const id of Array.isArray(order) ? order : []) {
    const player = idToPlayer.get(id);
    if (player) {
      ordered.push(player);
      idToPlayer.delete(id);
    }
  }
  for (const player of idToPlayer.values()) ordered.push(player);
  return ordered;
}

export function splitLineup(
  lineup,
  starterCount = STARTER_COUNT,
  substituteCount = SUBSTITUTE_COUNT,
) {
  const safeLineup = Array.isArray(lineup) ? lineup : [];
  return {
    starters: safeLineup.slice(0, starterCount),
    substitutes: safeLineup.slice(starterCount, starterCount + substituteCount),
  };
}

/** The line-up's ids with two players' places exchanged, or null if either is missing. */
export function swapLineupPlaces(lineup, sourceId, targetId) {
  if (!sourceId || sourceId === targetId) return null;
  const ids = lineup.map((player) => player.id);
  const sourceIndex = ids.indexOf(sourceId);
  const targetIndex = ids.indexOf(targetId);
  if (sourceIndex < 0 || targetIndex < 0) return null;
  ids[sourceIndex] = targetId;
  ids[targetIndex] = sourceId;
  return ids;
}

/** A known formation key, falling back to the default. */
export function resolveFormation(formation) {
  return FORMATIONS[formation] ? formation : DEFAULT_FORMATION;
}

/** Starters grouped into pitch rows for a formation. */
export function getPitchRows(starters, formation) {
  return FORMATIONS[resolveFormation(formation)].layout.map(([start, end]) =>
    starters.slice(start, end),
  );
}

/**
 * Changes that save a manager's line-up and captain and record them as their
 * picks for `pickWeek`, the next week to be scored. That week is then scored
 * as picked, whatever changes later. With no `pickWeek` (the season is over)
 * only the current line-up is saved.
 * @param {{ lineupOrder?: string[], captainId?: string | null, weeklyPicks?: object }} manager
 * @param {number | null} pickWeek
 * @param {{ lineupOrder?: string[], captainId?: string | null }} [next]
 */
export function planPicks(manager, pickWeek, next = {}) {
  const lineupOrder = next.lineupOrder ?? manager.lineupOrder ?? [];
  const captainId = next.captainId !== undefined ? next.captainId : (manager.captainId ?? null);
  const changes = { lineupOrder, captainId };
  if (pickWeek) {
    changes.weeklyPicks = {
      ...(manager.weeklyPicks || {}),
      [pickWeek]: { lineupOrder, captainId },
    };
  }
  return changes;
}
