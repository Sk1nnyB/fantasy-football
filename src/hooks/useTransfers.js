import { db } from "../lib/firebase";
import {
  buyPlayer as buyInFirestore,
  sellPlayer as sellInFirestore,
  swapPlayers as swapInFirestore,
} from "../lib/repository/transfers";
import { SQUAD_SIZE } from "../constants/league";
import { planBuy, planSell, planSwap, resolveSwapIntent } from "../domain/transfers";
import { formatPlayerValue, formatValueDifference } from "../domain/format";
import { getPickWeek, hasUnlimitedTransfers } from "../domain/stratagems";
import { hasFreeTransfers } from "../domain/season";

/**
 * Buy, sell and swap for the signed-in manager. Signed-in managers write to
 * Firestore; demo mode applies the same plans to local state.
 *
 * @param {{
 *   user: { uid: string } | null, profile: object | null, setProfile: Function,
 *   demoMode: boolean, owned: object[], players: object[], setPlayers: Function,
 *   notify: (message: string) => void, marketStatus: import('../types/league').MarketStatus,
 * }} options
 */
export default function useTransfers({
  user,
  profile,
  setProfile,
  demoMode,
  owned,
  players,
  setPlayers,
  notify,
  marketStatus,
}) {
  const local = !db || demoMode;
  const pickWeek = getPickWeek(marketStatus);
  // Unlimited until the first game, or with the Unlimited Transfers stratagem.
  const unlimited = hasFreeTransfers(marketStatus) || hasUnlimitedTransfers(profile, pickWeek);

  /** Apply a plan to local state (demo mode) and return its result. */
  const applyLocally = (plan) => {
    setPlayers((current) =>
      current.map((item) =>
        plan.ownerChanges[item.id]
          ? { ...item, ownerUids: plan.ownerChanges[item.id], ownerUid: undefined }
          : item,
      ),
    );
    setProfile((current) => ({ ...current, ...plan.managerChanges }));
    return plan.result;
  };

  /** Run a transfer, then tell the manager how it went. */
  const run = async (makePlan, saveRemotely, describe) => {
    try {
      const result = local ? applyLocally(makePlan()) : await saveRemotely();
      notify(describe(result));
    } catch (error) {
      notify(error.message);
    }
  };

  const tradeAllowed = () => {
    if (marketStatus.canTrade) return true;
    notify(
      marketStatus.locked
        ? "The transfer window is closed on Tuesdays."
        : "This 10-week season has finished.",
    );
    return false;
  };

  const buy = async (player) => {
    if (!tradeAllowed()) return;
    if (owned.some((ownedPlayer) => ownedPlayer.id === player.id)) {
      notify("You already have this player in your squad.");
      return;
    }
    if (Object.keys(profile?.squad || {}).length >= SQUAD_SIZE) {
      notify("Your squad is full. Choose a player to replace and make a swap.");
      return;
    }
    const acquiredWeek = marketStatus.phase === "preseason" ? 1 : marketStatus.currentWeek;
    await run(
      () =>
        planBuy({
          manager: profile,
          managerId: user.uid,
          player,
          playerId: player.id,
          acquiredWeek,
        }),
      () => buyInFirestore(player.id, user.uid, acquiredWeek),
      ({ price, budget }) =>
        `${player.name} added for ${formatPlayerValue(price)}; ${formatPlayerValue(budget)} remains.`,
    );
  };

  const sell = async (player) => {
    if (!tradeAllowed()) return;
    if (!profile?.squad?.[player.id]) {
      notify("This player is not in your squad.");
      return;
    }
    const soldWeek = marketStatus.phase === "preseason" ? 0 : marketStatus.currentWeek || 0;
    await run(
      () =>
        planSell({
          manager: profile,
          managerId: user.uid,
          player,
          playerId: player.id,
          soldWeek,
          pickWeek,
        }),
      () => sellInFirestore(player.id, user.uid, soldWeek, pickWeek),
      ({ salePrice, budget }) =>
        `${player.name} sold for ${formatPlayerValue(salePrice)}; ${formatPlayerValue(budget)} remains.`,
    );
  };

  /** @param {object} clickedOutgoing the squad player the manager picked to replace */
  const swap = async (clickedOutgoing, incoming) => {
    if (!tradeAllowed()) return;
    if (!profile?.squad?.[clickedOutgoing.id] || owned.length !== SQUAD_SIZE) {
      notify("A swap needs a full seven-player squad and one player to replace.");
      return;
    }
    const week = marketStatus.currentWeek || 0;
    const inSeason = marketStatus.phase === "season" && !hasFreeTransfers(marketStatus);
    let intent;
    try {
      intent = resolveSwapIntent({
        manager: profile,
        clickedOutgoingId: clickedOutgoing.id,
        week,
        inSeason,
        unlimited,
      });
    } catch (error) {
      notify(error.message);
      return;
    }
    const { realOutgoingId, previousIncomingId } = intent;
    const outgoing = players.find((p) => p.id === realOutgoingId) || clickedOutgoing;

    await run(
      () =>
        planSwap({
          manager: profile,
          managerId: user.uid,
          week,
          outgoing,
          realOutgoingId,
          incoming,
          incomingId: incoming.id,
          previousIncoming: previousIncomingId ? clickedOutgoing : null,
          previousIncomingId,
          unlimited,
          pickWeek,
        }),
      () =>
        swapInFirestore(realOutgoingId, incoming.id, user.uid, week, previousIncomingId, {
          unlimited,
          pickWeek,
        }),
      (result) =>
        result.undone
          ? `Transfer reversed — ${outgoing.name} is back. Budget: ${formatPlayerValue(result.budget)}.`
          : `${outgoing.name} swapped for ${incoming.name}. Budget: ${formatPlayerValue(result.budget)} (${formatValueDifference(result.salePrice - result.purchasePrice)}).`,
    );
  };

  return { buyPlayer: buy, sellPlayer: sell, swapPlayers: swap };
}
