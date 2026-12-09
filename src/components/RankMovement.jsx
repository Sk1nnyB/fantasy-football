import { ArrowDown, ArrowUp } from "lucide-react";
import "./rank-movement.css";

/** "▲2" / "▼1" / "–": places moved in the table since last week. */
export default function RankMovement({ change }) {
  if (change == null) return null;
  if (change === 0) {
    return (
      <span className="rank-movement same" title="No change since last week">
        –
      </span>
    );
  }
  const up = change > 0;
  const places = Math.abs(change);
  return (
    <span
      className={`rank-movement ${up ? "up" : "down"}`}
      title={`${up ? "Up" : "Down"} ${places} place${places === 1 ? "" : "s"} since last week`}
    >
      {up ? <ArrowUp size={10} strokeWidth={3} /> : <ArrowDown size={10} strokeWidth={3} />}
      {places}
    </span>
  );
}
