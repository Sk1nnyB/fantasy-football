import { SEASON_LENGTH_WEEKS, STARTING_BUDGET } from "../constants/league";
import { STRATAGEM_PRICE, STRATAGEMS, UNLIMITED_TRANSFERS } from "../constants/stratagems";

/** @typedef {import('../types/league').Manager} Manager */
/** @typedef {import('../types/league').MarketStatus} MarketStatus */

export class StratagemError extends Error {
  constructor(message) {
    super(message);
    this.name = "StratagemError";
  }
}

/**
 * The week that picks made now are scored in. Points for week N are entered
 * on the Tuesday that starts it, so anything chosen during week N counts from
 * week N + 1; pre-season choices count for week 1. Null once nothing is left
 * to play for.
 * @param {Pick<MarketStatus, 'phase' | 'currentWeek'>} status
 */
export function getPickWeek(status) {
  if (status.phase === "preseason") return 1;
  if (status.phase !== "season" || !status.currentWeek) return null;
  return status.currentWeek < SEASON_LENGTH_WEEKS ? status.currentWeek + 1 : null;
}

/** What playing a stratagem costs: free the first time each season, then £5m. */
export function getStratagemPrice(manager, stratagemId) {
  return Number(manager.stratagemUses?.[stratagemId] || 0) > 0 ? STRATAGEM_PRICE : 0;
}

/** Whether Unlimited Transfers is on for the transfer window open now. */
export function hasUnlimitedTransfers(manager, pickWeek) {
  return pickWeek != null && manager?.stratagems?.[pickWeek] === UNLIMITED_TRANSFERS;
}

/**
 * Why a stratagem can't be played for `pickWeek`, or null if it can.
 * @param {Manager} manager
 * @param {string} stratagemId
 * @param {{ pickWeek: number | null, locked: boolean, inSeason: boolean }} when
 */
export function getStratagemBlocker(manager, stratagemId, { pickWeek, locked, inSeason }) {
  if (!STRATAGEMS.some((stratagem) => stratagem.id === stratagemId)) {
    return "That stratagem doesn't exist.";
  }
  if (pickWeek == null) return "There are no weeks left to play it in.";
  if (locked) return "Stratagems can't be played on Tuesdays.";
  if (manager.stratagems?.[pickWeek])
    return `You've already played a stratagem for week ${pickWeek}.`;
  if (stratagemId === UNLIMITED_TRANSFERS && !inSeason) {
    return "Transfers are already unlimited in pre-season.";
  }
  const budget = Number(manager.budget ?? STARTING_BUDGET);
  if (budget < getStratagemPrice(manager, stratagemId)) return "Your budget is too low for this.";
  return null;
}

/**
 * Play a stratagem for `pickWeek`: one per week, each free once a season,
 * then paid from the budget. Played stratagems can't be taken back.
 * @param {{ manager: Manager, stratagemId: string, pickWeek: number | null, locked: boolean, inSeason: boolean }} args
 */
export function planStratagem({ manager, stratagemId, pickWeek, locked, inSeason }) {
  const blocker = getStratagemBlocker(manager, stratagemId, { pickWeek, locked, inSeason });
  if (blocker) throw new StratagemError(blocker);
  const price = getStratagemPrice(manager, stratagemId);
  const uses = manager.stratagemUses || {};
  const budget = Number(manager.budget ?? STARTING_BUDGET) - price;
  return {
    changes: {
      stratagems: { ...(manager.stratagems || {}), [pickWeek]: stratagemId },
      stratagemUses: { ...uses, [stratagemId]: Number(uses[stratagemId] || 0) + 1 },
      budget,
    },
    result: { price, budget },
  };
}

/** Each stratagem with its price and the weeks it was played, for the stratagem panel. */
export function getStratagemSummary(manager, when) {
  const played = Object.entries(manager?.stratagems || {});
  return STRATAGEMS.map((stratagem) => ({
    ...stratagem,
    price: getStratagemPrice(manager || {}, stratagem.id),
    weeks: played
      .filter(([, id]) => id === stratagem.id)
      .map(([week]) => Number(week))
      .sort((a, b) => a - b),
    activeThisWeek: when.pickWeek != null && manager?.stratagems?.[when.pickWeek] === stratagem.id,
    blocker: getStratagemBlocker(manager || {}, stratagem.id, when),
  }));
}
