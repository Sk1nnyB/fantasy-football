import { describe, expect, it } from "vitest";
import {
  applyLineupOrder,
  getPitchRows,
  resolveFormation,
  splitLineup,
  swapLineupPlaces,
} from "./lineup";

const players = ["a", "b", "c", "d"].map((id) => ({ id }));
const ids = (list) => list.map((p) => p.id);

describe("applyLineupOrder", () => {
  it("follows the saved order", () => {
    expect(ids(applyLineupOrder(players, ["d", "c", "b", "a"]))).toEqual(["d", "c", "b", "a"]);
  });

  it("puts new signings last and skips players no longer owned", () => {
    expect(ids(applyLineupOrder(players, ["c", "gone", "a"]))).toEqual(["c", "a", "b", "d"]);
  });

  it("copes with no order or no players", () => {
    expect(ids(applyLineupOrder(players, undefined))).toEqual(["a", "b", "c", "d"]);
    expect(applyLineupOrder(undefined, ["a"])).toEqual([]);
  });
});

describe("splitLineup", () => {
  it("takes five starters then two substitutes", () => {
    const seven = ["1", "2", "3", "4", "5", "6", "7", "8"].map((id) => ({ id }));
    const { starters, substitutes } = splitLineup(seven);
    expect(ids(starters)).toEqual(["1", "2", "3", "4", "5"]);
    expect(ids(substitutes)).toEqual(["6", "7"]);
  });
});

describe("swapLineupPlaces", () => {
  it("exchanges two players", () => {
    expect(swapLineupPlaces(players, "a", "c")).toEqual(["c", "b", "a", "d"]);
  });

  it("returns null when there's nothing to swap", () => {
    expect(swapLineupPlaces(players, "a", "a")).toBeNull();
    expect(swapLineupPlaces(players, "", "a")).toBeNull();
    expect(swapLineupPlaces(players, "a", "zzz")).toBeNull();
  });
});

describe("formations", () => {
  it("falls back to the default for unknown formations", () => {
    expect(resolveFormation("1-3-1")).toBe("1-3-1");
    expect(resolveFormation("4-4-2")).toBe("1-1-2-1");
    expect(resolveFormation(undefined)).toBe("1-1-2-1");
  });

  it("groups starters into pitch rows", () => {
    const five = ["1", "2", "3", "4", "5"].map((id) => ({ id }));
    expect(getPitchRows(five, "1-3-1").map(ids)).toEqual([["1"], ["2", "3", "4"], ["5"]]);
  });
});
