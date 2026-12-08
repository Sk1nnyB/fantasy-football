import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FORMATIONS } from "../constants/formations";
import { SEASON_LENGTH_WEEKS } from "../constants/league";
import { getSeasonState } from "../domain/season";

// firestore.rules is published by hand, so these checks keep it in step with
// the app without needing the Firebase emulator.
const rules = readFileSync(resolve(process.cwd(), "firestore.rules"), "utf8").replace(
  /\r\n/g,
  "\n",
);

const DAY_MS = 86_400_000;
const seasonStartDay = Number(rules.match(/dayNumber\(\) - (\d+)\)/)[1]);

/** dayNumber(), transfersOpen() and seasonWeek() from the rules, in JavaScript. */
const dayNumber = (date) => Math.floor(date.getTime() / DAY_MS);
const rulesWeekday = (date) => (dayNumber(date) + 4) % 7;
const rulesSeasonWeek = (date) => {
  const week = Math.floor((dayNumber(date) - seasonStartDay) / 7) + 1;
  return week >= 1 && week <= SEASON_LENGTH_WEEKS ? week : 0;
};

describe("firestore.rules", () => {
  it("uses the calendar formulas tested here", () => {
    expect(rules).toContain("math.floor(request.time.toMillis() / 86400000)");
    expect(rules).toContain("(dayNumber() + 4) % 7 != 2");
    expect(rules).toContain(
      `math.floor((dayNumber() - ${seasonStartDay}) / 7.0) + 1;\n      return week >= 1 && week <= ${SEASON_LENGTH_WEEKS} ? week : 0;`,
    );
  });

  it("works out the same weekday as getUTCDay(), so Tuesday is 2", () => {
    for (let day = 0; day < 14; day += 1) {
      const date = new Date(Date.UTC(2026, 11, 13 + day, 12));
      expect(rulesWeekday(date)).toBe(date.getUTCDay());
    }
    expect(rulesWeekday(new Date("2026-12-15T00:00:00Z"))).toBe(2);
    expect(rulesWeekday(new Date("2026-12-15T23:59:59Z"))).toBe(2);
    expect(rulesWeekday(new Date("2026-12-16T00:00:00Z"))).toBe(3);
  });

  it("counts game weeks the same way as the app", () => {
    // Midday UTC, so the app's local-time dates agree in any UK time zone.
    for (let day = -10; day < 80; day += 1) {
      const date = new Date(Date.UTC(2026, 11, 15 + day, 12));
      const local = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
      const state = getSeasonState(local);
      expect(rulesSeasonWeek(date)).toBe(state.phase === "season" ? state.currentWeek : 0);
    }
  });

  it("allows exactly the app's formations", () => {
    const listed = rules.match(/data\.formation in \[([^\]]*)\]/)[1].match(/'([^']+)'/g);
    expect(listed.map((item) => item.slice(1, -1)).sort()).toEqual(Object.keys(FORMATIONS).sort());
  });

  it("has balanced brackets", () => {
    const code = rules.replace(/\/\/.*$/gm, "").replace(/'[^']*'/g, "''");
    for (const [open, close] of ["()", "[]", "{}"]) {
      expect(code.split(open).length, open).toBe(code.split(close).length);
    }
  });
});
