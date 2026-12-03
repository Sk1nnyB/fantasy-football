export function splitLineup(lineup, starterCount, substituteCount) {
  const safeLineup = Array.isArray(lineup) ? lineup : [];
  return {
    starters: safeLineup.slice(0, starterCount),
    substitutes: safeLineup.slice(starterCount, starterCount + substituteCount),
  };
}
