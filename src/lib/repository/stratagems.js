import { doc, runTransaction } from "firebase/firestore";
import { db } from "../firebase";
import { planStratagem } from "../../domain/stratagems";

/**
 * Play a stratagem for the manager, reading their latest record so the price
 * and the one-a-week limit are checked against it.
 * @param {string} managerId
 * @param {Omit<Parameters<typeof planStratagem>[0], 'manager'>} args
 */
export function playStratagem(managerId, args) {
  return runTransaction(db, async (transaction) => {
    const ref = doc(db, "users", managerId);
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) throw new Error("Your manager record was not found.");
    const plan = planStratagem({ ...args, manager: snapshot.data() });
    transaction.update(ref, plan.changes);
    return plan.result;
  });
}
