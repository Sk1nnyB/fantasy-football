import { CircleHelp } from "lucide-react";
import useLineup from "./hooks/useLineup";
import { getGreeting } from "./utils/greeting";
import StatStrip from "./components/StatStrip";
import PitchPanel from "./components/PitchPanel";
import SeasonStatusPanel from "./components/SeasonStatusPanel";
import LeaguePreview from "./components/LeaguePreview";
import TrophyCabinet from "../../components/TrophyCabinet";
import StratagemPanel from "./components/StratagemPanel";
import { hasFreeTransfers } from "../../domain/season";
import "./home.css";

export default function HomePage({
  owned,
  managers,
  movement,
  honours,
  displayName,
  teamValue,
  budget,
  week,
  pointsWeek,
  seasonStatus,
  weeklyPoints,
  setPage,
  formation,
  lineupOrder,
  onFormationChange,
  onLineupChange,
  onSelectPlayer,
  captainId,
  captainMultiplier,
  onCaptainChange,
  pickWeek,
  stratagems,
  onPlayStratagem,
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
      {hasFreeTransfers(seasonStatus) && (
        <div className="season-banner">
          <span className="season-banner-mark">
            <CircleHelp size={17} />
          </span>
          <span>
            <strong>
              {seasonStatus.phase === "preseason" ? "Pre-season is underway" : "Week 1 is underway"}
            </strong>
            <small>
              The first game is on{" "}
              {seasonStatus.startDate.toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
              })}
              . Transfers are unlimited until then, so build your squad before kickoff.
            </small>
          </span>
        </div>
      )}
      <StatStrip
        teamValue={teamValue}
        budget={budget}
        squadSize={owned.length}
        week={pointsWeek}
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
          captainId={captainId}
          captainMultiplier={captainMultiplier}
          onCaptainChange={onCaptainChange}
          pickWeek={pickWeek}
          pointsWeek={pointsWeek}
        />
        <aside className="right-rail">
          <SeasonStatusPanel
            week={week}
            phase={seasonStatus.phase}
            onShowRules={() => setPage("how")}
          />
          <LeaguePreview
            managers={managers}
            movement={movement}
            displayName={displayName}
            onShowTable={() => setPage("table")}
          />
        </aside>
      </div>
      <StratagemPanel summary={stratagems} pickWeek={pickWeek} onPlay={onPlayStratagem} />
      <section className="rail-section trophy-panel">
        <div className="section-head rail-heading">
          <div>
            <span className="eyebrow">YOUR PROFILE</span>
            <h2>Trophy cabinet</h2>
          </div>
        </div>
        <TrophyCabinet honours={honours} showLocked />
      </section>
    </>
  );
}
