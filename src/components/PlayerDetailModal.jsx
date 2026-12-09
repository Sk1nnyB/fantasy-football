import Modal from "./Modal";
import PlayerShirt from "./PlayerShirt";
import { formatPlayerValue, formatValueDifference } from "../domain/format";
import { getPlayerFunFacts, getPlayerGameLog } from "../domain/playerInsights";
import "./player-detail.css";

/**
 * A player's fun facts and previous games. Opens from the market and from
 * the manager's own squad; `acquisition` is set when the manager owns them.
 */
export default function PlayerDetailModal({
  player,
  managers = [],
  acquisition = null,
  captainWeek = null,
  onClose,
}) {
  if (!player) return null;
  const games = getPlayerGameLog(player);
  const { note, facts } = getPlayerFunFacts(player, { managers, acquisition, captainWeek });

  return (
    <Modal open title={player.name} onClose={onClose}>
      <div className="player-detail-summary">
        <PlayerShirt player={player} />
        <span>
          <strong>{player.club || "Independent"}</strong>
          {acquisition && <small className="player-detail-owned">In your squad</small>}
        </span>
        {player.injured && <strong className="injury-badge">🩹 Injured</strong>}
      </div>
      {player.funFact && (
        <figure className="player-detail-fun-fact">
          <figcaption>FUN FACT</figcaption>
          <blockquote>{player.funFact}</blockquote>
        </figure>
      )}
      <p className="player-detail-note">{note}</p>
      <div className="player-detail-facts">
        {facts.map((fact) => (
          <span key={fact.label}>
            <small>{fact.label.toUpperCase()}</small>
            <strong>{fact.value}</strong>
          </span>
        ))}
      </div>
      <h3 className="player-detail-heading">Previous games</h3>
      {games.length === 0 ? (
        <p className="player-detail-empty">No games played yet. Check back after Tuesday.</p>
      ) : (
        <ol className="player-detail-games">
          {games.map((game) => (
            <li key={game.week}>
              <span>Week {game.week}</span>
              <strong>{game.points} pts</strong>
              <small>
                {game.value == null ? "—" : formatPlayerValue(game.value)}
                {game.valueChange ? ` (${formatValueDifference(game.valueChange)})` : ""}
              </small>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
