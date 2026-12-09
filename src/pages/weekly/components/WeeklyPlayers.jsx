import PlayerShirt from "../../../components/PlayerShirt";
import { formatPlayerName } from "../../../domain/format";
import { getPlayerRows } from "../../../domain/weekly";

/** The "All players" tab: every player's score, best first; those who didn't play show N/A. */
export default function WeeklyPlayers({ players, managers, weeks, onSelectPlayer }) {
  const rows = getPlayerRows(players, managers, weeks);
  return (
    <>
      <div className="weekly-list-labels">
        <span>PLAYER</span>
        <span>OWNED BY</span>
        <span>PTS</span>
      </div>
      <ul className="weekly-list weekly-list-players">
        {rows.map((row, index) => (
          <li key={row.player.id}>
            <button type="button" onClick={() => onSelectPlayer(row.player)}>
              <span className="weekly-rank">{row.points == null ? "–" : index + 1}</span>
              <PlayerShirt player={row.player} className="weekly-shirt" wrapNumber={false} />
              <span className="weekly-player">
                <strong>{formatPlayerName(row.player.name)}</strong>
                <small>{row.player.club || "Independent"}</small>
              </span>
              <span className="weekly-owners">{row.managers.join(", ") || "Unowned"}</span>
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
