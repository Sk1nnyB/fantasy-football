import { useEffect, useState } from "react";
import { SQUAD_SIZE } from "../../../constants/league";

export default function useLineup(owned) {
  const [lineup, setLineup] = useState(() => owned.slice(0, SQUAD_SIZE));

  useEffect(() => {
    setLineup((current) => {
      const available = new Map(owned.map((player) => [player.id, player]));
      const kept = current
        .filter((player) => available.has(player.id))
        .map((player) => available.get(player.id));
      const keptIds = new Set(kept.map((player) => player.id));
      return [...kept, ...owned.filter((player) => !keptIds.has(player.id))].slice(0, SQUAD_SIZE);
    });
  }, [owned]);

  const movePlayer = (sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    setLineup((current) => {
      const next = [...current];
      const sourceIndex = next.findIndex((player) => player.id === sourceId);
      const targetIndex = next.findIndex((player) => player.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      [next[sourceIndex], next[targetIndex]] = [next[targetIndex], next[sourceIndex]];
      return next;
    });
  };

  return { lineup, movePlayer };
}
