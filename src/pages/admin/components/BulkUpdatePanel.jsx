import { useState } from "react";
import { Upload } from "lucide-react";
import { findPlayerByName, parsePriceList } from "../../../domain/admin";
import { formatPlayerName, formatPlayerValue } from "../../../domain/format";

/** Paste a price list, preview who it matches, then update their values. */
export default function BulkUpdatePanel({ players, week, onUpdateWeek }) {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState(null);
  const matched = matches?.filter((match) => match.player) ?? [];

  const preview = () => {
    const entries = parsePriceList(text);
    if (entries.length === 0) return;
    setMatches(
      entries.map(({ name, value }) => ({ name, value, player: findPlayerByName(players, name) })),
    );
  };

  const apply = async () => {
    for (const { player, value } of matched) {
      await onUpdateWeek(
        player,
        week,
        value,
        Number(player.weeklyPoints?.[week] || 0),
        Boolean(player.injured),
        player.jerseyColor || null,
      );
    }
    setMatches(null);
    setText("");
  };

  return (
    <section className="admin-form-panel bulk-panel">
      <div className="admin-panel-head">
        <span className="admin-icon">
          <Upload size={18} />
        </span>
        <div>
          <h2>Bulk update values</h2>
          <p>Paste a price list to update multiple players at once.</p>
        </div>
      </div>
      <textarea
        className="bulk-textarea"
        rows={6}
        placeholder={"£28m  Connor\n£15m  Harrison, Seb, Jake\n£11m  Sam, Ben, Ethan"}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setMatches(null);
        }}
      />
      <button
        className="button-primary admin-submit"
        type="button"
        onClick={preview}
        disabled={!text.trim()}
      >
        Preview matches
      </button>
      {matches && (
        <div className="bulk-preview">
          {matches.map((match, index) => (
            <div className={`bulk-row ${match.player ? "" : "bulk-miss"}`} key={index}>
              <span className="bulk-name">{match.name}</span>
              <span className="bulk-arrow">→</span>
              {match.player ? (
                <>
                  <strong>{formatPlayerName(match.player.name)}</strong>
                  <span className="bulk-change">
                    {formatPlayerValue(match.player.value)} → {formatPlayerValue(match.value)}
                  </span>
                </>
              ) : (
                <span className="bulk-no-match">No match found</span>
              )}
            </div>
          ))}
          <button
            className="button-primary admin-submit"
            type="button"
            onClick={apply}
            disabled={matched.length === 0}
          >
            Apply {matched.length} updates
          </button>
        </div>
      )}
    </section>
  );
}
