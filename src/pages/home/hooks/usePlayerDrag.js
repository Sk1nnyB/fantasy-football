import { useState } from "react";
import { formatPlayerName } from "../../../domain/format";
import { getJerseyTextColor, getPlayerJerseyColor } from "../../../domain/jersey";

const DRAG_TYPE = "text/player-id";

/** A small "shirt + name" card that follows the pointer while dragging. */
function showDragGhost(event, player) {
  const ghost = document.createElement("div");
  ghost.className = "lineup-drag-ghost";
  const color = getPlayerJerseyColor(player);
  const shirt = document.createElement("span");
  shirt.className = "lineup-drag-shirt";
  shirt.style.backgroundColor = color;
  shirt.style.color = getJerseyTextColor(color);
  shirt.textContent = player.number || "·";
  const copy = document.createElement("span");
  const name = document.createElement("strong");
  const action = document.createElement("small");
  name.textContent = formatPlayerName(player.name);
  action.textContent = "Move player";
  copy.append(name, action);
  ghost.append(shirt, copy);
  document.body.appendChild(ghost);
  event.dataTransfer.setDragImage(ghost, 24, 24);
  window.setTimeout(() => ghost.remove(), 0);
}

/**
 * Drag one player onto another to swap their places.
 * Spread `dragProps(player)` onto each draggable player element.
 */
export default function usePlayerDrag(movePlayer) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const finish = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  const dragProps = (player) => ({
    draggable: true,
    onDragStart: (event) => {
      event.dataTransfer.setData(DRAG_TYPE, player.id);
      event.dataTransfer.effectAllowed = "move";
      setDraggingId(player.id);
      showDragGhost(event, player);
    },
    onDragEnter: (event) => {
      event.preventDefault();
      if (draggingId !== player.id) setDragOverId(player.id);
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragOverId(null);
    },
    onDragOver: (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    },
    onDragEnd: finish,
    onDrop: (event) => {
      event.preventDefault();
      movePlayer(event.dataTransfer.getData(DRAG_TYPE), player.id);
      finish();
    },
  });

  /** Extra class names for a player's drag state. */
  const dragClass = (player) =>
    `${draggingId === player.id ? " is-dragging" : ""}${dragOverId === player.id ? " is-drag-over" : ""}`;

  return { dragProps, dragClass };
}
