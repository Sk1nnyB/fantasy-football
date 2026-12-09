import { describe, expect, it } from "vitest";
import {
  getMarketPlayers,
  getOwnedPlayers,
  getPlayerCaptainRate,
  getPlayerForm,
  getPlayerLastAppearance,
  getPlayerOwnerIds,
  getPlayerPickRate,
  getSquadValue,
  isInAnySquad,
  searchPlayers,
  sortPlayers,
  withOwner,
  withoutOwner,
} from "./players";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

describe("ownership", () => {
  it("merges the legacy ownerUid into ownerUids without duplicates", () => {
    expect(getPlayerOwnerIds({ ownerUids: ["a", "b"], ownerUid: "a" })).toEqual(["a", "b"]);
    expect(getPlayerOwnerIds({ ownerUid: "c" })).toEqual(["c"]);
    expect(getPlayerOwnerIds({})).toEqual([]);
  });

  it("adds and removes an owner", () => {
    const player = { ownerUids: ["a"], ownerUid: "b" };
    expect(withOwner(player, "c")).toEqual(["a", "b", "c"]);
    expect(withOwner(player, "a")).toEqual(["a", "b"]);
    expect(withoutOwner(player, "b")).toEqual(["a"]);
  });

  it("splits players into owned and market by squad or ownership", () => {
    const players = [makePlayer("p1"), makePlayer("p2", { ownerUids: ["me"] }), makePlayer("p3")];
    const squad = { p1: { acquiredWeek: 1, purchasePrice: 5 } };
    expect(getOwnedPlayers(players, "me", squad).map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(getMarketPlayers(players, "me", squad).map((p) => p.id)).toEqual(["p3"]);
  });

  it("knows when any manager has a player", () => {
    expect(isInAnySquad(makePlayer("p1", { ownerUids: ["x"] }), [])).toBe(true);
    expect(isInAnySquad(makePlayer("p1"), [{ uid: "m", squad: { p1: {} } }])).toBe(true);
    expect(isInAnySquad(makePlayer("p1"), [{ uid: "m", squad: {} }])).toBe(false);
  });
});

describe("getPlayerPickRate", () => {
  const managers = [{ uid: "a" }, { uid: "b", squad: { p1: {} } }, { uid: "c" }, { uid: "d" }];

  it("is the rounded share of managers who have the player", () => {
    expect(getPlayerPickRate(makePlayer("p1", { ownerUids: ["a"] }), managers)).toBe(50);
    expect(getPlayerPickRate(makePlayer("p2"), managers)).toBe(0);
    expect(getPlayerPickRate(makePlayer("p3", { ownerUids: ["a"] }), managers.slice(0, 3))).toBe(
      33,
    );
  });

  it("doesn't double-count a manager found both ways", () => {
    expect(getPlayerPickRate(makePlayer("p1", { ownerUids: ["b"] }), managers)).toBe(25);
  });

  it("is null with no managers", () => {
    expect(getPlayerPickRate(makePlayer("p1"), [])).toBeNull();
  });
});

describe("searchPlayers", () => {
  const players = [
    makePlayer("1", { name: "Leo Hart", club: "Northside" }),
    makePlayer("2", { name: "Ivo Price", club: "Riverside" }),
  ];

  it("matches name or club, ignoring case and padding", () => {
    expect(searchPlayers(players, " hart ").map((p) => p.id)).toEqual(["1"]);
    expect(searchPlayers(players, "RIVER").map((p) => p.id)).toEqual(["2"]);
  });

  it("returns everyone for an empty search", () => {
    expect(searchPlayers(players, "  ")).toBe(players);
  });
});

describe("form and appearances", () => {
  const player = { weeklyPoints: { 1: 2, 2: 10, 3: 4, 4: 6, 5: null } };

  it("averages the latest three recorded weeks", () => {
    expect(getPlayerForm(player)).toBe(6.7);
    expect(getPlayerForm({ weeklyPoints: { 1: 3 } })).toBe(3);
    expect(getPlayerForm({})).toBeNull();
  });

  it("finds the latest recorded week", () => {
    expect(getPlayerLastAppearance(player)).toBe(4);
    expect(getPlayerLastAppearance({})).toBeNull();
  });
});

describe("getSquadValue", () => {
  it("adds up player values", () => {
    expect(getSquadValue([{ value: 1.5 }, { value: "2" }, {}])).toBe(3.5);
  });
});

describe("sortPlayers", () => {
  const players = [
    makePlayer("1", { name: "Cal", value: 9, weeklyPoints: { 2: 1 } }),
    makePlayer("2", { name: "Abe", value: 4, weeklyPoints: { 2: 8 } }),
    makePlayer("3", { name: "Bo", value: 6, weeklyPoints: { 2: 3 }, ownerUids: ["a", "b"] }),
  ];
  const ids = (list) => list.map((p) => p.id);

  it("keeps the original order with no sort key", () => {
    expect(sortPlayers(players, "", true)).toBe(players);
  });

  it("sorts by name, value and the given week's points", () => {
    expect(ids(sortPlayers(players, "name", true))).toEqual(["2", "3", "1"]);
    expect(ids(sortPlayers(players, "value", false))).toEqual(["1", "3", "2"]);
    expect(ids(sortPlayers(players, "points", false, { week: 2 }))).toEqual(["2", "3", "1"]);
  });

  it("sorts by pick rate", () => {
    const managers = [{ uid: "a" }, { uid: "b" }];
    expect(ids(sortPlayers(players, "pickRate", false, { managers }))[0]).toBe("3");
  });

  it("doesn't change the list it was given", () => {
    sortPlayers(players, "value", true);
    expect(ids(players)).toEqual(["1", "2", "3"]);
  });
});

describe("captained by", () => {
  const player = makePlayer("a");
  const managers = [
    makeManager(SEVEN, { uid: "m1", captainId: "a" }),
    makeManager(SEVEN, {
      uid: "m2",
      captainId: "a",
      // Picked someone else for week 2, then switched to "a" for later weeks.
      weeklyPicks: { 2: { lineupOrder: SEVEN, captainId: "b" } },
    }),
    makeManager(SEVEN, { uid: "m3", captainId: null }),
    // Captain "a" in the picks but sold before week 2.
    makeManager(SEVEN, {
      uid: "m4",
      captainId: "a",
      playerHistory: {
        ...makeManager(SEVEN).playerHistory,
        a: [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 1 }],
      },
    }),
  ];

  it("is the share of managers whose captain they were that week", () => {
    expect(getPlayerCaptainRate(player, managers, 1)).toBe(75);
    expect(getPlayerCaptainRate(player, managers, 2)).toBe(25);
  });

  it("is unknown with no week or no managers", () => {
    expect(getPlayerCaptainRate(player, managers, null)).toBeNull();
    expect(getPlayerCaptainRate(player, [], 1)).toBeNull();
  });

  it("sorts by it", () => {
    const b = makePlayer("b");
    const sorted = sortPlayers([player, b], "captainRate", false, { managers, captainWeek: 1 });
    expect(sorted.map((item) => item.id)).toEqual(["a", "b"]);
  });
});
