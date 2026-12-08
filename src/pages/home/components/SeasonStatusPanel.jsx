import { SEASON_LENGTH_WEEKS } from "../../../constants/league";

/** Where the season is up to, with a link to the rules. */
export default function SeasonStatusPanel({ week, phase, onShowRules }) {
  const active = Boolean(week) && phase !== "preseason" && phase !== "complete";
  const heading = week
    ? `Week ${week} of ${SEASON_LENGTH_WEEKS}`
    : phase === "complete"
      ? "Season complete"
      : "Pre-season";
  return (
    <section className={`next-match season-status-panel${active ? " season-active" : ""}`}>
      <span className="eyebrow">
        {active ? (
          <>
            SEASON 1 <b>·</b> {SEASON_LENGTH_WEEKS} WEEKS <b>·</b>{" "}
            <span className="status-live">ACTIVE</span>
          </>
        ) : (
          <>
            IN-HOUSE LEAGUE <b>·</b> {SEASON_LENGTH_WEEKS} WEEKS
          </>
        )}
      </span>
      <strong>{heading}</strong>
      <p>
        Every manager picks from the same player pool. Build your own squad and compete on points.
      </p>
      <button className="text-action" onClick={onShowRules}>
        League rules <span>→</span>
      </button>
    </section>
  );
}
