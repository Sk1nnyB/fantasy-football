import { describe, expect, it, vi } from "vitest";
import {
  buildDemoProfile,
  createDefaultProfile,
  historyFromSquad,
  migrateProfile,
} from "./profile";

describe("createDefaultProfile", () => {
  it("starts a manager with £100m and an empty squad", () => {
    const profile = createDefaultProfile("Sam", new Date("2026-12-01T00:00:00Z"));
    expect(profile).toEqual({
      name: "Sam",
      role: "member",
      createdAt: "2026-12-01T00:00:00.000Z",
      budget: 100,
      squad: {},
      playerHistory: {},
      formation: "1-1-2-1",
    });
  });
});

describe("historyFromSquad", () => {
  it("opens one purchase per squad player", () => {
    expect(historyFromSquad({ a: { acquiredWeek: 2, purchasePrice: 5 } })).toEqual({
      a: [{ acquiredWeek: 2, purchasePrice: 5, soldWeek: null }],
    });
  });
});

describe("migrateProfile", () => {
  const noPlayers = () => Promise.resolve([]);

  it("leaves an up-to-date profile alone", async () => {
    const stored = {
      name: "Sam",
      budget: 40,
      squad: { a: { acquiredWeek: 1, purchasePrice: 5 } },
      playerHistory: { a: [] },
    };
    const loadPlayers = vi.fn(noPlayers);
    const { profile, defaults } = await migrateProfile(stored, loadPlayers, "u1");
    expect(defaults).toEqual({});
    expect(profile).toEqual(stored);
    expect(loadPlayers).not.toHaveBeenCalled();
  });

  it("rebuilds a squad from player ownership and charges for it", async () => {
    const players = [
      { id: "p1", value: 10, ownerUids: ["u1"] },
      { id: "p2", value: 5, ownerUid: "u1" },
      { id: "p3", value: 7, ownerUids: ["someone-else"] },
    ];
    const { profile, defaults } = await migrateProfile(
      { name: "Sam" },
      () => Promise.resolve(players),
      "u1",
    );
    expect(Object.keys(profile.squad)).toEqual(["p1", "p2"]);
    expect(defaults.budget).toBe(85);
    expect(profile.budget).toBe(85);
    expect(profile.playerHistory.p1).toEqual([
      { acquiredWeek: 1, purchasePrice: 10, soldWeek: null },
    ]);
  });

  it("fills in an empty squad, history and budget for a new-style profile", async () => {
    const { profile, defaults } = await migrateProfile({ name: "Sam" }, noPlayers, "u1");
    expect(defaults).toEqual({ squad: {}, playerHistory: {}, budget: 100 });
    expect(profile.budget).toBe(100);
  });

  it("adds missing history for an existing squad", async () => {
    const stored = {
      budget: 50,
      squad: { a: { acquiredWeek: 2, purchasePrice: 5 } },
      playerHistory: {},
    };
    const { defaults } = await migrateProfile(stored, noPlayers, "u1");
    expect(defaults).toEqual({
      playerHistory: { a: [{ acquiredWeek: 2, purchasePrice: 5, soldWeek: null }] },
    });
  });

  it("works out a missing budget from what the squad cost", async () => {
    const stored = {
      squad: { a: { acquiredWeek: 1, purchasePrice: 30 } },
      playerHistory: { a: [] },
    };
    const { profile } = await migrateProfile(stored, noPlayers, "u1");
    expect(profile.budget).toBe(70);
  });
});

describe("buildDemoProfile", () => {
  it("gives the demo manager the seed players they own", () => {
    const players = [
      { id: "p1", value: 8, ownerUids: ["demo"] },
      { id: "p2", value: 9, ownerUids: ["rival"] },
    ];
    const profile = buildDemoProfile(players, "1-3-1");
    expect(Object.keys(profile.squad)).toEqual(["p1"]);
    expect(profile.budget).toBe(92);
    expect(profile.formation).toBe("1-3-1");
  });
});
