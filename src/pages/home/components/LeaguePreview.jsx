import RankMovement from "../../../components/RankMovement";
import { byPlace, getPlaces, managerKey } from "../../../domain/standings";

/** The top three managers and how they moved, with a link to the full table. */
export default function LeaguePreview({ managers, movement = {}, displayName, onShowTable }) {
  const places = getPlaces(managers);
  const topThree = byPlace(managers).slice(0, 3);
  return (
    <section className="rail-section table-preview">
      <div className="section-head rail-heading">
        <div>
          <span className="eyebrow">THE RACE</span>
          <h2>League table</h2>
        </div>
        <button className="round-arrow" onClick={onShowTable} aria-label="View league table">
          ↗
        </button>
      </div>
      <div className="table-labels">
        <span>MANAGER</span>
        <span>PTS</span>
      </div>
      {topThree.map((manager, index) => {
        const isYou = manager.name === displayName;
        return (
          <div className={`mini-manager ${isYou ? "you" : ""}`} key={manager.uid || manager.name}>
            <span className="rank">{String(places.get(managerKey(manager))).padStart(2, "0")}</span>
            <span className={`manager-avatar color-${index}`}>
              {manager.name?.slice(0, 1) || "M"}
            </span>
            <span className="manager-name">
              {manager.name || "Manager"}
              {isYou && <small>YOU</small>}
            </span>
            <RankMovement change={movement[managerKey(manager)]} />
            <strong>{manager.points || 0}</strong>
          </div>
        );
      })}
      <button className="full-link" onClick={onShowTable}>
        Full standings <span>→</span>
      </button>
    </section>
  );
}
