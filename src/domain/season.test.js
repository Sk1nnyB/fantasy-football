import { describe, expect, it } from "vitest";
import {
  getActiveWeek,
  getPlayedWeekCount,
  hasFreeTransfers,
  getMarketStatus,
  getSeasonLabel,
  getSeasonState,
  isGameDay,
  isMarketClosed,
} from "./season";

const START = "2026-12-15T00:00:00"; // a Tuesday
const at = (iso) => new Date(`${iso}T12:00:00`);

describe("getSeasonState", () => {
  it("is pre-season until the week before the first game, counting days down", () => {
    const state = getSeasonState(at("2026-12-04"), START);
    expect(state).toMatchObject({
      phase: "preseason",
      daysUntilStart: 11,
      daysUntilGame: 11,
      currentWeek: null,
      nextWeek: 1,
    });
    expect(getSeasonState(at("2026-12-08"), START).phase).toBe("preseason");
  });

  it("ends each week on its game day", () => {
    // Week 1 is the seven days up to the first game.
    expect(getSeasonState(at("2026-12-09"), START)).toMatchObject({
      phase: "season",
      currentWeek: 1,
      daysUntilStart: 6,
      daysUntilGame: 6,
    });
    expect(getSeasonState(at("2026-12-15"), START)).toMatchObject({
      currentWeek: 1,
      daysUntilGame: 0,
    });
    // Week 2 runs from the Wednesday after to the next game day.
    expect(getSeasonState(at("2026-12-16"), START)).toMatchObject({
      currentWeek: 2,
      daysUntilGame: 6,
    });
    expect(getSeasonState(at("2026-12-22"), START)).toMatchObject({
      currentWeek: 2,
      daysUntilGame: 0,
    });
    expect(getSeasonState(at("2026-12-22"), START).gameDate.getDate()).toBe(22);
    expect(getSeasonState(at("2026-12-23"), START).currentWeek).toBe(3);
  });

  it("finishes the day after the last game", () => {
    // Week 10's game is on 16 February 2027.
    expect(getSeasonState(at("2027-02-10"), START).currentWeek).toBe(10);
    expect(getSeasonState(at("2027-02-16"), START)).toMatchObject({
      currentWeek: 10,
      daysUntilGame: 0,
    });
    expect(getSeasonState(at("2027-02-17"), START)).toMatchObject({
      phase: "complete",
      currentWeek: null,
    });
  });
});

describe("weeks played", () => {
  const played = (iso) => getPlayedWeekCount(getSeasonState(at(iso), START));

  it("counts a week once its game day comes", () => {
    expect(played("2026-12-10")).toBe(0);
    expect(played("2026-12-14")).toBe(0);
    expect(played("2026-12-15")).toBe(1);
    expect(played("2026-12-21")).toBe(1);
    expect(played("2026-12-22")).toBe(2);
    expect(played("2027-02-16")).toBe(10);
    expect(played("2027-03-01")).toBe(10);
  });

  it("knows game day", () => {
    expect(isGameDay(getSeasonState(at("2026-12-22"), START))).toBe(true);
    expect(isGameDay(getSeasonState(at("2026-12-23"), START))).toBe(false);
    expect(isGameDay(getSeasonState(at("2026-12-01"), START))).toBe(false);
  });

  it("keeps transfers free until the first game", () => {
    const free = (iso) => hasFreeTransfers(getSeasonState(at(iso), START));
    expect(free("2026-12-01")).toBe(true);
    expect(free("2026-12-09")).toBe(true);
    expect(free("2026-12-15")).toBe(true);
    expect(free("2026-12-16")).toBe(false);
  });
});

describe("market status", () => {
  it("closes on Tuesdays only", () => {
    expect(isMarketClosed(at("2026-12-15"))).toBe(true);
    expect(isMarketClosed(at("2026-12-16"))).toBe(false);
  });

  it("allows trading when open and the season isn't over", () => {
    expect(getMarketStatus(at("2026-12-04"), START)).toMatchObject({
      locked: false,
      canTrade: true,
    });
    expect(getMarketStatus(at("2026-12-22"), START)).toMatchObject({
      locked: true,
      canTrade: false,
    });
    expect(getMarketStatus(at("2027-03-03"), START)).toMatchObject({
      phase: "complete",
      canTrade: false,
    });
  });
});

describe("getActiveWeek", () => {
  it("prefers the current week, then the next, then the last", () => {
    expect(getActiveWeek({ currentWeek: 3, nextWeek: 3 })).toBe(3);
    expect(getActiveWeek({ currentWeek: null, nextWeek: 1 })).toBe(1);
    expect(getActiveWeek({ currentWeek: null, nextWeek: null })).toBe(10);
  });
});

describe("getSeasonLabel", () => {
  it("describes each phase", () => {
    expect(getSeasonLabel({ phase: "preseason", daysUntilStart: 4 })).toBe(
      "Pre-season · First game in 4 days",
    );
    expect(getSeasonLabel({ phase: "season", currentWeek: 2, daysUntilGame: 1 })).toBe(
      "Week 2 / 10 · game tomorrow",
    );
    expect(getSeasonLabel({ phase: "season", currentWeek: 2, daysUntilGame: 0 })).toBe(
      "Week 2 / 10 · game day",
    );
    expect(getSeasonLabel({ phase: "complete" })).toBe("Season complete");
  });
});

describe("clock changes", () => {
  it("counts weeks across daylight saving the same as without it", () => {
    // A season starting before the UK clocks go forward (29 March 2026).
    const start = "2026-03-17T00:00:00";
    expect(getSeasonState(new Date(2026, 2, 31, 12), start).currentWeek).toBe(3);
    expect(getSeasonState(new Date(2026, 3, 7, 0, 30), start).currentWeek).toBe(4);
    expect(getSeasonState(new Date(2026, 2, 16, 12), "2026-03-31T00:00:00").daysUntilStart).toBe(
      15,
    );
  });
});
