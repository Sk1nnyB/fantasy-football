import { formatPlayerName } from "../../../domain/format";
import { managerKey } from "../../../domain/standings";
import TeamOfTheWeek from "./TeamOfTheWeek";

const NA = "N/A";

function ordinal(place) {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  return `${place}${{ 1: "st", 2: "nd", 3: "rd" }[place % 10] || "th"}`;
}

/** "+2 more on 7" when others share the score. */
function othersNote(row) {
  return row.others > 0 ? `+${row.others} more on ${row.points}` : "";
}

/** Who had the player, and anyone level with them. */
function playerNote(row) {
  return [row.managers.join(", ") || "Unowned", othersNote(row)].filter(Boolean).join(" · ");
}

/** One headline number. `tone` colours the card for best/worst. */
function HeadlineCard({ label, title, points, detail, tone = "", onClick }) {
  const body = (
    <>
      <span className="headline-label">{label}</span>
      <strong className="headline-title">{title ?? NA}</strong>
      {points != null && (
        <span className="headline-points">
          {points}
          <small> pts</small>
        </span>
      )}
      {detail && <small className="headline-detail">{detail}</small>}
    </>
  );
  return onClick ? (
    <button type="button" className={`headline-card ${tone}`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={`headline-card ${tone}`}>{body}</div>
  );
}

/** The "Overall" tab: you, the best and worst managers and players, and the table for the period. */
export default function WeeklyOverview({
  overview,
  meKey,
  scopeLabel,
  hasPlayerScores,
  team = null,
  wholeSeason = false,
  onSelectPlayer,
}) {
  const { me, best, worst, bestPlayer, worstPlayer, managerCount } = overview;
  return (
    <>
      <div className="headline-grid">
        <HeadlineCard
          label={`Your points · ${scopeLabel}`}
          title={me ? `${ordinal(me.rank)} of ${managerCount}` : NA}
          points={me?.points}
          tone="headline-you"
        />
        <HeadlineCard
          label="Best manager"
          title={best?.manager.name}
          points={best?.points}
          detail={best && othersNote(best)}
          tone="headline-best"
        />
        <HeadlineCard
          label="Worst manager"
          title={worst?.manager.name}
          points={worst?.points}
          detail={worst && othersNote(worst)}
          tone="headline-worst"
        />
        <HeadlineCard
          label="Best player"
          title={bestPlayer && formatPlayerName(bestPlayer.player.name)}
          points={bestPlayer?.points}
          detail={
            bestPlayer ? playerNote(bestPlayer) : hasPlayerScores ? "Nobody played" : "Not recorded"
          }
          tone="headline-best"
          onClick={bestPlayer ? () => onSelectPlayer(bestPlayer.player) : undefined}
        />
        <HeadlineCard
          label="Worst player (who played)"
          title={worstPlayer && formatPlayerName(worstPlayer.player.name)}
          points={worstPlayer?.points}
          detail={
            worstPlayer
              ? playerNote(worstPlayer)
              : hasPlayerScores
                ? "Not enough players scored"
                : "Not recorded"
          }
          tone="headline-worst"
          onClick={worstPlayer ? () => onSelectPlayer(worstPlayer.player) : undefined}
        />
      </div>

      {team && (
        <TeamOfTheWeek
          team={team}
          scopeLabel={scopeLabel}
          wholeSeason={wholeSeason}
          onSelectPlayer={onSelectPlayer}
        />
      )}

      <h2 className="weekly-subhead">Table · {scopeLabel}</h2>
      <ol className="weekly-table">
        {overview.table.map((row) => (
          <li
            key={managerKey(row.manager)}
            className={managerKey(row.manager) === meKey ? "you" : ""}
          >
            <span className="weekly-rank">{String(row.rank).padStart(2, "0")}</span>
            <span className="weekly-name">{row.manager.name || "Manager"}</span>
            <strong>{row.points}</strong>
          </li>
        ))}
      </ol>
    </>
  );
}
