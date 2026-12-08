import Modal from "./Modal";
import { formatPlayerValue } from "../domain/format";
import { getPlayerForm, getPlayerLastAppearance } from "../domain/players";
import { SEASON_LENGTH_WEEKS } from "../constants/league";

export default function PlayerDetailModal({ player, onClose }) {
  if (!player) return null;

  return (
    <Modal open title={player.name} onClose={onClose}>
      <div className="player-detail-summary">
        <span>{player.club}</span>
        {player.injured && <strong className="injury-badge">🩹 Injured</strong>}
        <strong>{formatPlayerValue(player.value)}</strong>
      </div>
      <div className="player-detail-table">
        {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, i) => i + 1).map((weekNumber) => (
          <div className="player-detail-row" key={weekNumber}>
            <span>Week {weekNumber}</span>
            <strong>{player.weeklyPoints?.[weekNumber] ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="player-detail-facts">
        <span>
          <small>FORM</small>
          <strong>{getPlayerForm(player) ?? "—"}</strong>
        </span>
        <span>
          <small>LAST APPEARED</small>
          <strong>
            {getPlayerLastAppearance(player)
              ? `Week ${getPlayerLastAppearance(player)}`
              : "No record"}
          </strong>
        </span>
      </div>
    </Modal>
  );
}
