import { describe, expect, it } from "vitest";
import { buildTestLeague, buildTestProfile, PAST_SEASON, TEST_GROUP, TEST_UID } from "./testLeague";
import { getGroupMarketStatus } from "../domain/groups";
import { getPlayedWeekCount } from "../domain/season";
import { getPickWeek, getStratagemPrice } from "../domain/stratagems";
import { getHonours } from "../domain/achievements";
import { getManagerWeekPoints, getHeldPlayerIds, getWeekPicks } from "../domain/scoring";
import { rankManagers, weeksUpTo } from "../domain/standings";
import { BENCH_BOOST, TRIPLE_CAPTAIN } from "../constants/stratagems";
import { SQUAD_SIZE } from "../constants/league";

const { players, managers } = buildTestLeague();
const tess = managers.find((manager) => manager.uid === TEST_UID);

describe("the test league", () => {
  it("always has weeks 1–4 played, with picks going into week 5", () => {
    const status = getGroupMarketStatus(TEST_GROUP, new Date(2031, 6, 3, 18));
    expect(getPlayedWeekCount(status)).toBe(4);
    expect(status.currentWeek).toBe(5);
    expect(getPickWeek(status)).toBe(5);
  });

  it("has full squads (except Lee's first week) and positive budgets", () => {
    for (const manager of managers) {
      expect(Object.keys(manager.squad)).toHaveLength(SQUAD_SIZE);
      expect(manager.budget).toBeGreaterThanOrEqual(0);
      for (const id of Object.keys(manager.squad)) {
        expect(players.find((player) => player.id === id).ownerUids).toContain(manager.uid);
      }
    }
    const lee = managers.find((manager) => manager.uid === "test-lee");
    expect(getHeldPlayerIds(lee, 1)).toHaveLength(SQUAD_SIZE - 1);
    expect(getManagerWeekPoints(players, lee, 1)).toBe(0);
  });

  it("puts Tess top after climbing from fifth", () => {
    const rankAfter = (week) =>
      rankManagers(managers, players, weeksUpTo(week)).find((row) => row.manager.uid === TEST_UID)
        .rank;
    expect([1, 2, 3, 4].map(rankAfter)).toEqual([5, 5, 2, 1]);
  });

  it("gives Tess a trophy and a cabinet of achievements, with some still to win", () => {
    const honours = getHonours(tess, managers, players, { weekCount: 4, seasonComplete: false });
    expect(honours.trophies).toEqual([{ season: PAST_SEASON, place: 1 }]);
    const earned = honours.achievements.filter((item) => item.count > 0).map((item) => item.id);
    expect(earned).toEqual(
      expect.arrayContaining([
        "manager-of-the-week",
        "back-to-back",
        "top-of-the-table",
        "on-the-up",
        "shrewd-buy",
      ]),
    );
    expect(earned).not.toContain("wooden-spoon");
  });

  it("gives Tess a different formation each week", () => {
    const formations = [1, 2, 3, 4].map((week) => getWeekPicks(tess, week).formation);
    expect(new Set(formations).size).toBe(4);
    expect(tess.formation).toBe(formations[3]);
  });

  it("has stratagems both played and still free", () => {
    expect(getStratagemPrice(tess, BENCH_BOOST)).toBe(5);
    expect(getStratagemPrice(tess, TRIPLE_CAPTAIN)).toBe(0);
    expect(
      managers.some((manager) => Object.values(manager.stratagems).includes(TRIPLE_CAPTAIN)),
    ).toBe(true);
  });

  it("gives Tess an admin profile without league-only fields", () => {
    const profile = buildTestProfile(managers);
    expect(profile.role).toBe("admin");
    expect(profile).not.toHaveProperty("uid");
    expect(profile).not.toHaveProperty("seasonHistory");
    expect(profile.squad).toEqual(tess.squad);
  });

  it("builds fresh data each time, so a session's changes don't leak", () => {
    const again = buildTestLeague();
    again.players[0].weeklyPoints[1] = 99;
    expect(buildTestLeague().players[0].weeklyPoints[1]).not.toBe(99);
  });
});
