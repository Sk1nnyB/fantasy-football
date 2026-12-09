import { useState } from "react";
import { Archive, CheckCircle2, RotateCcw } from "lucide-react";
import Modal from "../../../components/Modal";
import { SEASON_LENGTH_WEEKS } from "../../../constants/league";

/**
 * End of season, in two steps: save everyone's results (safe to repeat), then
 * clear squads, budgets and scores for the next season.
 */
export default function EndSeasonPanel({
  season,
  seasonComplete,
  archived,
  weekCount,
  onSaveResults,
  onReset,
}) {
  const [busy, setBusy] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-form-panel end-season-panel">
      <div className="admin-panel-head">
        <span className="admin-icon">
          <Archive size={18} />
        </span>
        <div>
          <h2>End of season</h2>
          <p>
            {season} ·{" "}
            {seasonComplete
              ? "all weeks played"
              : `${weekCount} of ${SEASON_LENGTH_WEEKS} weeks played so far`}
          </p>
        </div>
      </div>

      <ol className="end-season-steps">
        <li>
          <div>
            <strong>Save the results</strong>
            <p>
              Keeps every manager&apos;s points, final place and squads, and every player&apos;s
              scores, under {season}. Trophies are handed out from these. You can save again if you
              correct a score.
            </p>
            {archived && (
              <p className="end-season-done">
                <CheckCircle2 size={14} /> {season} results are saved.
              </p>
            )}
          </div>
          <button
            type="button"
            className="button-primary"
            disabled={busy || !seasonComplete}
            title={seasonComplete ? undefined : "Available once the last week is over"}
            onClick={() => run(onSaveResults)}
          >
            {archived ? "Save again" : `Save ${season} results`}
          </button>
        </li>
        <li>
          <div>
            <strong>Reset for the next season</strong>
            <p>
              Empties every squad, puts budgets back to £100m and clears player owners and scores.
              Players, names, clubs and saved seasons stay.
            </p>
          </div>
          <button
            type="button"
            className="button-danger"
            disabled={busy || !archived}
            title={archived ? undefined : "Save the results first"}
            onClick={() => setConfirmingReset(true)}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </li>
      </ol>
      <p className="end-season-note">
        Then set the new season&apos;s name and start date: <code>CURRENT_SEASON</code> and{" "}
        <code>SEASON_START_DATE</code> in <code>src/constants/league.js</code>, and the start day in{" "}
        <code>firestore.rules</code> (see the README).
      </p>

      <Modal
        open={confirmingReset}
        title="Reset for the next season?"
        onClose={() => setConfirmingReset(false)}
      >
        <div className="confirm-dialog">
          <p>
            Every manager&apos;s squad will be emptied and their budget set back to £100m. Player
            owners, value history and weekly scores will be cleared. This can&apos;t be undone, but{" "}
            {season}&apos;s saved results stay on the Weekly page and in trophy cabinets.
          </p>
          <div className="confirm-actions">
            <button
              type="button"
              className="button-ghost"
              onClick={() => setConfirmingReset(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button-danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await onReset();
                  setConfirmingReset(false);
                })
              }
            >
              Reset everything
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
