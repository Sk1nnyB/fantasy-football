import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Download } from "lucide-react";
import { LEAGUE_NAME, SUBSTITUTE_COUNT } from "../../../constants/league";
import { FORMATIONS } from "../../../constants/formations";
import { formatPlayerName, formatPlayerValue } from "../../../domain/format";
import { getPitchRows, resolveFormation, splitLineup } from "../../../domain/lineup";
import PlayerShirt from "../../../components/PlayerShirt";
import usePlayerDrag from "../hooks/usePlayerDrag";
import useTapSwap from "../hooks/useTapSwap";
import { exportElementAsImage } from "../utils/exportTeamImage";

/**
 * The manager's pitch and bench. Drag, or tap two players, to swap them.
 * While `locked` (Tuesdays) the line-up and formation are read-only.
 */
export default function PitchPanel({
  lineup,
  movePlayer,
  locked = false,
  formation,
  onFormationChange,
  onManageSquad,
  onSelectPlayer,
}) {
  const pitchRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const { dragProps, dragClass } = usePlayerDrag(movePlayer);
  const tapSwap = useTapSwap(movePlayer);
  const currentFormation = resolveFormation(formation);
  const { starters, substitutes } = splitLineup(lineup);

  const exportTeam = async () => {
    if (exporting || !pitchRef.current) return;
    setExporting(true);
    try {
      await exportElementAsImage(pitchRef.current);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Could not export team image. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // Click (or Enter/Space) a player to see their details; drag to swap.
  const playerProps = (player) => ({
    ...(locked ? {} : dragProps(player)),
    ...(onSelectPlayer && {
      role: "button",
      tabIndex: 0,
      "aria-label": `View ${player.name} details`,
      onClick: () => onSelectPlayer(player),
      onKeyDown: (event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelectPlayer(player);
      },
    }),
  });

  const swapButton = (player, direction) =>
    !locked && (
      <button
        type="button"
        className={`swap-btn ${direction === "down" ? "swap-to-bench" : "swap-to-pitch"}${tapSwap.selectedId === player.id ? " swap-selected" : ""}`}
        aria-label={`Swap ${formatPlayerName(player.name)}`}
        onClick={(event) => {
          event.stopPropagation();
          tapSwap.tap(player.id);
        }}
      >
        {direction === "down" ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
      </button>
    );

  return (
    <section className="pitch-panel" ref={pitchRef}>
      <div className="section-head">
        <div>
          <span className="eyebrow">YOUR STARTING FIVE</span>
          <h2>The pitch</h2>
        </div>
        <div className="section-head-actions">
          <button
            className="export-btn"
            onClick={exportTeam}
            disabled={exporting}
            aria-label="Export team as image"
          >
            <Download size={16} />
            {exporting ? "Exporting…" : "Export"}
          </button>
          <button className="text-action" onClick={onManageSquad}>
            Manage squad <span>→</span>
          </button>
        </div>
      </div>
      <div className="pitch">
        <div className="pitch-lines">
          <span className="halfway-line" />
          <span className="center-circle" />
          <span className="penalty-box penalty-top" />
          <span className="penalty-box penalty-bottom" />
          <span className="goal goal-top" />
          <span className="goal goal-bottom" />
        </div>
        {getPitchRows(starters, currentFormation).map((row, index) => (
          <div key={index} className="pitch-row">
            {row.map((player) => (
              <div
                key={player.id}
                className={`pitch-player${dragClass(player)}`}
                {...playerProps(player)}
              >
                <PlayerShirt player={player} />
                <span className="pitch-player-name">{formatPlayerName(player.name)}</span>
                <span className="pitch-player-points">
                  <small>
                    {player.points || "—"} pts · {formatPlayerValue(player.value)}
                  </small>
                </span>
                {swapButton(player, "down")}
              </div>
            ))}
          </div>
        ))}
        {starters.length === 0 && (
          <div className="empty-pitch">Your first signing is waiting in the market.</div>
        )}
        <div className="pitch-overlay-label">{LEAGUE_NAME}</div>
      </div>
      <div className="pitch-legend">
        <span>
          <i className="legend-dot dot-green" /> Starting five
        </span>
        {locked && <span className="lineup-locked">Line-up locked on Tuesdays</span>}
        <label className="formation-select">
          <span>FORMATION</span>
          <select
            value={currentFormation}
            disabled={locked}
            onChange={(event) => onFormationChange?.(event.target.value)}
          >
            {Object.entries(FORMATIONS).map(([key, option]) => (
              <option key={key} value={key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="substitutes">
        <div className="substitutes-heading">
          <span>SUBSTITUTES</span>
          <small>
            {substitutes.length} / {SUBSTITUTE_COUNT}
          </small>
        </div>
        <div className="substitute-list">
          {substitutes.map((player) => (
            <div
              key={player.id}
              className={`substitute-player${dragClass(player)}`}
              {...playerProps(player)}
            >
              <PlayerShirt player={player} />
              <span>
                <strong>{formatPlayerName(player.name)}</strong>
                <small>
                  {player.club} · {formatPlayerValue(player.value)}
                </small>
              </span>
              {swapButton(player, "up")}
            </div>
          ))}
          {Array.from({ length: SUBSTITUTE_COUNT - substitutes.length }, (_, index) => (
            <div className="substitute-player substitute-empty" key={`empty-${index}`}>
              <span className="substitute-shirt">+</span>
              <span>
                <strong>Open spot</strong>
                <small>Sign a player to fill</small>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
