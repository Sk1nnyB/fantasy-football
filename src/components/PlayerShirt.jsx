import { getJerseyTextColor, getPlayerJerseyColor } from "../domain/jersey";
import "./player-shirt.css";

/** A player's shirt in their colour, showing their number. */
export default function PlayerShirt({ player, className = "shirt", wrapNumber = true }) {
  const color = getPlayerJerseyColor(player);
  const number = player.number || "·";
  return (
    <span
      className={className}
      style={{ backgroundColor: color, color: getJerseyTextColor(color) }}
    >
      {wrapNumber ? <b>{number}</b> : number}
    </span>
  );
}
