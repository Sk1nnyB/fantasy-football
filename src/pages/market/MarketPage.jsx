import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { SQUAD_SIZE } from "../../constants/league";
import { formatPlayerName, formatPlayerValue } from "../../utils/league";
import "./market.css";

export default function MarketPage({ players, owned, squad, budget, search, setSearch, onBuy, onSwap, marketStatus }) {
  const [outgoingId, setOutgoingId] = useState("");
  const week = marketStatus.currentWeek || marketStatus.nextWeek || 1;
  const squadIsFull = owned.length >= SQUAD_SIZE;
  const outgoingPlayer = owned.find((player) => player.id === outgoingId);

  const formatDifference = (amount) => {
    const difference = Number(amount || 0);
    const formatted = formatPlayerValue(Math.abs(difference));
    return difference >= 0 ? `+${formatted}` : `−${formatted}`;
  };

  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">MAKE YOUR MOVE</span><h1>Squad & player pool</h1><p>Complete your seven, then swap one player at a time.</p></div><span className={`market-window ${marketStatus.canTrade ? "" : "market-window-closed"}`}><span className="live-dot" /> {marketStatus.locked ? "CLOSED TODAY · TUESDAY" : marketStatus.phase === "complete" ? "SEASON COMPLETE" : "WINDOW OPEN"}</span></div>
      {marketStatus.phase === "preseason" && <div className="market-notice">Pre-season is open. Week 1 begins on {marketStatus.startDate.toLocaleDateString(undefined, { month: "long", day: "numeric" })}; players bought now start scoring from Week 1.</div>}
      {marketStatus.locked && <div className="market-notice market-notice-closed">Transfers are paused every Tuesday. You can browse players, but buys and swaps reopen tomorrow.</div>}
      <section className="my-squad-panel">
        <div className="my-squad-heading"><div><span className="eyebrow">YOUR FANTASY SQUAD</span><h2>{owned.length} / {SQUAD_SIZE} players <small>· {formatPlayerValue(budget)} budget</small></h2></div><span className="squad-count">{squadIsFull ? "SQUAD COMPLETE" : `${SQUAD_SIZE - owned.length} OPEN PLACES`}</span></div>
        <p className="swap-instruction">{squadIsFull ? "Choose one of your seven players to replace, then add a player from the pool. Your squad stays at seven." : `Add ${SQUAD_SIZE - owned.length} more player${SQUAD_SIZE - owned.length === 1 ? "" : "s"} to complete your squad. After that, transfers are one-for-one swaps.`}</p>
        <div className="my-squad-grid">
          {owned.map((player) => { const acquisition = squad[player.id]; const difference = Number(player.value || 0) - Number(acquisition?.purchasePrice || 0); return (
            <button key={player.id} className={`squad-player-chip ${outgoingId === player.id ? "selected-for-swap" : ""}`} onClick={() => squadIsFull && setOutgoingId(outgoingId === player.id ? "" : player.id)} disabled={!squadIsFull || !marketStatus.canTrade}><span className="squad-chip-copy"><strong>{formatPlayerName(player.name)}</strong><small>{player.club} · bought {formatPlayerValue(acquisition?.purchasePrice)}</small></span><span className={`squad-chip-gain ${difference >= 0 ? "positive" : "negative"}`}>{formatDifference(difference)}</span></button>
          ); })}
          {Array.from({ length: Math.max(0, SQUAD_SIZE - owned.length) }, (_, index) => <div className="squad-player-chip squad-player-open" key={`open-${index}`}><span className="substitute-shirt">+</span><span className="squad-chip-copy"><strong>Open squad place</strong><small>Choose a player below</small></span></div>)}
        </div>
        {outgoingPlayer && <div className="swap-selected">Replacing <strong>{formatPlayerName(outgoingPlayer.name)}</strong> for up to {formatPlayerValue(Number(budget || 0) + Number(outgoingPlayer.value || 0))}. Select a player below to confirm the swap.</div>}
      </section>
      <div className="market-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search players or clubs" /></label><span className="results-count">{players.length} players available</span></div>
      {players.length ? <div className="market-grid">{players.map((player, index) => (
        <article className="player-card" key={player.id}><div className={`player-card-banner banner-${index % 4}`}><span className="player-number">{String(player.number || "00").padStart(2, "0")}</span><span className="player-card-silhouette">{player.name.split(" ").map((part) => part[0]).join("")}</span><span className="player-club-mark">{player.club?.slice(0, 3).toUpperCase()}</span></div><div className="player-card-body"><span className="card-owner">{player.club || "Independent"} <span>·</span> {player.ownerName || "League manager"}</span><h3>{formatPlayerName(player.name)}</h3><div className="player-metrics"><span><small>VALUE</small><strong>{formatPlayerValue(player.value)}</strong></span><span><small>FORM</small><strong className="form-mark">{player.form || "—"}</strong></span><span><small>POINTS</small><strong>{player.weeklyPoints?.[week] || "0"}</strong></span></div><button className="button-primary card-buy" onClick={() => { if (squadIsFull && outgoingPlayer) onSwap(outgoingPlayer, player); else if (!squadIsFull) onBuy(player); }} disabled={!marketStatus.canTrade || (squadIsFull && !outgoingPlayer)}>{squadIsFull ? (outgoingPlayer ? "Confirm swap" : "Choose player to replace") : `Buy · ${formatPlayerValue(player.value)}`} <Plus size={16} /></button></div></article>
      ))}</div> : <div className="empty-state"><span className="empty-icon"><Search size={22} /></span><h2>No available players</h2><p>{squadIsFull ? "Your squad is complete. Check back when the pool changes." : "Ask an admin to add players to the pool so you can complete your squad."}</p></div>}
    </>
  );
}
