import { useState } from "react";
import { ArrowUpDown, Grid2X2, Plus, Search, Table2 } from "lucide-react";
import { SQUAD_SIZE } from "../../constants/league";
import { formatPlayerName, formatPlayerValue, formatValueDifference, getPlayerForm, getPlayerPickRate } from "../../utils/league";
import "./market.css";

const MARKET_COPY = {
  emptyFull: "Choose a player to replace before confirming a swap.",
  emptyIncomplete: "Buy a player to fill your open squad places.",
};

const SORT_OPTIONS = [
  { key: "name", label: "Name" },
  { key: "value", label: "Value" },
  { key: "points", label: "Points" },
  { key: "form", label: "Form" },
  { key: "pickRate", label: "Pick %" },
];

function sortPlayers(list, sortKey, sortAsc, week, managers) {
  if (!sortKey) return list;
  const sorted = [...list].sort((a, b) => {
    switch (sortKey) {
      case "name": return (a.name || "").localeCompare(b.name || "");
      case "value": return Number(a.value || 0) - Number(b.value || 0);
      case "points": return Number(a.weeklyPoints?.[week] || 0) - Number(b.weeklyPoints?.[week] || 0);
      case "form": return Number(getPlayerForm(a) || 0) - Number(getPlayerForm(b) || 0);
      case "pickRate": return Number(getPlayerPickRate(a, managers) || 0) - Number(getPlayerPickRate(b, managers) || 0);
      default: return 0;
    }
  });
  return sortAsc ? sorted : sorted.reverse();
}

export default function MarketPage({ players, managers = [], owned, squad, budget, search, setSearch, onBuy, onSell, onSwap, marketStatus, weeklyTransfer, onSelectPlayer }) {
  const [outgoingId, setOutgoingId] = useState("");
  const outgoingPlayer = owned.find((player) => player.id === outgoingId) || null;
  const [sortKey, setSortKey] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState("cards");
  const week = marketStatus.currentWeek || marketStatus.nextWeek || 1;
  const sortedPlayers = sortPlayers(players, sortKey, sortAsc, week, managers);
  const squadIsFull = owned.length >= SQUAD_SIZE;
  const inSeason = marketStatus.phase === "season" && week > 0;
  const hasUsedTransfer = inSeason && weeklyTransfer?.week === week;
  const previousIncomingPlayer = hasUsedTransfer
    ? owned.find((p) => p.id === weeklyTransfer.incomingId)
    : null;

  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">MAKE YOUR MOVE</span><h1>Squad & player pool</h1><p>Complete your seven, then swap one player at a time.</p></div><span className={`market-window ${marketStatus.canTrade ? "" : "market-window-closed"}`}><span className="live-dot" /> {marketStatus.locked ? "CLOSED TODAY · TUESDAY" : marketStatus.phase === "complete" ? "SEASON COMPLETE" : "WINDOW OPEN"}</span></div>
      {marketStatus.phase === "preseason" && <div className="market-notice">Pre-season is open. Week 1 begins on {marketStatus.startDate.toLocaleDateString(undefined, { month: "long", day: "numeric" })}; players bought now start scoring from Week 1.</div>}
      {marketStatus.locked && <div className="market-notice market-notice-closed">Transfers are paused every Tuesday. You can browse players, but buys and swaps reopen tomorrow.</div>}
      <section className={`my-squad-panel ${squadIsFull ? "" : "my-squad-incomplete"}`}>
        <div className="my-squad-heading"><div><span className="eyebrow">YOUR FANTASY SQUAD</span><h2><span className="squad-size-count">{owned.length} / {SQUAD_SIZE} players</span> <small>· {formatPlayerValue(budget)} budget</small></h2></div><span className="squad-count">{squadIsFull ? "SQUAD COMPLETE" : `${SQUAD_SIZE - owned.length} OPEN PLACES`}</span></div>
        {!squadIsFull && <p className="squad-incomplete-warning" role="status">Your squad has {owned.length} of {SQUAD_SIZE} players. You won't score points until you have {SQUAD_SIZE}.</p>}
        <p className="swap-instruction">Sell a player to open a squad place, or choose a player to replace when your squad is full. Selling adds the player's current value to your budget.</p>
        <div className="my-squad-grid">
          {owned.map((player) => {
            const acquisition = squad[player.id];
            const difference = Number(player.value || 0) - Number(acquisition?.purchasePrice || 0);
            return (
              <div
                key={player.id}
                className={`squad-player-row ${outgoingId === player.id ? "selected-for-swap" : ""} ${hasUsedTransfer && player.id === weeklyTransfer.incomingId ? "weekly-transfer-in" : ""}`}
              >
                <button
                  type="button"
                  className="squad-player-chip"
                  onClick={() => {
                    if (!squadIsFull || !marketStatus.canTrade) return;
                    if (hasUsedTransfer && player.id !== weeklyTransfer.incomingId) return;
                    setOutgoingId(outgoingId === player.id ? "" : player.id);
                  }}
                  disabled={!squadIsFull || !marketStatus.canTrade || (hasUsedTransfer && player.id !== weeklyTransfer.incomingId)}
                >
                  <span className="squad-chip-copy">
                    <strong>{formatPlayerName(player.name)}</strong>
                    <small>{player.club} · bought {formatPlayerValue(acquisition?.purchasePrice)}{hasUsedTransfer && player.id === weeklyTransfer.incomingId ? " · swapped in this week" : ""}</small>
                  </span>
                  <span className={`squad-chip-gain ${difference >= 0 ? "positive" : "negative"}`}>{formatValueDifference(difference)}</span>
                </button>
                <button
                  type="button"
                  className="sell-player-button"
                  disabled={!marketStatus.canTrade}
                  onClick={() => {
                    setOutgoingId("");
                    onSell(player);
                  }}
                  aria-label={`Sell ${player.name}`}
                >
                  Sell · {formatPlayerValue(player.value)}
                </button>
              </div>
            );
          })}
          {Array.from({ length: Math.max(0, SQUAD_SIZE - owned.length) }, (_, index) => <div className="squad-player-chip squad-player-open" key={`open-${index}`}><span className="substitute-shirt">+</span><span className="squad-chip-copy"><strong>Open squad place</strong><small>Choose a player below</small></span></div>)}
        </div>
        {outgoingPlayer && <div className="swap-selected">Replacing <strong>{formatPlayerName(outgoingPlayer.name)}</strong> for up to {formatPlayerValue(Number(budget || 0) + Number(outgoingPlayer.value || 0))}. Select a player below to confirm the swap.</div>}
      </section>
      <div className="market-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search players or clubs" /></label><div className="sort-controls"><ArrowUpDown size={14} />{SORT_OPTIONS.map((option) => <button key={option.key} className={`sort-btn ${sortKey === option.key ? "sort-active" : ""}`} onClick={() => { if (sortKey === option.key) setSortAsc(!sortAsc); else { setSortKey(option.key); setSortAsc(option.key === "name"); } }}>{option.label}{sortKey === option.key ? (sortAsc ? " ↑" : " ↓") : ""}</button>)}</div><div className="view-toggle" aria-label="Player view"><button type="button" className={viewMode === "cards" ? "active" : ""} onClick={() => setViewMode("cards")} aria-label="Card view" title="Card view"><Grid2X2 size={15} /></button><button type="button" className={viewMode === "table" ? "active" : ""} onClick={() => setViewMode("table")} aria-label="Table view" title="Table view"><Table2 size={15} /></button></div><span className="results-count">{players.length} players available</span></div>
      {sortedPlayers.length ? viewMode === "cards" ? <div className="market-grid">{sortedPlayers.map((player, index) => {
        const form = getPlayerForm(player);
        return (
        <article className="player-card" key={player.id}>
          <button className={`player-card-banner banner-${index % 4}`} type="button" onClick={() => onSelectPlayer(player)} aria-label={`View ${player.name} details`}>
            <span className="player-number">{String(player.number || "00").padStart(2, "0")}</span>
            <span className="player-card-silhouette">{player.name.split(" ").map((part) => part[0]).join("")}</span>
            <span className="player-club-mark">{player.club?.slice(0, 3).toUpperCase()}</span>
          </button>
          <div className="player-card-body">
            <span className="card-owner">{player.club || "Independent"}{player.ownerName ? <> <span>·</span> {player.ownerName}</> : ""}</span>
            <button className="player-name-button" type="button" onClick={() => onSelectPlayer(player)}><h3>{formatPlayerName(player.name)}</h3></button>
            {(player.age || player.foot) && <span className="card-stats">{player.age ? `Age ${player.age}` : ""}{player.age && player.foot ? " · " : ""}{player.foot ? `${player.foot} foot` : ""}</span>}
            {player.injured && <span className="injury-badge card-injury">🩹 Injured</span>}
            <div className="player-metrics">
              <span><small>VALUE</small><strong>{formatPlayerValue(player.value)}</strong></span>
              <span><small>FORM</small><strong className="form-mark">{form ?? "—"}</strong></span>
              <span><small>POINTS</small><strong>{player.weeklyPoints?.[week] || "0"}</strong></span>
            </div>
            <button className="button-primary card-buy" onClick={() => { if (squadIsFull && outgoingPlayer) onSwap(outgoingPlayer, player); else if (!squadIsFull) onBuy(player); }} disabled={!marketStatus.canTrade || (squadIsFull && !outgoingPlayer)}>{squadIsFull ? (outgoingPlayer ? "Confirm swap" : "Choose player to replace") : `Buy · ${formatPlayerValue(player.value)}`} <Plus size={16} /></button>
          </div>
        </article>
        );
      })}</div> : <div className="market-table-wrap"><table className="market-table"><thead><tr><th>Player</th><th>Club</th><th>Value</th><th>Form</th><th>Points</th><th title="Share of managers with this player in their squad">Pick %</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{sortedPlayers.map((player) => {
        const form = getPlayerForm(player);
        const pickRate = getPlayerPickRate(player, managers);
        return (
          <tr key={player.id}>
            <td><button className="table-player-name" type="button" onClick={() => onSelectPlayer(player)}>{formatPlayerName(player.name)}<small>{player.age ? `Age ${player.age}` : ""}{player.age && player.foot ? " · " : ""}{player.foot ? `${player.foot} foot` : ""}</small></button>{player.injured && <span className="table-injury">Injured</span>}</td>
            <td>{player.club || "Independent"}</td>
            <td><strong>{formatPlayerValue(player.value)}</strong></td>
            <td>{form ?? "—"}</td>
            <td>{player.weeklyPoints?.[week] || "0"}</td>
            <td>{pickRate == null ? "—" : `${pickRate}%`}</td>
            <td><span className="listing-status"><i />{player.ownerName ? `Owned by ${player.ownerName}` : "Available"}</span></td>
            <td><button className="button-small table-action" onClick={() => { if (squadIsFull && outgoingPlayer) onSwap(outgoingPlayer, player); else if (!squadIsFull) onBuy(player); }} disabled={!marketStatus.canTrade || (squadIsFull && !outgoingPlayer)}>{squadIsFull ? (outgoingPlayer ? "Swap" : "Select player") : `Buy · ${formatPlayerValue(player.value)}`} <Plus size={12} /></button></td>
          </tr>
        );
      })}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><Search size={22} /></span><h2>No available players</h2><p>{squadIsFull ? MARKET_COPY.emptyFull : MARKET_COPY.emptyIncomplete}</p></div>}
    </>
  );
}
