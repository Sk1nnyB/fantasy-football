import { describe, expect, it } from "vitest";
import {
  getPickWeek,
  getStratagemPrice,
  getStratagemSummary,
  hasUnlimitedTransfers,
  planStratagem,
  StratagemError,
} from "./stratagems";
import {
  BENCH_BOOST,
  STRATAGEM_PRICE,
  TRIPLE_CAPTAIN,
  UNLIMITED_TRANSFERS,
} from "../constants/stratagems";
import { planPicks } from "./lineup";

const open = { pickWeek: 4, locked: false, inSeason: true };

describe("the week picks count for", () => {
  it("is week 1 in pre-season, then the week in progress", () => {
    expect(getPickWeek({ phase: "preseason", currentWeek: null })).toBe(1);
    expect(getPickWeek({ phase: "season", currentWeek: 3 })).toBe(3);
    expect(getPickWeek({ phase: "season", currentWeek: 10 })).toBe(10);
    expect(getPickWeek({ phase: "complete", currentWeek: null })).toBeNull();
  });

  it("saves the line-up and captain for that week", () => {
    const manager = {
      lineupOrder: ["a"],
      weeklyPicks: { 2: { lineupOrder: [], captainId: null } },
    };
    expect(planPicks(manager, 4, { captainId: "a" })).toEqual({
      lineupOrder: ["a"],
      captainId: "a",
      weeklyPicks: {
        2: { lineupOrder: [], captainId: null },
        4: { lineupOrder: ["a"], captainId: "a", formation: "1-1-2-1" },
      },
    });
    // A formation change is saved for that week too.
    const changed = planPicks({ ...manager, formation: "1-2-2" }, 4, { formation: "1-3-1" });
    expect(changed.formation).toBe("1-3-1");
    expect(changed.weeklyPicks[4].formation).toBe("1-3-1");
    expect(planPicks({ ...manager, formation: "1-2-2" }, 4, {}).weeklyPicks[4].formation).toBe(
      "1-2-2",
    );
    expect(planPicks(manager, null, { captainId: "a" })).not.toHaveProperty("weeklyPicks");
  });
});

describe("playing a stratagem", () => {
  it("is free the first time each season, then costs £5m", () => {
    const first = planStratagem({ ...open, manager: { budget: 20 }, stratagemId: BENCH_BOOST });
    expect(first.changes).toEqual({
      stratagems: { 4: BENCH_BOOST },
      stratagemUses: { [BENCH_BOOST]: 1 },
      budget: 20,
    });
    const again = planStratagem({
      ...open,
      pickWeek: 6,
      manager: { ...first.changes },
      stratagemId: BENCH_BOOST,
    });
    expect(again.result).toEqual({ price: STRATAGEM_PRICE, budget: 15 });
    // Each type has its own free use.
    expect(getStratagemPrice(again.changes, TRIPLE_CAPTAIN)).toBe(0);
  });

  it("allows one a week", () => {
    const manager = { budget: 20, stratagems: { 4: TRIPLE_CAPTAIN } };
    expect(() => planStratagem({ ...open, manager, stratagemId: BENCH_BOOST })).toThrow(
      /already played a stratagem for week 4/,
    );
  });

  it("refuses when locked, after the season, unaffordable or pointless", () => {
    const manager = { budget: 2, stratagemUses: { [BENCH_BOOST]: 1 } };
    const play = (when, stratagemId = BENCH_BOOST) =>
      planStratagem({ ...open, ...when, manager, stratagemId });
    expect(() => play({ locked: true })).toThrow(StratagemError);
    expect(() => play({ pickWeek: null })).toThrow(/no weeks left/);
    expect(() => play({})).toThrow(/budget is too low/);
    expect(() => play({ inSeason: false, pickWeek: 1 }, UNLIMITED_TRANSFERS)).toThrow(
      /already unlimited until the first game/,
    );
    expect(() => play({}, "golden-boot")).toThrow(/doesn't exist/);
  });

  it("turns on Unlimited Transfers for that window", () => {
    const manager = { stratagems: { 4: UNLIMITED_TRANSFERS } };
    expect(hasUnlimitedTransfers(manager, 4)).toBe(true);
    expect(hasUnlimitedTransfers(manager, 5)).toBe(false);
  });

  it("summarises prices and the weeks each was played", () => {
    const manager = {
      budget: 50,
      stratagems: { 2: BENCH_BOOST, 4: TRIPLE_CAPTAIN },
      stratagemUses: { [BENCH_BOOST]: 1, [TRIPLE_CAPTAIN]: 1 },
    };
    const summary = getStratagemSummary(manager, open);
    const bench = summary.find((item) => item.id === BENCH_BOOST);
    expect(bench).toMatchObject({ price: 5, weeks: [2], activeThisWeek: false });
    expect(bench.blocker).toMatch(/already played/);
    expect(summary.find((item) => item.id === TRIPLE_CAPTAIN).activeThisWeek).toBe(true);
  });
});
