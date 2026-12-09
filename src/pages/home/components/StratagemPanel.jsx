import { useState } from "react";
import { ArrowLeftRight, Armchair, Crown } from "lucide-react";
import Modal from "../../../components/Modal";
import { BENCH_BOOST, TRIPLE_CAPTAIN, UNLIMITED_TRANSFERS } from "../../../constants/stratagems";
import { formatPlayerValue } from "../../../domain/format";

const ICONS = {
  [TRIPLE_CAPTAIN]: Crown,
  [UNLIMITED_TRANSFERS]: ArrowLeftRight,
  [BENCH_BOOST]: Armchair,
};

/**
 * The three stratagems: each free once a season, then £5m, one a week.
 * @param {{
 *   summary: ReturnType<typeof import('../../../domain/stratagems').getStratagemSummary>,
 *   pickWeek: number | null,
 *   onPlay: (id: string) => Promise<boolean>,
 * }} props
 */
export default function StratagemPanel({ summary, pickWeek, onPlay }) {
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);

  const play = async () => {
    setBusy(true);
    try {
      if (await onPlay(confirming.id)) setConfirming(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rail-section stratagem-panel">
      <div className="section-head rail-heading">
        <div>
          <span className="eyebrow">ONE A WEEK · EACH FREE ONCE A SEASON</span>
          <h2>Stratagems</h2>
        </div>
        {pickWeek && <span className="stratagem-week">For week {pickWeek}</span>}
      </div>
      <ul className="stratagem-list">
        {summary.map((stratagem) => {
          const Icon = ICONS[stratagem.id];
          return (
            <li
              key={stratagem.id}
              className={`stratagem${stratagem.activeThisWeek ? " active" : ""}`}
            >
              <span className="stratagem-icon">
                <Icon size={18} />
              </span>
              <span className="stratagem-copy">
                <strong>{stratagem.title}</strong>
                <small>{stratagem.description}</small>
                {stratagem.weeks.length > 0 && (
                  <small className="stratagem-used">
                    Played in week{stratagem.weeks.length > 1 ? "s" : ""}{" "}
                    {stratagem.weeks.join(", ")}
                  </small>
                )}
              </span>
              {stratagem.activeThisWeek ? (
                <span className="stratagem-on">On for week {pickWeek}</span>
              ) : (
                <button
                  type="button"
                  className="stratagem-play"
                  disabled={Boolean(stratagem.blocker)}
                  title={stratagem.blocker ?? undefined}
                  onClick={() => setConfirming(stratagem)}
                >
                  {stratagem.price ? formatPlayerValue(stratagem.price) : "Free"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <Modal
        open={Boolean(confirming)}
        title={confirming ? `Play ${confirming.title}?` : ""}
        onClose={() => setConfirming(null)}
      >
        {confirming && (
          <div className="confirm-dialog">
            <p>
              {confirming.description} It applies to week {pickWeek}
              {confirming.id === UNLIMITED_TRANSFERS ? " (the transfer window open now)" : ""}.{" "}
              {confirming.price
                ? `It costs ${formatPlayerValue(confirming.price)} from your budget.`
                : "This one's free — your free use for the season."}{" "}
              You can&apos;t take it back, and you can&apos;t play another stratagem for that week.
            </p>
            <div className="confirm-actions">
              <button type="button" className="button-ghost" onClick={() => setConfirming(null)}>
                Cancel
              </button>
              <button type="button" className="button-primary" disabled={busy} onClick={play}>
                Play {confirming.title}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
