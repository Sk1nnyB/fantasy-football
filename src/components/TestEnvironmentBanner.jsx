import { FlaskConical, Lock, LockOpen, RotateCcw } from "lucide-react";
import "./test-environment-banner.css";

/**
 * Shown on every page of the test environment, so it's never mistaken for
 * the real league. Lets testers try the Tuesday lock and start again.
 */
export default function TestEnvironmentBanner({
  groupName,
  currentWeek,
  playedWeeks,
  locked,
  onToggleLock,
  onReset,
}) {
  return (
    <div className="test-banner" role="note">
      <span className="test-banner-label">
        <FlaskConical size={15} />
        <strong>Test environment</strong>
        <span>
          {groupName} · stuck after week {playedWeeks}&apos;s game, week {currentWeek} next ·
          changes aren&apos;t saved
        </span>
      </span>
      <span className="test-banner-actions">
        <button type="button" onClick={onToggleLock}>
          {locked ? <LockOpen size={14} /> : <Lock size={14} />}
          {locked ? "Unlock market" : "Lock like a Tuesday"}
        </button>
        <button type="button" onClick={onReset}>
          <RotateCcw size={14} /> Reset data
        </button>
      </span>
    </div>
  );
}
