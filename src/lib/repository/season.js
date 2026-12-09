import { deleteField, doc, FieldPath, writeBatch } from "firebase/firestore";
import { db } from "../firebase";

// Firestore allows 500 writes per batch; stay well under it.
const BATCH_SIZE = 400;

/** Commit `writes` (each `(batch) => void`) in as many batches as needed. */
async function commitInBatches(writes) {
  for (let start = 0; start < writes.length; start += BATCH_SIZE) {
    const batch = writeBatch(db);
    writes.slice(start, start + BATCH_SIZE).forEach((write) => write(batch));
    await batch.commit();
  }
}

/**
 * Save a finished season under `seasonHistory[season]` on every manager and
 * player (see buildSeasonArchive). Needs an admin account.
 */
export function saveSeasonArchive(season, archive) {
  return commitInBatches([
    ...archive.managers.map(
      ({ uid, record }) =>
        (batch) =>
          batch.update(doc(db, "users", uid), new FieldPath("seasonHistory", season), record),
    ),
    ...archive.players.map(
      ({ id, record }) =>
        (batch) =>
          batch.update(doc(db, "players", id), new FieldPath("seasonHistory", season), record),
    ),
  ]);
}

/** Clear squads, budgets and player scores for a new season (see planSeasonReset). */
export function resetForNewSeason(plan) {
  return commitInBatches([
    ...plan.managers.map(
      ({ uid, changes }) =>
        (batch) =>
          batch.update(doc(db, "users", uid), { ...changes, weeklyTransfer: deleteField() }),
    ),
    ...plan.players.map(
      ({ id, changes }) =>
        (batch) =>
          batch.update(doc(db, "players", id), { ...changes, ownerUid: deleteField() }),
    ),
  ]);
}
