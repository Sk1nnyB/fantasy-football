/**
 * What the player pop-up shows: past games and fun facts, all worked out
 * from the points and values the admins already enter each week.
 */
import { formatAgeAndFoot, formatPlayerValue, formatValueDifference } from "./format";
import { getPlayerCaptainRate, getPlayerForm, getPlayerPickRate } from "./players";

/** @typedef {import('../types/league').Player} Player */
/** @typedef {import('../types/league').Manager} Manager */
/** @typedef {import('../types/league').Acquisition} Acquisition */

/**
 * One row per week with points recorded, newest first. `valueChange` is the
 * change since the previous recorded value (null for the first).
 * @param {Player} player
 * @returns {{ week: number, points: number, value: number | null, valueChange: number | null }[]}
 */
export function getPlayerGameLog(player) {
  const values = player?.valueHistory || {};
  const games = Object.entries(player?.weeklyPoints || {})
    .filter(([, points]) => points != null)
    .map(([week, points]) => ({ week: Number(week), points: Number(points) }))
    .sort((a, b) => a.week - b.week);

  let previousValue = null;
  const log = games.map(({ week, points }) => {
    const recorded = values[week];
    const value = recorded == null ? null : Number(recorded);
    const valueChange = value != null && previousValue != null ? value - previousValue : null;
    if (value != null) previousValue = value;
    return { week, points, value, valueChange };
  });
  return log.reverse();
}

/** How many of the latest games in a row scored points. */
function scoringStreak(log) {
  let streak = 0;
  for (const game of log) {
    if (game.points <= 0) break;
    streak += 1;
  }
  return streak;
}

/** A one-line, light-hearted verdict on the player. */
function scoutNote(player, { log, form, pickRate, captainRate }) {
  if (player.injured) return "Currently in the physio's room. Get well soon.";
  if (log.length === 0) return "A mystery signing: no games on record yet.";
  if (form != null && form >= 8) return "On fire. Defenders are having nightmares.";
  if (scoringStreak(log) >= 3) return "Can't stop scoring points right now.";
  if (captainRate != null && captainRate >= 50)
    return "Armband magnet: half the league made them captain.";
  if (pickRate === 0) return "Hidden gem: no manager has picked them yet.";
  if (pickRate != null && pickRate >= 50) return "Fan favourite: half the league wants them.";
  if (log.every((game) => game.points <= 0)) return "Still waiting for that first big night.";
  return "A steady pair of boots for any squad.";
}

/**
 * The fun facts for a player, leaving out any the data can't support yet.
 * @param {Player} player
 * @param {{ managers?: Manager[], acquisition?: Acquisition | null, captainWeek?: number | null }} [context]
 *   `acquisition` is set when the viewing manager owns the player; `captainWeek`
 *   is the week whose captains the captained-by share counts.
 * @returns {{ note: string, facts: { label: string, value: string }[] }}
 */
export function getPlayerFunFacts(
  player,
  { managers = [], acquisition = null, captainWeek = null } = {},
) {
  const log = getPlayerGameLog(player);
  const form = getPlayerForm(player);
  const pickRate = getPlayerPickRate(player, managers);
  const captainRate = getPlayerCaptainRate(player, managers, captainWeek);
  const total = log.reduce((sum, game) => sum + game.points, 0);
  const value = Number(player.value || 0);
  const facts = [];

  if (acquisition) {
    facts.push({
      label: "In your squad",
      value: `Since week ${acquisition.acquiredWeek} · ${formatValueDifference(value - Number(acquisition.purchasePrice || 0))}`,
    });
  }
  if (log.length > 0) {
    const best = log.reduce((top, game) => (game.points > top.points ? game : top));
    facts.push({ label: "Season points", value: String(total) });
    if (best.points > 0)
      facts.push({ label: "Best game", value: `${best.points} pts · week ${best.week}` });
  }
  const streak = scoringStreak(log);
  if (streak >= 2) facts.push({ label: "Hot streak", value: `Scored in ${streak} straight weeks` });
  if (total > 0 && value > 0) {
    facts.push({ label: "Points per £1m", value: (total / value).toFixed(1) });
  }
  const firstValue = log.at(-1)?.value;
  if (firstValue != null && firstValue !== value) {
    facts.push({
      label: "Value change",
      value: `${formatValueDifference(value - firstValue)} since week ${log.at(-1).week}`,
    });
  }
  if (pickRate != null) facts.push({ label: "Picked by", value: `${pickRate}% of managers` });
  if (captainRate != null) {
    facts.push({
      label: "Captained by",
      value: `${captainRate}% of managers for week ${captainWeek}`,
    });
  }
  const profile = formatAgeAndFoot(player);
  if (profile) facts.push({ label: "Profile", value: profile });
  if (player.number) facts.push({ label: "Shirt", value: `No. ${player.number}` });
  facts.push({ label: "Current value", value: formatPlayerValue(value) });

  return { note: scoutNote(player, { log, form, pickRate, captainRate }), facts };
}
