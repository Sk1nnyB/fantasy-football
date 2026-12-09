import PlayerShirt from "../../../components/PlayerShirt";
import { formatPlayerName } from "../../../domain/format";
import { getSquadForWeeks } from "../../../domain/weekly";
import { STRATAGEMS } from "../../../constants/stratagems";

const ROLE_LABELS = {
  starter: "Started",
  "subbed-off": "Didn't play · subbed off",
  "sub-on": "Came off the bench",
  "bench-boost": "Bench Boost",
  bench: "Bench",
};

/** "Started · Captain ×2", "Bench", and so on, for one week's row. */
function weekNote(row) {
  const parts = [ROLE_LABELS[row.role]];
  if (row.captain) parts.push(row.multiplier > 1 ? `Captain ×${row.multiplier}` : "Captain");
  return parts.join(" · ");
}

/**
 * The "Your team" tab: the players you had that week (or at any point in the
 * season) and what each scored for you.
 */
export default function WeeklySquad({
  manager,
  players,
  weeks,
  scopeLabel,
  wholeSeason,
  onSelectPlayer,
}) {
  if (!manager) return <p className="weekly-empty">N/A — you aren&apos;t in this league yet.</p>;
  const { rows, shortWeeks, stratagem } = getSquadForWeeks(manager, players, weeks);
  const stratagemTitle = STRATAGEMS.find((item) => item.id === stratagem)?.title;
  if (rows.length === 0) {
    return <p className="weekly-empty">N/A — you had no players in {scopeLabel}.</p>;
  }
  const total = rows.reduce((sum, row) => sum + (row.points ?? 0), 0);

  return (
    <>
      <div className="weekly-squad-head">
        <h2 className="weekly-subhead">
          {wholeSeason ? "Everyone who played for you" : `Your team · ${scopeLabel}`}
        </h2>
        <span className="weekly-total">
          {total} <small>pts</small>
        </span>
      </div>
      {stratagemTitle && <p className="weekly-stratagem">{stratagemTitle} played this week.</p>}
      {shortWeeks.length > 0 && (
        <p className="weekly-warning">
          Your squad wasn&apos;t full in week{shortWeeks.length > 1 ? "s" : ""}{" "}
          {shortWeeks.join(", ")}, so it scored nothing then.
        </p>
      )}
      <ul className="weekly-list">
        {rows.map((row) => (
          <li
            key={row.player.id}
            className={
              !wholeSeason && (row.role === "bench" || row.role === "subbed-off") ? "benched" : ""
            }
          >
            <button type="button" onClick={() => onSelectPlayer(row.player)}>
              <PlayerShirt player={row.player} className="weekly-shirt" wrapNumber={false} />
              <span className="weekly-player">
                <strong>
                  {!wholeSeason && row.captain && (
                    <b className="captain-badge">{row.multiplier > 2 ? "TC" : "C"}</b>
                  )}
                  {formatPlayerName(row.player.name)}
                </strong>
                <small>
                  {wholeSeason
                    ? `${row.player.club || "Independent"} · ${row.weeksHeld} week${row.weeksHeld === 1 ? "" : "s"}${
                        row.timesCaptain ? ` · captain ×${row.timesCaptain}` : ""
                      }`
                    : weekNote(row)}
                </small>
              </span>
              <span className={`weekly-points${row.points == null ? " na" : ""}`}>
                {row.points == null ? "N/A" : row.points}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
