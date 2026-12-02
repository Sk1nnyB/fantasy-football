import { db } from "../lib/firebase";
import {
  buyPlayer as buyPlayerTransaction,
  createPlayer,
  deletePlayer,
  swapPlayers as swapPlayersTransaction,
  updatePlayerWeek,
} from "../lib/leagueRepository";
import { STARTING_BUDGET } from "../constants/league";

/** @param {{ user: { uid: string } | null, profile: import('../types/league').ManagerProfile | null, setProfile: (update: (profile: import('../types/league').ManagerProfile) => import('../types/league').ManagerProfile) => void, demoMode: boolean, owned: import('../types/league').Player[], players: import('../types/league').Player[], managers: import('../types/league').Manager[], setPlayers: (update: (players: import('../types/league').Player[]) => import('../types/league').Player[]) => void, notify: (message: string) => void, marketStatus: import('../utils/league').MarketStatus }} options */
export default function useLeagueActions({
  user,
  profile,
  setProfile,
  demoMode,
  owned,
  players,
  managers,
  setPlayers,
  notify,
  marketStatus,
}) {
  const checkTradeAllowed = () => {
    if (!marketStatus.canTrade) {
      notify(
        marketStatus.locked
          ? "The transfer window is closed on Tuesdays."
          : "This 10-week season has finished.",
      );
      return false;
    }
    return true;
  };

  const buy = async (player) => {
    if (!checkTradeAllowed()) return;
    const squad = profile?.squad || {};
    if (owned.some((ownedPlayer) => ownedPlayer.id === player.id)) {
      notify("You already have this player in your squad.");
      return;
    }
    if (Object.keys(squad).length >= 7) {
      notify("Your squad is full. Choose a player to replace and make a swap.");
      return;
    }
    const acquiredWeek =
      marketStatus.phase === "preseason" ? 1 : marketStatus.currentWeek;

    if (!db || demoMode) {
      const purchasePrice = Number(player.value || 0);
      const budget = Number(profile?.budget ?? STARTING_BUDGET);
      if (budget < purchasePrice) {
        notify("Your budget is too low for this player.");
        return;
      }
      setPlayers((current) =>
        current.map((item) =>
          item.id === player.id
            ? {
                ...item,
                ownerUids: [...new Set([...(item.ownerUids || []), user.uid])],
              }
            : item,
        ),
      );
      setProfile((current) => ({
        ...current,
        budget: budget - purchasePrice,
        squad: {
          ...(current.squad || {}),
          [player.id]: { acquiredWeek, purchasePrice },
        },
        playerHistory: {
          ...(current.playerHistory || {}),
          [player.id]: [
            ...(current.playerHistory?.[player.id] || []),
            { acquiredWeek, purchasePrice, soldWeek: null },
          ],
        },
      }));
      notify(
        `${player.name} added for ${formatMoney(purchasePrice)}; ${formatMoney(budget - purchasePrice)} remains.`,
      );
      return;
    }

    try {
      const result = await buyPlayerTransaction(
        player.id,
        user.uid,
        acquiredWeek,
      );
      notify(
        `${player.name} added for ${formatMoney(result.price)}; ${formatMoney(result.budget)} remains.`,
      );
    } catch (error) {
      notify(error.message);
    }
  };

  const swap = async (outgoingPlayer, incomingPlayer) => {
    if (!checkTradeAllowed()) return;
    const acquisition = profile?.squad?.[outgoingPlayer.id];
    if (!acquisition || owned.length !== 7) {
      notify(
        "A swap needs a full seven-player squad and one player to replace.",
      );
      return;
    }

    if (!db || demoMode) {
      const salePrice = Number(outgoingPlayer.value || 0);
      const purchasePrice = Number(incomingPlayer.value || 0);
      const budget = Number(profile?.budget ?? STARTING_BUDGET);
      const nextBudget = budget + salePrice - purchasePrice;
      if (nextBudget < 0) {
        notify("Your budget is too low for this swap.");
        return;
      }
      const acquiredWeek =
        marketStatus.phase === "preseason" ? 1 : marketStatus.currentWeek;
      const { [outgoingPlayer.id]: removedPlayer, ...remainingSquad } =
        profile.squad;
      const nextSquad = {
        ...remainingSquad,
        [incomingPlayer.id]: { acquiredWeek, purchasePrice },
      };
      const history = { ...(profile.playerHistory || {}) };
      const acquisitions = [...(history[outgoingPlayer.id] || [acquisition])];
      acquisitions[acquisitions.length - 1] = {
        ...acquisitions.at(-1),
        soldWeek: marketStatus.currentWeek || 0,
      };
      history[outgoingPlayer.id] = acquisitions;
      history[incomingPlayer.id] = [
        ...(history[incomingPlayer.id] || []),
        { acquiredWeek, purchasePrice, soldWeek: null },
      ];
      setPlayers((current) =>
        current.map((item) => {
          if (item.id === outgoingPlayer.id) {
            return {
              ...item,
              ownerUids: (item.ownerUids || []).filter(
                (ownerId) => ownerId !== user.uid,
              ),
              ownerUid: item.ownerUid === user.uid ? undefined : item.ownerUid,
            };
          }
          if (item.id === incomingPlayer.id) {
            return {
              ...item,
              ownerUids: [...new Set([...(item.ownerUids || []), user.uid])],
            };
          }
          return item;
        }),
      );
      setProfile((current) => ({
        ...current,
        budget: nextBudget,
        squad: nextSquad,
        playerHistory: history,
      }));
      notify(
        `${outgoingPlayer.name} swapped for ${incomingPlayer.name}. Budget: ${formatMoney(nextBudget)} (${formatDifference(salePrice - purchasePrice)}).`,
      );
      return;
    } else {
      try {
        const result = await swapPlayersTransaction(
          outgoingPlayer.id,
          incomingPlayer.id,
          user.uid,
          marketStatus.currentWeek || 0,
        );
        notify(
          `${outgoingPlayer.name} swapped for ${incomingPlayer.name}. Budget: ${formatMoney(result.budget)} (${formatDifference(result.profitLoss)}).`,
        );
      } catch (error) {
        notify(error.message);
      }
    }
  };

  const addPlayer = async (player) => {
    try {
      if (db) await createPlayer(player);
      else
        setPlayers((current) => [
          ...current,
          { ...player, id: `p${Date.now()}` },
        ]);
      notify(`${player.name} added to the league`);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  const updatePlayerForWeek = async (player, week, value, points) => {
    try {
      if (db) await updatePlayerWeek(player.id, week, value, points);
      else
        setPlayers((current) =>
          current.map((item) =>
            item.id === player.id
              ? {
                  ...item,
                  value,
                  valueHistory: { ...(item.valueHistory || {}), [week]: value },
                  weeklyPoints: {
                    ...(item.weeklyPoints || {}),
                    [week]: points,
                  },
                }
              : item,
          ),
        );
      notify(`${player.name}: week ${week} value and points saved.`);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  const removePlayer = async (player) => {
    try {
      const rostered = managers.some((manager) => manager.squad?.[player.id]);
      if (player.ownerUid || (player.ownerUids || []).length > 0 || rostered) {
        notify(
          "This player is in a manager's squad. Swap them out before deleting.",
        );
        return;
      }
      if (db) await deletePlayer(player.id);
      else
        setPlayers((current) =>
          current.filter((item) => item.id !== player.id),
        );
      notify(`${player.name} removed`);
    } catch (error) {
      notify(error.message);
    }
  };

  return {
    buyPlayer: buy,
    swapPlayers: swap,
    addPlayer,
    removePlayer,
    updatePlayerForWeek,
  };
}

function formatMoney(amount) {
  return `£${Number(amount || 0).toFixed(1)}m`;
}

function formatDifference(amount) {
  const difference = Number(amount || 0);
  return `${difference >= 0 ? "+" : "−"}${formatMoney(Math.abs(difference))}`;
}
