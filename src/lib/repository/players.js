import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

const withId = (snapshot) => ({ id: snapshot.id, ...snapshot.data() });

export function subscribeToPlayers(onData, onError) {
  return onSnapshot(
    query(collection(db, "players")),
    (snapshot) => onData(snapshot.docs.map(withId)),
    onError,
  );
}

export async function loadAllPlayers() {
  const snapshot = await getDocs(collection(db, "players"));
  return snapshot.docs.map(withId);
}

export function createPlayer(player) {
  return addDoc(collection(db, "players"), player);
}

export function deletePlayer(playerId) {
  return deleteDoc(doc(db, "players", playerId));
}

/** Set or clear (null) a player's fun fact. */
export function updatePlayerFunFact(playerId, funFact) {
  return updateDoc(doc(db, "players", playerId), { funFact });
}

/** Record a player's value and points for one week. */
export function updatePlayerWeek(
  playerId,
  week,
  value,
  points,
  injured = false,
  jerseyColor = null,
) {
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
