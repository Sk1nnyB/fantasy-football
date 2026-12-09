import { Sparkles, Trophy } from "lucide-react";
import { STARTING_BUDGET } from "../../../constants/league";
import { STRATAGEMS } from "../../../constants/stratagems";
import { formatPlayerName, formatPlayerValue } from "../../../domain/format";
import TeamPitch from "./TeamPitch";

/** "£62.2m · £37.8m under budget", or how far over the starting budget. */
function costNote(cost) {
  const spare = Math.round((STARTING_BUDGET - cost) * 10) / 10;
  if (spare === 0) return `${formatPlayerValue(cost)} · exactly on budget`;
  return `${formatPlayerValue(cost)} · ${formatPlayerValue(Math.abs(spare))} ${spare > 0 ? "under" : "over"} budget`;
}

/** One side: heading, total and cost, the team on a pitch and its bench. */
function TeamCard({ icon: Icon, eyebrow, title, detail, total, pitch, onSelectPlayer, footer }) {
  return (
    <article className="totw-card">
      <header className="totw-head">
        <span className="totw-icon">
          <Icon size={16} />
        </span>
        <span className="totw-title">
          <small>{eyebrow}</small>
          <strong>{title}</strong>
          {detail && <small className="totw-detail">{detail}</small>}
        </span>
        <span className="weekly-total">
          {total} <small>pts</small>
        </span>
      </header>
      <p className="totw-cost">
        <span>Team cost</span>
        <strong>{costNote(pitch.cost)}</strong>
      </p>
      <TeamPitch pitch={pitch} onSelectPlayer={onSelectPlayer} />
      {footer}
    </article>
  );
}

/**
 * The best possible team beside the best real one, each on a pitch in its
 * formation with what it cost, above the Overall table.
 * @param {{
 *   team: ReturnType<typeof import('../../../domain/weekly').getTeamOfTheWeek>,
 *   scopeLabel: string,
 *   wholeSeason: boolean,
 *   onSelectPlayer: (player: import('../../../types/league').Player) => void,
 * }} props
 */
export default function TeamOfTheWeek({ team, scopeLabel, wholeSeason, onSelectPlayer }) {
  const { dream, best } = team;
  if (!dream && !best) return null;
  const stratagem = STRATAGEMS.find((item) => item.id === best?.stratagem)?.title;
  const alsoScored = best?.pitch.alsoScored ?? [];

  return (
    <>
      <h2 className="weekly-subhead">
        {wholeSeason ? "Team of the season" : "Team of the week"} · {scopeLabel}
      </h2>
      <div className="totw-grid">
        {dream && (
          <TeamCard
            icon={Sparkles}
            eyebrow="DREAM TEAM"
            title={wholeSeason ? "The best picks every week" : "The best five who played"}
            detail={
              wholeSeason
                ? "Each week's dream team added up · its biggest earners"
                : "Top scorer as captain · next two on the bench"
            }
            total={dream.total}
            pitch={dream.pitch}
            onSelectPlayer={onSelectPlayer}
          />
        )}
        {best && (
          <TeamCard
            icon={Trophy}
            eyebrow="BEST REAL TEAM"
            title={best.manager.name || "Manager"}
            detail={[
              best.manager.club,
              best.others > 0 && `+${best.others} more on ${best.points}`,
              stratagem && `${stratagem} played`,
              wholeSeason && "Their latest team · season points",
            ]
              .filter(Boolean)
              .join(" · ")}
            total={best.points}
            pitch={best.pitch}
            onSelectPlayer={onSelectPlayer}
            footer={
              alsoScored.length > 0 && (
                <p className="totw-also">
                  Also scored for them:{" "}
                  {alsoScored
                    .map((row) => `${formatPlayerName(row.player.name)} ${row.points}`)
                    .join(", ")}
                </p>
              )
            }
          />
        )}
      </div>
    </>
  );
}
