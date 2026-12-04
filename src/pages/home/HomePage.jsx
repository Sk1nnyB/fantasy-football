import { useRef, useState } from "react";
import { CircleHelp, ChevronDown, ChevronUp, Download } from "lucide-react";
import { LEAGUE_NAME, SQUAD_SIZE, STARTER_COUNT, SUBSTITUTE_COUNT, SEASON_LENGTH_WEEKS, STARTING_BUDGET } from "../../constants/league";
import { formatPlayerName, formatPlayerValue, getJerseyTextColor, getPlayerJerseyColor } from "../../utils/league";
import { PITCH_LAYOUT, FORMATIONS, DEFAULT_FORMATION } from "./constants/home";
import useLineup from "./hooks/useLineup";
import { splitLineup } from "./utils/lineup";
import "./home.css";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export default function HomePage({ owned, managers, displayName, teamValue, budget, week, seasonStatus, weeklyPoints, setPage, formation, lineupOrder, onFormationChange, onLineupChange }) {
  const { lineup, movePlayer } = useLineup(owned, { savedOrder: lineupOrder, onOrderChange: onLineupChange });
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [swapSelection, setSwapSelection] = useState(null);
  const [exporting, setExporting] = useState(false);
  const pitchRef = useRef(null);
  const currentFormation = FORMATIONS[formation] ? formation : DEFAULT_FORMATION;
  const pitchLayout = FORMATIONS[currentFormation].layout;

  const { starters, substitutes } = splitLineup(lineup, STARTER_COUNT, SUBSTITUTE_COUNT);
  const topThree = [...managers].sort((a, b) => Number(b.points || 0) - Number(a.points || 0)).slice(0, 3);

  const startPlayerDrag = (event, player) => {
    event.dataTransfer.setData("text/player-id", player.id);
    event.dataTransfer.effectAllowed = "move";
    setDraggingId(player.id);
    const ghost = document.createElement("div");
    ghost.className = "lineup-drag-ghost";
    const jerseyColor = getPlayerJerseyColor(player);
    const shirt = document.createElement("span");
    shirt.className = "lineup-drag-shirt";
    shirt.style.backgroundColor = jerseyColor;
    shirt.style.color = getJerseyTextColor(jerseyColor);
    shirt.textContent = player.number || "·";
    const copy = document.createElement("span");
    const name = document.createElement("strong");
    const action = document.createElement("small");
    name.textContent = formatPlayerName(player.name);
    action.textContent = "Move player";
    copy.append(name, action);
    ghost.append(shirt, copy);
    document.body.appendChild(ghost);
    event.dataTransfer.setDragImage(ghost, 24, 24);
    window.setTimeout(() => ghost.remove(), 0);
  };

  const finishPlayerDrag = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  const handleSwapTap = (playerId) => {
    if (!swapSelection) {
      setSwapSelection(playerId);
    } else if (swapSelection === playerId) {
      setSwapSelection(null);
    } else {
      movePlayer(swapSelection, playerId);
      setSwapSelection(null);
    }
  };

  const exportTeam = async () => {
    if (exporting || !pitchRef.current) return;
    setExporting(true);
    try {
      let h2c = window.__html2canvas;
      if (!h2c) {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
          s.onload = () => { h2c = window.html2canvas; window.__html2canvas = h2c; resolve(); };
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      const el = pitchRef.current;
      const canvas = await h2c(el, { backgroundColor: "#1a1a2e", scale: 2, useCORS: true });
      const link = document.createElement("a");
      link.download = "my-team.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Export failed:", err);
      alert("Could not export team image. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="welcome-row">
        <div><span className="eyebrow">FILL BEFORE TUESDAY</span><h1>Good {getGreeting()}, {displayName.split(" ")[0]}<span className="welcome-period">.</span></h1><p>Swap players, see your budget, count your points.</p></div>
        <button className="button-primary" onClick={() => setPage("market")}>Find a signing <span>→</span></button>
      </div>
      {seasonStatus.phase === "preseason" && (
        <div className="season-banner"><span className="season-banner-mark"><CircleHelp size={17} /></span><span><strong>Pre-season is underway</strong><small>Week 1 begins {seasonStatus.startDate.toLocaleDateString(undefined, { month: "long", day: "numeric" })}. Build your squad before kickoff.</small></span></div>
      )}
      <div className="stat-strip">
        <div className="stat-block"><span className="stat-label">SQUAD VALUE</span><strong>{formatPlayerValue(teamValue)}</strong><small>Current market value</small></div>
        <div className="stat-block"><span className="stat-label">AVAILABLE BUDGET</span><strong>{formatPlayerValue(budget ?? STARTING_BUDGET)}</strong><small>£100.0m starting budget</small></div>
        <div className={`stat-block ${owned.length < SQUAD_SIZE ? "stat-block-incomplete" : ""}`}><span className="stat-label">SQUAD</span><strong>{owned.length}<small className="stat-denom"> / {SQUAD_SIZE}</small></strong><small>{owned.length < SQUAD_SIZE ? `You won't score points until you have ${SQUAD_SIZE} players` : "5 starters · 2 substitutes"}</small></div>
        <div className="stat-block stat-deadline"><span className="stat-label">{week ? `WEEK ${week} POINTS` : "WEEK 1 POINTS"}</span><strong>{weeklyPoints}</strong><small>{week ? `of ${SEASON_LENGTH_WEEKS} weeks` : "Season starts in two weeks"}</small></div>
      </div>
      <div className="home-grid">
        <section className="pitch-panel" ref={pitchRef}>
          <div className="section-head"><div><span className="eyebrow">YOUR STARTING FIVE</span><h2>The pitch</h2></div><div className="section-head-actions"><button className="export-btn" onClick={exportTeam} disabled={exporting} aria-label="Export team as image"><Download size={16} />{exporting ? "Exporting…" : "Export"}</button><button className="text-action" onClick={() => setPage("market")}>Manage squad <span>→</span></button></div></div>
          <div className="pitch">
            <div className="pitch-lines"><span className="halfway-line" /><span className="center-circle" /><span className="penalty-box penalty-top" /><span className="penalty-box penalty-bottom" /><span className="goal goal-top" /><span className="goal goal-bottom" /></div>
            {pitchLayout.map(([start, end]) => starters.slice(start, end)).map((row, index) => (
              <div key={index} className="pitch-row">{row.map((player) => (
                <div key={player.id} className={`pitch-player${draggingId === player.id ? " is-dragging" : ""}${dragOverId === player.id ? " is-drag-over" : ""}`} draggable
                  onDragStart={(event) => startPlayerDrag(event, player)} onDragEnter={(event) => { event.preventDefault(); if (draggingId !== player.id) setDragOverId(player.id); }}
                  onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOverId(null); }} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDragEnd={finishPlayerDrag}
                  onDrop={(event) => { event.preventDefault(); movePlayer(event.dataTransfer.getData("text/player-id"), player.id); finishPlayerDrag(); }}>
                  {(() => { const jerseyColor = getPlayerJerseyColor(player); return <span className="shirt" style={{ backgroundColor: jerseyColor, color: getJerseyTextColor(jerseyColor) }}><b>{player.number || "·"}</b></span>; })()}
                  <span className="pitch-player-name">{formatPlayerName(player.name)}</span><span className="pitch-player-points"><small>{player.points || "—"} pts · {formatPlayerValue(player.value)}</small></span>
                  <button type="button" className={`swap-btn swap-to-bench${swapSelection === player.id ? " swap-selected" : ""}`} aria-label={`Swap ${formatPlayerName(player.name)}`} onClick={(e) => { e.stopPropagation(); handleSwapTap(player.id); }}><ChevronDown size={12} /></button>
                </div>
              ))}</div>
            ))}
            {starters.length === 0 && <div className="empty-pitch">Your first signing is waiting in the market.</div>}
            <div className="pitch-overlay-label">{LEAGUE_NAME}</div>
          </div>
          <div className="pitch-legend"><span><i className="legend-dot dot-green" /> Starting five</span><label className="formation-select"><span>FORMATION</span><select value={currentFormation} onChange={(event) => onFormationChange?.(event.target.value)}>{Object.entries(FORMATIONS).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}</select></label></div>
          <div className="substitutes">
            <div className="substitutes-heading"><span>SUBSTITUTES</span><small>{substitutes.length} / {SUBSTITUTE_COUNT}</small></div>
            <div className="substitute-list">
              {substitutes.map((player) => (
                <div className={`substitute-player${draggingId === player.id ? " is-dragging" : ""}${dragOverId === player.id ? " is-drag-over" : ""}`} key={player.id} draggable
                  onDragStart={(event) => startPlayerDrag(event, player)} onDragEnter={(event) => { event.preventDefault(); if (draggingId !== player.id) setDragOverId(player.id); }} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDragEnd={finishPlayerDrag}
                  onDrop={(event) => { event.preventDefault(); movePlayer(event.dataTransfer.getData("text/player-id"), player.id); finishPlayerDrag(); }}>
                  {(() => { const jerseyColor = getPlayerJerseyColor(player); return <span className="shirt" style={{ backgroundColor: jerseyColor, color: getJerseyTextColor(jerseyColor) }}><b>{player.number || "·"}</b></span>; })()}
                  <span><strong>{formatPlayerName(player.name)}</strong><small>{player.club} · {formatPlayerValue(player.value)}</small></span>
                  <button type="button" className={`swap-btn swap-to-pitch${swapSelection === player.id ? " swap-selected" : ""}`} aria-label={`Swap ${formatPlayerName(player.name)}`} onClick={(e) => { e.stopPropagation(); handleSwapTap(player.id); }}><ChevronUp size={12} /></button>
                </div>
              ))}
              {Array.from({ length: SUBSTITUTE_COUNT - substitutes.length }, (_, index) => <div className="substitute-player substitute-empty" key={`empty-${index}`}><span className="substitute-shirt">+</span><span><strong>Open spot</strong><small>Sign a player to fill</small></span></div>)}
            </div>
          </div>
        </section>
        <aside className="right-rail">
          <section className={`next-match season-status-panel${week && seasonStatus.phase !== "preseason" && seasonStatus.phase !== "complete" ? " season-active" : ""}`}>
            <span className="eyebrow">
              {week && seasonStatus.phase !== "preseason" && seasonStatus.phase !== "complete"
                ? <>SEASON 1 <b>·</b> {SEASON_LENGTH_WEEKS} WEEKS <b>·</b> <span className="status-live">ACTIVE</span></>
                : <>IN-HOUSE LEAGUE <b>·</b> {SEASON_LENGTH_WEEKS} WEEKS</>}
            </span>
            <strong>{week ? `Week ${week} of ${SEASON_LENGTH_WEEKS}` : seasonStatus.phase === "complete" ? "Season complete" : "Pre-season"}</strong>
            <p>Every manager picks from the same player pool. Build your own squad and compete on points.</p>
            <button className="text-action" onClick={() => setPage("how")}>League rules <span>→</span></button>
          </section>
          <section className="rail-section table-preview"><div className="section-head rail-heading"><div><span className="eyebrow">THE RACE</span><h2>League table</h2></div><button className="round-arrow" onClick={() => setPage("table")} aria-label="View league table">↗</button></div>
            <div className="table-labels"><span>MANAGER</span><span>PTS</span></div>
            {topThree.map((manager, index) => <div className={`mini-manager ${manager.name === displayName ? "you" : ""}`} key={manager.uid || manager.name}><span className="rank">{String(index + 1).padStart(2, "0")}</span><span className={`manager-avatar color-${index}`}>{manager.name?.slice(0, 1) || "M"}</span><span className="manager-name">{manager.name || "Manager"}{manager.name === displayName && <small>YOU</small>}</span><strong>{manager.points || 0}</strong></div>)}
            <button className="full-link" onClick={() => setPage("table")}>Full standings <span>→</span></button>
          </section>
        </aside>
      </div>
    </>
  );
}
