import { useEffect, useState } from "react";
import { subscribeToPlayers } from "../lib/repository/players";
import { subscribeToManagers } from "../lib/repository/managers";
import { db } from "../lib/firebase";
import { buildLocalLeague } from "../environments";

const local = buildLocalLeague();

const LOAD_ERROR = "Could not load players. Ask Ben to check the Firestore rules.";

/** Live players and managers for a signed-in user; local (demo or test) data otherwise. */
export default function useLeagueData(user) {
  const [players, setPlayers] = useState(local.players);
  const [managers, setManagers] = useState(local.managers);
  const [dataError, setDataError] = useState("");
  // False until the first players snapshot arrives; the seed data shown
  // before then is only a placeholder when Firebase is in use.
  const [playersLoaded, setPlayersLoaded] = useState(!db || !user);

  // Start again from the seed data whenever the signed-in user changes. This
  // runs during render (React's pattern for resetting state on a prop change)
  // so the old user's data is never shown alongside the new user.
  const [loadedFor, setLoadedFor] = useState(user);
  if (user !== loadedFor) {
    setLoadedFor(user);
    setPlayers(local.players);
    setManagers(local.managers);
    setDataError("");
    setPlayersLoaded(!db || !user);
  }

  useEffect(() => {
    if (!user || !db) return undefined;

    const stopPlayers = subscribeToPlayers(
      (nextPlayers) => {
        setPlayers(nextPlayers);
        setPlayersLoaded(true);
        setDataError("");
      },
      () => setDataError(LOAD_ERROR),
    );
    const stopManagers = subscribeToManagers(
      (entries) => {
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
      () => setDataError(LOAD_ERROR),
    );

    return () => {
      stopPlayers();
      stopManagers();
    };
  }, [user]);

  return { players, setPlayers, managers, setManagers, dataError, playersLoaded };
}
