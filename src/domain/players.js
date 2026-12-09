import { getHeldPlayerIds, getWeekPicks } from "./scoring";
/** @typedef {import('../types/league').Player} Player */
/** @typedef {import('../types/league').Manager} Manager */

/** Everyone who owns a player, merging the legacy single `ownerUid` field. */
export function getPlayerOwnerIds(player) {
  return [
    ...new Set([
      ...(Array.isArray(player.ownerUids) ? player.ownerUids : []),
      ...(player.ownerUid ? [player.ownerUid] : []),
    ]),
  ];
}

/** Owner list with `uid` added. */
export function withOwner(player, uid) {
  return [...new Set([...getPlayerOwnerIds(player), uid])];
}

/** Owner list with `uid` removed. */
export function withoutOwner(player, uid) {
  return getPlayerOwnerIds(player).filter((ownerId) => ownerId !== uid);
}

function ownedIdSet(players, uid, squad) {
  return new Set([
    ...Object.keys(squad || {}),
    ...players
      .filter((player) => getPlayerOwnerIds(player).includes(uid))
      .map((player) => player.id),
  ]);
}

/** Players in this manager's squad. @param {Player[]} players */
export function getOwnedPlayers(players, uid, squad = {}) {
  const owned = ownedIdSet(players, uid, squad);
  return players.filter((player) => owned.has(player.id));
}

/** Players this manager could still sign. @param {Player[]} players */
export function getMarketPlayers(players, uid, squad = {}) {
  const owned = ownedIdSet(players, uid, squad);
  return players.filter((player) => !owned.has(player.id));
}

/**
 * Share of league managers who currently have this player in their squad, as a
 * whole-number percentage. Returns null when there are no managers to measure.
 * @param {Player} player @param {Manager[]} managers
 */
export function getPlayerPickRate(player, managers = []) {
  if (!managers.length) return null;
  const ownerIds = new Set(getPlayerOwnerIds(player));
  const picks = managers.filter(
    (manager) => ownerIds.has(manager.uid) || Boolean(manager.squad?.[player.id]),
  ).length;
  return Math.round((picks / managers.length) * 100);
}

/**
 * Share of league managers who made this player captain for `week`, as a
 * whole-number percentage. Use the latest scored week: its picks are locked,
 * so this never gives away anyone's choice for the week still to come.
 * Returns null when there are no managers or no week to measure.
 * @param {Player} player @param {Manager[]} managers @param {number | null | undefined} week
 */
export function getPlayerCaptainRate(player, managers = [], week) {
  if (!managers.length || !week) return null;
  const captains = managers.filter(
    (manager) =>
      getWeekPicks(manager, week).captainId === player.id &&
      getHeldPlayerIds(manager, week).includes(player.id),
  ).length;
  return Math.round((captains / managers.length) * 100);
}

/** Whether any manager has this player, by ownership or squad. @param {Manager[]} managers */
export function isInAnySquad(player, managers = []) {
  return (
    getPlayerOwnerIds(player).length > 0 ||
    managers.some((manager) => Boolean(manager.squad?.[player.id]))
  );
}

/** Case-insensitive match on name or club. */
export function searchPlayers(players, search) {
  const term = search.trim().toLowerCase();
  if (!term) return players;
  return players.filter((player) => `${player.name} ${player.club}`.toLowerCase().includes(term));
}

export function getSquadValue(players) {
  return players.reduce((total, player) => total + Number(player.value || 0), 0);
}

function recordedWeeks(player) {
  return Object.entries(player?.weeklyPoints || {}).filter(([, points]) => points != null);
}

/** The latest three recorded weekly scores, averaged to 1 decimal place. */
export function getPlayerForm(player) {
  const records = recordedWeeks(player)
    .sort(([a], [b]) => Number(b) - Number(a))
    .slice(0, 3);
  if (records.length === 0) return null;
  const total = records.reduce((sum, [, points]) => sum + Number(points || 0), 0);
  return Math.round((total / records.length) * 10) / 10;
}

/** Latest week for which weekly points were recorded. */
export function getPlayerLastAppearance(player) {
  const weeks = recordedWeeks(player).map(([week]) => Number(week));
  return weeks.length ? Math.max(...weeks) : null;
}

const SORTERS = {
  name: (a, b) => (a.name || "").localeCompare(b.name || ""),
  value: (a, b) => Number(a.value || 0) - Number(b.value || 0),
  points: (a, b, { week }) =>
    Number(a.weeklyPoints?.[week] || 0) - Number(b.weeklyPoints?.[week] || 0),
  form: (a, b) => Number(getPlayerForm(a) || 0) - Number(getPlayerForm(b) || 0),
  pickRate: (a, b, { managers }) =>
    Number(getPlayerPickRate(a, managers) || 0) - Number(getPlayerPickRate(b, managers) || 0),
  captainRate: (a, b, { managers, captainWeek }) =>
    Number(getPlayerCaptainRate(a, managers, captainWeek) || 0) -
    Number(getPlayerCaptainRate(b, managers, captainWeek) || 0),
};

/**
 * Sort the market list. An empty key keeps the original order.
 * @param {Player[]} list @param {string} sortKey @param {boolean} ascending
 * @param {{ week?: number, managers?: Manager[], captainWeek?: number | null }} [context]
 */
export function sortPlayers(list, sortKey, ascending, context = {}) {
  const compare = SORTERS[sortKey];
  if (!compare) return list;
  const sorted = [...list].sort((a, b) => compare(a, b, context));
  return ascending ? sorted : sorted.reverse();
}
