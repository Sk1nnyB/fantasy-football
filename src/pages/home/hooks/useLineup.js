import { useEffect, useMemo, useState } from "react";

export default function useLineup(owned) {
  const players = useMemo(() => (Array.isArray(owned) ? owned : []), [owned]);
  const [lineup, setLineup] = useState(players);

  useEffect(() => {
    setLineup((current) => {
      const currentIds = new Set(current.map((player) => player.id));
      const retained = current.filter((player) => players.some((item) => item.id === player.id));
      const additions = players.filter((player) => !currentIds.has(player.id));
      return [...retained, ...additions];
    });
  }, [players]);

  const movePlayer = (sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    setLineup((current) => {
      const sourceIndex = current.findIndex((player) => player.id === sourceId);
      const targetIndex = current.findIndex((player) => player.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  return { lineup, movePlayer };
}
