const ROLE_LABELS = {
  starter: "Started",
  "subbed-off": "Didn't play · subbed off",
  "sub-on": "Came off the bench",
  "bench-boost": "Bench Boost",
  bench: "Bench",
};

/** "Started · Captain ×2", "Bench", and so on, for one week's row. */
export function weekNote(row) {
  const parts = [ROLE_LABELS[row.role]];
  if (row.captain) parts.push(row.multiplier > 1 ? `Captain ×${row.multiplier}` : "Captain");
  return parts.join(" · ");
}
