import { describe, expect, it } from "vitest";
import { getFrozenDate, getGroupMarketStatus, getLeagueManagers } from "./groups";
import { getPlayedWeekCount } from "./season";

const live = { id: "main", name: "Main", seasonStartDate: "2026-12-15T00:00:00" };
const frozen = { ...live, id: "test", frozenWeek: 5 };

describe("groups", () => {
  it("keeps a frozen group mid-week every day of the year, locking on Tuesdays", () => {
    for (let day = 0; day < 400; day += 1) {
      const now = new Date(2026, 0, 1 + day, 15);
      const status = getGroupMarketStatus(frozen, now);
      expect(status.phase).toBe("season");
      expect(status.currentWeek).toBe(5);
      expect(getPlayedWeekCount(status)).toBe(4);
      expect(status.locked).toBe(now.getDay() === 2);
    }
  });

  it("freezes on the Wednesday after the previous game", () => {
    const date = getFrozenDate(frozen);
    expect(date.getDay()).toBe(3);
    expect(date.getDate()).toBe(6); // 6 January 2027, the day after week 4's game.
  });

  it("uses the real calendar for a live group", () => {
    expect(getGroupMarketStatus(live, new Date(2026, 11, 8)).phase).toBe("preseason");
    expect(getGroupMarketStatus(live, new Date(2026, 11, 23)).currentWeek).toBe(3);
  });

  it("can force the Tuesday lock on or off", () => {
    const wednesday = new Date(2027, 5, 9, 12);
    expect(getGroupMarketStatus(frozen, wednesday, true)).toMatchObject({
      locked: true,
      canTrade: false,
    });
    const tuesday = new Date(2027, 5, 8, 12);
    expect(getGroupMarketStatus(frozen, tuesday, false)).toMatchObject({
      locked: false,
      canTrade: true,
    });
  });

  it("lists a league's members, or everyone when it has no list", () => {
    const managers = [{ uid: "a" }, { uid: "b" }, { name: "no uid" }];
    expect(getLeagueManagers({ managerUids: ["b"] }, managers)).toEqual([{ uid: "b" }]);
    expect(getLeagueManagers({ managerUids: null }, managers)).toBe(managers);
  });
});
