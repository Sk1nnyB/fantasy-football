import { seedPlayers } from "../seed";
import { STARTING_BUDGET } from "../constants/league";
import { DEFAULT_FORMATION } from "../constants/formations";
import { BENCH_BOOST, TRIPLE_CAPTAIN } from "../constants/stratagems";

/**
 * The test group: a made-up league stuck after week 4's game forever (week 5
 * in progress), with points for weeks 1–4, transfers, captains, stratagems, a past season and a test
 * manager who has already earned some honours. Nothing here touches Firebase.
 * testLeague.test.js checks the story below stays true when the rules change.
 *
 * The story for Tess Tester (you):
 * - won "Season 0", so the cabinet has a gold trophy;
 * - 4th after week 2, then two weekly wins in a row take her to the top;
 * - played Bench Boost in week 2, so her next one costs £5m;
 * - changed formation every week, so "Your team" shows each one;
 * - swapped Jude Ellis for Eli Bennett in week 2, who has since risen in value.
 */

/** @type {import('../domain/groups').Group} */
export const TEST_GROUP = {
  id: "test",
  name: "Test Group",
  seasonStartDate: "2026-12-15T00:00:00",
  // Week 5 in progress: weeks 1–4 have been played.
  frozenWeek: 5,
};

/** @type {import('../domain/groups').League} */
export const TEST_LEAGUE = {
  id: "test-league",
  groupId: TEST_GROUP.id,
  name: "Test League",
  managerUids: null,
};

export const TEST_UID = "test-user";
export const TEST_USER = {
  uid: TEST_UID,
  displayName: "Tess Tester",
  email: "tess@test.invalid",
};
export const PAST_SEASON = "Season 0";

/** Points for weeks 1–4. A 0 is a no-show, so a sub comes on for them. */
const POINTS = {
  p1: [3, 2, 6, 5],
  p2: [2, 1, 4, 6],
  p3: [1, 3, 2, 0],
  p4: [4, 2, 3, 3],
  p5: [5, 1, 9, 8],
  p6: [2, 4, 1, 2],
  p7: [6, 5, 3, 4],
  p8: [1, 0, 5, 7],
  p9: [8, 6, 2, 9],
  p10: [3, 7, 4, 1],
  p11: [2, 2, 2, 2],
  p12: [0, 3, 1, 4],
  p13: [4, 5, 3, 2],
  p14: [7, 8, 2, 1],
  p15: [9, 4, 3, 2],
  p16: [1, 6, 2, 3],
};

/** Value changes (£m) week to week, weeks 2–4; week 4's value is the seed value. */
const VALUE_STEPS = { p4: [0.4, 0.5, 1.2], p5: [0.2, 0.4, 0.3], p14: [0.3, 0.2, -0.4] };

const round1 = (value) => Math.round(value * 10) / 10;

function buildPlayers() {
  return seedPlayers.map((seed) => {
    const steps = VALUE_STEPS[seed.id] ?? [0.1, -0.1, 0.1];
    const valueHistory = { 4: seed.value };
    for (let week = 3; week >= 1; week -= 1) {
      valueHistory[week] = round1(valueHistory[week + 1] - steps[week - 1]);
    }
    const points = POINTS[seed.id] ?? [0, 0, 0, 0];
    return {
      ...seed,
      ownerUids: [],
      listed: true,
      listedPrice: seed.value,
      valueHistory,
      weeklyPoints: Object.fromEntries(points.map((score, index) => [index + 1, score])),
      injured: seed.id === "p3",
    };
  });
}

/**
 * Each manager's squad story: who they bought when, who they sold, and the
 * line-up and captain they picked each week.
 */
const MANAGERS = [
  {
    uid: TEST_UID,
    name: TEST_USER.displayName,
    club: "Test Town FC",
    role: "admin",
    bought: { 1: ["p1", "p2", "p5", "p8", "p9", "p6", "p11"], 3: ["p4"] },
    sold: { p6: 3 },
    picks: {
      1: [["p1", "p2", "p5", "p8", "p9", "p6", "p11"], "p9", "1-1-2-1"],
      2: [["p1", "p2", "p5", "p8", "p9", "p6", "p11"], "p9", "1-1-1-2"],
      3: [["p1", "p2", "p5", "p8", "p9", "p4", "p11"], "p5", "1-3-1"],
      4: [["p1", "p2", "p5", "p8", "p9", "p4", "p11"], "p5", "1-2-1-1"],
    },
    stratagems: { 2: BENCH_BOOST },
    pastRank: 1,
  },
  {
    uid: "test-jamie",
    name: "Jamie",
    club: "Riverside Rovers",
    bought: { 1: ["p13", "p14", "p15", "p10", "p7", "p16", "p3"] },
    picks: { 1: [["p13", "p14", "p15", "p10", "p7", "p16", "p3"], "p15", "1-2-2"] },
    pastRank: 2,
  },
  {
    uid: "test-priya",
    name: "Priya",
    club: "Old Town Athletic",
    bought: { 1: ["p13", "p12", "p16", "p14", "p7", "p10", "p11"] },
    picks: {
      1: [["p13", "p12", "p16", "p14", "p7", "p10", "p11"], "p14"],
      2: [["p13", "p12", "p16", "p14", "p10", "p7", "p11"], "p10"],
    },
    pastRank: 3,
  },
  {
    uid: "test-sam",
    name: "Sam",
    club: "Canal Street",
    bought: { 1: ["p1", "p3", "p4", "p7", "p15", "p12", "p6"] },
    picks: { 1: [["p1", "p3", "p4", "p7", "p15", "p12", "p6"], "p7"] },
    stratagems: { 4: TRIPLE_CAPTAIN },
    pastRank: 4,
  },
  {
    uid: "test-morgan",
    name: "Morgan",
    club: "Hilltop Harriers",
    bought: { 1: ["p13", "p2", "p3", "p14", "p9", "p10", "p8"] },
    picks: { 1: [["p13", "p2", "p3", "p14", "p9", "p10", "p8"], "p14"] },
    pastRank: 5,
  },
  {
    // Started a player short, so scored nothing in week 1.
    uid: "test-lee",
    name: "Lee",
    club: "Park Rangers",
    bought: { 1: ["p1", "p12", "p16", "p6", "p11", "p10"], 2: ["p15"] },
    picks: { 2: [["p1", "p12", "p16", "p15", "p10", "p6", "p11"], "p15"] },
  },
];

/** A past season's saved record, with a weekly score for each of 10 weeks. */
function pastSeasonRecord(manager, rank) {
  const total = 160 - rank * 12;
  const weeklyPoints = {};
  for (let week = 1; week <= 10; week += 1) {
    weeklyPoints[week] = Math.floor(total / 10) + (week <= total % 10 ? 1 : 0);
  }
  return { points: total, rank, name: manager.name, club: manager.club, weeklyPoints };
}

function buildManager(story, players) {
  const priceIn = (id, week) => players.find((player) => player.id === id).valueHistory[week];
  const playerHistory = {};
  let budget = STARTING_BUDGET;
  for (const [week, ids] of Object.entries(story.bought)) {
    for (const id of ids) {
      const purchasePrice = priceIn(id, Number(week));
      const soldWeek = story.sold?.[id] ?? null;
      playerHistory[id] = [{ acquiredWeek: Number(week), purchasePrice, soldWeek }];
      budget -= purchasePrice;
      if (soldWeek) budget += priceIn(id, soldWeek);
    }
  }
  const squad = Object.fromEntries(
    Object.entries(playerHistory)
      .filter(([, spells]) => spells[0].soldWeek == null)
      .map(([id, [{ acquiredWeek, purchasePrice }]]) => [id, { acquiredWeek, purchasePrice }]),
  );
  const weeklyPicks = Object.fromEntries(
    Object.entries(story.picks).map(([week, [lineupOrder, captainId, formation]]) => [
      week,
      { lineupOrder, captainId, formation: formation ?? DEFAULT_FORMATION },
    ]),
  );
  const [lineupOrder, captainId, formation = DEFAULT_FORMATION] = Object.values(story.picks).at(-1);
  const stratagems = story.stratagems ?? {};
  const stratagemUses = {};
  for (const id of Object.values(stratagems)) stratagemUses[id] = (stratagemUses[id] ?? 0) + 1;
  // Stratagems after the first of their kind cost £5m; none here do.
  return {
    uid: story.uid,
    name: story.name,
    club: story.club,
    role: story.role ?? "member",
    budget: round1(budget),
    squad,
    playerHistory,
    lineupOrder,
    captainId,
    weeklyPicks,
    stratagems,
    stratagemUses,
    formation,
    seasonHistory: story.pastRank ? { [PAST_SEASON]: pastSeasonRecord(story, story.pastRank) } : {},
  };
}

/** Fresh test data: the players and managers of the test league at week 4. */
export function buildTestLeague() {
  const players = buildPlayers();
  const managers = MANAGERS.map((story) => buildManager(story, players));
  for (const manager of managers) {
    for (const id of Object.keys(manager.squad)) {
      players.find((player) => player.id === id).ownerUids.push(manager.uid);
    }
  }
  for (const player of players) player.listed = player.ownerUids.length === 0;
  return { players, managers };
}

/** The test manager's own profile, as the app keeps it for a signed-in user. */
export function buildTestProfile(managers) {
  const {
    uid: _uid,
    seasonHistory: _history,
    ...profile
  } = managers.find((manager) => manager.uid === TEST_UID);
  return profile;
}
