import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";
import { saveProfile, subscribeToProfile } from "../lib/repository/managers";
import { loadAllPlayers } from "../lib/repository/players";
import { createDefaultProfile, migrateProfile } from "../domain/profile";

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message.replace(/^Firebase:\s*/, "")
    : "Could not load your manager profile.";
}

const nameFor = (user) => user.displayName || user.email?.split("@")[0] || "Manager";

/** The signed-in Firebase user and their live manager profile. */
export default function useAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;

    let stopProfile;
    const stopAuth = onAuthStateChanged(auth, (currentUser) => {
      stopProfile?.();
      stopProfile = undefined;
      setUser(currentUser);
      setAuthError("");
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        return;
      }

      stopProfile = subscribeToProfile(
        currentUser.uid,
        async (stored) => {
          try {
            if (!stored) {
              const fresh = createDefaultProfile(nameFor(currentUser));
              await saveProfile(currentUser.uid, fresh);
              setProfile(fresh);
              return;
            }
            const { profile: migrated, defaults } = await migrateProfile(
              stored,
              loadAllPlayers,
              currentUser.uid,
            );
            if (Object.keys(defaults).length > 0) {
              await saveProfile(currentUser.uid, defaults, { merge: true }).catch((error) =>
                setAuthError(getErrorMessage(error)),
              );
            }
            setProfile(migrated);
          } catch (error) {
            setAuthError(getErrorMessage(error));
          }
        },
        (error) => setAuthError(getErrorMessage(error)),
      );
    });

    return () => {
      stopProfile?.();
      stopAuth();
    };
  }, []);

  const signUp = async (name, email, password) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    await saveProfile(credential.user.uid, createDefaultProfile(name));
  };

  const signIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
  const logOut = () => signOut(auth);

  /** @param {{ name?: string, club?: string, formation?: string, lineupOrder?: string[] }} updates */
  const updateManagerProfile = async (updates) => {
    const changes = Object.fromEntries(
      ["name", "club", "formation", "lineupOrder", "weeklyPicks"]
        .filter((key) => updates[key] != null)
        .map((key) => [key, updates[key]]),
    );
    // A captain of null means "no captain", so it is saved too.
    if (updates.captainId !== undefined) changes.captainId = updates.captainId;
    if (Object.keys(changes).length === 0) return;
    if (db && user) {
      await saveProfile(user.uid, changes, { merge: true });
      if (changes.name) await updateProfile(user, { displayName: changes.name });
    }
    setProfile((current) => ({ ...current, ...changes }));
  };

  return {
    user,
    profile,
    setProfile,
    authReady,
    authError,
    signIn,
    signUp,
    logOut,
    updateManagerProfile,
  };
}
