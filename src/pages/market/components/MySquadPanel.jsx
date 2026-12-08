import { Info } from "lucide-react";
import { SQUAD_SIZE } from "../../../constants/league";
import { formatPlayerName, formatPlayerValue, formatValueDifference } from "../../../domain/format";

/**
 * The manager's own squad: sell a player, or pick one to replace in a swap.
 * In season, only the player swapped in this week can be swapped again.
 */
export default function MySquadPanel({
  owned,
  squad,
  budget,
  canTrade,
  outgoingId,
  onSelectOutgoing,
  onSell,
  weeklyTransferInId,
  onSelectPlayer,
}) {
  const squadIsFull = owned.length >= SQUAD_SIZE;
  const outgoingPlayer = owned.find((player) => player.id === outgoingId) || null;
  const canPickForSwap = (player) =>
    squadIsFull && canTrade && (!weeklyTransferInId || player.id === weeklyTransferInId);

  return (
    <section className={`my-squad-panel ${squadIsFull ? "" : "my-squad-incomplete"}`}>
      <div className="my-squad-heading">
        <div>
          <span className="eyebrow">YOUR FANTASY SQUAD</span>
          <h2>
            <span className="squad-size-count">
              {owned.length} / {SQUAD_SIZE} players
            </span>{" "}
            <small>· {formatPlayerValue(budget)} budget</small>
          </h2>
        </div>
        <span className="squad-count">
          {squadIsFull ? "SQUAD COMPLETE" : `${SQUAD_SIZE - owned.length} OPEN PLACES`}
        </span>
      </div>
      {!squadIsFull && (
        <p className="squad-incomplete-warning" role="status">
          Your squad has {owned.length} of {SQUAD_SIZE} players. You won't score points until you
          have {SQUAD_SIZE}.
        </p>
      )}
      <p className="swap-instruction">
        Sell a player to open a squad place, or choose a player to replace when your squad is full.
        Selling adds the player's current value to your budget.
      </p>
      <div className="my-squad-grid">
        {owned.map((player) => {
          const acquisition = squad[player.id];
          const difference = Number(player.value || 0) - Number(acquisition?.purchasePrice || 0);
          const swappedInThisWeek = player.id === weeklyTransferInId;
          return (
            <div
              key={player.id}
              className={`squad-player-row ${outgoingId === player.id ? "selected-for-swap" : ""} ${swappedInThisWeek ? "weekly-transfer-in" : ""}`}
            >
              <button
                type="button"
                className="squad-player-chip"
                onClick={() =>
                  canPickForSwap(player) &&
                  onSelectOutgoing(outgoingId === player.id ? "" : player.id)
                }
                disabled={!canPickForSwap(player)}
              >
                <span className="squad-chip-copy">
                  <strong>{formatPlayerName(player.name)}</strong>
                  <small>
                    {player.club} · bought {formatPlayerValue(acquisition?.purchasePrice)}
                    {swappedInThisWeek ? " · swapped in this week" : ""}
                  </small>
                </span>
                <span className={`squad-chip-gain ${difference >= 0 ? "positive" : "negative"}`}>
                  {formatValueDifference(difference)}
                </span>
              </button>
              <div className="squad-player-actions">
                {onSelectPlayer && (
                  <button
                    type="button"
                    className="squad-player-info"
                    onClick={() => onSelectPlayer(player)}
                    aria-label={`View ${player.name} details`}
                  >
                    <Info size={11} /> Info
                  </button>
                )}
                <button
                  type="button"
                  className="sell-player-button"
                  disabled={!canTrade}
                  onClick={() => onSell(player)}
                  aria-label={`Sell ${player.name}`}
                >
                  Sell · {formatPlayerValue(player.value)}
                </button>
              </div>
            </div>
          );
        })}
        {Array.from({ length: Math.max(0, SQUAD_SIZE - owned.length) }, (_, index) => (
          <div className="squad-player-chip squad-player-open" key={`open-${index}`}>
            <span className="substitute-shirt">+</span>
            <span className="squad-chip-copy">
              <strong>Open squad place</strong>
              <small>Choose a player below</small>
            </span>
          </div>
        ))}
      </div>
      {outgoingPlayer && (
        <div className="swap-selected">
          Replacing <strong>{formatPlayerName(outgoingPlayer.name)}</strong> for up to{" "}
          {formatPlayerValue(Number(budget || 0) + Number(outgoingPlayer.value || 0))}. Select a
          player below to confirm the swap.
        </div>
      )}
    </section>
  );
}
