import { describe, expect, it } from "vitest";
import {
  buildTableColumns,
  defaultSortDirection,
  getRankMovement,
  rankManagers,
  sortStandings,
} from "./standings";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const players = SEVEN.map((id) =>
  makePlayer(id, { weeklyPoints: { 1: 1, 2: id === "a" ? 10 : 0 } }),
);
const managers = [
  { ...makeManager(SEVEN), uid: "1", name: "Cara", club: "Zed FC", points: 30 },
  { ...makeManager(SEVEN.slice(1)), uid: "2", name: "Abe", club: undefined, points: 50 },
  { ...makeManager(SEVEN), uid: "3", name: "Bea", club: "Alpha", points: 10 },
];
const names = (list) => list.map((m) => m.name);

describe("sortStandings", () => {
  it("sorts by total points", () => {
    expect(
      names(sortStandings(managers, players, { key: "points", direction: "desc", weekCount: 2 })),
    ).toEqual(["Abe", "Cara", "Bea"]);
  });

  it("sorts by name or club, with no club counted as Sunday League FC", () => {
    expect(
      names(sortStandings(managers, players, { key: "name", direction: "asc", weekCount: 2 })),
    ).toEqual(["Abe", "Bea", "Cara"]);
    expect(
      names(sortStandings(managers, players, { key: "club", direction: "asc", weekCount: 2 })),
    ).toEqual(["Bea", "Abe", "Cara"]);
  });

  it("sorts by a played week's points", () => {
    const sorted = sortStandings(managers, players, { key: "w2", direction: "desc", weekCount: 2 });
    expect(names(sorted).at(-1)).toBe("Abe");
  });

  it("doesn't reorder the list it was given", () => {
    sortStandings(managers, players, { key: "name", direction: "asc", weekCount: 2 });
    expect(names(managers)).toEqual(["Cara", "Abe", "Bea"]);
  });
});

describe("table helpers", () => {
  it("sorts text columns A–Z and numbers highest first by default", () => {
    expect(defaultSortDirection("name")).toBe("asc");
    expect(defaultSortDirection("points")).toBe("desc");
    expect(defaultSortDirection("w3")).toBe("desc");
  });

  it("builds one grid column per week", () => {
    expect(buildTableColumns(3)).toContain("repeat(3,var(--col-week,54px))");
  });
});

describe("ranking and movement", () => {
  it("shares places on equal points and lists them A–Z", () => {
    const flat = [makePlayer("z", { weeklyPoints: { 1: 0 } })];
    const rows = rankManagers(managers, flat, [1]);
    expect(rows.map((row) => row.rank)).toEqual([1, 1, 1]);
    expect(rows.map((row) => row.manager.name)).toEqual(["Abe", "Bea", "Cara"]);
  });

  it("says how many places each manager moved in the latest week", () => {
    const climber = makeManager(SEVEN, { uid: "up", name: "Up" });
    const leader = makeManager(["z", ...SEVEN.slice(1)], { uid: "down", name: "Down" });
    const pool = [
      ...SEVEN.map((id) => makePlayer(id, { weeklyPoints: { 1: 0, 2: id === "a" ? 9 : 0 } })),
      makePlayer("z", { weeklyPoints: { 1: 5, 2: 0 } }),
    ];
    expect(getRankMovement([climber, leader], pool, 2)).toEqual({ up: 1, down: -1 });
    expect(getRankMovement([climber, leader], pool, 1)).toEqual({});
  });
});
