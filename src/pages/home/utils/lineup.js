export function splitLineup(lineup, starterCount, substituteCount) {
  return {
    starters: lineup.slice(0, starterCount),
    substitutes: lineup.slice(starterCount, starterCount + substituteCount),
  };
}
