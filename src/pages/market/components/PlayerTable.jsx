import { Plus } from "lucide-react";
import { formatAgeAndFoot, formatPlayerName, formatPlayerValue } from "../../../domain/format";
import { getPlayerCaptainRate, getPlayerForm, getPlayerPickRate } from "../../../domain/players";

/** Market players as a table. `action` comes from getMarketAction in MarketPage. */
export default function PlayerTable({
  players,
  managers,
  week,
  captainWeek = null,
  action,
  onSelectPlayer,
}) {
  return (
    <div className="market-table-wrap">
      <table className="market-table">
        <thead>
          <tr>
            <th>Player</th>
            <th>Club</th>
            <th>Value</th>
            <th>Form</th>
            <th>Points</th>
            <th title="Share of managers with this player in their squad">Pick %</th>
            <th
              title={
                captainWeek
                  ? `Share of managers who made this player captain in week ${captainWeek}`
                  : "Share of managers who made this player captain, once a week is scored"
              }
            >
              Captain %
            </th>
            <th>Status</th>
            <th>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {players.map((player) => {
            const form = getPlayerForm(player);
            const pickRate = getPlayerPickRate(player, managers);
            const captainRate = getPlayerCaptainRate(player, managers, captainWeek);
            return (
              <tr key={player.id}>
                <td>
                  <button
                    className="table-player-name"
                    type="button"
                    onClick={() => onSelectPlayer(player)}
                  >
                    {formatPlayerName(player.name)}
                    <small>{formatAgeAndFoot(player)}</small>
                  </button>
                  {player.injured && <span className="table-injury">Injured</span>}
                </td>
                <td>{player.club || "Independent"}</td>
                <td>
                  <strong>{formatPlayerValue(player.value)}</strong>
                </td>
                <td>{form ?? "—"}</td>
                <td>{player.weeklyPoints?.[week] || "0"}</td>
                <td>{pickRate == null ? "—" : `${pickRate}%`}</td>
                <td>{captainRate == null ? "—" : `${captainRate}%`}</td>
                <td>
                  <span className="listing-status">
                    <i />
                    {player.ownerName ? `Owned by ${player.ownerName}` : "Available"}
                  </span>
                </td>
                <td>
                  <button
                    className="button-small table-action"
                    onClick={() => action.run(player)}
                    disabled={action.disabled}
                  >
                    {action.label(player, "short")} <Plus size={12} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
