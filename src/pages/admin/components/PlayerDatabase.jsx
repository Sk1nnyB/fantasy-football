import { X } from "lucide-react";
import { DEFAULT_JERSEY_COLOR } from "../../../domain/jersey";
import { formatPlayerName, formatPlayerValue } from "../../../domain/format";
import { isInAnySquad } from "../../../domain/players";
import { FUN_FACT_MAX_LENGTH } from "../../../domain/admin";

/** Every player, with a form to enter this week's value and points. */
export default function PlayerDatabase({
  players,
  managers,
  week,
  onRemove,
  onUpdateWeek,
  onUpdateFunFact,
}) {
  return (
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
      {players.map((player) => (
        <PlayerRow
          key={player.id}
          player={player}
          inSquad={isInAnySquad(player, managers)}
          week={week}
          onRemove={onRemove}
          onUpdateWeek={onUpdateWeek}
          onUpdateFunFact={onUpdateFunFact}
        />
      ))}
    </section>
  );
}

function PlayerRow({ player, inSquad, week, onRemove, onUpdateWeek, onUpdateFunFact }) {
  const saveWeek = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onUpdateWeek(
      player,
      week,
      Number(form.get("value")),
      Number(form.get("points")),
      form.get("injured") === "on",
      String(form.get("jerseyColor") || "") || null,
    );
  };

  return (
    <div className="database-player">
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
          disabled={inSquad}
          onClick={() => onRemove(player)}
        >
          <X size={16} />
        </button>
      </div>
      <form className="weekly-player-form" onSubmit={saveWeek}>
        <span>WEEK {week}</span>
        <label>
          Value{" "}
          <input
            name="value"
            type="number"
            min="0"
            step="0.1"
            defaultValue={player.value}
            required
          />
        </label>
        <label>
          Points{" "}
          <input
            name="points"
            type="number"
            step="0.5"
            defaultValue={player.weeklyPoints?.[week] || 0}
            required
          />
        </label>
        <label>
          Shirt{" "}
          <input
            name="jerseyColor"
            type="color"
            defaultValue={player.jerseyColor || DEFAULT_JERSEY_COLOR}
          />
        </label>
        <label className="weekly-injury-toggle">
          <input name="injured" type="checkbox" defaultChecked={Boolean(player.injured)} />
          Injured
        </label>
        <button className="button-small" type="submit">
          Save week
        </button>
      </form>
      {onUpdateFunFact && (
        <form
          className="fun-fact-form"
          onSubmit={(event) => {
            event.preventDefault();
            onUpdateFunFact(player, new FormData(event.currentTarget).get("funFact"));
          }}
        >
          <label>
            Fun fact{" "}
            <input
              name="funFact"
              maxLength={FUN_FACT_MAX_LENGTH}
              defaultValue={player.funFact || ""}
              placeholder="Something the league should know"
            />
          </label>
          <button className="button-small" type="submit">
            Save fact
          </button>
        </form>
      )}
    </div>
  );
}
