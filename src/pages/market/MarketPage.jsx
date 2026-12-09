import { useState } from "react";
import { Search } from "lucide-react";
import { SQUAD_SIZE } from "../../constants/league";
import { formatPlayerValue } from "../../domain/format";
import { hasFreeTransfers } from "../../domain/season";
import { sortPlayers } from "../../domain/players";
import MySquadPanel from "./components/MySquadPanel";
import MarketToolbar from "./components/MarketToolbar";
import PlayerGrid from "./components/PlayerGrid";
import PlayerTable from "./components/PlayerTable";
import "./market.css";

const EMPTY_COPY = {
  full: "Choose a player to replace before confirming a swap.",
  incomplete: "Buy a player to fill your open squad places.",
};

/**
 * What the buy button on each market player does: buy while the squad has
 * room, otherwise swap for the squad player chosen above.
 */
function getMarketAction({ squadIsFull, outgoingPlayer, canTrade, onBuy, onSwap }) {
  return {
    disabled: !canTrade || (squadIsFull && !outgoingPlayer),
    run: (player) => {
      if (squadIsFull && outgoingPlayer) onSwap(outgoingPlayer, player);
      else if (!squadIsFull) onBuy(player);
    },
    label: (player, size) => {
      if (!squadIsFull) return `Buy · ${formatPlayerValue(player.value)}`;
      if (outgoingPlayer) return size === "long" ? "Confirm swap" : "Swap";
      return size === "long" ? "Choose player to replace" : "Select player";
    },
  };
}

export default function MarketPage({
  players,
  managers = [],
  captainWeek = null,
  owned,
  squad,
  budget,
  search,
  setSearch,
  onBuy,
  onSell,
  onSwap,
  marketStatus,
  weeklyTransfer,
  unlimitedTransfers = false,
  onSelectPlayer,
}) {
  const [outgoingId, setOutgoingId] = useState("");
  const [sortKey, setSortKey] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState("cards");

  const week = marketStatus.currentWeek || marketStatus.nextWeek || 1;
  const squadIsFull = owned.length >= SQUAD_SIZE;
  const outgoingPlayer = owned.find((player) => player.id === outgoingId) || null;
  const freeTransfers = hasFreeTransfers(marketStatus);
  const inSeason = marketStatus.phase === "season" && !freeTransfers;
  // Unlimited Transfers lifts the one-swap limit, so every player can be swapped.
  const weeklyTransferInId =
    inSeason && !unlimitedTransfers && weeklyTransfer?.week === week
      ? weeklyTransfer.incomingId
      : null;
  const sortedPlayers = sortPlayers(players, sortKey, sortAsc, {
    week,
    managers,
    captainWeek,
  });
  const action = getMarketAction({
    squadIsFull,
    outgoingPlayer,
    canTrade: marketStatus.canTrade,
    onBuy,
    onSwap,
  });

  const changeSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key === "name");
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAKE YOUR MOVE</span>
          <h1>Squad & player pool</h1>
          <p>Complete your seven, then swap one player at a time.</p>
        </div>
        <span className={`market-window ${marketStatus.canTrade ? "" : "market-window-closed"}`}>
          <span className="live-dot" />{" "}
          {marketStatus.locked
            ? "CLOSED TODAY · TUESDAY"
            : marketStatus.phase === "complete"
              ? "SEASON COMPLETE"
              : "WINDOW OPEN"}
        </span>
      </div>
      {freeTransfers && marketStatus.canTrade && (
        <div className="market-notice">
          Make as many transfers as you like until the first game on{" "}
          {marketStatus.startDate.toLocaleDateString(undefined, { month: "long", day: "numeric" })}.
          After that it&apos;s one swap a week.
        </div>
      )}
      {unlimitedTransfers && marketStatus.canTrade && (
        <div className="market-notice">
          Unlimited Transfers is on: swap as many players as you like until Tuesday.
        </div>
      )}
      {marketStatus.locked && (
        <div className="market-notice market-notice-closed">
          Transfers are paused every Tuesday. You can browse players, but buys and swaps reopen
          tomorrow.
        </div>
      )}
      <MySquadPanel
        onSelectPlayer={onSelectPlayer}
        owned={owned}
        squad={squad}
        budget={budget}
        canTrade={marketStatus.canTrade}
        outgoingId={outgoingId}
        onSelectOutgoing={setOutgoingId}
        onSell={(player) => {
          setOutgoingId("");
          onSell(player);
        }}
        weeklyTransferInId={weeklyTransferInId}
      />
      <MarketToolbar
        search={search}
        setSearch={setSearch}
        sortKey={sortKey}
        sortAsc={sortAsc}
        onSort={changeSort}
        viewMode={viewMode}
        setViewMode={setViewMode}
        resultCount={players.length}
      />
      {sortedPlayers.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Search size={22} />
          </span>
          <h2>No available players</h2>
          <p>{squadIsFull ? EMPTY_COPY.full : EMPTY_COPY.incomplete}</p>
        </div>
      ) : viewMode === "cards" ? (
        <PlayerGrid
          players={sortedPlayers}
          managers={managers}
          week={week}
          captainWeek={captainWeek}
          action={action}
          onSelectPlayer={onSelectPlayer}
        />
      ) : (
        <PlayerTable
          players={sortedPlayers}
          managers={managers}
          week={week}
          captainWeek={captainWeek}
          action={action}
          onSelectPlayer={onSelectPlayer}
        />
      )}
    </>
  );
}
