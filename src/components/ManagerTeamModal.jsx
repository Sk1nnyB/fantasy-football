import Modal from "./Modal";
import PlayerShirt from "./PlayerShirt";
import TrophyCabinet from "./TrophyCabinet";
import { formatPlayerName, formatPlayerValue } from "../domain/format";
import { getPlayerForm, getSquadValue } from "../domain/players";
import { applyLineupOrder, getPitchRows, resolveFormation, splitLineup } from "../domain/lineup";
import { DEFAULT_CLUB } from "../domain/standings";

/**
 * A manager's squad, line-up and trophy cabinet.
 * @param {{ open: boolean, manager: import('../types/league').Manager | null, players: import('../types/league').Player[], honours?: ReturnType<typeof import('../domain/achievements').getHonours> | null, isYou?: boolean, onClose: () => void }} props
 */
export default function ManagerTeamModal({
  open,
  manager,
  players,
  honours,
  isYou = false,
  onClose,
}) {
  if (!manager) return null;

  const squadIds = new Set(Object.keys(manager.squad || {}));
  // The manager's own line-up order decides who is on the pitch, so apply it
  // here too — without it this modal shows a different team from the one they
  // picked on their home pitch.
  const squad = applyLineupOrder(
    players.filter((p) => squadIds.has(p.id)),
    manager.lineupOrder,
  );
  const { starters, substitutes } = splitLineup(squad);
  const formation = resolveFormation(manager.formation);
  // Their current captain, for the coming game.
  const captainId = squadIds.has(manager.captainId) ? manager.captainId : null;
  const captainBadge = (player) =>
    player.id === captainId && (
      <b className="captain-badge" title="Captain for the coming game">
        C
      </b>
    );

  return (
    <Modal open={open} title={`${manager.name || "Manager"}'s Squad`} onClose={onClose} wide>
      <div className="team-modal">
        <div className="team-modal-header">
          <span className="team-modal-club">{manager.club || DEFAULT_CLUB}</span>
          <span className="team-modal-stat">
            {squad.length} players · {formatPlayerValue(getSquadValue(squad))} value ·{" "}
            {manager.points || 0} pts
          </span>
        </div>
        {squad.length === 0 && <p className="team-modal-empty">No players in squad yet.</p>}
        {squad.length > 0 && (
          <div className="team-modal-layout">
            <div className="team-modal-list">
              {squad.map((player) => {
                const form = getPlayerForm(player);
                return (
                  <div className="team-modal-player" key={player.id}>
                    <PlayerShirt player={player} className="team-modal-shirt" wrapNumber={false} />
                    <div className="team-modal-info">
                      <strong>
                        {captainBadge(player)}
                        {formatPlayerName(player.name)}
                      </strong>
                      <small>
                        {player.club || "Independent"}
                        {player.age ? ` · ${player.age}` : ""}
                      </small>
                    </div>
                    <span className="team-modal-value">{formatPlayerValue(player.value)}</span>
                    {form != null && <span className="team-modal-form">{form}</span>}
                  </div>
                );
              })}
            </div>
            <div className="team-modal-pitch-wrap">
              <div className="team-modal-pitch">
                <div className="tmp-lines">
                  <span className="tmp-halfway" />
                  <span className="tmp-circle" />
                </div>
                {getPitchRows(starters, formation).map((row, rowIndex) => (
                  <div key={rowIndex} className="tmp-row">
                    {row.map((player) => (
                      <div key={player.id} className="tmp-player">
                        <PlayerShirt player={player} className="tmp-shirt" />
                        <span className="tmp-name">
                          {captainBadge(player)}
                          {formatPlayerName(player.name)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
                {starters.length === 0 && <div className="tmp-empty">No starters</div>}
              </div>
              <div className="tmp-formation-label">{formation}</div>
              {substitutes.length > 0 && (
                <div className="tmp-subs">
                  <span className="tmp-subs-label">SUBS</span>
                  {substitutes.map((player) => (
                    <span key={player.id} className="tmp-sub-name">
                      {captainBadge(player)}
                      {formatPlayerName(player.name)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {honours && (
          <div className="team-modal-honours">
            <h3>Trophy cabinet</h3>
            <TrophyCabinet honours={honours} showLocked={isYou} />
          </div>
        )}
      </div>
    </Modal>
  );
}
