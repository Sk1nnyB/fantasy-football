/**
 * Transfer rules: buying, selling and swapping players.
 *
 * Each `plan*` function takes the current manager and player records and
 * returns what should change, without touching any storage. The Firestore
 * transactions (lib/repository/transfers.js) and demo mode
 * (hooks/useTransfers.js) both apply these plans, so the rules live in one
 * place. A broken rule throws TransferError with a message for the manager.
 *
 * A plan is { managerChanges, ownerChanges, result }:
 *   managerChanges  fields to merge into the manager's profile. A
 *                   `weeklyTransfer` of null means "clear it".
 *   ownerChanges    { [playerId]: ownerUids } for each player whose owners change.
 *   result          numbers for the confirmation message.
 */
import { SQUAD_SIZE, STARTING_BUDGET } from "../constants/league";
import { withOwner, withoutOwner } from "./players";
import { planPicks } from "./lineup";

export class TransferError extends Error {
  constructor(message) {
    super(message);
    this.name = "TransferError";
  }
}

const budgetOf = (manager) => Number(manager.budget ?? STARTING_BUDGET);
const priceOf = (player) => Number(player.value || 0);
const lineupOf = (manager) => (Array.isArray(manager.lineupOrder) ? manager.lineupOrder : []);
const cloneHistory = (history) => JSON.parse(JSON.stringify(history || {}));

/**
 * The line-up after a transfer, also saved as the picks for `pickWeek`. A
 * captain who leaves the squad stops being captain.
 */
function picksAfter(manager, squad, lineupOrder, pickWeek) {
  const captainId = squad[manager.captainId] ? manager.captainId : null;
  return planPicks(manager, pickWeek, { lineupOrder, captainId });
}

/**
 * Which player a transfer brought in and which it let go (null for none).
 * Saved on the profile so firestore.rules can check the transfer without
 * searching the squad, which costs too much in the rules language.
 */
function lastTransferOf(squad, nextSquad) {
  const inId = Object.keys(nextSquad).find((id) => !squad[id]) ?? null;
  const outId = Object.keys(squad).find((id) => !nextSquad[id]) ?? null;
  return { inId, outId };
}

/** Close the latest acquisition of a player in a history (mutates `history`). */
function markSold(history, playerId, soldWeek, fallbackAcquisition) {
  const acquisitions = [
    ...(history[playerId] || (fallbackAcquisition ? [fallbackAcquisition] : [])),
  ];
  if (!acquisitions.length) return;
  acquisitions[acquisitions.length - 1] = { ...acquisitions.at(-1), soldWeek };
  history[playerId] = acquisitions;
}

/**
 * @param {{ manager: object, managerId: string, player: object, playerId: string, acquiredWeek: number }} args
 */
export function planBuy({ manager, managerId, player, playerId, acquiredWeek }) {
  const squad = manager.squad || {};
  const budget = budgetOf(manager);
  if (squad[playerId]) throw new TransferError("You already have this player.");
  if (Object.keys(squad).length >= SQUAD_SIZE) {
    throw new TransferError("Your squad is full. Sell a player before buying another.");
  }
  const price = priceOf(player);
  if (budget < price) throw new TransferError("Your budget is too low for this player.");

  const history = manager.playerHistory || {};
  return {
    managerChanges: {
      budget: budget - price,
      squad: { ...squad, [playerId]: { acquiredWeek, purchasePrice: price } },
      lastTransfer: { inId: playerId, outId: null },
      playerHistory: {
        ...history,
        [playerId]: [
          ...(history[playerId] || []),
          { acquiredWeek, purchasePrice: price, soldWeek: null },
        ],
      },
    },
    ownerChanges: { [playerId]: withOwner(player, managerId) },
    result: { price, budget: budget - price },
  };
}

/**
 * Selling frees a squad place, refunds the player's current value and cancels
 * any swap made this week (it can no longer be reversed).
 * @param {{ manager: object, managerId: string, player: object, playerId: string, soldWeek: number, pickWeek?: number | null }} args
 *   pickWeek is the next week to be scored (see getPickWeek); the new line-up is saved for it.
 */
export function planSell({ manager, managerId, player, playerId, soldWeek, pickWeek = null }) {
  const squad = manager.squad || {};
  if (!squad[playerId]) throw new TransferError("This player is not in your squad.");

  const salePrice = priceOf(player);
  const budget = budgetOf(manager) + salePrice;
  const { [playerId]: _sold, ...nextSquad } = squad;
  const playerHistory = cloneHistory(manager.playerHistory);
  markSold(playerHistory, playerId, soldWeek);

  return {
    managerChanges: {
      budget,
      squad: nextSquad,
      lastTransfer: { inId: null, outId: playerId },
      playerHistory,
      weeklyTransfer: null,
      ...picksAfter(
        manager,
        nextSquad,
        lineupOf(manager).filter((id) => id !== playerId),
        pickWeek,
      ),
    },
    ownerChanges: { [playerId]: withoutOwner(player, managerId) },
    result: { salePrice, budget },
  };
}

/**
 * Work out who a swap really involves. In season a manager gets one transfer
 * a week, but may change their mind: picking the player they just swapped in
 * and choosing someone else replaces the original outgoing player instead.
 * With Unlimited Transfers every swap is simply a swap.
 *
 * @param {{ manager: object, clickedOutgoingId: string, week: number, inSeason: boolean, unlimited?: boolean }} args
 * @returns {{ realOutgoingId: string, previousIncomingId: string | null, changingMind: boolean }}
 */
export function resolveSwapIntent({
  manager,
  clickedOutgoingId,
  week,
  inSeason,
  unlimited = false,
}) {
  if (unlimited) {
    return { realOutgoingId: clickedOutgoingId, previousIncomingId: null, changingMind: false };
  }
  const existing = inSeason ? manager.weeklyTransfer : null;
  const usedThisWeek = existing?.week === week;
  const changingMind = usedThisWeek && clickedOutgoingId === existing.incomingId;
  if (inSeason && usedThisWeek && !changingMind) {
    throw new TransferError(
      "You've already used your transfer this week. To change who you swapped in, select that player and pick a new replacement.",
    );
  }
  return {
    realOutgoingId: changingMind ? existing.outgoingId : clickedOutgoingId,
    previousIncomingId: changingMind ? clickedOutgoingId : null,
    changingMind,
  };
}

/**
 * @param {{
 *   manager: object, managerId: string, week: number,
 *   outgoing: object, realOutgoingId: string,
 *   incoming: object, incomingId: string,
 *   previousIncoming?: object | null, previousIncomingId?: string | null,
 * }} args
 *   week is the current game week (0 in pre-season). When changing mind,
 *   previousIncoming is the player swapped in earlier this week. With
 *   `unlimited` (the Unlimited Transfers stratagem) the one-swap limit is lifted
 *   and this week's transfer record is left as it is. `pickWeek` is the next
 *   week to be scored; the new line-up is saved for it.
 */
export function planSwap({
  manager,
  managerId,
  week,
  outgoing,
  realOutgoingId,
  incoming,
  incomingId,
  previousIncoming = null,
  previousIncomingId = null,
  unlimited = false,
  pickWeek = null,
}) {
  const squad = manager.squad || {};
  const budget = budgetOf(manager);
  const inSeason = Number(week) > 0;
  const existing = manager.weeklyTransfer;
  const changingMind =
    !unlimited && inSeason && previousIncomingId != null && existing?.week === Number(week);
  // Swapping back to the original player cancels this week's transfer.
  const undoing = incomingId === realOutgoingId;

  // A change of mind starts again from the state before this week's swap.
  const originalBudget = changingMind ? Number(existing.originalBudget ?? budget) : budget;
  const originalSquad = changingMind ? existing.originalSquad || squad : squad;
  const originalHistory = changingMind
    ? existing.originalPlayerHistory || manager.playerHistory || {}
    : manager.playerHistory || {};

  const acquisition = originalSquad[realOutgoingId];
  if (!acquisition) throw new TransferError("Choose a player from your squad to replace.");
  if (Object.keys(originalSquad).length !== SQUAD_SIZE) {
    throw new TransferError("Fill all seven squad places before making a swap.");
  }
  if (originalSquad[incomingId] && !undoing)
    throw new TransferError("You already have that player.");
  if (inSeason && !unlimited && !changingMind && existing?.week === Number(week)) {
    throw new TransferError(
      "You've already used your transfer this week. To change who you swapped in, select that player and pick a new replacement.",
    );
  }

  const salePrice = priceOf(outgoing);
  const purchasePrice = priceOf(incoming);
  const nextBudget = undoing ? originalBudget : originalBudget + salePrice - purchasePrice;
  if (nextBudget < 0) throw new TransferError("Your budget is too low for this swap.");

  const acquiredWeek = week || 1;
  const currentOrder = lineupOf(manager);
  const originalOrder = changingMind ? existing.originalLineupOrder || currentOrder : currentOrder;
  let nextSquad;
  let nextLineupOrder;
  const nextHistory = cloneHistory(originalHistory);

  if (undoing) {
    nextSquad = { ...originalSquad };
    // Put the original player back where they stood before this week's swap.
    nextLineupOrder = originalOrder;
  } else {
    const { [realOutgoingId]: _removed, ...remainingSquad } = originalSquad;
    nextSquad = { ...remainingSquad, [incomingId]: { acquiredWeek, purchasePrice } };
    markSold(nextHistory, realOutgoingId, week, acquisition);
    nextHistory[incomingId] = [
      ...(nextHistory[incomingId] || []),
      { acquiredWeek, purchasePrice, soldWeek: null },
    ];
    // The new signing takes the outgoing player's place in the line-up (as it
    // stood before any swap this week, so a change of mind keeps the spot).
    nextLineupOrder = originalOrder.map((id) => (id === realOutgoingId ? incomingId : id));
  }

  const weeklyTransfer = unlimited
    ? undefined
    : inSeason && !undoing
      ? {
          week: Number(week),
          outgoingId: realOutgoingId,
          incomingId,
          originalBudget,
          originalSquad,
          originalPlayerHistory: originalHistory,
          originalLineupOrder: originalOrder,
        }
      : null;

  const ownerChanges = {
    [realOutgoingId]: undoing ? withOwner(outgoing, managerId) : withoutOwner(outgoing, managerId),
  };
  if (!undoing) ownerChanges[incomingId] = withOwner(incoming, managerId);
  // The player swapped in earlier this week goes back to the market.
  if (
    previousIncoming &&
    previousIncomingId &&
    previousIncomingId !== realOutgoingId &&
    previousIncomingId !== incomingId
  ) {
    ownerChanges[previousIncomingId] = withoutOwner(previousIncoming, managerId);
  }

  return {
    managerChanges: {
      budget: nextBudget,
      squad: nextSquad,
      lastTransfer: lastTransferOf(squad, nextSquad),
      playerHistory: nextHistory,
      ...(weeklyTransfer !== undefined && { weeklyTransfer }),
      ...picksAfter(manager, nextSquad, nextLineupOrder, pickWeek),
    },
    ownerChanges,
    result: { salePrice, purchasePrice, budget: nextBudget, undone: undoing },
  };
}
