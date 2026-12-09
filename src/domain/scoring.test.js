import { describe, expect, it } from "vitest";
import {
  getHeldPlayerIds,
  getManagerTotalPoints,
  getManagerWeekPoints,
  getWeekBreakdown,
  getWeekPicks,
  playedInWeek,
} from "./scoring";
import { BENCH_BOOST, TRIPLE_CAPTAIN } from "../constants/stratagems";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const players = [...SEVEN, "h"].map((id) => makePlayer(id, { weeklyPoints: { 1: 2, 2: 3, 3: 1 } }));

describe("getHeldPlayerIds", () => {
  it("includes a player from the week bought until the week sold", () => {
    const manager = {
      playerHistory: {
        a: [{ acquiredWeek: 2, soldWeek: null }],
        b: [{ acquiredWeek: 1, soldWeek: 2 }],
      },
    };
    expect(getHeldPlayerIds(manager, 1)).toEqual(["b"]);
    // Transfers happen before the week's game, so the swap is done by week 2.
    expect(getHeldPlayerIds(manager, 2)).toEqual(["a"]);
    expect(getHeldPlayerIds(manager, 3)).toEqual(["a"]);
  });

  it("counts a player bought back after selling", () => {
    const manager = {
      playerHistory: {
        a: [
          { acquiredWeek: 1, soldWeek: 2 },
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
  it("adds up the starting five's points for a full squad", () => {
    expect(getManagerWeekPoints(players, makeManager(SEVEN), 1)).toBe(10);
    expect(getManagerWeekPoints(players, makeManager(SEVEN), 2)).toBe(15);
  });

  it("scores zero for a week with fewer than seven players", () => {
    expect(getManagerWeekPoints(players, makeManager(SEVEN.slice(0, 6)), 1)).toBe(0);
  });

  it("scores zero from the week of an unreplaced sale", () => {
    const manager = makeManager(SEVEN);
    manager.playerHistory.g = [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 2 }];
    expect(getManagerWeekPoints(players, manager, 1)).toBe(10);
    expect(getManagerWeekPoints(players, manager, 2)).toBe(0);
  });

  it("counts a signing in the week he joins, instead of the player he replaced", () => {
    const manager = makeManager(SEVEN);
    manager.playerHistory.g = [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 2 }];
    manager.playerHistory.h = [{ acquiredWeek: 2, purchasePrice: 5, soldWeek: null }];
    expect(getManagerWeekPoints(players, manager, 2)).toBe(15);
    expect(getManagerWeekPoints(players, manager, 3)).toBe(5);
    const rows = getWeekBreakdown(players, manager, 2).rows.map((row) => row.playerId);
    expect(rows).toEqual([...SEVEN.slice(0, 6), "h"]);
    expect(getWeekBreakdown(players, manager, 1).rows.map((row) => row.playerId)).toEqual(SEVEN);
  });

  it("ignores players missing from the pool", () => {
    const manager = makeManager([...SEVEN.slice(0, 4), "deleted", "f", "g"]);
    // The missing starter didn't play, so the best substitute comes on.
    expect(getManagerWeekPoints(players, manager, 1)).toBe(10);
  });
});

describe("getManagerTotalPoints", () => {
  it("adds weeks 1 to the given week", () => {
    expect(getManagerTotalPoints(makeManager(SEVEN), players, 3)).toBe(10 + 15 + 5);
    expect(getManagerTotalPoints(makeManager(SEVEN), players, 0)).toBe(0);
  });
});

describe("captains, substitutes and stratagems", () => {
  // Starters a–e score 1, 2, 3, 4, 5; subs f and g score 6 and 7.
  const pool = SEVEN.map((id, index) => makePlayer(id, { weeklyPoints: { 1: index + 1 } }));
  const scored = (overrides, week = 1, squad = pool) =>
    getWeekBreakdown(squad, { ...makeManager(SEVEN), ...overrides }, week);

  it("doubles the captain", () => {
    expect(scored({ captainId: "e" }).total).toBe(15 + 5);
  });

  it("triples the captain with Triple Captain", () => {
    expect(scored({ captainId: "e", stratagems: { 1: TRIPLE_CAPTAIN } }).total).toBe(15 + 10);
  });

  it("counts the substitutes with Bench Boost", () => {
    const result = scored({ stratagems: { 1: BENCH_BOOST } });
    expect(result.total).toBe(28);
    expect(result.rows.find((row) => row.playerId === "g").role).toBe("bench-boost");
  });

  it("brings on the highest-scoring sub for a starter who didn't play", () => {
    const noShow = pool.map((player) =>
      player.id === "b" ? { ...player, weeklyPoints: { 1: 0 } } : player,
    );
    const result = scored({}, 1, noShow);
    expect(result.total).toBe(1 + 3 + 4 + 5 + 7);
    expect(result.rows.find((row) => row.playerId === "b").role).toBe("subbed-off");
    expect(result.rows.find((row) => row.playerId === "g").role).toBe("sub-on");
  });

  it("gives no bonus when the captain doesn't play", () => {
    const noShow = pool.map((player) =>
      player.id === "e" ? { ...player, weeklyPoints: {} } : player,
    );
    expect(scored({ captainId: "e" }, 1, noShow).total).toBe(1 + 2 + 3 + 4 + 7);
  });

  it("uses the picks made for that week, not later changes", () => {
    const manager = {
      lineupOrder: ["g", "f", "e", "d", "c", "b", "a"],
      captainId: "a",
      formation: "1-3-1",
      weeklyPicks: { 1: { lineupOrder: [...SEVEN], captainId: "e", formation: "1-2-2" } },
    };
    expect(getWeekPicks({ ...makeManager(SEVEN), ...manager }, 1)).toEqual({
      lineupOrder: SEVEN,
      captainId: "e",
      formation: "1-2-2",
    });
    // Picks saved before formations were kept use the current one.
    const older = { ...manager, weeklyPicks: { 1: { lineupOrder: SEVEN, captainId: "e" } } };
    expect(getWeekPicks(older, 1).formation).toBe("1-3-1");
    expect(scored(manager).total).toBe(20);
    // Weeks after the last picks carry them forward.
    expect(getWeekPicks({ ...makeManager(SEVEN), ...manager }, 4).captainId).toBe("e");
  });

  it("treats a score of 0 as not playing", () => {
    expect(playedInWeek(makePlayer("z", { weeklyPoints: { 1: 0 } }), 1)).toBe(false);
    expect(playedInWeek(makePlayer("z", { weeklyPoints: { 1: -1 } }), 1)).toBe(true);
    expect(playedInWeek(makePlayer("z"), 1)).toBe(false);
  });
});
