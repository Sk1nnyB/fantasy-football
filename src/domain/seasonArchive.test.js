import { describe, expect, it } from "vitest";
import {
  applySeasonArchive,
  applySeasonReset,
  buildSeasonArchive,
  getSeasonSnapshot,
  isSeasonArchived,
  planSeasonReset,
} from "./seasonArchive";
import { getHonours } from "./achievements";
import { getSeasonWeekCount } from "./weekly";
import { CURRENT_SEASON, STARTING_BUDGET } from "../constants/league";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const players = SEVEN.map((id) =>
  makePlayer(id, {
    value: 6,
    ownerUids: ["ana"],
    weeklyPoints: { 1: id === "a" ? 9 : 1, 2: 2 },
    valueHistory: { 1: 5, 2: 6 },
  }),
);
const ana = makeManager(SEVEN, { uid: "ana", name: "Ana", club: "Ana FC" });
const ben = makeManager(SEVEN.slice(1), { uid: "ben", name: "Ben", formation: "1-3-1" });
const league = { managers: [ana, ben], players };

describe("saving a season", () => {
  const archive = buildSeasonArchive({ ...league, weekCount: 2 });

  it("records each manager's points, place, weekly scores and squads", () => {
    expect(archive.managers[0]).toEqual({
      uid: "ana",
      record: {
        points: 23,
        rank: 1,
        name: "Ana",
        club: "Ana FC",
        // The starting five: 9 + 1 + 1 + 1 + 1, then 2 each.
        weeklyPoints: { 1: 13, 2: 10 },
        playerHistory: ana.playerHistory,
        weeklyPicks: {},
        stratagems: {},
      },
    });
    // Ben's squad is one short, so he scores nothing.
    expect(archive.managers[1].record).toMatchObject({ points: 0, rank: 2 });
  });

  it("records each player's scores and values", () => {
    expect(archive.players[0].record).toEqual({
      weeklyPoints: { 1: 9, 2: 2 },
      valueHistory: { 1: 5, 2: 6 },
    });
  });

  it("marks the season saved once applied", () => {
    expect(isSeasonArchived(league.managers, CURRENT_SEASON)).toBe(false);
    const saved = applySeasonArchive(league, archive, CURRENT_SEASON);
    expect(isSeasonArchived(saved.managers, CURRENT_SEASON)).toBe(true);
    expect(saved.players[0].seasonHistory[CURRENT_SEASON].weeklyPoints[1]).toBe(9);
  });
});

describe("resetting for the next season", () => {
  const saved = applySeasonArchive(
    league,
    buildSeasonArchive({ ...league, weekCount: 2 }),
    CURRENT_SEASON,
  );
  const reset = applySeasonReset(saved, planSeasonReset(saved));

  it("empties squads and restores budgets, keeping everything else", () => {
    expect(reset.managers[1]).toMatchObject({
      squad: {},
      playerHistory: {},
      budget: STARTING_BUDGET,
      name: "Ben",
      formation: "1-3-1",
    });
    expect(reset.managers[0].seasonHistory[CURRENT_SEASON].points).toBe(23);
  });

  it("clears player owners and scores, starting from today's value", () => {
    expect(reset.players[0]).toMatchObject({
      ownerUids: [],
      weeklyPoints: {},
      valueHistory: {},
      listedPrice: 6,
      name: "Player a",
    });
    expect(reset.players[0].seasonHistory[CURRENT_SEASON].weeklyPoints[1]).toBe(9);
  });

  it("still shows the saved season and its trophies afterwards", () => {
    const snapshot = getSeasonSnapshot(reset.managers, reset.players, CURRENT_SEASON);
    expect(snapshot.hasPlayerScores).toBe(true);
    expect(snapshot.hasSquads).toBe(true);
    expect(snapshot.players[0].weeklyPoints).toEqual({ 1: 9, 2: 2 });
    expect(getSeasonWeekCount(reset.managers, CURRENT_SEASON, 10)).toBe(2);
    const honours = getHonours(reset.managers[0], reset.managers, reset.players, {
      weekCount: 10,
      seasonComplete: true,
    });
    expect(honours.trophies).toEqual([{ season: CURRENT_SEASON, place: 1 }]);
    // Achievements come from the saved season, not the now-empty live one.
    const won = honours.achievements.find((item) => item.id === "manager-of-the-week");
    expect(won.count).toBe(2);
  });
});
