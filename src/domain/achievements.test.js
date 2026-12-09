import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, getHonours, getTrophies } from "./achievements";
import { CURRENT_SEASON } from "../constants/league";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const OTHERS = ["h", "i", "j", "k", "l", "m", "n"];
const scores = (points) => Object.fromEntries(points.map((value, index) => [index + 1, value]));
// Ana and Dee's "a" scores 5, 5, 1; Ben's "h" scores 0, 1, 20, taking him from third to first.
const players = [...SEVEN.map((id) => makePlayer(id)), ...OTHERS.map((id) => makePlayer(id))].map(
  (player) => ({ ...player, weeklyPoints: scores([0, 0, 0]) }),
);
players[0].weeklyPoints = scores([5, 5, 1]);
players[7].weeklyPoints = scores([0, 1, 20]);
players[7].value = 6.5;
const ana = makeManager(SEVEN, { uid: "ana", name: "Ana" });
const ben = makeManager(OTHERS, { uid: "ben", name: "Ben" });
const cal = makeManager(["a"], { uid: "cal", name: "Cal" });
const dee = makeManager(SEVEN, { uid: "dee", name: "Dee" });
const managers = [ana, ben, cal, dee];
const season = { weekCount: 3, seasonComplete: false };

const earned = (manager) =>
  Object.fromEntries(
    getHonours(manager, managers, players, season)
      .achievements.filter((achievement) => achievement.count > 0)
      .map((achievement) => [achievement.id, achievement.count]),
  );

describe("achievements", () => {
  it("lists every achievement, earned or not", () => {
    expect(getHonours(cal, managers, players, season).achievements).toHaveLength(
      ACHIEVEMENTS.length,
    );
  });

  it("rewards weekly wins, streaks and a full squad", () => {
    // Ana led after weeks 1 and 2, but the table only counts from week 3.
    expect(earned(ana)).toEqual({
      "manager-of-the-week": 2,
      "back-to-back": 1,
      "full-house": 1,
      "set-and-forget": 1,
    });
  });

  it("rewards leading in week 3, the record week, a climb and a good buy", () => {
    expect(earned(ben)).toMatchObject({
      "manager-of-the-week": 1,
      "top-of-the-table": 1,
      "record-breaker": 1,
      "on-the-up": 1,
      "shrewd-buy": 1,
    });
  });

  it("gives nothing for the table or the record after only two weeks", () => {
    const twoWeeks = getHonours(ana, managers, players, { weekCount: 2, seasonComplete: false });
    const count = (id) => twoWeeks.achievements.find((item) => item.id === id).count;
    expect(count("top-of-the-table")).toBe(0);
    expect(count("record-breaker")).toBe(0);
    expect(count("manager-of-the-week")).toBe(2);
  });

  it("doesn't count a climb in the first week of movement", () => {
    // Ben jumps from joint second to first in week 2.
    const early = players.map((player) =>
      player.id === "h" ? { ...player, weeklyPoints: scores([0, 20, 0]) } : player,
    );
    const counts = getHonours(ben, managers, early, season).achievements;
    expect(counts.find((achievement) => achievement.id === "on-the-up").count).toBe(0);
  });

  it("hands out wooden spoons for the lowest score", () => {
    // Cal's squad is never full, so they score nothing.
    expect(earned(cal)["wooden-spoon"]).toBe(3);
    expect(earned(cal)["full-house"]).toBeUndefined();
  });

  it("skips weeks where nobody has scored yet", () => {
    const quiet = { weekCount: 3, seasonComplete: false };
    const blank = players.map((player) => ({ ...player, weeklyPoints: {} }));
    const counts = getHonours(cal, managers, blank, quiet).achievements;
    expect(counts.find((achievement) => achievement.id === "wooden-spoon").count).toBe(0);
  });
});

describe("trophies", () => {
  it("awards past podium finishes from history", () => {
    const veteran = {
      ...cal,
      seasonHistory: {
        "Season 0": { points: 80, weeklyPoints: {}, rank: 2 },
        "Season -1": { points: 10, weeklyPoints: {}, rank: 5 },
      },
    };
    expect(getTrophies(veteran, managers, players, season)).toEqual([
      { season: "Season 0", place: 2 },
    ]);
  });

  it("awards this season's places once it is over", () => {
    const over = { weekCount: 3, seasonComplete: true };
    expect(getTrophies(ben, managers, players, over)).toEqual([
      { season: CURRENT_SEASON, place: 1 },
    ]);
    expect(getTrophies(ana, managers, players, over)).toEqual([
      { season: CURRENT_SEASON, place: 2 },
    ]);
    expect(getTrophies(ana, managers, players, season)).toEqual([]);
  });
});
