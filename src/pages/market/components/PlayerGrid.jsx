import { Plus } from "lucide-react";
import { formatAgeAndFoot, formatPlayerName, formatPlayerValue } from "../../../domain/format";
import { getPlayerCaptainRate, getPlayerForm, getPlayerPickRate } from "../../../domain/players";

/** Market players as cards. `action` comes from getMarketAction in MarketPage. */
export default function PlayerGrid({
  players,
  managers = [],
  week,
  captainWeek = null,
  action,
  onSelectPlayer,
}) {
  return (
    <div className="market-grid">
      {players.map((player, index) => {
        const form = getPlayerForm(player);
        const pickRate = getPlayerPickRate(player, managers);
        const captainRate = getPlayerCaptainRate(player, managers, captainWeek);
        return (
          <article className="player-card" key={player.id}>
            <button
              className={`player-card-banner banner-${index % 4}`}
              type="button"
              onClick={() => onSelectPlayer(player)}
              aria-label={`View ${player.name} details`}
            >
              <span className="player-number">
                {String(player.number || "00").padStart(2, "0")}
              </span>
              <span className="player-card-silhouette">
                {player.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <span className="player-club-mark">{player.club?.slice(0, 3).toUpperCase()}</span>
            </button>
            <div className="player-card-body">
              <span className="card-owner">
                {player.club || "Independent"}
                {player.ownerName ? (
                  <>
                    {" "}
                    <span>·</span> {player.ownerName}
                  </>
                ) : (
                  ""
                )}
              </span>
              <button
                className="player-name-button"
                type="button"
                onClick={() => onSelectPlayer(player)}
              >
                <h3>{formatPlayerName(player.name)}</h3>
              </button>
              {(player.age || player.foot) && (
                <span className="card-stats">{formatAgeAndFoot(player)}</span>
              )}
              {player.injured && <span className="injury-badge card-injury">🩹 Injured</span>}
              <div className="player-metrics">
                <span>
                  <small>VALUE</small>
                  <strong>{formatPlayerValue(player.value)}</strong>
                </span>
                <span>
                  <small>FORM</small>
                  <strong className="form-mark">{form ?? "—"}</strong>
                </span>
                <span>
                  <small>POINTS</small>
                  <strong>{player.weeklyPoints?.[week] || "0"}</strong>
                </span>
              </div>
              <div className="card-shares">
                <span title="Share of managers with this player in their squad">
                  Pick % <strong>{pickRate == null ? "—" : `${pickRate}%`}</strong>
                </span>
                <span
                  title={
                    captainWeek
                      ? `Share of managers who made this player captain for week ${captainWeek}`
                      : "Share of managers who made this player captain"
                  }
                >
                  Captain % <strong>{captainRate == null ? "—" : `${captainRate}%`}</strong>
                </span>
              </div>
              <button
                className="button-primary card-buy"
                onClick={() => action.run(player)}
                disabled={action.disabled}
              >
                {action.label(player, "long")} <Plus size={16} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
