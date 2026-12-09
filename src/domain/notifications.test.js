import { describe, expect, it } from "vitest";
import { getInitiallyReadIds, getNotifications, getValueChange } from "./notifications";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const SEASON = {
  phase: "season",
  currentWeek: 2,
  nextWeek: 2,
  locked: false,
  canTrade: true,
};

const squad = SEVEN.map((id) =>
  makePlayer(id, {
    name: `Player ${id.toUpperCase()}`,
    value: 5,
    listedPrice: 5,
    valueHistory: { 1: 5, 2: 5 },
    weeklyPoints: { 1: 2, 2: 0 },
  }),
);
const manager = makeManager(SEVEN);

const notify = (overrides = {}) =>
  getNotifications({
    players: squad,
    owned: squad,
    manager,
    marketStatus: SEASON,
    now: new Date(2026, 11, 23),
    updates: [],
    ...overrides,
  });
const ids = (list) => list.map((item) => item.id);

describe("getValueChange", () => {
  it("compares with the previous recorded week, or the listed price at first", () => {
    const player = makePlayer("p", { listedPrice: 6, valueHistory: { 1: 6.5, 3: 6 } });
    expect(getValueChange(player, 1)).toBe(0.5);
    expect(getValueChange(player, 3)).toBe(-0.5);
    expect(getValueChange(player, 2)).toBe(0);
  });
});

describe("getNotifications", () => {
  it("is quiet when nothing has happened", () => {
    expect(ids(notify({ players: squad.map((p) => ({ ...p, weeklyPoints: {} })) }))).toEqual([]);
  });

  it("announces a week's points with the manager's score", () => {
    const [points] = notify();
    expect(points).toMatchObject({ id: "points:1", title: "Week 1 points are in" });
    // Five starters at 2 points each.
    expect(points.body).toMatch(/scored 10 points/);
  });

  it("announces new prices, the biggest mover and the squad's change", () => {
    const riser = { ...squad[0], valueHistory: { 1: 5, 2: 6 } };
    const faller = { ...squad[1], valueHistory: { 1: 5, 2: 4.5 } };
    const players = [riser, faller, ...squad.slice(2)];
    const prices = notify({ players, owned: players }).find((item) => item.kind === "prices");
    expect(prices).toMatchObject({ id: "prices:2", title: "New prices for week 2" });
    expect(prices.body).toBe(
      "2 players changed value. Biggest riser: P. A (+£1.0m). Your squad: +£0.5m.",
    );
  });

  it("tells you about new market players and injuries in your squad", () => {
    const signing = makePlayer("new", {
      name: "Morgan Hayes",
      club: "Riverside",
      value: 8,
      valueHistory: { 2: 8 },
    });
    const players = [{ ...squad[0], injured: true }, ...squad.slice(1), signing];
    const list = notify({ players, owned: players.slice(0, 7) });
    expect(ids(list)).toEqual(["injury:a", "player:new", "points:1"]);
    expect(list[1].title).toBe("New in the market: Morgan Hayes");
  });

  it("warns on Tuesdays and when the squad isn't full", () => {
    const five = squad.slice(0, 5);
    const list = notify({
      players: five,
      owned: five,
      marketStatus: { ...SEASON, locked: true },
    });
    expect(ids(list)).toEqual(["closed:2026-12-23", "squad:2", "points:1"]);
    expect(list[1].title).toBe("Your squad has 5 of 7 players");
  });
});

describe("site update notifications", () => {
  const updates = [
    { id: "old", date: "2026-12-01", title: "Old news", body: "x" },
    { id: "rules", date: "2026-12-22", title: "New rules page", body: "y", page: "how" },
    { id: "future", date: "2027-01-05", title: "Not live yet", body: "z" },
  ];

  it("lists live updates first within their week, linking to a page when given", () => {
    const list = notify({ updates });
    // Pre-season dates count as week 1, where updates still come first.
    expect(ids(list)).toEqual(["update:rules", "update:old", "points:1"]);
    expect(list[0]).toMatchObject({
      kind: "update",
      week: 2,
      title: "New rules page",
      action: { page: "how" },
    });
    expect(list[1]).toMatchObject({ week: 1 });
    expect(list[1].action).toBeUndefined();
  });

  it("shows only the latest few", () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      id: `u${index}`,
      date: `2026-12-0${index + 1}`,
      title: "t",
      body: "b",
    }));
    const shown = ids(notify({ updates: many })).filter((id) => id.startsWith("update:"));
    expect(shown).toEqual(["update:u7", "update:u6", "update:u5", "update:u4", "update:u3"]);
  });
});

describe("getInitiallyReadIds", () => {
  it("marks older news and existing players as read", () => {
    const list = [
      { id: "closed:x", kind: "closed", week: 3 },
      { id: "points:2", kind: "points", week: 2 },
      { id: "player:p", kind: "player", week: 3 },
    ];
    expect(getInitiallyReadIds(list)).toEqual(["points:2", "player:p"]);
  });
});
