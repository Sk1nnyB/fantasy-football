import { useState } from "react";
import { ClipboardList, Plus, ShieldCheck, Upload, X } from "lucide-react";
import { formatPlayerName, formatPlayerValue } from "../../utils/league";
import "./admin.css";

function parsePriceList(text) {
  const results = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^£?(\d+(?:\.\d+)?)\s*m?\s+(.+)$/i);
    if (!match) continue;
    const value = Number(match[1]);
    const names = match[2].split(",").map((n) => n.trim()).filter(Boolean);
    for (const name of names) results.push({ name, value });
  }
  return results;
}

function findPlayer(players, searchName) {
  const lower = searchName.toLowerCase();
  return (
    players.find((p) => p.name.toLowerCase() === lower) ||
    players.find((p) => p.name.toLowerCase().split(/\s+/).some((w) => w === lower)) ||
    players.find((p) => p.name.toLowerCase().includes(lower)) ||
    null
  );
}

export default function AdminPage({ players, managers, onSave, onRemove, onUpdateWeek, week }) {
  const [bulkText, setBulkText] = useState("");
  const [bulkResults, setBulkResults] = useState(null);

  const runBulkPreview = () => {
    const entries = parsePriceList(bulkText);
    if (entries.length === 0) return;
    setBulkResults(
      entries.map(({ name, value }) => {
        const player = findPlayer(players, name);
        return { name, value, player, matched: !!player };
      }),
    );
  };

  const applyBulkUpdate = async () => {
    if (!bulkResults) return;
    for (const { player, value } of bulkResults.filter((r) => r.matched)) {
      await onUpdateWeek(
        player, week, value,
        Number(player.weeklyPoints?.[week] || 0),
        Boolean(player.injured),
        player.jerseyColor || null,
      );
    }
    setBulkResults(null);
    setBulkText("");
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LEAGUE MANAGEMENT</span>
          <h1>Admin data</h1>
          <p>Add the shared player pool and enter each week's values and points.</p>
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
                <input name="number" type="number" min="1" max="99" placeholder="10" />
              </label>
              <label>
                Club
                <input name="club" placeholder="e.g. Northside FC" required />
              </label>
            </div>
            <div className="form-two">
              <label>
                Age
                <input name="age" type="number" min="16" max="50" placeholder="25" />
              </label>
              <label>
                Preferred foot
                <select name="foot" defaultValue="">
                  <option value="">—</option>
                  <option value="Left">Left</option>
                  <option value="Right">Right</option>
                  <option value="Both">Both</option>
                </select>
              </label>
            </div>
            <label>
              Value (£m)
              <input name="value" type="number" min="0" step="0.1" placeholder="8.5" required />
            </label>
            <div className="form-two">
              <label>
                Shirt colour
                <input name="jerseyColor" type="color" defaultValue="#78BFA2" />
              </label>
              <label className="injury-toggle">
                <input name="injured" type="checkbox" />
                Injured
              </label>
            </div>
            <label>
              <small>
                New players are available to every manager. Each manager buys into their own squad using their own budget.
              </small>
            </label>
            <button className="button-primary admin-submit" type="submit">
              <Plus size={17} /> Add to league
            </button>
          </form>
        </section>
        <section className="admin-form-panel bulk-panel">
          <div className="admin-panel-head">
            <span className="admin-icon"><Upload size={18} /></span>
            <div>
              <h2>Bulk update values</h2>
              <p>Paste a price list to update multiple players at once.</p>
            </div>
          </div>
          <textarea
            className="bulk-textarea"
            rows={6}
            placeholder={"£28m  Connor\n£15m  Harrison, Seb, Jake\n£11m  Sam, Ben, Ethan"}
            value={bulkText}
            onChange={(e) => { setBulkText(e.target.value); setBulkResults(null); }}
          />
          <button className="button-primary admin-submit" type="button" onClick={runBulkPreview} disabled={!bulkText.trim()}>
            Preview matches
          </button>
          {bulkResults && (
            <div className="bulk-preview">
              {bulkResults.map((r, i) => (
                <div className={`bulk-row ${r.matched ? "" : "bulk-miss"}`} key={i}>
                  <span className="bulk-name">{r.name}</span>
                  <span className="bulk-arrow">→</span>
                  {r.matched ? (
                    <>
                      <strong>{formatPlayerName(r.player.name)}</strong>
                      <span className="bulk-change">
                        {formatPlayerValue(r.player.value)} → {formatPlayerValue(r.value)}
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
                onClick={applyBulkUpdate}
                disabled={!bulkResults.some((r) => r.matched)}
              >
                Apply {bulkResults.filter((r) => r.matched).length} updates
              </button>
            </div>
          )}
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
          {players.map((player) => {
            const inSquad =
              player.ownerUid || (player.ownerUids || []).length > 0 || managers.some((manager) => manager.squad?.[player.id]);
            return (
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
                    aria-label={inSquad ? `${player.name} is in a squad` : `Remove ${player.name}`}
                    title={inSquad ? "Swap this player out of every squad before deleting" : "Delete player"}
                    disabled={Boolean(inSquad)}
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
                      form.get("injured") === "on",
                      String(form.get("jerseyColor") || "") || null,
                    );
                  }}
                >
                  <span>WEEK {week}</span>
                  <label>
                    Value{" "}
                    <input name="value" type="number" min="0" step="0.1" defaultValue={player.value} required />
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
                  <label>
                    Shirt{" "}
                    <input name="jerseyColor" type="color" defaultValue={player.jerseyColor || "#78BFA2"} />
                  </label>
                  <label className="weekly-injury-toggle">
                    <input name="injured" type="checkbox" defaultChecked={Boolean(player.injured)} />
                    Injured
                  </label>
                  <button className="button-small" type="submit">
                    Save week
                  </button>
                </form>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
