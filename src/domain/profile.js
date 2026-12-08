import { STARTING_BUDGET } from "../constants/league";
import { DEFAULT_FORMATION } from "../constants/formations";
import { getPlayerOwnerIds } from "./players";

/** A brand-new manager: full budget, empty squad. */
export function createDefaultProfile(name, now = new Date()) {
  return {
    name,
    role: "member",
    createdAt: now.toISOString(),
    budget: STARTING_BUDGET,
    squad: {},
    playerHistory: {},
    formation: DEFAULT_FORMATION,
  };
}

const totalSpend = (squad) =>
  Object.values(squad).reduce(
    (total, acquisition) => total + Number(acquisition.purchasePrice || 0),
    0,
  );

/** One open acquisition per squad player, for profiles that predate history. */
export function historyFromSquad(squad) {
  return Object.fromEntries(
    Object.entries(squad).map(([playerId, acquisition]) => [
      playerId,
      [{ ...acquisition, soldWeek: null }],
    ]),
  );
}

/** A squad bought in week 1 at today's prices. @param {{ id: string, value?: number }[]} players */
export function squadFromPlayers(players) {
  return Object.fromEntries(
    players.map((player) => [
      player.id,
      { acquiredWeek: 1, purchasePrice: Number(player.value || 0) },
    ]),
  );
}

/**
 * Bring an older stored profile up to the current shape. Early versions kept
 * ownership only on player records and had no budget or purchase history.
 *
 * @param {object} stored the profile as stored
 * @param {() => Promise<{ id: string, value?: number, ownerUid?: string, ownerUids?: string[] }[]>} loadPlayers
 *   fetches all players; only called when the stored squad is empty
 * @param {string} uid
 * @returns {Promise<{ profile: object, defaults: object }>} the usable profile, and
 *   the fields that should be written back (empty when nothing changed)
 */
export async function migrateProfile(stored, loadPlayers, uid) {
  const defaults = {};
  let squad = stored.squad;
  let playerHistory = stored.playerHistory;

  if (squad == null || Object.keys(squad).length === 0) {
    const players = await loadPlayers();
    const legacySquad = squadFromPlayers(
      players.filter((player) => getPlayerOwnerIds(player).includes(uid)),
    );
    if (Object.keys(legacySquad).length > 0) {
      squad = legacySquad;
      defaults.squad = legacySquad;
      defaults.budget = Math.max(
        0,
        Number(stored.budget ?? STARTING_BUDGET) - totalSpend(legacySquad),
      );
    } else if (squad == null) {
      squad = {};
      defaults.squad = squad;
    }
  }

  const historyMissing =
    playerHistory == null ||
    (Object.keys(playerHistory).length === 0 && Object.keys(squad).length > 0);
  if (historyMissing) {
    playerHistory = historyFromSquad(squad);
    defaults.playerHistory = playerHistory;
  }

  if (stored.budget == null && defaults.budget == null) {
    defaults.budget = Math.max(0, STARTING_BUDGET - totalSpend(squad));
  }

  return {
    profile: {
      ...stored,
      budget: stored.budget ?? defaults.budget ?? STARTING_BUDGET,
      squad,
      playerHistory,
    },
    defaults,
  };
}

export const DEMO_UID = "demo";
export const DEMO_USER = { uid: DEMO_UID, displayName: "Alex Morgan", email: "alex@SundayLeague" };

/** The demo manager's profile, built from the seed players they own. */
export function buildDemoProfile(players, formation = DEFAULT_FORMATION) {
  const squad = squadFromPlayers(
    players.filter((player) => (player.ownerUids || []).includes(DEMO_UID)),
  );
  return {
    name: DEMO_USER.displayName,
    role: "member",
    budget: Math.max(0, STARTING_BUDGET - totalSpend(squad)),
    squad,
    playerHistory: historyFromSquad(squad),
    formation,
  };
}
