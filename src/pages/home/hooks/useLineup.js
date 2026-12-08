import { useEffect, useRef, useState } from "react";
import { applyLineupOrder, swapLineupPlaces } from "../../../domain/lineup";

/**
 * Keeps the squad in a chosen order: the first STARTER_COUNT players are on
 * the pitch, the rest are substitutes, so this order IS the team selection.
 *
 * The order is derived on every render rather than copied into state on a
 * one-shot "initialised" flag. `savedOrder` arrives from Firestore several
 * renders after mount (useAuth reports authReady before the profile snapshot
 * lands), so any latch set on mount would be burned while the order was still
 * undefined and would discard it when it finally arrived.
 *
 * While `locked` (Tuesdays, when points are entered) the line-up is frozen
 * and `movePlayer` does nothing.
 *
 * @param {import('../../../types/league').Player[]} owned
 * @param {{ savedOrder?: string[], onOrderChange?: (order: string[]) => void, locked?: boolean }} [options]
 */
export default function useLineup(owned, options = {}) {
  const { savedOrder, onOrderChange, locked = false } = options;
  const players = Array.isArray(owned) ? owned : [];
  const savedKey = Array.isArray(savedOrder) ? savedOrder.join(",") : "";

  // Set by a drag so the pitch reacts immediately, without waiting for the
  // Firestore round trip. Until the user drags, the saved order wins however
  // late it loads.
  const [localOrder, setLocalOrder] = useState(null);
  const lastWritten = useRef("");
  const pendingWrites = useRef(0);

  // An order that did not come from this hook (another device, a fresh
  // snapshot) takes over from the local one.
  useEffect(() => {
    if (!savedKey) return;
    if (pendingWrites.current > 0) return;
    if (savedKey === lastWritten.current) return;
    setLocalOrder(null);
  }, [savedKey]);

  // Cheap enough to redo each render (seven players), and recomputing keeps
  // the player objects fresh when their points or value change.
  const lineup = applyLineupOrder(players, localOrder ?? savedOrder);

  const movePlayer = (sourceId, targetId) => {
    if (locked) return;
    const next = swapLineupPlaces(lineup, sourceId, targetId);
    if (!next) return;

    lastWritten.current = next.join(",");
    setLocalOrder(next);
    if (!onOrderChange) return;
    pendingWrites.current += 1;
    Promise.resolve(onOrderChange(next))
      .catch((error) => {
        console.warn("Could not save your line-up order", error);
      })
      .finally(() => {
        pendingWrites.current -= 1;
      });
  };

  return { lineup, movePlayer };
}
