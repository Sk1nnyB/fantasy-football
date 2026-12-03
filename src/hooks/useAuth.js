import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";
import { STARTING_BUDGET } from "../constants/league";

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
      if (!currentUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      const profileRef = doc(db, "users", currentUser.uid);
      setAuthReady(true);

      stopProfile = onSnapshot(
        profileRef,
        async (profileSnapshot) => {
          if (!profileSnapshot.exists()) {
            const defaultProfile = {
              name:
                currentUser.displayName ||
                currentUser.email?.split("@")[0] ||
                "Manager",
              role: "member",
              createdAt: new Date().toISOString(),
              budget: STARTING_BUDGET,
              squad: {},
              playerHistory: {},
              formation: "1-1-2-1",
            };
            try {
              await setDoc(profileRef, defaultProfile);
              setProfile(defaultProfile);
            } catch (error) {
              setAuthError(getErrorMessage(error));
            }
            setAuthReady(true);
            return;
          }

          const storedProfile = profileSnapshot.data();
          const defaults = {};
          let squad = storedProfile.squad;
          let playerHistory = storedProfile.playerHistory;
          if (squad == null || Object.keys(squad).length === 0) {
            const playerSnapshot = await getDocs(collection(db, "players"));
            const legacySquad = Object.fromEntries(
              playerSnapshot.docs
                .filter((playerDoc) => {
                  const player = playerDoc.data();
                  return (
                    player.ownerUid === currentUser.uid ||
                    player.ownerUids?.includes(currentUser.uid)
                  );
                })
                .map((playerDoc) => {
                  const player = playerDoc.data();
                  return [
                    playerDoc.id,
                    {
                      acquiredWeek: 1,
                      purchasePrice: Number(player.value || 0),
                    },
                  ];
                }),
            );
            if (Object.keys(legacySquad).length > 0) {
              squad = legacySquad;
              defaults.squad = legacySquad;
              const legacySpend = Object.values(legacySquad).reduce(
                (total, acquisition) =>
                  total + Number(acquisition.purchasePrice || 0),
                0,
              );
              defaults.budget = Math.max(
                0,
                Number(storedProfile.budget ?? STARTING_BUDGET) - legacySpend,
              );
            } else if (squad == null) {
              squad = {};
              defaults.squad = squad;
            }
          }
          if (playerHistory == null) {
            playerHistory = Object.fromEntries(
              Object.entries(squad).map(([playerId, acquisition]) => [
                playerId,
                [{ ...acquisition, soldWeek: null }],
              ]),
            );
            defaults.playerHistory = playerHistory;
          } else if (
            Object.keys(playerHistory).length === 0 &&
            Object.keys(squad).length > 0
          ) {
            playerHistory = Object.fromEntries(
              Object.entries(squad).map(([playerId, acquisition]) => [
                playerId,
                [{ ...acquisition, soldWeek: null }],
              ]),
            );
            defaults.playerHistory = playerHistory;
          }
          if (storedProfile.budget == null && defaults.budget == null) {
            const legacySpend = Object.values(squad).reduce(
              (total, acquisition) =>
                total + Number(acquisition.purchasePrice || 0),
              0,
            );
            defaults.budget = Math.max(0, STARTING_BUDGET - legacySpend);
          }
          if (Object.keys(defaults).length > 0) {
            try {
              await setDoc(profileRef, defaults, { merge: true });
            } catch (error) {
              setAuthError(getErrorMessage(error));
            }
          }
          setProfile({
            ...storedProfile,
            budget: storedProfile.budget ?? defaults.budget ?? STARTING_BUDGET,
            squad,
            playerHistory,
          });
          setAuthReady(true);
        },
        (error) => {
          setAuthError(getErrorMessage(error));
          setAuthReady(true);
        },
      );
    });

    return () => {
      stopProfile?.();
      stopAuth();
    };
  }, []);

  const signUp = async (name, email, password) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(db, "users", credential.user.uid), {
      name,
      role: "member",
      createdAt: new Date().toISOString(),
      budget: STARTING_BUDGET,
      squad: {},
      playerHistory: {},
      formation: "1-1-2-1",
    });
  };

  const signIn = (email, password) =>
    signInWithEmailAndPassword(auth, email, password);
  const logOut = () => signOut(auth);

  /** @param {{ name?: string, club?: string, formation?: string, lineupOrder?: string[] }} updates */
  const updateManagerProfile = async (updates) => {
    const changes = {};
    if (updates.name != null) changes.name = updates.name;
    if (updates.club != null) changes.club = updates.club;
    if (updates.formation != null) changes.formation = updates.formation;
    if (updates.lineupOrder != null) changes.lineupOrder = updates.lineupOrder;
    if (Object.keys(changes).length === 0) return;
    if (db && user) {
      await setDoc(doc(db, "users", user.uid), changes, { merge: true });
      if (changes.name) await updateProfile(user, { displayName: changes.name });
    }
    setProfile((current) => ({ ...current, ...changes }));
  };

  return { user, profile, setProfile, authReady, authError, signIn, signUp, logOut, updateManagerProfile };
}

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message.replace(/^Firebase:\s*/, "")
    : "Could not load your manager profile.";
}
