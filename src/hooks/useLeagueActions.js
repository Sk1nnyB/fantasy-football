import { db } from "../lib/firebase";
import {
  buyPlayer as buyPlayerTransaction,
  createPlayer,
  deletePlayer,
  sellPlayer as sellPlayerTransaction,
  swapPlayers as swapPlayersTransaction,
  updatePlayerWeek,
} from "../lib/leagueRepository";
import { STARTING_BUDGET } from "../constants/league";
import { formatPlayerValue, formatValueDifference } from "../utils/league";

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
        `${player.name} added for ${formatPlayerValue(purchasePrice)}; ${formatPlayerValue(budget - purchasePrice)} remains.`,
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
        `${player.name} added for ${formatPlayerValue(result.price)}; ${formatPlayerValue(result.budget)} remains.`,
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

    const week = marketStatus.currentWeek || 0;
    const inSeason = marketStatus.phase === "season" && week > 0;
    const existingTransfer = inSeason ? profile?.weeklyTransfer : null;

    // Detect "changing mind": the user is swapping the player they received
    // from an earlier swap this week, effectively choosing a new replacement
    // for the original outgoing player.
    const changingMind =
      existingTransfer?.week === week &&
      outgoingPlayer.id === existingTransfer.incomingId;

    // Block a second distinct outgoing player during season
    if (inSeason && existingTransfer?.week === week && !changingMind) {
      notify(
        "You've already used your transfer this week. To change who you swapped in, select that player and pick a new replacement.",
      );
      return;
    }

    // When changing mind the real outgoing is the original one, not the
    // intermediate player the user clicked on.
    const realOutgoingId = changingMind
      ? existingTransfer.outgoingId
      : outgoingPlayer.id;
    const realOutgoingPlayer = changingMind
      ? players.find((p) => p.id === realOutgoingId) || outgoingPlayer
      : outgoingPlayer;
    const realAcquisition = changingMind
      ? (existingTransfer.originalSquad || {})[realOutgoingId] || acquisition
      : acquisition;

    if (!db || demoMode) {
      const salePrice = Number(realOutgoingPlayer.value || 0);
      const purchasePrice = Number(incomingPlayer.value || 0);
      const budget = Number(profile?.budget ?? STARTING_BUDGET);

      const originalBudget = changingMind
        ? Number(existingTransfer.originalBudget ?? budget)
        : budget;
      const originalSquad = changingMind
        ? existingTransfer.originalSquad || profile.squad || {}
        : profile.squad || {};
      const originalHistory = changingMind
        ? existingTransfer.originalPlayerHistory || profile.playerHistory || {}
        : profile.playerHistory || {};

      // Undoing the swap entirely (swapping back to the original player)
      const undoing = incomingPlayer.id === realOutgoingId;
      const nextBudget = undoing
        ? originalBudget
        : originalBudget + salePrice - purchasePrice;
      if (nextBudget < 0) {
        notify("Your budget is too low for this swap.");
        return;
      }

      const acquiredWeek = marketStatus.phase === "preseason" ? 1 : week;
      const { [realOutgoingId]: _removed, ...remainingSquad } = originalSquad;

      let nextSquad;
      if (undoing) {
        // Restore original squad exactly
        nextSquad = { ...originalSquad };
      } else {
        nextSquad = {
          ...remainingSquad,
          [incomingPlayer.id]: { acquiredWeek, purchasePrice },
        };
      }

      const history = JSON.parse(JSON.stringify(originalHistory));
      if (!undoing) {
        const acquisitions = [...(history[realOutgoingId] || [realAcquisition])];
        acquisitions[acquisitions.length - 1] = {
          ...acquisitions.at(-1),
          soldWeek: week,
        };
        history[realOutgoingId] = acquisitions;
        history[incomingPlayer.id] = [
          ...(history[incomingPlayer.id] || []),
          { acquiredWeek, purchasePrice, soldWeek: null },
        ];
      }

      // Collect all player-ownership changes in one pass
      const removeOwnership = new Set();
      const addOwnership = new Set();

      if (!undoing) {
        removeOwnership.add(realOutgoingId);
        addOwnership.add(incomingPlayer.id);
      }
      // When changing mind, also release the previous incoming player
      if (changingMind && outgoingPlayer.id !== incomingPlayer.id) {
        removeOwnership.add(outgoingPlayer.id);
      }
      // When undoing, restore ownership to original outgoing
      if (undoing && changingMind) {
        addOwnership.add(realOutgoingId);
        removeOwnership.add(outgoingPlayer.id);
      }

      setPlayers((current) =>
        current.map((item) => {
          if (removeOwnership.has(item.id)) {
            return {
              ...item,
              ownerUids: (item.ownerUids || []).filter(
                (ownerId) => ownerId !== user.uid,
              ),
              ownerUid:
                item.ownerUid === user.uid ? undefined : item.ownerUid,
            };
          }
          if (addOwnership.has(item.id)) {
            return {
              ...item,
              ownerUids: [
                ...new Set([...(item.ownerUids || []), user.uid]),
              ],
            };
          }
          return item;
        }),
      );

      const weeklyTransfer =
        inSeason && !undoing
          ? {
              week,
              outgoingId: realOutgoingId,
              incomingId: incomingPlayer.id,
              originalBudget,
              originalSquad,
              originalPlayerHistory: originalHistory,
            }
          : null;
      setProfile((current) => ({
        ...current,
        budget: nextBudget,
        squad: nextSquad,
        playerHistory: history,
        weeklyTransfer,
      }));

      if (undoing) {
        notify(
          `Transfer reversed — ${realOutgoingPlayer.name} is back. Budget: ${formatPlayerValue(nextBudget)}.`,
        );
      } else {
        notify(
          `${realOutgoingPlayer.name} swapped for ${incomingPlayer.name}. Budget: ${formatPlayerValue(nextBudget)} (${formatValueDifference(salePrice - purchasePrice)}).`,
        );
      }
      return;
    } else {
      try {
        const result = await swapPlayersTransaction(
          realOutgoingId,
          incomingPlayer.id,
          user.uid,
          week,
          changingMind ? outgoingPlayer.id : null,
        );
        if (result.undone) {
          notify(
            `Transfer reversed — ${realOutgoingPlayer.name} is back. Budget: ${formatPlayerValue(result.budget)}.`,
          );
        } else {
          notify(
            `${realOutgoingPlayer.name} swapped for ${incomingPlayer.name}. Budget: ${formatPlayerValue(result.budget)} (${formatValueDifference(result.salePrice - result.purchasePrice)}).`,
          );
        }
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

  const updatePlayerForWeek = async (player, week, value, points, injured = false, jerseyColor = null) => {
    try {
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
                  valueHistory:
                    { ...(item.valueHistory || {}), [week]: value },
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

  const sell = async (player) => {
    if (!checkTradeAllowed()) return;
    if (!profile?.squad?.[player.id]) {
      notify("This player is not in your squad.");
      return;
    }

    const salePrice = Number(player.value || 0);
    const soldWeek = marketStatus.phase === "preseason"
      ? 0
      : marketStatus.currentWeek || 0;

    if (!db || demoMode) {
      const budget = Number(profile?.budget ?? STARTING_BUDGET);
      const nextSquad = { ...(profile.squad || {}) };
      delete nextSquad[player.id];
      const nextHistory = JSON.parse(JSON.stringify(profile.playerHistory || {}));
      if (nextHistory[player.id]?.length) {
        nextHistory[player.id][nextHistory[player.id].length - 1] = {
          ...nextHistory[player.id][nextHistory[player.id].length - 1],
          soldWeek,
        };
      }

      setPlayers((current) =>
        current.map((item) =>
          item.id === player.id
            ? {
                ...item,
                ownerUids: (item.ownerUids || []).filter(
                  (ownerId) => ownerId !== user.uid,
                ),
                ownerUid: item.ownerUid === user.uid ? undefined : item.ownerUid,
              }
            : item,
        ),
      );
      setProfile((current) => ({
        ...current,
        budget: budget + salePrice,
        squad: nextSquad,
        playerHistory: nextHistory,
        weeklyTransfer: null,
      }));
      notify(
        `${player.name} sold for ${formatPlayerValue(salePrice)}; ${formatPlayerValue(budget + salePrice)} remains.`,
      );
      return;
    }

    try {
      const result = await sellPlayerTransaction(
        player.id,
        user.uid,
        soldWeek,
      );
      notify(
        `${player.name} sold for ${formatPlayerValue(result.salePrice)}; ${formatPlayerValue(result.budget)} remains.`,
      );
    } catch (error) {
      notify(error.message);
    }
  };

  return {
    buyPlayer: buy,
    sellPlayer: sell,
    swapPlayers: swap,
    addPlayer,
    removePlayer,
    updatePlayerForWeek,
  };
}
