import PlayerShirt from "../../../components/PlayerShirt";
import { formatPlayerName } from "../../../domain/format";
import { getSquadForWeeks, getTeamPitch } from "../../../domain/weekly";
import TeamPitch from "./TeamPitch";
import { STRATAGEMS } from "../../../constants/stratagems";
import { weekNote } from "../utils/roles";

/**
 * The "Your team" tab: the players you had that week (or at any point in the
 * season) and what each scored for you. A single week also shows the team on
 * a pitch in the formation you had locked in for it.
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
  const pitch = wholeSeason ? null : getTeamPitch(manager, players, weeks);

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
      <div className={pitch ? "weekly-squad-layout" : ""}>
        {pitch && (
          <div className="weekly-squad-pitch">
            <p className="totw-cost">
              <span>Formation</span>
              <strong>
                {pitch.formation} · locked in for {scopeLabel.toLowerCase()}
              </strong>
            </p>
            <TeamPitch pitch={pitch} onSelectPlayer={onSelectPlayer} />
          </div>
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
      </div>
    </>
  );
}
