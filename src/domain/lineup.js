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
 * Changes that save a manager's line-up, captain and formation, and record them as their
 * picks for `pickWeek`, the next week to be scored. That week is then scored
 * as picked, whatever changes later. With no `pickWeek` (the season is over)
 * only the current line-up is saved.
 * @param {{ lineupOrder?: string[], captainId?: string | null, formation?: string, weeklyPicks?: object }} manager
 * @param {number | null} pickWeek
 * @param {{ lineupOrder?: string[], captainId?: string | null, formation?: string }} [next]
 */
export function planPicks(manager, pickWeek, next = {}) {
  const lineupOrder = next.lineupOrder ?? manager.lineupOrder ?? [];
  const captainId = next.captainId !== undefined ? next.captainId : (manager.captainId ?? null);
  const formation = resolveFormation(next.formation ?? manager.formation);
  /** @type {Record<string, unknown>} */
  const changes = { lineupOrder, captainId };
  if (next.formation !== undefined) changes.formation = formation;
  if (pickWeek) {
    changes.weeklyPicks = {
      ...(manager.weeklyPicks || {}),
      [pickWeek]: { lineupOrder, captainId, formation },
    };
  }
  return changes;
}

const POSITION_ORDER = { GK: 0, DEF: 1, MID: 2, FWD: 3 };

/** The positions each starting slot suits, back to front, per formation. */
const G = ["GK"];
const D = ["DEF"];
const M = ["MID"];
const F = ["FWD"];
const DM = ["DEF", "MID"];
const MF = ["MID", "FWD"];
const FORMATION_SLOTS = {
  "1-1-2-1": [G, D, M, M, F],
  "1-3-1": [G, DM, DM, DM, F],
  "1-2-2": [G, D, D, MF, MF],
  "1-2-1-1": [G, D, D, M, F],
  "1-1-1-2": [G, D, M, F, F],
};

/** Every ordering of `items` (five starters make 120). */
function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [
      item,
      ...rest,
    ]),
  );
}

/** How far a player is from a slot's positions: 0 if it suits them. */
function slotDistance(position, slot) {
  const own = POSITION_ORDER[position] ?? 2;
  return Math.min(...slot.map((allowed) => Math.abs(POSITION_ORDER[allowed] - own)));
}

/**
 * The formation that best fits five starters' positions, and the starters in
 * pitch order (keeper first, forwards last). Positions are only labels, so
 * any five fit; this puts everyone as close to their own position as it can,
 * preferring exact fits, so a picked-from-anywhere team looks sensible.
 * @template {{ position?: string }} P
 * @param {P[]} starters
 * @returns {{ formation: string, order: P[] }}
 */
export function pickFormationFor(starters) {
  const sorted = [...starters].sort(
    (a, b) => (POSITION_ORDER[a.position] ?? 2) - (POSITION_ORDER[b.position] ?? 2),
  );
  let best = { formation: DEFAULT_FORMATION, order: sorted, cost: Infinity };
  for (const [formation, slots] of Object.entries(FORMATION_SLOTS)) {
    if (slots.length !== sorted.length) continue;
    for (const order of permutations(sorted)) {
      let cost = 0;
      order.forEach((player, index) => {
        const distance = slotDistance(player.position, slots[index]);
        // Far-off placings cost most (a defender in goal beats a midfielder
        // there); an exact single-position fit breaks ties.
        cost += distance * distance * 10 - (distance === 0 && slots[index].length === 1 ? 1 : 0);
      });
      if (cost < best.cost) best = { formation, order, cost };
    }
  }
  return { formation: best.formation, order: best.order };
}
