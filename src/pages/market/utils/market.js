import { formatPlayerValue } from "../../../utils/league";

export function formatDifference(amount) {
  const difference = Number(amount || 0);
  const formatted = formatPlayerValue(Math.abs(difference));
  return difference >= 0 ? `+${formatted}` : `−${formatted}`;
}
