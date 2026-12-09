import { describe, expect, it } from "vitest";
import { getPlayerFunFacts, getPlayerGameLog } from "./playerInsights";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const factMap = (player, context) =>
  Object.fromEntries(getPlayerFunFacts(player, context).facts.map((f) => [f.label, f.value]));

const veteran = makePlayer("p", {
  value: 7,
  weeklyPoints: { 1: 2, 2: 6, 3: 4, 4: null },
  valueHistory: { 1: 6, 3: 7 },
});

describe("getPlayerGameLog", () => {
  it("lists recorded games newest first, with value changes", () => {
    expect(getPlayerGameLog(veteran)).toEqual([
      { week: 3, points: 4, value: 7, valueChange: 1 },
      { week: 2, points: 6, value: null, valueChange: null },
      { week: 1, points: 2, value: 6, valueChange: null },
    ]);
  });

  it("is empty for a player with no games", () => {
    expect(getPlayerGameLog(makePlayer("new"))).toEqual([]);
  });
});

describe("getPlayerFunFacts", () => {
  it("summarises a player's season", () => {
    const managers = [
      { uid: "a", squad: { p: {} } },
      { uid: "b", squad: {} },
    ];
    expect(factMap(veteran, { managers })).toMatchObject({
      "Season points": "12",
      "Best game": "6 pts · week 2",
      "Hot streak": "Scored in 3 straight weeks",
      "Points per £1m": "1.7",
      "Value change": "+£1.0m since week 1",
      "Picked by": "50% of managers",
      "Current value": "£7.0m",
    });
    expect(getPlayerFunFacts(veteran, { managers }).note).toMatch(/scoring/);
  });

  it("shows the manager's own purchase when they own the player", () => {
    const facts = factMap(veteran, { acquisition: { acquiredWeek: 2, purchasePrice: 6.5 } });
    expect(facts["In your squad"]).toBe("Since week 2 · +£0.5m");
  });

  it("leaves out facts with no data behind them", () => {
    const fresh = makePlayer("new", { value: 5, number: 0 });
    const { note, facts } = getPlayerFunFacts(fresh);
    expect(note).toMatch(/mystery/i);
    expect(facts).toEqual([{ label: "Current value", value: "£5.0m" }]);
  });

  it("mentions injuries first", () => {
    expect(getPlayerFunFacts({ ...veteran, injured: true }).note).toMatch(/physio/);
  });
});

describe("captained by", () => {
  it("shows the share who made them captain in the latest scored week", () => {
    const managers = [
      makeManager(SEVEN, { uid: "m1", captainId: "a" }),
      makeManager(SEVEN, { uid: "m2", captainId: "a" }),
    ];
    const player = makePlayer("a", { weeklyPoints: { 1: 4, 2: 0, 3: 2 } });
    const { note, facts } = getPlayerFunFacts(player, { managers, captainWeek: 3 });
    expect(facts).toContainEqual({ label: "Captained by", value: "100% of managers for week 3" });
    expect(note).toMatch(/Armband magnet/);
    expect(factMap(player, { managers })).not.toHaveProperty("Captained by");
  });
});
