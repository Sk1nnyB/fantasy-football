import { useCallback, useEffect, useRef, useState } from "react";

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
 * @param {import('../../types/league').Player[]} owned
 * @param {{ savedOrder?: string[], onOrderChange?: (order: string[]) => void }} [options]
 */
export default function useLineup(owned, options = {}) {
  const { savedOrder, onOrderChange } = options;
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
  const lineup = applyOrder(players, localOrder ?? savedOrder ?? []);

  const latest = useRef(null);
  latest.current = { lineup, onOrderChange };

  const movePlayer = useCallback((sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    const { lineup: current, onOrderChange: save } = latest.current;
    const sourceIndex = current.findIndex((player) => player.id === sourceId);
    const targetIndex = current.findIndex((player) => player.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const next = current.map((player) => player.id);
    next[sourceIndex] = current[targetIndex].id;
    next[targetIndex] = current[sourceIndex].id;

    lastWritten.current = next.join(",");
    setLocalOrder(next);
    if (!save) return;
    pendingWrites.current += 1;
    Promise.resolve(save(next))
      .catch((error) => {
        console.warn("Could not save your line-up order", error);
      })
      .finally(() => {
        pendingWrites.current -= 1;
      });
  }, []);

  return { lineup, movePlayer };
}

/** Sort players by a saved ID order, appending any new players at the end */
function applyOrder(players, order) {
  const idToPlayer = new Map(players.map((p) => [p.id, p]));
  const ordered = [];
  for (const id of order) {
    const p = idToPlayer.get(id);
    if (p) {
      ordered.push(p);
      idToPlayer.delete(id);
    }
  }
  for (const p of idToPlayer.values()) ordered.push(p);
  return ordered;
}
