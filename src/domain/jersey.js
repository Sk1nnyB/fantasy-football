const JERSEY_PALETTE = [
  "#D6ED69",
  "#E78668",
  "#78BFA2",
  "#7EA6D8",
  "#D9A7C4",
  "#F2C14E",
  "#A8A0D6",
];

export const DEFAULT_JERSEY_COLOR = "#78BFA2";

/** The admin-chosen shirt colour, or a stable pick from the palette. */
export function getPlayerJerseyColor(player) {
  if (player.jerseyColor) return player.jerseyColor;
  const seed = `${player.id || ""}${player.name || ""}`;
  const hash = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  return JERSEY_PALETTE[hash % JERSEY_PALETTE.length];
}

/** Dark or white shirt number, whichever reads better on `hex`. */
export function getJerseyTextColor(hex) {
  const normalized = String(hex).replace("#", "");
  if (!/^([0-9a-f]{6})$/i.test(normalized)) return "#173829";
  const red = parseInt(normalized.slice(0, 2), 16);
  const green = parseInt(normalized.slice(2, 4), 16);
  const blue = parseInt(normalized.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 100) / 1000 >= 150 ? "#173829" : "#FFFFFF";
}
