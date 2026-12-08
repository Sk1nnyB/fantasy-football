import { describe, expect, it } from "vitest";
import { getHeldPlayerIds, getManagerTotalPoints, getManagerWeekPoints } from "./scoring";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const players = [...SEVEN, "h"].map((id) => makePlayer(id, { weeklyPoints: { 1: 2, 2: 3, 3: 1 } }));

describe("getHeldPlayerIds", () => {
  it("includes a player from the week bought up to and including the week sold", () => {
    const manager = {
      playerHistory: {
        a: [{ acquiredWeek: 2, soldWeek: null }],
        b: [{ acquiredWeek: 1, soldWeek: 2 }],
      },
    };
    expect(getHeldPlayerIds(manager, 1)).toEqual(["b"]);
    expect(getHeldPlayerIds(manager, 2)).toEqual(["a", "b"]);
    expect(getHeldPlayerIds(manager, 3)).toEqual(["a"]);
  });

  it("counts a player bought back after selling", () => {
    const manager = {
      playerHistory: {
        a: [
          { acquiredWeek: 1, soldWeek: 1 },
          { acquiredWeek: 3, soldWeek: null },
        ],
      },
    };
    expect(getHeldPlayerIds(manager, 2)).toEqual([]);
    expect(getHeldPlayerIds(manager, 3)).toEqual(["a"]);
  });

  it("falls back to the squad for profiles without history", () => {
    const manager = { squad: { a: { acquiredWeek: 1 } }, playerHistory: {} };
    expect(getHeldPlayerIds(manager, 1)).toEqual(["a"]);
  });
});

describe("getManagerWeekPoints", () => {
  it("adds up the week's points for a full squad", () => {
    expect(getManagerWeekPoints(players, makeManager(SEVEN), 1)).toBe(14);
    expect(getManagerWeekPoints(players, makeManager(SEVEN), 2)).toBe(21);
  });

  it("scores zero for a week with fewer than seven players", () => {
    expect(getManagerWeekPoints(players, makeManager(SEVEN.slice(0, 6)), 1)).toBe(0);
  });

  it("scores zero from the week after an unreplaced sale", () => {
    const manager = makeManager(SEVEN);
    manager.playerHistory.g = [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 1 }];
    expect(getManagerWeekPoints(players, manager, 1)).toBe(14);
    expect(getManagerWeekPoints(players, manager, 2)).toBe(0);
  });

  it("still scores in a swap week, when both players count as held", () => {
    const manager = makeManager(SEVEN);
    manager.playerHistory.g = [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 2 }];
    manager.playerHistory.h = [{ acquiredWeek: 2, purchasePrice: 5, soldWeek: null }];
    expect(getManagerWeekPoints(players, manager, 2)).toBe(24);
    expect(getManagerWeekPoints(players, manager, 3)).toBe(7);
  });

  it("ignores players missing from the pool", () => {
    const manager = makeManager([...SEVEN.slice(0, 6), "deleted"]);
    expect(getManagerWeekPoints(players, manager, 1)).toBe(12);
  });
});

describe("getManagerTotalPoints", () => {
  it("adds weeks 1 to the given week", () => {
    expect(getManagerTotalPoints(makeManager(SEVEN), players, 3)).toBe(14 + 21 + 7);
    expect(getManagerTotalPoints(makeManager(SEVEN), players, 0)).toBe(0);
  });
});
