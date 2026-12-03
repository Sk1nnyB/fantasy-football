import { useState } from "react";
import { SEASON_LENGTH_WEEKS } from "../../constants/league";
import { getManagerWeekPoints } from "../../utils/league";
import ManagerTeamModal from "../../components/ManagerTeamModal";
import { buildTableColumns, sortManagers } from "./utils/table";
import "./table.css";

/** @param {{ players: import('../../types/league').Player[], managers: import('../../types/league').Manager[], week: number | null }} props */
export default function TablePage({ players, managers, week }) {
  const [selectedManager, setSelectedManager] = useState(null);
  const sorted = sortManagers(managers);
  const weekCount = week ? Math.min(week, SEASON_LENGTH_WEEKS) : 0;
  const tableColumns = buildTableColumns(SEASON_LENGTH_WEEKS);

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
          <span>POS</span>
          <span>MANAGER</span>
          <span>CLUB</span>
          {Array.from({ length: SEASON_LENGTH_WEEKS }, (_, index) => {
            const weekNumber = index + 1;
            return (
              <span className={weekNumber > weekCount ? "standing-week standing-week-future" : "standing-week"} key={weekNumber}>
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
