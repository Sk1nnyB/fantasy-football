import { useState } from "react";
import Dropdown from "../../components/Dropdown";
import { CURRENT_SEASON } from "../../constants/league";
import {
  getScopeWeeks,
  getSeasonOptions,
  getSeasonWeekCount,
  getWeekOptions,
  getTeamOfTheWeek,
  getWeeklyOverview,
  pastSeasonPoints,
  WHOLE_SEASON,
} from "../../domain/weekly";
import { getSeasonSnapshot, isSeasonArchived } from "../../domain/seasonArchive";
import WeeklyOverview from "./components/WeeklyOverview";
import WeeklySquad from "./components/WeeklySquad";
import WeeklyPlayers from "./components/WeeklyPlayers";
import "./weekly.css";

const TABS = [
  { id: "overview", label: "Overall" },
  { id: "squad", label: "Your team" },
  { id: "players", label: "All players" },
];

/**
 * Results for one week, or the whole season: headlines, your team as it was,
 * and every player's score. Weeks still to come aren't offered.
 * @param {{
 *   players: import('../../types/league').Player[],
 *   managers: import('../../types/league').Manager[],
 *   meKey: string,
 *   weekCount: number,
 *   onSelectPlayer: (player: import('../../types/league').Player) => void,
 * }} props
 */
export default function WeeklyPage({ players, managers, meKey, weekCount, onSelectPlayer }) {
  const [season, setSeason] = useState(CURRENT_SEASON);
  const [scope, setScope] = useState(weekCount > 0 ? String(weekCount) : WHOLE_SEASON);
  const [tab, setTab] = useState("overview");

  // Saved seasons (and this one, once saved) are read from their archive.
  const archived = isSeasonArchived(managers, season);
  const source = archived
    ? getSeasonSnapshot(managers, players, season)
    : { managers, players, hasPlayerScores: true, hasSquads: true };
  const seasonWeeks = getSeasonWeekCount(managers, season, weekCount);
  const weekOptions = getWeekOptions(seasonWeeks);
  // A week picked in another season may not exist in this one.
  const activeScope = weekOptions.some((option) => option.value === scope) ? scope : WHOLE_SEASON;
  const weeks = getScopeWeeks(activeScope, seasonWeeks);
  const overview = getWeeklyOverview({
    managers: source.managers,
    players: source.hasPlayerScores ? source.players : [],
    weeks,
    meKey,
    // A saved season's own totals are the record, whatever has changed since.
    pointsFor: archived ? pastSeasonPoints(season) : undefined,
  });
  const showPlayers = source.hasPlayerScores;
  // Needs player scores and squads, so not for seasons saved without them.
  const team =
    weeks.length > 0 && source.hasPlayerScores && source.hasSquads
      ? getTeamOfTheWeek({ managers: source.managers, players: source.players, weeks })
      : null;
  const showSquad = source.hasPlayerScores && source.hasSquads;
  const scopeLabel = activeScope === WHOLE_SEASON ? season : `Week ${activeScope}`;
  const me = source.managers.find((manager) => (manager.uid || manager.name) === meKey);

  return (
    <>
      <div className="page-heading weekly-heading">
        <div>
          <span className="eyebrow">ROUND BY ROUND</span>
          <h1>Weekly</h1>
          <p>Nothing weak about this mate.</p>
        </div>
        <div className="weekly-filters">
          <Dropdown
            label="Season"
            value={season}
            onChange={(next) => {
              setSeason(next);
              setScope(WHOLE_SEASON);
            }}
            options={getSeasonOptions(managers)}
          />
          <Dropdown label="Week" value={activeScope} onChange={setScope} options={weekOptions} />
        </div>
      </div>

      <div className="weekly-tabs" role="tablist" aria-label="Weekly views">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`weekly-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls="weekly-panel"
            className={tab === item.id ? "active" : ""}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section
        className="weekly-panel"
        role="tabpanel"
        id="weekly-panel"
        aria-labelledby={`weekly-tab-${tab}`}
      >
        {weeks.length === 0 ? (
          <p className="weekly-empty">
            N/A — no weeks have been played yet. Results appear here after each gameweek.
          </p>
        ) : (
          <>
            {tab === "overview" && (
              <WeeklyOverview
                overview={overview}
                meKey={meKey}
                scopeLabel={scopeLabel}
                hasPlayerScores={showPlayers}
                team={team}
                wholeSeason={activeScope === WHOLE_SEASON}
                onSelectPlayer={onSelectPlayer}
              />
            )}
            {((tab === "squad" && !showSquad) || (tab === "players" && !showPlayers)) && (
              <p className="weekly-empty">
                {tab === "squad" ? "Squads" : "Player scores"} weren&apos;t kept for {season}, only
                each manager&apos;s points.
              </p>
            )}
            {tab === "squad" && showSquad && (
              <WeeklySquad
                manager={me}
                players={source.players}
                weeks={weeks}
                scopeLabel={scopeLabel}
                wholeSeason={activeScope === WHOLE_SEASON}
                onSelectPlayer={onSelectPlayer}
              />
            )}
            {tab === "players" && showPlayers && (
              <WeeklyPlayers
                players={source.players}
                managers={source.managers}
                weeks={weeks}
                onSelectPlayer={onSelectPlayer}
              />
            )}
          </>
        )}
      </section>
    </>
  );
}
