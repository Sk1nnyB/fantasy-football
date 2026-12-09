import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FORMATIONS } from "../constants/formations";
import { SEASON_LENGTH_WEEKS } from "../constants/league";
import { getMarketStatus, getSeasonState, hasFreeTransfers } from "../domain/season";
import { getPickWeek } from "../domain/stratagems";
import { STRATAGEM_PRICE, STRATAGEMS } from "../constants/stratagems";

// firestore.rules is published by hand, so these checks keep it in step with
// the app without needing the Firebase emulator.
const rules = readFileSync(resolve(process.cwd(), "firestore.rules"), "utf8").replace(
  /\r\n/g,
  "\n",
);

const DAY_MS = 86_400_000;
const seasonStartDay = Number(rules.match(/let days = day - (\d+);/)[1]);

/** dayNumber(), transfersOpen() and weekOn() from the rules, in JavaScript. */
const dayNumber = (date) => Math.floor(date.getTime() / DAY_MS);
const rulesWeekday = (date) => (dayNumber(date) + 4) % 7;
const rulesSeasonWeek = (date) => {
  const days = dayNumber(date) - seasonStartDay;
  const week = Math.ceil(days / 7) + 1;
  return week >= 1 && week <= SEASON_LENGTH_WEEKS ? week : 0;
};

describe("firestore.rules", () => {
  it("uses the calendar formulas tested here", () => {
    expect(rules).toContain("int(math.floor(request.time.toMillis() / 86400000))");
    expect(rules).toContain("(dayNumber() + 4) % 7 != 2");
    expect(rules).toContain(
      `let days = day - ${seasonStartDay};\n      let week = int(math.ceil(days / 7.0)) + 1;\n      return week >= 1 && week <= ${SEASON_LENGTH_WEEKS} ? week : 0;`,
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

  it("picks the same scoring week as the app", () => {
    expect(rules).toContain(`'pick': week == 0 && day < ${seasonStartDay} ? 1 : week`);
    expect(rules).toContain("'open': (day + 4) % 7 != 2,");
    const rulesPickWeek = (date) =>
      rulesSeasonWeek(date) === 0 && dayNumber(date) < seasonStartDay ? 1 : rulesSeasonWeek(date);
    for (let day = -10; day < 80; day += 1) {
      const date = new Date(Date.UTC(2026, 11, 15 + day, 12));
      const local = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
      expect(rulesPickWeek(date)).toBe(getPickWeek(getMarketStatus(local)) ?? 0);
    }
  });

  it("allows exactly the app's stratagems at the app's price", () => {
    const listed = rules.match(/type in \[([^\]]*)\]/)[1].match(/'([^']+)'/g);
    expect(listed.map((item) => item.slice(1, -1)).sort()).toEqual(
      STRATAGEMS.map((stratagem) => stratagem.id).sort(),
    );
    expect(rules).toContain(`(uses == 0 ? 0 : ${STRATAGEM_PRICE})`);
  });

  it("allows exactly the app's formations", () => {
    const listed = rules
      .match(/function formations\(\) \{\s*return \[([^\]]*)\]/)[1]
      .match(/'([^']+)'/g);
    expect(listed.map((item) => item.slice(1, -1)).sort()).toEqual(Object.keys(FORMATIONS).sort());
  });

  it("has balanced brackets", () => {
    const code = rules.replace(/\/\/.*$/gm, "").replace(/'[^']*'/g, "''");
    for (const [open, close] of ["()", "[]", "{}"]) {
      expect(code.split(open).length, open).toBe(code.split(close).length);
    }
  });

  it("limits transfers to one a week from week 2, as the app does", () => {
    expect(rules).toContain("clock.week > 1 && added.size() == 1 && removed.size() == 1");
    expect(rules).toContain("(type != 'unlimited-transfers' || clock.week > 1)");
    for (let day = -10; day < 80; day += 1) {
      const date = new Date(Date.UTC(2026, 11, 15 + day, 12));
      const local = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
      expect(rulesSeasonWeek(date) > 1).toBe(
        !hasFreeTransfers(getMarketStatus(local)) && getMarketStatus(local).phase === "season",
      );
    }
  });

  it("keeps week numbers whole, so picks are keyed '1' and not '1.0'", () => {
    expect(rules).not.toMatch(/(?<!int\()math\.(floor|ceil)\(/);
    expect(rules).toMatch(/string\(clock\.pick\)/);
  });

  it("works the clock out once per profile update", () => {
    // Function results aren't cached and a request may evaluate only 1,000
    // expressions, so the profile checks share one clock (see clockOn).
    expect(rules).toContain("validProfileUpdate(userId, clockOn(dayNumber()))");
    const profileChecks = rules.slice(0, rules.indexOf("match /users/{userId}"));
    expect(profileChecks.match(/seasonWeek\(\)|pickWeek\(\)|weeklyLimit\(\)/g)).toBeNull();
  });

  it("uses only functions the rules language has", () => {
    // Sets have no toList(), and set.difference() needs a set.
    expect(rules).not.toContain(".toList()");
    expect(rules).not.toMatch(/\.difference\(\[[^\]]*\]\)/);
  });
});
