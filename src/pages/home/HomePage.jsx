import { CircleHelp } from "lucide-react";
import useLineup from "./hooks/useLineup";
import { getGreeting } from "./utils/greeting";
import StatStrip from "./components/StatStrip";
import PitchPanel from "./components/PitchPanel";
import SeasonStatusPanel from "./components/SeasonStatusPanel";
import LeaguePreview from "./components/LeaguePreview";
import "./home.css";

export default function HomePage({
  owned,
  managers,
  displayName,
  teamValue,
  budget,
  week,
  seasonStatus,
  weeklyPoints,
  setPage,
  formation,
  lineupOrder,
  onFormationChange,
  onLineupChange,
  onSelectPlayer,
}) {
  const { lineup, movePlayer } = useLineup(owned, {
    savedOrder: lineupOrder,
    onOrderChange: onLineupChange,
    locked: seasonStatus.locked,
  });

  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">FILL BEFORE TUESDAY</span>
          <h1>
            Good {getGreeting()}, {displayName.split(" ")[0]}
            <span className="welcome-period">.</span>
          </h1>
          <p>Swap players, see your budget, count your points.</p>
        </div>
        <button className="button-primary" onClick={() => setPage("market")}>
          Find a signing <span>→</span>
        </button>
      </div>
      {seasonStatus.phase === "preseason" && (
        <div className="season-banner">
          <span className="season-banner-mark">
            <CircleHelp size={17} />
          </span>
          <span>
            <strong>Pre-season is underway</strong>
            <small>
              Week 1 begins{" "}
              {seasonStatus.startDate.toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
              })}
              . Build your squad before kickoff.
            </small>
          </span>
        </div>
      )}
      <StatStrip
        teamValue={teamValue}
        budget={budget}
        squadSize={owned.length}
        week={week}
        weeklyPoints={weeklyPoints}
      />
      <div className="home-grid">
        <PitchPanel
          lineup={lineup}
          movePlayer={movePlayer}
          locked={seasonStatus.locked}
          onSelectPlayer={onSelectPlayer}
          formation={formation}
          onFormationChange={onFormationChange}
          onManageSquad={() => setPage("market")}
        />
        <aside className="right-rail">
          <SeasonStatusPanel
            week={week}
            phase={seasonStatus.phase}
            onShowRules={() => setPage("how")}
          />
          <LeaguePreview
            managers={managers}
            displayName={displayName}
            onShowTable={() => setPage("table")}
          />
        </aside>
      </div>
    </>
  );
}
