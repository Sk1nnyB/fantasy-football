import { describe, expect, it } from "vitest";
import {
  getPlayerPoints,
  getPlayerRows,
  getScopeWeeks,
  getSeasonOptions,
  getSeasonWeekCount,
  getSquadForWeeks,
  getTeamOfTheWeek,
  getTeamPitch,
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
        a: [{ acquiredWeek: 1, purchasePrice: 5, soldWeek: 2 }],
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

describe("team of the week", () => {
  it("picks the top five scorers, captains the best and lists two subs", () => {
    const pool = SEVEN.map((id, index) => makePlayer(id, { weeklyPoints: { 1: index + 1 } }));
    const { dream } = getTeamOfTheWeek({ managers, players: pool, weeks: [1] });
    // g (7) is captain: 14 + 6 + 5 + 4 + 3; b and a are subs.
    expect(dream.rows.map((row) => row.player.id)).toEqual(["g", "f", "e", "d", "c", "b", "a"]);
    expect(dream.rows[0]).toMatchObject({ captain: true, counted: 14 });
    expect(dream.rows.at(-1)).toMatchObject({ role: "bench", counted: 0 });
    expect(dream.total).toBe(32);
  });

  it("lays both teams out on a pitch with what they cost that week", () => {
    const pool = SEVEN.map((id, index) =>
      makePlayer(id, {
        position: ["GK", "DEF", "DEF", "MID", "FWD", "MID", "FWD"][index],
        value: 9,
        valueHistory: { 1: 4 + index },
        weeklyPoints: { 1: index + 1 },
      }),
    );
    const { dream, best } = getTeamOfTheWeek({ managers: [ana], players: pool, weeks: [1] });
    // The five top scorers are g (FWD), f (MID), e (FWD), d (MID), c (DEF).
    expect(dream.pitch.formation).toBe("1-1-1-2");
    expect(dream.pitch.starters.map((item) => item.player.id)).toEqual(["c", "f", "d", "g", "e"]);
    expect(dream.pitch.bench.map((item) => item.faded)).toEqual([true, true]);
    // Week 1 prices: 4 + 5 + … + 10.
    expect(dream.pitch.cost).toBe(49);
    expect(best.pitch).toMatchObject({ formation: "1-1-2-1", cost: 49 });
    expect(best.pitch.starters.map((item) => item.player.id)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("adds up the best picks every week over a whole season", () => {
    const { dream } = getTeamOfTheWeek({ managers, players, weeks: [1, 2] });
    // Week 1: a captain (20) + b (1). Week 2: b captain (16) + a (2). No-shows are left out.
    expect(dream.total).toBe(39);
    expect(
      dream.rows.map((row) => [row.player.id, row.points, row.dreamWeeks, row.timesCaptain]),
    ).toEqual([
      ["a", 22, 2, 1],
      ["b", 17, 2, 1],
    ]);
  });

  it("shows the best manager's team as it scored", () => {
    const { best } = getTeamOfTheWeek({ managers, players, weeks: [1] });
    expect(best.manager.name).toBe("Ana");
    expect(best.points).toBe(11);
    expect(best.rows).toHaveLength(7);
    expect(best.others).toBe(0);
    // Each row also carries what the player scored himself.
    expect(best.rows.find((row) => row.player.id === "a").scored).toBe(10);
  });

  it("shows a team in the formation locked in for that week", () => {
    const manager = {
      ...ana,
      formation: "1-2-2",
      weeklyPicks: {
        1: { lineupOrder: SEVEN, captainId: "a", formation: "1-3-1" },
        2: { lineupOrder: SEVEN, captainId: "a", formation: "1-1-1-2" },
      },
    };
    expect(getTeamPitch(manager, players, [1]).formation).toBe("1-3-1");
    expect(getTeamPitch(manager, players, [2]).formation).toBe("1-1-1-2");
    const week1 = getTeamPitch(manager, players, [1]);
    expect(week1.starters[0]).toMatchObject({ captain: true, shown: 20 });
    expect(week1.bench).toHaveLength(2);
  });

  it("is empty when nobody scored", () => {
    const silent = players.map((player) => ({ ...player, weeklyPoints: {} }));
    expect(getTeamOfTheWeek({ managers, players: silent, weeks: [1] })).toMatchObject({
      dream: null,
      best: null,
    });
  });
});
