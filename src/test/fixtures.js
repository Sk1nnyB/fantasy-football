/** Small builders for test data. */

export function makePlayer(id, overrides = {}) {
  return {
    id,
    name: `Player ${id}`,
    club: "Northside",
    number: 1,
    value: 5,
    ownerUids: [],
    ...overrides,
  };
}

/** A manager holding `ids`, all bought in `acquiredWeek` at 5.0. */
export function makeManager(ids, overrides = {}) {
  const acquiredWeek = overrides.acquiredWeek ?? 1;
  const squad = Object.fromEntries(ids.map((id) => [id, { acquiredWeek, purchasePrice: 5 }]));
  const playerHistory = Object.fromEntries(
    ids.map((id) => [id, [{ acquiredWeek, purchasePrice: 5, soldWeek: null }]]),
  );
  return { uid: "m1", budget: 50, squad, playerHistory, lineupOrder: [...ids], ...overrides };
}

export const SEVEN = ["a", "b", "c", "d", "e", "f", "g"];
