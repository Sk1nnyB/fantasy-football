import {
  addDoc,
  collection,
  deleteField,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
} from "firebase/firestore";
import { db } from "./firebase";
import { SQUAD_SIZE, STARTING_BUDGET } from "../constants/league";

export function subscribeToPlayers(onData, onError) {
  return onSnapshot(query(collection(db, "players")), onData, onError);
}

export function subscribeToManagers(onData, onError) {
  return onSnapshot(query(collection(db, "users")), onData, onError);
}

export function createPlayer(player) {
  return addDoc(collection(db, "players"), player);
}

export function deletePlayer(playerId) {
  return deleteDoc(doc(db, "players", playerId));
}

export function buyPlayer(playerId, managerId, acquiredWeek) {
  return runTransaction(db, async (transaction) => {
    const playerRef = doc(db, "players", playerId);
    const managerRef = doc(db, "users", managerId);
    const playerSnapshot = await transaction.get(playerRef);
    const managerSnapshot = await transaction.get(managerRef);
    if (!playerSnapshot.exists() || !managerSnapshot.exists()) {
      throw new Error("Player or manager record was not found.");
    }
    const player = playerSnapshot.data();
    const manager = managerSnapshot.data();
    const squad = manager.squad || {};
    const budget = Number(manager.budget ?? STARTING_BUDGET);
    if (squad[playerId]) throw new Error("You already have this player.");
    if (Object.keys(squad).length >= SQUAD_SIZE) {
      throw new Error(
        "Your squad is full. Sell a player before buying another.",
      );
    }
    const price = Number(player.value || 0);
    if (budget < price)
      throw new Error("Your budget is too low for this player.");

    const nextSquad = {
      ...squad,
      [playerId]: { acquiredWeek, purchasePrice: price },
    };
    const playerHistory = manager.playerHistory || {};
    const nextPlayerHistory = {
      ...playerHistory,
      [playerId]: [
        ...(playerHistory[playerId] || []),
        { acquiredWeek, purchasePrice: price, soldWeek: null },
      ],
    };
    const ownerUids = [
      ...new Set([
        ...(player.ownerUids || []),
        ...(player.ownerUid ? [player.ownerUid] : []),
        managerId,
      ]),
    ];
    transaction.update(managerRef, {
      budget: budget - price,
      squad: nextSquad,
      playerHistory: nextPlayerHistory,
    });
    transaction.update(playerRef, { ownerUids, ownerUid: deleteField() });
    return { price, budget: budget - price };
  });
}

/**
 * @param {string} realOutgoingId — the original outgoing player (may differ
 *   from the user-clicked player when changing mind)
 * @param {string} incomingId — the new incoming player
 * @param {string} managerId
 * @param {number} week — current game week (0 in preseason)
 * @param {string|null} [previousIncomingId] — when changing mind, the player
 *   the user clicked on (the one received from the earlier swap this week)
 */
export function swapPlayers(
  realOutgoingId,
  incomingId,
  managerId,
  week,
  previousIncomingId = null,
) {
  return runTransaction(db, async (transaction) => {
    const outgoingRef = doc(db, "players", realOutgoingId);
    const incomingRef = doc(db, "players", incomingId);
    const managerRef = doc(db, "users", managerId);
    const reads = [
      transaction.get(outgoingRef),
      transaction.get(incomingRef),
      transaction.get(managerRef),
    ];
    // If changing mind we also need the previous incoming player
    const prevIncomingRef =
      previousIncomingId && previousIncomingId !== incomingId
        ? doc(db, "players", previousIncomingId)
        : null;
    if (prevIncomingRef) reads.push(transaction.get(prevIncomingRef));

    const [outgoingSnapshot, incomingSnapshot, managerSnapshot, prevIncomingSnapshot] =
      await Promise.all(reads);

    if (
      !outgoingSnapshot.exists() ||
      !incomingSnapshot.exists() ||
      !managerSnapshot.exists()
    ) {
      throw new Error("A player or manager record was not found.");
    }

    const outgoing = outgoingSnapshot.data();
    const incoming = incomingSnapshot.data();
    const manager = managerSnapshot.data();
    const squad = manager.squad || {};
    const budget = Number(manager.budget ?? STARTING_BUDGET);
    const inSeason = Number(week) > 0;
    const existingTransfer = manager.weeklyTransfer;
    const changingMind =
      inSeason &&
      previousIncomingId != null &&
      existingTransfer?.week === Number(week);
    const undoing = incomingId === realOutgoingId;

    // Determine original state
    const originalBudget = changingMind
      ? Number(existingTransfer.originalBudget ?? budget)
      : budget;
    const originalSquad = changingMind
      ? existingTransfer.originalSquad || squad
      : squad;
    const originalPlayerHistory = changingMind
      ? existingTransfer.originalPlayerHistory || manager.playerHistory || {}
      : manager.playerHistory || {};

    // The acquisition comes from the original squad (pre-swap state)
    const acquisition = originalSquad[realOutgoingId];
    if (!acquisition)
      throw new Error("Choose a player from your squad to replace.");
    if (Object.keys(originalSquad).length !== SQUAD_SIZE) {
      throw new Error("Fill all seven squad places before making a swap.");
    }
    if (originalSquad[incomingId] && !undoing)
      throw new Error("You already have that player.");

    // Block a second distinct outgoing during season
    if (
      inSeason &&
      !changingMind &&
      existingTransfer?.week === Number(week)
    ) {
      throw new Error(
        "You've already used your transfer this week. To change who you swapped in, select that player and pick a new replacement.",
      );
    }

    const salePrice = Number(outgoing.value || 0);
    const purchasePrice = Number(incoming.value || 0);
    const nextBudget = undoing
      ? originalBudget
      : originalBudget + salePrice - purchasePrice;
    if (nextBudget < 0)
      throw new Error("Your budget is too low for this swap.");

    const acquiredWeek = week || 1;

    // Build next squad
    let nextSquad;
    if (undoing) {
      nextSquad = { ...originalSquad };
    } else {
      const { [realOutgoingId]: _removed, ...remainingSquad } = originalSquad;
      nextSquad = {
        ...remainingSquad,
        [incomingId]: { acquiredWeek, purchasePrice },
      };
    }

    // Build next player history from the original history
    const nextPlayerHistory = JSON.parse(JSON.stringify(originalPlayerHistory));
    if (!undoing) {
      const outgoingHistory = [
        ...(nextPlayerHistory[realOutgoingId] || [acquisition]),
      ];
      outgoingHistory[outgoingHistory.length - 1] = {
        ...outgoingHistory.at(-1),
        soldWeek: week,
      };
      nextPlayerHistory[realOutgoingId] = outgoingHistory;
      nextPlayerHistory[incomingId] = [
        ...(nextPlayerHistory[incomingId] || []),
        { acquiredWeek, purchasePrice, soldWeek: null },
      ];
    }

    // Update lineupOrder: replace the outgoing player with the incoming one
    // so the new signing inherits the old player's pitch position.
    const currentOrder = Array.isArray(manager.lineupOrder)
      ? manager.lineupOrder
      : [];
    let nextLineupOrder;
    if (undoing) {
      // Restore: put the original outgoing player back wherever the previous
      // incoming player sat (which is where the outgoing originally was).
      nextLineupOrder = changingMind && existingTransfer.originalLineupOrder
        ? existingTransfer.originalLineupOrder
        : currentOrder;
    } else {
      nextLineupOrder = currentOrder.map((id) =>
        id === realOutgoingId ? incomingId : id,
      );
    }

    // Build weeklyTransfer to persist
    const weeklyTransfer =
      inSeason && !undoing
        ? {
            week: Number(week),
            outgoingId: realOutgoingId,
            incomingId,
            originalBudget,
            originalSquad,
            originalPlayerHistory,
            originalLineupOrder: changingMind
              ? existingTransfer.originalLineupOrder || currentOrder
              : currentOrder,
          }
        : null;

    // Player ownership updates
    const outgoingOwners = undoing
      ? [
          ...new Set([
            ...(outgoing.ownerUids || []),
            ...(outgoing.ownerUid ? [outgoing.ownerUid] : []),
            managerId,
          ]),
        ]
      : [
          ...new Set([
            ...(outgoing.ownerUids || []),
            ...(outgoing.ownerUid ? [outgoing.ownerUid] : []),
          ]),
        ].filter((ownerId) => ownerId !== managerId);
    const incomingOwners = undoing
      ? (incoming.ownerUids || []).filter((ownerId) => ownerId !== managerId)
      : [
          ...new Set([
            ...(incoming.ownerUids || []),
            ...(incoming.ownerUid ? [incoming.ownerUid] : []),
            managerId,
          ]),
        ];

    transaction.update(managerRef, {
      budget: nextBudget,
      squad: nextSquad,
      playerHistory: nextPlayerHistory,
      weeklyTransfer: weeklyTransfer ?? deleteField(),
      lineupOrder: nextLineupOrder,
    });
    transaction.update(outgoingRef, {
      ownerUids: outgoingOwners,
      ownerUid: deleteField(),
    });
    if (realOutgoingId !== incomingId) {
      transaction.update(incomingRef, {
        ownerUids: incomingOwners,
        ownerUid: deleteField(),
      });
    }

    // Release ownership of previous incoming player (when changing mind)
    if (
      prevIncomingRef &&
      prevIncomingSnapshot?.exists() &&
      previousIncomingId !== realOutgoingId
    ) {
      const prevIncoming = prevIncomingSnapshot.data();
      const prevOwners = [
        ...new Set([
          ...(prevIncoming.ownerUids || []),
          ...(prevIncoming.ownerUid ? [prevIncoming.ownerUid] : []),
        ]),
      ].filter((ownerId) => ownerId !== managerId);
      transaction.update(prevIncomingRef, {
        ownerUids: prevOwners,
        ownerUid: deleteField(),
      });
    }

    return {
      salePrice,
      purchasePrice,
      budget: nextBudget,
      undone: undoing,
    };
  });
}

export function updatePlayerWeek(playerId, week, value, points, injured = false, jerseyColor = null) {
  return runTransaction(db, async (transaction) => {
    const playerRef = doc(db, "players", playerId);
    const playerSnapshot = await transaction.get(playerRef);
    if (!playerSnapshot.exists()) throw new Error("Player was not found.");
    const player = playerSnapshot.data();
    transaction.update(playerRef, {
      value,
      injured,
      valueHistory: { ...(player.valueHistory || {}), [week]: value },
      weeklyPoints: { ...(player.weeklyPoints || {}), [week]: points },
      jerseyColor,
    });
  });
}

export function sellPlayer(playerId, managerId, soldWeek) {
  return runTransaction(db, async (transaction) => {
    const playerRef = doc(db, "players", playerId);
    const managerRef = doc(db, "users", managerId);
    const [playerSnapshot, managerSnapshot] = await Promise.all([
      transaction.get(playerRef),
      transaction.get(managerRef),
    ]);

    if (!playerSnapshot.exists() || !managerSnapshot.exists()) {
      throw new Error("Player or manager record was not found.");
    }

    const player = playerSnapshot.data();
    const manager = managerSnapshot.data();
    const squad = manager.squad || {};
    if (!squad[playerId]) {
      throw new Error("This player is not in your squad.");
    }

    const salePrice = Number(player.value || 0);
    const budget = Number(manager.budget ?? STARTING_BUDGET);
    const nextSquad = { ...squad };
    delete nextSquad[playerId];

    const playerHistory = JSON.parse(JSON.stringify(manager.playerHistory || {}));
    const history = [...(playerHistory[playerId] || [])];
    if (history.length) {
      history[history.length - 1] = {
        ...history[history.length - 1],
        soldWeek,
      };
    }
    playerHistory[playerId] = history;

    // Remove the sold player from the lineup order
    const currentOrder = Array.isArray(manager.lineupOrder)
      ? manager.lineupOrder
      : [];
    const nextLineupOrder = currentOrder.filter((id) => id !== playerId);

    const ownerUids = [
      ...(player.ownerUids || []),
      ...(player.ownerUid ? [player.ownerUid] : []),
    ].filter((ownerId) => ownerId !== managerId);

    transaction.update(managerRef, {
      budget: budget + salePrice,
      squad: nextSquad,
      playerHistory,
      weeklyTransfer: deleteField(),
      lineupOrder: nextLineupOrder,
    });
    transaction.update(playerRef, {
      ownerUids: [...new Set(ownerUids)],
      ownerUid: deleteField(),
    });

    return { salePrice, budget: budget + salePrice };
  });
}
