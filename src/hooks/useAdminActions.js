import { db } from "../lib/firebase";
import {
  createPlayer,
  deletePlayer,
  updatePlayerFunFact,
  updatePlayerWeek,
} from "../lib/repository/players";
import { isInAnySquad } from "../domain/players";
import { cleanFunFact } from "../domain/admin";

/** Admin edits to the shared player pool. Without Firebase they change local state. */
export default function useAdminActions({ managers, setPlayers, notify }) {
  /** Run an admin action, reporting success or the error. Returns whether it worked. */
  const attempt = async (action, successMessage) => {
    try {
      await action();
      notify(successMessage);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  const addPlayer = (player) =>
    attempt(async () => {
      if (db) await createPlayer(player);
      else setPlayers((current) => [...current, { ...player, id: `p${Date.now()}` }]);
    }, `${player.name} added to the league`);

  const updatePlayerForWeek = (player, week, value, points, injured = false, jerseyColor = null) =>
    attempt(async () => {
      if (db) await updatePlayerWeek(player.id, week, value, points, injured, jerseyColor);
      else
        setPlayers((current) =>
          current.map((item) =>
            item.id === player.id
              ? {
                  ...item,
                  value,
                  injured,
                  jerseyColor,
                  valueHistory: { ...(item.valueHistory || {}), [week]: value },
                  weeklyPoints: { ...(item.weeklyPoints || {}), [week]: points },
                }
              : item,
          ),
        );
    }, `${player.name}: week ${week} value and points saved.`);

  const updateFunFact = (player, text) => {
    const funFact = cleanFunFact(text);
    return attempt(
      async () => {
        if (db) await updatePlayerFunFact(player.id, funFact);
        else
          setPlayers((current) =>
            current.map((item) => (item.id === player.id ? { ...item, funFact } : item)),
          );
      },
      funFact ? `${player.name}: fun fact saved.` : `${player.name}: fun fact removed.`,
    );
  };

  const removePlayer = async (player) => {
    if (isInAnySquad(player, managers)) {
      notify("This player is in a manager's squad. Swap them out before deleting.");
      return;
    }
    await attempt(async () => {
      if (db) await deletePlayer(player.id);
      else setPlayers((current) => current.filter((item) => item.id !== player.id));
    }, `${player.name} removed`);
  };

  return { addPlayer, updatePlayerForWeek, updateFunFact, removePlayer };
}
