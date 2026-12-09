/**
 * Firestore transactions for transfers. The rules themselves are in
 * domain/transfers.js; these read fresh records, plan, then write.
 */
import { deleteField, doc, runTransaction } from "firebase/firestore";
import { db } from "../firebase";
import { planBuy, planSell, planSwap } from "../../domain/transfers";

/** Read the manager and the given players inside a transaction. */
async function readRecords(transaction, managerId, playerIds) {
  const managerRef = doc(db, "users", managerId);
  const playerRefs = Object.fromEntries(playerIds.map((id) => [id, doc(db, "players", id)]));
  const [managerSnapshot, ...playerSnapshots] = await Promise.all([
    transaction.get(managerRef),
    ...playerIds.map((id) => transaction.get(playerRefs[id])),
  ]);
  const players = Object.fromEntries(
    playerIds.map((id, index) => [
      id,
      playerSnapshots[index].exists() ? playerSnapshots[index].data() : null,
    ]),
  );
  return {
    managerRef,
    playerRefs,
    manager: managerSnapshot.exists() ? managerSnapshot.data() : null,
    players,
  };
}

/** Write a plan's changes back inside the transaction. */
function applyPlan(transaction, { managerRef, playerRefs }, plan) {
  const { weeklyTransfer, ...managerChanges } = plan.managerChanges;
  transaction.update(managerRef, {
    ...managerChanges,
    ...(weeklyTransfer !== undefined && { weeklyTransfer: weeklyTransfer ?? deleteField() }),
  });
  for (const [playerId, ownerUids] of Object.entries(plan.ownerChanges)) {
    transaction.update(playerRefs[playerId], { ownerUids, ownerUid: deleteField() });
  }
  return plan.result;
}

export function buyPlayer(playerId, managerId, acquiredWeek) {
  return runTransaction(db, async (transaction) => {
    const records = await readRecords(transaction, managerId, [playerId]);
    const player = records.players[playerId];
    if (!player || !records.manager) throw new Error("Player or manager record was not found.");
    return applyPlan(
      transaction,
      records,
      planBuy({ manager: records.manager, managerId, player, playerId, acquiredWeek }),
    );
  });
}

export function sellPlayer(playerId, managerId, soldWeek, pickWeek = null) {
  return runTransaction(db, async (transaction) => {
    const records = await readRecords(transaction, managerId, [playerId]);
    const player = records.players[playerId];
    if (!player || !records.manager) throw new Error("Player or manager record was not found.");
    return applyPlan(
      transaction,
      records,
      planSell({ manager: records.manager, managerId, player, playerId, soldWeek, pickWeek }),
    );
  });
}

/**
 * @param {string} realOutgoingId the original outgoing player (differs from the
 *   clicked player when changing mind)
 * @param {string} incomingId
 * @param {string} managerId
 * @param {number} week current game week (0 in pre-season)
 * @param {string|null} [previousIncomingId] when changing mind, the player
 *   swapped in earlier this week
 * @param {{ unlimited?: boolean, pickWeek?: number | null }} [options] see planSwap
 */
export function swapPlayers(
  realOutgoingId,
  incomingId,
  managerId,
  week,
  previousIncomingId = null,
  { unlimited = false, pickWeek = null } = {},
) {
  return runTransaction(db, async (transaction) => {
    const ids = [...new Set([realOutgoingId, incomingId, previousIncomingId].filter(Boolean))];
    const records = await readRecords(transaction, managerId, ids);
    const outgoing = records.players[realOutgoingId];
    const incoming = records.players[incomingId];
    if (!outgoing || !incoming || !records.manager)
      throw new Error("A player or manager record was not found.");
    const plan = planSwap({
      manager: records.manager,
      managerId,
      week,
      outgoing,
      realOutgoingId,
      incoming,
      incomingId,
      previousIncoming: previousIncomingId ? records.players[previousIncomingId] : null,
      previousIncomingId,
      unlimited,
      pickWeek,
    });
    return applyPlan(transaction, records, plan);
  });
}
