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

export function swapPlayers(outgoingId, incomingId, managerId, week) {
  return runTransaction(db, async (transaction) => {
    const outgoingRef = doc(db, "players", outgoingId);
    const incomingRef = doc(db, "players", incomingId);
    const managerRef = doc(db, "users", managerId);
    const outgoingSnapshot = await transaction.get(outgoingRef);
    const incomingSnapshot = await transaction.get(incomingRef);
    const managerSnapshot = await transaction.get(managerRef);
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
    const acquisition = squad[outgoingId];
    if (!acquisition)
      throw new Error("Choose a player from your squad to replace.");
    if (Object.keys(squad).length !== SQUAD_SIZE) {
      throw new Error("Fill all seven squad places before making a swap.");
    }
    if (squad[incomingId]) throw new Error("You already have that player.");

    const salePrice = Number(outgoing.value || 0);
    const purchasePrice = Number(incoming.value || 0);
    const budget = Number(manager.budget ?? STARTING_BUDGET);
    const nextBudget = budget + salePrice - purchasePrice;
    if (nextBudget < 0)
      throw new Error("Your budget is too low for this swap.");
    const acquiredWeek = week || 1;
    const { [outgoingId]: removedPlayer, ...remainingSquad } = squad;
    const nextSquad = {
      ...remainingSquad,
      [incomingId]: { acquiredWeek, purchasePrice },
    };
    const playerHistory = manager.playerHistory || {};
    const outgoingHistory = [...(playerHistory[outgoingId] || [acquisition])];
    outgoingHistory[outgoingHistory.length - 1] = {
      ...outgoingHistory.at(-1),
      soldWeek: week,
    };
    const nextPlayerHistory = {
      ...playerHistory,
      [outgoingId]: outgoingHistory,
      [incomingId]: [
        ...(playerHistory[incomingId] || []),
        { acquiredWeek, purchasePrice, soldWeek: null },
      ],
    };
    const outgoingOwners = [
      ...new Set([
        ...(outgoing.ownerUids || []),
        ...(outgoing.ownerUid ? [outgoing.ownerUid] : []),
      ]),
    ].filter((ownerId) => ownerId !== managerId);
    const incomingOwners = [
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
    });
    transaction.update(outgoingRef, {
      ownerUids: outgoingOwners,
      ownerUid: deleteField(),
    });
    transaction.update(incomingRef, {
      ownerUids: incomingOwners,
      ownerUid: deleteField(),
    });
    return {
      salePrice,
      purchasePrice,
      profitLoss: salePrice - Number(acquisition.purchasePrice || 0),
      budget: nextBudget,
    };
  });
}

export function updatePlayerWeek(playerId, week, value, points) {
  return runTransaction(db, async (transaction) => {
    const playerRef = doc(db, "players", playerId);
    const playerSnapshot = await transaction.get(playerRef);
    if (!playerSnapshot.exists()) throw new Error("Player was not found.");
    const player = playerSnapshot.data();
    transaction.update(playerRef, {
      value,
      valueHistory: { ...(player.valueHistory || {}), [week]: value },
      weeklyPoints: { ...(player.weeklyPoints || {}), [week]: points },
    });
  });
}
