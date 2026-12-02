export function sortManagers(managers) {
  return [...(managers || [])].sort(
    (a, b) => Number(b.points || 0) - Number(a.points || 0),
  );
}

export function buildTableColumns(seasonLength) {
  return `65px minmax(190px,1.5fr) minmax(170px,1.2fr) repeat(${seasonLength},54px) 90px`;
}
