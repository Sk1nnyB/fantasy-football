import { ClipboardList, Plus, ShieldCheck, X } from "lucide-react";
import { formatPlayerName, formatPlayerValue } from "../../utils/league";
import "./admin.css";

export default function AdminPage({ players, managers, onSave, onRemove, onUpdateWeek, week }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LEAGUE MANAGEMENT</span>
          <h1>Admin data</h1>
          <p>Add the shared player pool and enter each week's values and points.</p>
        </div>
        <span className="admin-badge">
          <ShieldCheck size={16} /> ADMIN ACCESS
        </span>
      </div>
      <div className="admin-layout">
        <section className="admin-form-panel">
          <div className="admin-panel-head">
            <span className="admin-icon">
              <ClipboardList size={18} />
            </span>
            <div>
              <h2>Add a player</h2>
              <p>New players are added to the league pool.</p>
            </div>
          </div>
          <form className="player-form" onSubmit={onSave}>
            <label>
              Player name
              <input name="name" placeholder="e.g. Morgan Hayes" required />
            </label>
            <div className="form-two">
              <label>
                Shirt number
                <input name="number" type="number" min="1" max="99" placeholder="10" />
              </label>
              <label>
                Club
                <input name="club" placeholder="e.g. Northside FC" required />
              </label>
            </div>
            <label>
              Value (£m)
              <input name="value" type="number" min="0" step="0.1" placeholder="8.5" required />
            </label>
            <label>
              <small>
                New players are available to every manager. Each manager buys into their own squad using their own budget.
              </small>
            </label>
            <button className="button-primary admin-submit" type="submit">
              <Plus size={17} /> Add to league
            </button>
          </form>
        </section>
        <section className="admin-roster">
          <div className="admin-roster-head">
            <div>
              <h2>Player database</h2>
              <p>
                {players.length} players · {managers.length} managers
              </p>
            </div>
            <span className="database-tag">LIVE DATA</span>
          </div>
          {players.map((player) => {
            const inSquad =
              player.ownerUid || (player.ownerUids || []).length > 0 || managers.some((manager) => manager.squad?.[player.id]);
            return (
              <div className="database-player" key={player.id}>
                <div className="database-row">
                  <span className="db-player-name">
                    <strong>{formatPlayerName(player.name)}</strong>
                    <small>
                      {player.club} · {formatPlayerValue(player.value)}
                    </small>
                  </span>
                  <button
                    className="icon-button remove-player"
                    aria-label={inSquad ? `${player.name} is in a squad` : `Remove ${player.name}`}
                    title={inSquad ? "Swap this player out of every squad before deleting" : "Delete player"}
                    disabled={Boolean(inSquad)}
                    onClick={() => onRemove(player)}
                  >
                    <X size={16} />
                  </button>
                </div>
                <form
                  className="weekly-player-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    onUpdateWeek(player, week, Number(form.get("value")), Number(form.get("points")));
                  }}
                >
                  <span>WEEK {week}</span>
                  <label>
                    Value{" "}
                    <input name="value" type="number" min="0" step="0.1" defaultValue={player.value} required />
                  </label>
                  <label>
                    Points{" "}
                    <input
                      name="points"
                      type="number"
                      step="1"
                      defaultValue={player.weeklyPoints?.[week] || 0}
                      required
                    />
                  </label>
                  <button className="button-small" type="submit">
                    Save week
                  </button>
                </form>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
