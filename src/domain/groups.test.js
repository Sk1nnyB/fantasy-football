import { describe, expect, it } from "vitest";
import {
  getGroupMarketStatus,
  getGroupStartDate,
  getLeagueManagers,
  startDateForWeek,
} from "./groups";

const live = { id: "main", name: "Main", seasonStartDate: "2026-12-15T00:00:00" };
const frozen = { ...live, id: "test", frozenWeek: 4 };

describe("groups", () => {
  it("keeps a frozen group on its week every day of the year", () => {
    for (let day = 0; day < 400; day += 1) {
      const now = new Date(2026, 0, 1 + day, 15);
      const status = getGroupMarketStatus(frozen, now);
      expect(status.phase).toBe("season");
      expect(status.currentWeek).toBe(4);
      expect(status.locked).toBe(now.getDay() === 2);
    }
  });

  it("starts the frozen season on a Tuesday", () => {
    const start = new Date(startDateForWeek(4, new Date(2027, 5, 10)));
    expect(start.getDay()).toBe(2);
    expect(startDateForWeek(1, new Date(2027, 5, 8, 9))).toBe("2027-06-08T00:00:00");
  });

  it("uses the real calendar for a live group", () => {
    expect(getGroupStartDate(live)).toBe(live.seasonStartDate);
    expect(getGroupMarketStatus(live, new Date(2026, 11, 9)).phase).toBe("preseason");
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
