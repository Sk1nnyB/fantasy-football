import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { SEASON_LENGTH_WEEKS } from "../../constants/league";
import { getManagerWeekPoints } from "../../domain/scoring";
import {
  buildTableColumns,
  DEFAULT_CLUB,
  defaultSortDirection,
  byPlace,
  getWeekChoices,
  getPlaces,
  managerKey,
  sortStandings,
} from "../../domain/standings";
import ManagerTeamModal from "../../components/ManagerTeamModal";
import RankMovement from "../../components/RankMovement";
import { getHonours } from "../../domain/achievements";
import "./table.css";

/** The arrow on the column the table is sorted by. */
function SortIcon({ column, sortKey, sortDir }) {
  if (sortKey !== column) return null;
  return sortDir === "asc" ? (
    <ChevronUp size={10} className="sort-icon" />
  ) : (
    <ChevronDown size={10} className="sort-icon" />
  );
}

/**
 * @param {{
 *   players: import('../../types/league').Player[],
 *   managers: import('../../types/league').Manager[],
 *   week: number,
 *   seasonComplete: boolean,
 *   movement: Record<string, number>,
 *   meKey: string,
 * }} props
 */
export default function TablePage({ players, managers, week, seasonComplete, movement, meKey }) {
  const [selectedManager, setSelectedManager] = useState(null);
  const [sortKey, setSortKey] = useState("points");
  const [sortDir, setSortDir] = useState("desc");
  const weekCount = week ? Math.min(week, SEASON_LENGTH_WEEKS) : 0;
  const tableColumns = buildTableColumns(SEASON_LENGTH_WEEKS);

  const handleSort = (key) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(defaultSortDirection(key));
    }
  };

  const sorted =
    sortKey === "points" && sortDir === "desc"
      ? byPlace(managers)
      : sortStandings(managers, players, { key: sortKey, direction: sortDir, weekCount });
  const places = getPlaces(managers);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ALL TO PLAY FOR</span>
          <h1>League table</h1>
          <p>Points from players you owned in each gameweek count for you.</p>
        </div>
        <span className="table-gameweek">
          {seasonComplete ? "FINAL TABLE" : week ? `AFTER WEEK ${week}` : "PRE-SEASON"}
        </span>
      </div>
      <div className="standings-table">
        <div className="standings-head" style={{ gridTemplateColumns: tableColumns }}>
          <span>#</span>
          <button
            type="button"
            className={`sort-header ${sortKey === "name" ? "sort-active" : ""}`}
            onClick={() => handleSort("name")}
          >
            MANAGER <SortIcon sortKey={sortKey} sortDir={sortDir} column="name" />
          </button>
          <button
            type="button"
            className={`sort-header ${sortKey === "club" ? "sort-active" : ""}`}
            onClick={() => handleSort("club")}
          >
            CLUB <SortIcon sortKey={sortKey} sortDir={sortDir} column="club" />
          </button>
          {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
            const weekNumber = index + 1;
            const key = `w${weekNumber}`;
            return (
              <button
                type="button"
                className={`sort-header standing-week ${weekNumber > weekCount ? "standing-week-future" : ""} ${sortKey === key ? "sort-active" : ""}`}
                key={weekNumber}
                onClick={() => handleSort(key)}
                disabled={weekNumber > weekCount}
              >
                W{weekNumber} <SortIcon sortKey={sortKey} sortDir={sortDir} column={key} />
              </button>
            );
          })}
          <button
            type="button"
            className={`sort-header ${sortKey === "points" ? "sort-active" : ""}`}
            onClick={() => handleSort("points")}
          >
            POINTS <SortIcon sortKey={sortKey} sortDir={sortDir} column="points" />
          </button>
        </div>
        {sorted.map((manager, index) => (
          <div
            className={`standing-row ${places.get(managerKey(manager)) === 1 && weekCount > 0 ? "first-place" : ""}`}
            key={manager.uid || manager.name}
            style={{ gridTemplateColumns: tableColumns, cursor: "pointer" }}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedManager(manager)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setSelectedManager(manager);
            }}
          >
            <span className="standing-rank">
              {String(places.get(managerKey(manager))).padStart(2, "0")}
              <RankMovement change={movement[managerKey(manager)]} />
            </span>
            <span className="standing-person">
              <span className={`manager-avatar color-${index % 3}`}>
                {manager.name?.slice(0, 1) || "M"}
              </span>
              <strong>{manager.name || "Manager"}</strong>
            </span>
            <span className="standing-club">{manager.club || DEFAULT_CLUB}</span>
            {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
              const weekNumber = index + 1;
              const played = weekNumber <= weekCount;
              const weeklyPoints = played
                ? getManagerWeekPoints(players, manager, weekNumber)
                : null;
              // Played weeks only, so the coming game's picks stay hidden.
              const choices = played ? getWeekChoices(manager, players, weekNumber) : null;
              return (
                <strong
                  className={
                    weeklyPoints == null ? "standing-week standing-week-future" : "standing-week"
                  }
                  key={weekNumber}
                >
                  {weeklyPoints == null ? "—" : weeklyPoints}
                  {choices && (choices.captain || choices.stratagem) && (
                    <span className="week-choices">
                      {choices.captain && (
                        <span
                          className="week-choice week-choice-captain"
                          title={`Captain: ${choices.captain.name}`}
                        >
                          C
                        </span>
                      )}
                      {choices.stratagem && (
                        <span
                          className="week-choice week-choice-stratagem"
                          title={choices.stratagem.title}
                        >
                          {choices.stratagem.short}
                        </span>
                      )}
                    </span>
                  )}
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
      {weekCount > 0 && (
        <p className="standings-key">
          <span className="week-choice week-choice-captain">C</span> had a captain ·{" "}
          <span className="week-choice week-choice-stratagem">TC</span> Triple Captain ·{" "}
          <span className="week-choice week-choice-stratagem">BB</span> Bench Boost ·{" "}
          <span className="week-choice week-choice-stratagem">UT</span> Unlimited Transfers. Hover a
          badge for details.
        </p>
      )}
      <ManagerTeamModal
        open={!!selectedManager}
        manager={selectedManager}
        players={players}
        honours={
          selectedManager &&
          getHonours(selectedManager, managers, players, { weekCount, seasonComplete })
        }
        isYou={selectedManager ? managerKey(selectedManager) === meKey : false}
        onClose={() => setSelectedManager(null)}
      />
    </>
  );
}
