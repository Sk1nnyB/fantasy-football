import { collection, doc, onSnapshot, query, setDoc } from "firebase/firestore";
import { db } from "../firebase";

export function subscribeToManagers(onData, onError) {
  return onSnapshot(
    query(collection(db, "users")),
    (snapshot) => onData(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))),
    onError,
  );
}

/** Calls onData(profile) with null when the manager has no profile yet. */
export function subscribeToProfile(uid, onData, onError) {
  return onSnapshot(
    doc(db, "users", uid),
    (snapshot) => onData(snapshot.exists() ? snapshot.data() : null),
    onError,
  );
}

export function saveProfile(uid, profile, { merge = false } = {}) {
  return setDoc(doc(db, "users", uid), profile, merge ? { merge: true } : undefined);
}
