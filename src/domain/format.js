/** @param {number | string | null | undefined} amount */
export function formatPlayerValue(amount) {
  return `£${Number(amount || 0).toFixed(1)}m`;
}

/** Format a budget amount as a signed difference string, e.g. "+£2.5m" or "−£1.0m". */
export function formatValueDifference(amount) {
  const difference = Number(amount || 0);
  return `${difference >= 0 ? "+" : "−"}${formatPlayerValue(Math.abs(difference))}`;
}

/** "Leo Hart" -> "L. Hart"; single names are returned as they are. */
export function formatPlayerName(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length < 2) return parts[0] || "Player";
  const surname = parts.at(-1);
  return `${parts[0].charAt(0).toUpperCase()}. ${surname}`;
}

/** "Age 24 · Left foot", or whichever half is known. */
export function formatAgeAndFoot(player) {
  return [player.age ? `Age ${player.age}` : "", player.foot ? `${player.foot} foot` : ""]
    .filter(Boolean)
    .join(" · ");
}
