import { useEffect, useState } from "react";
import {
  subscribeToManagers,
  subscribeToPlayers,
} from "../lib/leagueRepository";
import { db } from "../lib/firebase";
import { seedManagers, seedPlayers } from "../seed";

export default function useLeagueData(user) {
  const [players, setPlayers] = useState(seedPlayers);
  const [managers, setManagers] = useState(seedManagers);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    setPlayers(seedPlayers);
    setManagers(seedManagers);
    setDataError("");
    if (!user || !db) {
      return undefined;
    }

    const stopPlayers = subscribeToPlayers(
      (snapshot) => {
        setPlayers(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
        );
        setDataError("");
      },
      () => setDataError("Could not load players. Ask Ben to check the Firestore rules."),
    );

    const stopManagers = subscribeToManagers(
      (snapshot) => {
        const entries = snapshot.docs.map((item) => ({
          uid: item.id,
          ...item.data(),
        }));
        if (entries.length) {
          setManagers(
            entries.map((manager, index) => ({
              ...manager,
              points: manager.points || 0,
              rank: index + 1,
            })),
          );
        }
        setDataError("");
      },
      () =>
        setDataError("Could not load players. Ask Ben to check the Firestore rules."),
    );

    return () => {
      stopPlayers();
      stopManagers();
    };
  }, [user]);

  return { players, setPlayers, managers, dataError };
}
