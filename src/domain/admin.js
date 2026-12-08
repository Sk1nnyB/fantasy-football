/**
 * Read a pasted price list such as
 *   £28m  Connor
 *   £15m  Harrison, Seb, Jake
 * into [{ name, value }]. Lines that don't start with a price are skipped.
 */
export function parsePriceList(text) {
  const results = [];
  for (const line of text.split("\n")) {
    const match = line.trim().match(/^£?(\d+(?:\.\d+)?)\s*m?\s+(.+)$/i);
    if (!match) continue;
    const value = Number(match[1]);
    for (const name of match[2]
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean)) {
      results.push({ name, value });
    }
  }
  return results;
}

/** Best match for a typed name: exact, then a whole word, then any substring. */
export function findPlayerByName(players, searchName) {
  const lower = searchName.toLowerCase();
  return (
    players.find((p) => p.name.toLowerCase() === lower) ||
    players.find((p) =>
      p.name
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word === lower),
    ) ||
    players.find((p) => p.name.toLowerCase().includes(lower)) ||
    null
  );
}

export const FUN_FACT_MAX_LENGTH = 200;

/** An admin's fun fact, tidied: one line, trimmed, capped in length; null when blank. */
export function cleanFunFact(text) {
  const fact = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, FUN_FACT_MAX_LENGTH)
    .trim();
  return fact || null;
}

/** The player record to create from the admin "Add a player" form. */
export function buildPlayerFromForm(form, week) {
  const value = Number(form.get("value"));
  const age = form.get("age");
  const foot = String(form.get("foot") || "").trim();
  return {
    name: String(form.get("name") || "").trim(),
    position: "MID",
    club: String(form.get("club") || "").trim(),
    number: Number(form.get("number")),
    age: age ? Number(age) : null,
    foot: foot || null,
    funFact: cleanFunFact(form.get("funFact")),
    value,
    jerseyColor: String(form.get("jerseyColor") || "").trim() || null,
    injured: form.get("injured") === "on",
    ownerUids: form.getAll("ownerUids").map(String).filter(Boolean),
    listed: true,
    listedPrice: value,
    valueHistory: { [week]: value },
    weeklyPoints: { [week]: 0 },
  };
}
