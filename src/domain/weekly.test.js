import { describe, expect, it } from "vitest";
import {
  getPlayedWeekCount,
  getPlayerPoints,
  getPlayerRows,
  getScopeWeeks,
  getSeasonOptions,
  getSeasonWeekCount,
  getSquadForWeeks,
  getWeekOptions,
  getWeeklyOverview,
  pastSeasonPoints,
  WHOLE_SEASON,
} from "./weekly";
import { CURRENT_SEASON } from "../constants/league";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

// a scores 10 then 2, b scores 1 then 8; the rest score 0 (a no-show) or have no score.
const players = [
  ...SEVEN.map((id) => makePlayer(id, { name: `Player ${id}`, weeklyPoints: { 1: 0, 2: 0 } })),
  makePlayer("x", { name: "Bench Warmer" }),
];
players[0].weeklyPoints = { 1: 10, 2: 2 };
players[1].weeklyPoints = { 1: 1, 2: 8 };
const ana = makeManager(SEVEN, { uid: "ana", name: "Ana" });
const ben = makeManager(["a", "c", "d", "e", "f", "g", "x"], { uid: "ben", name: "Ben" });
const cal = makeManager(["b", "c", "d"], { uid: "cal", name: "Cal" });
const managers = [ana, ben, cal];

describe("weeks to show", () => {
  it("counts weeks played so far, and all of them once the season is over", () => {
    expect(getPlayedWeekCount({ phase: "preseason", currentWeek: null })).toBe(0);
    expect(getPlayedWeekCount({ phase: "season", currentWeek: 4 })).toBe(4);
    expect(getPlayedWeekCount({ phase: "complete", currentWeek: null })).toBe(10);
  });

  it("offers the whole season and only weeks already played", () => {
    expect(getWeekOptions(2).map((option) => option.value)).toEqual([WHOLE_SEASON, "1", "2"]);
    expect(getWeekOptions(0)).toHaveLength(1);
  });

  it("turns a choice into weeks, ignoring weeks still to come", () => {
    expect(getScopeWeeks(WHOLE_SEASON, 3)).toEqual([1, 2, 3]);
    expect(getScopeWeeks("2", 3)).toEqual([2]);
    expect(getScopeWeeks("5", 3)).toEqual([]);
  });
});

describe("seasons", () => {
  const veteran = {
    ...ana,
    seasonHistory: { "Season 0": { points: 9, weeklyPoints: { 1: 4, 3: 5 } } },
  };

  it("lists this season first, then past ones", () => {
    expect(getSeasonOptions([veteran, ben]).map((option) => option.value)).toEqual([
      CURRENT_SEASON,
      "Season 0",
    ]);
  });

  it("reads past seasons from saved history", () => {
    expect(getSeasonWeekCount([veteran], "Season 0", 7)).toBe(3);
    expect(getSeasonWeekCount([veteran], CURRENT_SEASON, 7)).toBe(7);
    expect(pastSeasonPoints("Season 0")(veteran, 3)).toBe(5);
    expect(pastSeasonPoints("Season 0")(ben, 3)).toBe(0);
  });
});

describe("player points", () => {
  it("is null when the player has no score entered", () => {
    expect(getPlayerPoints(players.at(-1), [1, 2])).toBeNull();
    expect(getPlayerPoints(players[0], [1, 2])).toBe(12);
  });

  it("lists players highest first, non-players last, with who held them", () => {
    const rows = getPlayerRows(players, managers, [1]);
    expect(rows[0].player.id).toBe("a");
    expect(rows[0].managers).toEqual(["Ana", "Ben"]);
    // A 0 is a no-show, so only a and b played.
    expect(rows.slice(2).every((row) => row.points === null)).toBe(true);
    expect(rows.map((row) => row.player.id)).toContain("x");
  });
});

describe("a manager's squad for a week", () => {
  it("shows each player's points for that manager", () => {
    const { rows, shortWeeks } = getSquadForWeeks(ana, players, [1, 2]);
    expect(rows[0]).toMatchObject({ points: 12, weeksHeld: 2 });
    expect(shortWeeks).toEqual([]);
  });

  it("scores nothing in weeks the squad wasn't full", () => {
    const { rows, shortWeeks } = getSquadForWeeks(cal, players, [1]);
    expect(shortWeeks).toEqual([1]);
    expect(rows.every((row) => !row.points)).toBe(true);
  });

  it("only counts weeks the player was held", () => {
    const seller = makeManager(SEVEN, {
      playerHistory: {
        ...makeManager(SEVEN).playerHistory,
        a: [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 1 }],
        x: [{ acquiredWeek: 2, purchasePrice: 5, soldWeek: null }],
      },
    });
    const rows = getSquadForWeeks(seller, players, [1, 2]).rows;
    expect(rows.find((row) => row.player.id === "a")).toMatchObject({ points: 10, weeksHeld: 1 });
  });
});

describe("weekly overview", () => {
  it("finds you and the best and worst managers and players", () => {
    const overview = getWeeklyOverview({ managers, players, weeks: [1], meKey: "ben" });
    expect(overview.me).toMatchObject({ points: 10, rank: 2 });
    expect(overview.best).toMatchObject({ points: 11, rank: 1 });
    expect(overview.best.manager.name).toBe("Ana");
    expect(overview.worst.manager.name).toBe("Cal");
    expect(overview.bestPlayer.player.id).toBe("a");
    // Everyone else was a no-show, so the worst player who played is b.
    expect(overview.worstPlayer.player.id).toBe("b");
    expect(overview.worstPlayer.others).toBe(0);
  });

  it("covers the whole season", () => {
    const overview = getWeeklyOverview({ managers, players, weeks: [1, 2], meKey: "ben" });
    expect(overview.best).toMatchObject({ points: 21 });
    expect(overview.bestPlayer).toMatchObject({ points: 12 });
  });

  it("is empty before any week is played", () => {
    expect(getWeeklyOverview({ managers, players, weeks: [], meKey: "ben" })).toBeNull();
  });
});
