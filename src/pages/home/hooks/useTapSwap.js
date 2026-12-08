import { useState } from "react";

/** Tap one player then another to swap them (the touch-friendly alternative to dragging). */
export default function useTapSwap(movePlayer) {
  const [selectedId, setSelectedId] = useState(null);
  const tap = (playerId) => {
    if (!selectedId) setSelectedId(playerId);
    else if (selectedId === playerId) setSelectedId(null);
    else {
      movePlayer(selectedId, playerId);
      setSelectedId(null);
    }
  };
  return { selectedId, tap };
}
