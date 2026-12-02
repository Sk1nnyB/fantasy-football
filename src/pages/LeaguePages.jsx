import { useEffect, useState } from "react";
import {
  ChevronDown,
  ClipboardList,
  CircleHelp,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  LEAGUE_NAME,
  SQUAD_SIZE,
  STARTER_COUNT,
  SUBSTITUTE_COUNT,
  SEASON_LENGTH_WEEKS,
  STARTING_BUDGET,
} from "../constants/league";
import {
  formatPlayerName,
  formatPlayerValue,
  getJerseyTextColor,
  getPlayerJerseyColor,
  getManagerWeekPoints,
} from "../utils/league";

/** @param {{ owned: import('../types/league').Player[], managers: import('../types/league').Manager[], displayName: string, teamValue: number, setPage: (page: string) => void }} props */
export function HomePage({
  owned,
  managers,
  displayName,
  teamValue,
  budget,
  week,
  seasonStatus,
  weeklyPoints,
  setPage,
}) {
  const [lineup, setLineup] = useState(() => owned.slice(0, SQUAD_SIZE));
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  useEffect(() => {
    setLineup((current) => {
      const available = new Map(owned.map((player) => [player.id, player]));
      const kept = current
        .filter((player) => available.has(player.id))
        .map((player) => available.get(player.id));
      const keptIds = new Set(kept.map((player) => player.id));
      return [...kept, ...owned.filter((player) => !keptIds.has(player.id))].slice(0, SQUAD_SIZE);
    });
  }, [owned]);

  const movePlayer = (sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    setLineup((current) => {
      const next = [...current];
      const sourceIndex = next.findIndex((player) => player.id === sourceId);
      const targetIndex = next.findIndex((player) => player.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      [next[sourceIndex], next[targetIndex]] = [next[targetIndex], next[sourceIndex]];
      return next;
    });
  };

  const starters = lineup.slice(0, STARTER_COUNT);
  const substitutes = lineup.slice(STARTER_COUNT, STARTER_COUNT + SUBSTITUTE_COUNT);
  const topThree = [...managers]
    .sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
    .slice(0, 3);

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

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">Make your changes BEFORE Tuesday</span>
          <h1>
            Good morning, {displayName.split(" ")[0]}
            <span className="welcome-period">.</span>
          </h1>
          <p>
            You have {owned.length} of {SQUAD_SIZE} players in your squad.
          </p>
        </div>
        <button className="button-primary" onClick={() => setPage("market")}>
          Find a signing <span>→</span>
        </button>
      </div>
      {seasonStatus.phase === "preseason" && (
        <div className="season-banner">
          <span className="season-banner-mark">
            <CircleHelp size={17} />
          </span>
          <span>
            <strong>Pre-season is underway</strong>
            <small>
              Week 1 begins{" "}
              {seasonStatus.startDate.toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
              })}
              . Build your squad before kickoff.
            </small>
          </span>
        </div>
      )}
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
        <div className="stat-block">
          <span className="stat-label">SQUAD</span>
          <strong>
            {owned.length}
            <small className="stat-denom"> / {SQUAD_SIZE}</small>
          </strong>
          <small>5 starters · 2 substitutes</small>
        </div>
        <div className="stat-block stat-deadline">
          <span className="stat-label">
            {week ? `WEEK ${week} POINTS` : "WEEK 1 POINTS"}
          </span>
          <strong>{weeklyPoints}</strong>
          <small>
            {week
              ? `of ${SEASON_LENGTH_WEEKS} weeks`
              : "Season starts in two weeks"}
          </small>
        </div>
      </div>
      <div className="home-grid">
        <section className="pitch-panel">
          <div className="section-head">
            <div>
              <span className="eyebrow">YOUR STARTING FIVE</span>
              <h2>The pitch</h2>
            </div>
            <button className="text-action" onClick={() => setPage("market")}>
              Manage squad <span>→</span>
            </button>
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
            {[
              starters.slice(0, 2),
              starters.slice(2, 4),
              starters.slice(4, 5),
            ].map((row, index) => (
              <div key={index} className="pitch-row">
                {row.map((player) => (
                  <div
                    key={player.id}
                    className={`pitch-player${draggingId === player.id ? " is-dragging" : ""}${dragOverId === player.id ? " is-drag-over" : ""}`}
                    draggable
                    onDragStart={(event) => startPlayerDrag(event, player)}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      if (draggingId !== player.id) setDragOverId(player.id);
                    }}
                    onDragLeave={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) setDragOverId(null);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }}
                    onDragEnd={finishPlayerDrag}
                    onDrop={(event) => {
                      event.preventDefault();
                      movePlayer(
                        event.dataTransfer.getData("text/player-id"),
                        player.id,
                      );
                      finishPlayerDrag();
                    }}
                  >
                    {(() => {
                      const jerseyColor = getPlayerJerseyColor(player);
                      return (
                        <span
                          className="shirt"
                          style={{
                            backgroundColor: jerseyColor,
                            color: getJerseyTextColor(jerseyColor),
                          }}
                        >
                          <b>{player.number || "·"}</b>
                        </span>
                      );
                    })()}
                    <span className="pitch-player-name">
                      {formatPlayerName(player.name)}
                    </span>
                    <span className="pitch-player-points">
                      <small>{player.points || "—"} pts</small>
                    </span>
                  </div>
                ))}
              </div>
            ))}
            {starters.length === 0 && (
              <div className="empty-pitch">
                Your first signing is waiting in the market.
              </div>
            )}
            <div className="pitch-overlay-label">{LEAGUE_NAME}</div>
          </div>
          <div className="pitch-legend">
            <span>
              <i className="legend-dot dot-green" /> Starting five
            </span>
            <span className="formation-label">5-A-SIDE</span>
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
                  className={`substitute-player${draggingId === player.id ? " is-dragging" : ""}${dragOverId === player.id ? " is-drag-over" : ""}`}
                  key={player.id}
                  draggable
                  onDragStart={(event) => startPlayerDrag(event, player)}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    if (draggingId !== player.id) setDragOverId(player.id);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setDragOverId(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }}
                  onDragEnd={finishPlayerDrag}
                  onDrop={(event) => {
                    event.preventDefault();
                    movePlayer(
                      event.dataTransfer.getData("text/player-id"),
                      player.id,
                    );
                    finishPlayerDrag();
                  }}
                >
                  {(() => {
                    const jerseyColor = getPlayerJerseyColor(player);
                    return (
                      <span
                        className="shirt"
                        style={{
                          backgroundColor: jerseyColor,
                          color: getJerseyTextColor(jerseyColor),
                        }}
                      >
                        <b>{player.number || "·"}</b>
                      </span>
                    );
                  })()}
                  <span>
                    <strong>{formatPlayerName(player.name)}</strong>
                    <small>{player.club}</small>
                  </span>
                </div>
              ))}
              {Array.from(
                { length: SUBSTITUTE_COUNT - substitutes.length },
                (_, index) => (
                  <div
                    className="substitute-player substitute-empty"
                    key={`empty-${index}`}
                  >
                    <span className="substitute-shirt">+</span>
                    <span>
                      <strong>Open spot</strong>
                      <small>Sign a player to fill</small>
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>
        </section>
        <aside className="right-rail">
          <section className="next-match season-status-panel">
            <span className="eyebrow">
              IN-HOUSE LEAGUE <b>·</b> {SEASON_LENGTH_WEEKS} WEEKS
            </span>
            <strong>
              {week
                ? `Week ${week} of ${SEASON_LENGTH_WEEKS}`
                : seasonStatus.phase === "complete"
                  ? "Season complete"
                  : "Pre-season"}
            </strong>
            <p>
              Every manager picks from the same player pool. Build your own
              squad and compete on points.
            </p>
            <button className="text-action" onClick={() => setPage("how")}>
              League rules <span>→</span>
            </button>
          </section>
          <section className="rail-section table-preview">
            <div className="section-head rail-heading">
              <div>
                <span className="eyebrow">THE RACE</span>
                <h2>League table</h2>
              </div>
              <button
                className="round-arrow"
                onClick={() => setPage("table")}
                aria-label="View league table"
              >
                ↗
              </button>
            </div>
            <div className="table-labels">
              <span>MANAGER</span>
              <span>PTS</span>
            </div>
            {topThree.map((manager, index) => (
              <div
                className={`mini-manager ${manager.name === displayName ? "you" : ""}`}
                key={manager.uid || manager.name}
              >
                <span className="rank">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className={`manager-avatar color-${index}`}>
                  {manager.name?.slice(0, 1) || "M"}
                </span>
                <span className="manager-name">
                  {manager.name || "Manager"}
                  {manager.name === displayName && <small>YOU</small>}
                </span>
                <strong>{manager.points || 0}</strong>
              </div>
            ))}
            <button className="full-link" onClick={() => setPage("table")}>
              Full standings <span>→</span>
            </button>
          </section>
        </aside>
      </div>
    </>
  );
}

/** @param {{ players: import('../types/league').Player[], owned: import('../types/league').Player[], squad: Record<string, import('../types/league').Acquisition>, budget: number, search: string, setSearch: (search: string) => void, onBuy: (player: import('../types/league').Player) => void, onSwap: (outgoing: import('../types/league').Player, incoming: import('../types/league').Player) => void, marketStatus: import('../types/league').MarketStatus }} props */
export function MarketPage({
  players,
  owned,
  squad,
  budget,
  search,
  setSearch,
  onBuy,
  onSwap,
  marketStatus,
}) {
  const [outgoingId, setOutgoingId] = useState("");
  const week = marketStatus.currentWeek || marketStatus.nextWeek || 1;
  const squadIsFull = owned.length >= SQUAD_SIZE;
  const outgoingPlayer = owned.find((player) => player.id === outgoingId);
  const visible = players;

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAKE YOUR MOVE</span>
          <h1>Squad & player pool</h1>
          <p>Complete your seven, then swap one player at a time.</p>
        </div>
        <span
          className={`market-window ${marketStatus.canTrade ? "" : "market-window-closed"}`}
        >
          <span className="live-dot" />{" "}
          {marketStatus.locked
            ? "CLOSED TODAY · TUESDAY"
            : marketStatus.phase === "complete"
              ? "SEASON COMPLETE"
              : "WINDOW OPEN"}
        </span>
      </div>
      {marketStatus.phase === "preseason" && (
        <div className="market-notice">
          Pre-season is open. Week 1 begins on{" "}
          {marketStatus.startDate.toLocaleDateString(undefined, {
            month: "long",
            day: "numeric",
          })}
          ; players bought now start scoring from Week 1.
        </div>
      )}
      {marketStatus.locked && (
        <div className="market-notice market-notice-closed">
          Transfers are paused every Tuesday. You can browse players, but buys
          and swaps reopen tomorrow.
        </div>
      )}
      <section className="my-squad-panel">
        <div className="my-squad-heading">
          <div>
            <span className="eyebrow">YOUR FANTASY SQUAD</span>
            <h2>
              {owned.length} / {SQUAD_SIZE} players{" "}
              <small>· {formatPlayerValue(budget)} budget</small>
            </h2>
          </div>
          <span className="squad-count">
            {squadIsFull
              ? "SQUAD COMPLETE"
              : `${SQUAD_SIZE - owned.length} OPEN PLACES`}
          </span>
        </div>
        <p className="swap-instruction">
          {squadIsFull
            ? "Choose one of your seven players to replace, then add a player from the pool. Your squad stays at seven."
            : `Add ${SQUAD_SIZE - owned.length} more player${SQUAD_SIZE - owned.length === 1 ? "" : "s"} to complete your squad. After that, transfers are one-for-one swaps.`}
        </p>
        <div className="my-squad-grid">
          {owned.map((player) => {
            const acquisition = squad[player.id];
            const difference =
              Number(player.value || 0) -
              Number(acquisition?.purchasePrice || 0);
            return (
              <button
                key={player.id}
                className={`squad-player-chip ${outgoingId === player.id ? "selected-for-swap" : ""}`}
                onClick={() =>
                  squadIsFull &&
                  setOutgoingId(outgoingId === player.id ? "" : player.id)
                }
                disabled={!squadIsFull || !marketStatus.canTrade}
              >
                <span className="squad-chip-copy">
                  <strong>{formatPlayerName(player.name)}</strong>
                  <small>
                    {player.club} · bought {formatPlayerValue(acquisition?.purchasePrice)}
                  </small>
                </span>
                <span
                  className={`squad-chip-gain ${difference >= 0 ? "positive" : "negative"}`}
                >
                  {formatDifference(difference)}
                </span>
              </button>
            );
          })}
          {Array.from(
            { length: Math.max(0, SQUAD_SIZE - owned.length) },
            (_, index) => (
              <div
                className="squad-player-chip squad-player-open"
                key={`open-${index}`}
              >
                <span className="substitute-shirt">+</span>
                <span className="squad-chip-copy">
                  <strong>Open squad place</strong>
                  <small>Choose a player below</small>
                </span>
              </div>
            ),
          )}
        </div>
        {outgoingPlayer && (
          <div className="swap-selected">
            Replacing <strong>{formatPlayerName(outgoingPlayer.name)}</strong> for up to{" "}
            {formatPlayerValue(
              Number(budget || 0) + Number(outgoingPlayer.value || 0),
            )}
            . Select a player below to confirm the swap.
          </div>
        )}
      </section>
      <div className="market-toolbar">
        <label className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search players or clubs"
          />
        </label>
        <span className="results-count">
          {visible.length} players available
        </span>
      </div>
      {visible.length ? (
        <div className="market-grid">
          {visible.map((player, index) => (
            <article className="player-card" key={player.id}>
              <div className={`player-card-banner banner-${index % 4}`}>
                <span className="player-number">
                  {String(player.number || "00").padStart(2, "0")}
                </span>
                <span className="player-card-silhouette">
                  {player.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <span className="player-club-mark">
                  {player.club?.slice(0, 3).toUpperCase()}
                </span>
              </div>
              <div className="player-card-body">
                <span className="card-owner">
                  {player.club || "Independent"} <span>·</span>{" "}
                  {player.ownerName || "League manager"}
                </span>
                <h3>{formatPlayerName(player.name)}</h3>
                <div className="player-metrics">
                  <span>
                    <small>VALUE</small>
                    <strong>{formatPlayerValue(player.value)}</strong>
                  </span>
                  <span>
                    <small>FORM</small>
                    <strong className="form-mark">{player.form || "—"}</strong>
                  </span>
                  <span>
                    <small>POINTS</small>
                    <strong>{player.weeklyPoints?.[week] || "0"}</strong>
                  </span>
                </div>
                <button
                  className="button-primary card-buy"
                  onClick={() => {
                    if (squadIsFull && outgoingPlayer)
                      onSwap(outgoingPlayer, player);
                    else if (!squadIsFull) onBuy(player);
                  }}
                  disabled={
                    !marketStatus.canTrade || (squadIsFull && !outgoingPlayer)
                  }
                >
                  {squadIsFull
                    ? outgoingPlayer
                      ? "Confirm swap"
                      : "Choose player to replace"
                    : `Buy · ${formatPlayerValue(player.value)}`}{" "}
                  <Plus size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <Search size={22} />
          </span>
          <h2>No available players</h2>
          <p>
            {squadIsFull
              ? "Your squad is complete. Check back when the pool changes."
              : "Ask an admin to add players to the pool so you can complete your squad."}
          </p>
        </div>
      )}
    </>
  );
}

/** @param {{ managers: import('../types/league').Manager[], week: number | null }} props */
export function TablePage({ managers, week }) {
  const sorted = [...managers].sort(
    (a, b) => Number(b.points || 0) - Number(a.points || 0),
  );
  const weekCount = week ? Math.min(week, SEASON_LENGTH_WEEKS) : 0;
  const tableColumns = `65px minmax(190px,1.5fr) minmax(170px,1.2fr) repeat(${SEASON_LENGTH_WEEKS}, 54px) 90px`;

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ALL TO PLAY FOR</span>
          <h1>League table</h1>
          <p>Points from players you owned in each gameweek count for you.</p>
        </div>
        <span className="table-gameweek">
          {week ? `AFTER WEEK ${week}` : "PRE-SEASON"}
        </span>
      </div>
      <div className="standings-table">
        <div className="standings-head" style={{ gridTemplateColumns: tableColumns }}>
          <span>POS</span>
          <span>MANAGER</span>
          <span>CLUB</span>
          {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
            const weekNumber = index + 1;
            return (
              <span
                className={weekNumber > weekCount ? "standing-week standing-week-future" : "standing-week"}
                key={weekNumber}
              >
                W{weekNumber}
              </span>
            );
          })}
          <span>POINTS</span>
        </div>
        {sorted.map((manager, index) => (
          <div
            className={`standing-row ${index === 0 ? "first-place" : ""}`}
            key={manager.uid || manager.name}
            style={{ gridTemplateColumns: tableColumns }}
          >
            <span className="standing-rank">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="standing-person">
              <span className={`manager-avatar color-${index % 3}`}>
                {manager.name?.slice(0, 1) || "M"}
              </span>
              <strong>{manager.name || "Manager"}</strong>
            </span>
            <span className="standing-club">
              {manager.club || "Sunday League FC"}
            </span>
            {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
              const weekNumber = index + 1;
              const weeklyPoints = weekNumber <= weekCount
                ? getManagerWeekPoints(players, manager, weekNumber)
                : null;
              return (
                <strong
                  className={weeklyPoints == null ? "standing-week standing-week-future" : "standing-week"}
                  key={weekNumber}
                >
                  {weeklyPoints == null ? "—" : weeklyPoints}
                </strong>
              );
            })}
            <strong className="standing-points">
              {manager.points || 0}
              <small> pts</small>
            </strong>
          </div>
        ))}
      </div>
    </>
  );
}

/** @param {{ players: import('../types/league').Player[], managers: import('../types/league').Manager[], onSave: (event: React.FormEvent<HTMLFormElement>) => void, onRemove: (player: import('../types/league').Player) => void, onUpdateWeek: (player: import('../types/league').Player, week: number, value: number, points: number) => void, week: number }} props */
export function AdminPage({
  players,
  managers,
  onSave,
  onRemove,
  onUpdateWeek,
  week,
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LEAGUE MANAGEMENT</span>
          <h1>Admin data</h1>
          <p>
            Add the shared player pool and enter each week's values and points.
          </p>
        </div>
        <span className="admin-badge">
          <ShieldCheck size={16} /> ADMIN ACCESS
        </span>
      </div>
      <div className="admin-layout">
        <section className="admin-form-panel">
          <div className="admin-panel-head">
            <span className="admin-icon">
              <ClipboardList size={18} />
            </span>
            <div>
              <h2>Add a player</h2>
              <p>New players are added to the league pool.</p>
            </div>
          </div>
          <form className="player-form" onSubmit={onSave}>
            <label>
              Player name
              <input name="name" placeholder="e.g. Morgan Hayes" required />
            </label>
            <div className="form-two">
              <label>
                Shirt number
                <input
                  name="number"
                  type="number"
                  min="1"
                  max="99"
                  placeholder="10"
                />
              </label>
              <label>
                Club
                <input name="club" placeholder="e.g. Northside FC" required />
              </label>
            </div>
            <label>
              Value (£m)
              <input
                name="value"
                type="number"
                min="0"
                step="0.1"
                placeholder="8.5"
                required
              />
            </label>
            <label>
              <small>
                New players are available to every manager. Each manager buys
                into their own squad using their own budget.
              </small>
            </label>
            <button className="button-primary admin-submit" type="submit">
              <Plus size={17} /> Add to league
            </button>
          </form>
        </section>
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
            <div className="database-player" key={player.id}>
              <div className="database-row">
                <span className="db-player-name">
                  <strong>{formatPlayerName(player.name)}</strong>
                  <small>
                    {player.club} · {formatPlayerValue(player.value)}
                  </small>
                </span>
                <button
                  className="icon-button remove-player"
                  aria-label={
                    player.ownerUid ||
                    (player.ownerUids || []).length > 0 ||
                    managers.some((manager) => manager.squad?.[player.id])
                      ? `${player.name} is in a squad`
                      : `Remove ${player.name}`
                  }
                  title={
                    player.ownerUid ||
                    (player.ownerUids || []).length > 0 ||
                    managers.some((manager) => manager.squad?.[player.id])
                      ? "Swap this player out of every squad before deleting"
                      : "Delete player"
                  }
                  disabled={Boolean(
                    player.ownerUid ||
                    (player.ownerUids || []).length > 0 ||
                    managers.some((manager) => manager.squad?.[player.id]),
                  )}
                  onClick={() => onRemove(player)}
                >
                  <X size={16} />
                </button>
              </div>
              <form
                className="weekly-player-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  onUpdateWeek(
                    player,
                    week,
                    Number(form.get("value")),
                    Number(form.get("points")),
                  );
                }}
              >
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
                    step="1"
                    defaultValue={player.weeklyPoints?.[week] || 0}
                    required
                  />
                </label>
                <button className="button-small" type="submit">
                  Save week
                </button>
              </form>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

/** @param {{ marketStatus: import('../types/league').MarketStatus }} props */
export function HowItWorksPage({ marketStatus }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">THE HOUSE RULES</span>
          <h1>How this works</h1>
          <p>A ten-week fantasy league built around your Tuesday kickabout.</p>
        </div>
        <span className="table-gameweek">£100M STARTING BUDGET</span>
      </div>
      <div className="how-grid">
        <article className="how-item">
          <span className="how-number">01</span>
          <h2>One team, your own fantasy squad</h2>
          <p>
            We all play for the same in-house team. Every manager builds a
            personal squad of five starters and two substitutes from the shared
            player pool. Player positions are just labels on the pitch.
          </p>
        </article>
        <article className="how-item">
          <span className="how-number">02</span>
          <h2>Ten weeks, starting soon</h2>
          <p>
            Pre-season is open now. Week 1 begins December 16, 2026, and the
            season runs for ten weeks. Points are entered for each player each
            week.
          </p>
        </article>
        <article className="how-item">
          <span className="how-number">03</span>
          <h2>Start with £100m</h2>
          <p>
            Each manager gets their own £100m budget. A swap uses the outgoing
            player's current value against the incoming player's value, so price
            changes increase or reduce your remaining budget.
          </p>
        </article>
        <article className="how-item">
          <span className="how-number">04</span>
          <h2>Points start when you buy</h2>
          <p>
            A player's points count for your squad only from the week you
            acquire them onward. A pre-season purchase starts scoring in Week 1.
            Earlier weeks are never added retroactively.
          </p>
        </article>
        <article className="how-item">
          <span className="how-number">05</span>
          <h2>Transfers pause on Tuesdays</h2>
          <p>
            You can add players or swap on every other day. The market locks for
            all of Tuesday, then reopens Wednesday.
          </p>
        </article>
        <article className="how-item">
          <span className="how-number">06</span>
          <h2>Transfers are one-for-one</h2>
          <p>
            Fill your seven places during pre-season. After that, choose one
            player to replace and one player to bring in. The outgoing player
            returns to the pool; nobody else's squad changes.
          </p>
        </article>
      </div>
      <div
        className={`market-notice ${marketStatus.canTrade ? "" : "market-notice-closed"}`}
      >
        {marketStatus.locked
          ? "The transfer market is closed today and reopens tomorrow."
          : marketStatus.phase === "preseason"
            ? `Pre-season is open. Week 1 starts in ${marketStatus.daysUntilStart} days.`
            : marketStatus.phase === "complete"
              ? "This season is complete."
              : `The market is open. You are currently in Week ${marketStatus.currentWeek}.`}
      </div>
    </>
  );
}

function formatDifference(amount) {
  const difference = Number(amount || 0);
  const formatted = formatPlayerValue(Math.abs(difference));
  return difference >= 0 ? `+${formatted}` : `−${formatted}`;
}
