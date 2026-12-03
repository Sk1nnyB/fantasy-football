import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { SEASON_LENGTH_WEEKS } from "../../constants/league";
import { getManagerWeekPoints } from "../../utils/league";
import ManagerTeamModal from "../../components/ManagerTeamModal";
import { buildTableColumns } from "./utils/table";
import "./table.css";

/** @param {{ players: import('../../types/league').Player[], managers: import('../../types/league').Manager[], week: number | null }} props */
export default function TablePage({ players, managers, week }) {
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
      setSortDir(key === "name" || key === "club" ? "asc" : "desc");
    }
  };

  const sorted = [...(managers || [])].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;

    if (sortKey === "name") {
      return dir * (a.name || "").localeCompare(b.name || "");
    }
    if (sortKey === "club") {
      return dir * (a.club || "Sunday League FC").localeCompare(b.club || "Sunday League FC");
    }
    if (sortKey === "points") {
      return dir * (Number(a.points || 0) - Number(b.points || 0));
    }
    if (sortKey.startsWith("w")) {
      const weekNumber = Number(sortKey.slice(1));
      const aWeek = weekNumber <= weekCount ? getManagerWeekPoints(players, a, weekNumber) : 0;
      const bWeek = weekNumber <= weekCount ? getManagerWeekPoints(players, b, weekNumber) : 0;
      return dir * (aWeek - bWeek);
    }
    return 0;
  });

  const SortIcon = ({ column }) => {
    if (sortKey !== column) return null;
    return sortDir === "asc"
      ? <ChevronUp size={10} className="sort-icon" />
      : <ChevronDown size={10} className="sort-icon" />;
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ALL TO PLAY FOR</span>
          <h1>League table</h1>
          <p>Points from players you owned in each gameweek count for you.</p>
        </div>
        <span className="table-gameweek">{week ? `AFTER WEEK ${week}` : "PRE-SEASON"}</span>
      </div>
      <div className="standings-table">
        <div className="standings-head" style={{ gridTemplateColumns: tableColumns }}>
          <span>#</span>
          <button type="button" className={`sort-header ${sortKey === "name" ? "sort-active" : ""}`} onClick={() => handleSort("name")}>
            MANAGER <SortIcon column="name" />
          </button>
          <button type="button" className={`sort-header ${sortKey === "club" ? "sort-active" : ""}`} onClick={() => handleSort("club")}>
            CLUB <SortIcon column="club" />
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
                W{weekNumber} <SortIcon column={key} />
              </button>
            );
          })}
          <button type="button" className={`sort-header ${sortKey === "points" ? "sort-active" : ""}`} onClick={() => handleSort("points")}>
            POINTS <SortIcon column="points" />
          </button>
        </div>
        {sorted.map((manager, index) => (
          <div
            className={`standing-row ${index === 0 ? "first-place" : ""}`}
            key={manager.uid || manager.name}
            style={{ gridTemplateColumns: tableColumns, cursor: "pointer" }}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedManager(manager)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedManager(manager); }}
          >
            <span className="standing-rank">{String(index + 1).padStart(2, "0")}</span>
            <span className="standing-person">
              <span className={`manager-avatar color-${index % 3}`}>{manager.name?.slice(0, 1) || "M"}</span>
              <strong>{manager.name || "Manager"}</strong>
            </span>
            <span className="standing-club">{manager.club || "Sunday League FC"}</span>
            {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
              const weekNumber = index + 1;
              const weeklyPoints = weekNumber <= weekCount
                ? getManagerWeekPoints(players, manager, weekNumber)
                : null;
              return (
                <strong className={weeklyPoints == null ? "standing-week standing-week-future" : "standing-week"} key={weekNumber}>
                  {weeklyPoints == null ? "—" : weeklyPoints}
                </strong>
              );
            })}
            <strong className="standing-points">{manager.points || 0}<small> pts</small></strong>
          </div>
        ))}
      </div>
      <ManagerTeamModal
        open={!!selectedManager}
        manager={selectedManager}
        players={players}
        onClose={() => setSelectedManager(null)}
      />
    </>
  );
}
