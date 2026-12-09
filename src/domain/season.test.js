import { describe, expect, it } from "vitest";
import {
  getActiveWeek,
  getMarketStatus,
  getSeasonLabel,
  getSeasonState,
  isMarketClosed,
} from "./season";

const START = "2026-12-15T00:00:00"; // a Tuesday
const at = (iso) => new Date(`${iso}T12:00:00`);

describe("getSeasonState", () => {
  it("is pre-season before the start date, counting days down", () => {
    const state = getSeasonState(at("2026-12-04"), START);
    expect(state.phase).toBe("preseason");
    expect(state.daysUntilStart).toBe(11);
    expect(state.currentWeek).toBeNull();
    expect(state.nextWeek).toBe(1);
  });

  it("starts week 1 on the start date and moves on every 7 days", () => {
    expect(getSeasonState(at("2026-12-15"), START)).toMatchObject({
      phase: "season",
      currentWeek: 1,
    });
    expect(getSeasonState(at("2026-12-21"), START).currentWeek).toBe(1);
    expect(getSeasonState(at("2026-12-22"), START).currentWeek).toBe(2);
  });

  it("finishes after week 10", () => {
    expect(getSeasonState(at("2027-02-22"), START).currentWeek).toBe(10);
    expect(getSeasonState(at("2027-02-23"), START)).toMatchObject({
      phase: "complete",
      currentWeek: null,
    });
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
      "Pre-season · Week 1 in 4 days",
    );
    expect(getSeasonLabel({ phase: "season", currentWeek: 2 })).toBe("Week 2 / 10");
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
