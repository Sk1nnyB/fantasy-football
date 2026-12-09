import { SEASON_LENGTH_WEEKS, SQUAD_SIZE, STARTING_BUDGET } from "../../../constants/league";
import { formatPlayerValue } from "../../../domain/format";

/** Squad value, budget, squad size and your points in the latest game (`week`). */
export default function StatStrip({ teamValue, budget, squadSize, week, weeklyPoints }) {
  const incomplete = squadSize < SQUAD_SIZE;
  return (
    <div className="stat-strip">
      <div className="stat-block">
        <span className="stat-label">SQUAD VALUE</span>
        <strong>{formatPlayerValue(teamValue)}</strong>
        <small>Current market value</small>
      </div>
      <div className="stat-block">
        <span className="stat-label">AVAILABLE BUDGET</span>
        <strong>{formatPlayerValue(budget ?? STARTING_BUDGET)}</strong>
        <small>£100.0m starting budget</small>
      </div>
      <div className={`stat-block ${incomplete ? "stat-block-incomplete" : ""}`}>
        <span className="stat-label">SQUAD</span>
        <strong>
          {squadSize}
          <small className="stat-denom"> / {SQUAD_SIZE}</small>
        </strong>
        <small>
          {incomplete
            ? `You won't score points until you have ${SQUAD_SIZE} players`
            : "5 starters · 2 substitutes"}
        </small>
      </div>
      <div className="stat-block stat-deadline">
        <span className="stat-label">{week ? `WEEK ${week} POINTS` : "POINTS"}</span>
        <strong>{weeklyPoints}</strong>
        <small>
          {week ? `Latest game · ${week} of ${SEASON_LENGTH_WEEKS}` : "No games played yet"}
        </small>
      </div>
    </div>
  );
}
