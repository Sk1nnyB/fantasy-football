import Modal from "./Modal";
import {
  applyLineupOrder,
  formatPlayerName,
  formatPlayerValue,
  getPlayerJerseyColor,
  getJerseyTextColor,
  getPlayerForm,
} from "../utils/league";
import { STARTER_COUNT, SUBSTITUTE_COUNT } from "../constants/league";
import { FORMATIONS, DEFAULT_FORMATION } from "../pages/home/constants/home";

/** @param {{ open: boolean, manager: import('../types/league').Manager | null, players: import('../types/league').Player[], onClose: () => void }} props */
export default function ManagerTeamModal({ open, manager, players, onClose }) {
  if (!manager) return null;

  const squadIds = new Set(Object.keys(manager.squad || {}));
  // The manager's own line-up order decides who is on the pitch, so apply it
  // here too — without it this modal shows a different team from the one they
  // picked on their home pitch.
  const squad = applyLineupOrder(
    players.filter((p) => squadIds.has(p.id)),
    manager.lineupOrder,
  );
  const totalValue = squad.reduce((s, p) => s + Number(p.value || 0), 0);

  const starters = squad.slice(0, STARTER_COUNT);
  const subs = squad.slice(STARTER_COUNT, STARTER_COUNT + SUBSTITUTE_COUNT);
  const formation = manager.formation && FORMATIONS[manager.formation] ? manager.formation : DEFAULT_FORMATION;
  const pitchLayout = FORMATIONS[formation].layout;

  return (
    <Modal open={open} title={`${manager.name || "Manager"}'s Squad`} onClose={onClose} wide>
      <div className="team-modal">
        <div className="team-modal-header">
          <span className="team-modal-club">{manager.club || "Sunday League FC"}</span>
          <span className="team-modal-stat">{squad.length} players · £{totalValue.toFixed(1)}m value · {manager.points || 0} pts</span>
        </div>
        {squad.length === 0 && (
          <p className="team-modal-empty">No players in squad yet.</p>
        )}
        {squad.length > 0 && (
          <div className="team-modal-layout">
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
            <div className="team-modal-pitch-wrap">
              <div className="team-modal-pitch">
                <div className="tmp-lines"><span className="tmp-halfway" /><span className="tmp-circle" /></div>
                {pitchLayout.map(([start, end], rowIdx) => (
                  <div key={rowIdx} className="tmp-row">
                    {starters.slice(start, end).map((player) => {
                      const jersey = getPlayerJerseyColor(player);
                      return (
                        <div key={player.id} className="tmp-player">
                          <span className="tmp-shirt" style={{ backgroundColor: jersey, color: getJerseyTextColor(jersey) }}>
                            <b>{player.number || "·"}</b>
                          </span>
                          <span className="tmp-name">{formatPlayerName(player.name)}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
                {starters.length === 0 && <div className="tmp-empty">No starters</div>}
              </div>
              <div className="tmp-formation-label">{formation}</div>
              {subs.length > 0 && (
                <div className="tmp-subs">
                  <span className="tmp-subs-label">SUBS</span>
                  {subs.map((player) => (
                    <span key={player.id} className="tmp-sub-name">{formatPlayerName(player.name)}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
