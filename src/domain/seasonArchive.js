import { STARTING_BUDGET } from "../constants/league";
import { getManagerWeekPoints } from "./scoring";
import { rankManagers, weeksUpTo } from "./standings";

/** @typedef {import('../types/league').Player} Player */
/** @typedef {import('../types/league').Manager} Manager */
/** @typedef {import('../types/league').SeasonRecord} SeasonRecord */

/** Whether a season's results have been saved for anyone. */
export function isSeasonArchived(managers, season) {
  return (managers || []).some((manager) => Boolean(manager.seasonHistory?.[season]));
}

/**
 * What "End season" saves: for each manager their points, place, weekly
 * scores and squad history; for each player their weekly scores and values.
 * Saving again overwrites the same season, so it is safe to repeat.
 * @param {{ managers: Manager[], players: Player[], weekCount: number }} league
 * @returns {{
 *   managers: { uid: string, record: SeasonRecord }[],
 *   players: { id: string, record: { weeklyPoints: Record<number, number>, valueHistory: Record<number, number> } }[],
 * }}
 */
export function buildSeasonArchive({ managers, players, weekCount }) {
  const weeks = weeksUpTo(weekCount);
  const table = rankManagers(managers, players, weeks);
  return {
    managers: table
      .filter((row) => row.manager.uid)
      .map(({ manager, points, rank }) => ({
        uid: manager.uid,
        record: {
          points,
          rank,
          name: manager.name || "Manager",
          club: manager.club || null,
          weeklyPoints: Object.fromEntries(
            weeks.map((week) => [week, getManagerWeekPoints(players, manager, week)]),
          ),
          playerHistory: manager.playerHistory || {},
          weeklyPicks: manager.weeklyPicks || {},
          stratagems: manager.stratagems || {},
        },
      })),
    players: (players || []).map((player) => ({
      id: player.id,
      record: {
        weeklyPoints: { ...(player.weeklyPoints || {}) },
        valueHistory: { ...(player.valueHistory || {}) },
      },
    })),
  };
}

/**
 * What "Reset for next season" changes. Managers start again with an empty
 * squad, a full budget, no captain and all their stratagems free again; players lose their owners and weekly scores, and
 * their current value becomes their starting price. Names, clubs, roles,
 * formations, saved seasons and player details are kept.
 * @param {{ managers: Manager[], players: Player[] }} league
 */
export function planSeasonReset({ managers, players }) {
  return {
    managers: (managers || [])
      .filter((manager) => manager.uid)
      .map((manager) => ({
        uid: manager.uid,
        changes: {
          squad: {},
          playerHistory: {},
          budget: STARTING_BUDGET,
          weeklyTransfer: null,
          lineupOrder: [],
          captainId: null,
          weeklyPicks: {},
          stratagems: {},
          stratagemUses: {},
        },
      })),
    players: (players || []).map((player) => ({
      id: player.id,
      changes: {
        ownerUids: [],
        weeklyPoints: {},
        valueHistory: {},
        listedPrice: Number(player.value || 0),
      },
    })),
  };
}

/** Apply a saved archive to local data (demo mode). */
export function applySeasonArchive(league, archive, season) {
  const managerRecords = new Map(archive.managers.map((entry) => [entry.uid, entry.record]));
  const playerRecords = new Map(archive.players.map((entry) => [entry.id, entry.record]));
  return {
    managers: league.managers.map((manager) =>
      managerRecords.has(manager.uid)
        ? {
            ...manager,
            seasonHistory: {
              ...(manager.seasonHistory || {}),
              [season]: managerRecords.get(manager.uid),
            },
          }
        : manager,
    ),
    players: league.players.map((player) =>
      playerRecords.has(player.id)
        ? {
            ...player,
            seasonHistory: {
              ...(player.seasonHistory || {}),
              [season]: playerRecords.get(player.id),
            },
          }
        : player,
    ),
  };
}

/** Apply a reset plan to local data (demo mode). */
export function applySeasonReset(league, plan) {
  const managerChanges = new Map(plan.managers.map((entry) => [entry.uid, entry.changes]));
  const playerChanges = new Map(plan.players.map((entry) => [entry.id, entry.changes]));
  return {
    managers: league.managers.map((manager) => {
      const changes = managerChanges.get(manager.uid);
      if (!changes) return manager;
      const { weeklyTransfer: _cleared, ...rest } = { ...manager, ...changes };
      return rest;
    }),
    players: league.players.map((player) => {
      const changes = playerChanges.get(player.id);
      if (!changes) return player;
      const { ownerUid: _legacy, ...rest } = { ...player, ...changes };
      return rest;
    }),
  };
}

/**
 * A saved season rebuilt as managers and players, so the Weekly page and
 * trophies can score it like the live season. Only managers who took part
 * are included. Seasons saved without player scores give players no points;
 * use `hasPlayerScores` to tell.
 * @param {Manager[]} managers
 * @param {Player[]} players
 * @param {string} season
 */
export function getSeasonSnapshot(managers, players, season) {
  const seasonManagers = (managers || [])
    .filter((manager) => manager.seasonHistory?.[season])
    .map((manager) => {
      const record = manager.seasonHistory[season];
      return {
        ...manager,
        name: record.name || manager.name,
        club: record.club || manager.club,
        squad: {},
        playerHistory: record.playerHistory || {},
        weeklyPicks: record.weeklyPicks || {},
        stratagems: record.stratagems || {},
        points: record.points,
      };
    });
  const seasonPlayers = (players || []).map((player) => ({
    ...player,
    weeklyPoints: player.seasonHistory?.[season]?.weeklyPoints || {},
    valueHistory: player.seasonHistory?.[season]?.valueHistory || {},
  }));
  return {
    managers: seasonManagers,
    players: seasonPlayers,
    hasPlayerScores: (players || []).some((player) => player.seasonHistory?.[season]),
    hasSquads: seasonManagers.some(
      (manager) => Object.keys(manager.playerHistory || {}).length > 0,
    ),
  };
}
