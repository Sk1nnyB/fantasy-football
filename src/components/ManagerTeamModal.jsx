import Modal from "./Modal";
import {
  formatPlayerName,
  formatPlayerValue,
  getPlayerJerseyColor,
  getJerseyTextColor,
  getPlayerForm,
} from "../utils/league";

/** @param {{ open: boolean, manager: import('../types/league').Manager | null, players: import('../types/league').Player[], onClose: () => void }} props */
export default function ManagerTeamModal({ open, manager, players, onClose }) {
  if (!manager) return null;

  const squadIds = new Set(Object.keys(manager.squad || {}));
  const squad = players.filter((p) => squadIds.has(p.id));
  const totalValue = squad.reduce((s, p) => s + Number(p.value || 0), 0);

  return (
    <Modal open={open} title={`${manager.name || "Manager"}'s Squad`} onClose={onClose}>
      <div className="team-modal">
        <div className="team-modal-header">
          <span className="team-modal-club">{manager.club || "Sunday League FC"}</span>
          <span className="team-modal-stat">{squad.length} players · £{totalValue.toFixed(1)}m value · {manager.points || 0} pts</span>
        </div>
        {squad.length === 0 && (
          <p className="team-modal-empty">No players in squad yet.</p>
        )}
        <div className="team-modal-list">
          {squad.map((player) => {
            const jersey = getPlayerJerseyColor(player);
            const form = getPlayerForm(player);
            return (
              <div className="team-modal-player" key={player.id}>
                <span
                  className="team-modal-shirt"
                  style={{ backgroundColor: jersey, color: getJerseyTextColor(jersey) }}
                >
                  {player.number || "·"}
                </span>
                <div className="team-modal-info">
                  <strong>{formatPlayerName(player.name)}</strong>
                  <small>{player.club || "Independent"}{player.age ? ` · ${player.age}` : ""}</small>
                </div>
                <span className="team-modal-value">{formatPlayerValue(player.value)}</span>
                {form != null && <span className="team-modal-form">{form}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
