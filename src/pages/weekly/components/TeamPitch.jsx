import PlayerShirt from "../../../components/PlayerShirt";
import PitchMarkings from "../../../components/PitchMarkings";
import { formatPlayerName } from "../../../domain/format";
import { getPitchRows } from "../../../domain/lineup";

/** One player on the pitch or bench: shirt, name and what they scored. */
function PitchPlayer({ item, onSelectPlayer, className }) {
  return (
    <button
      type="button"
      className={`${className}${item.faded ? " faded" : ""}`}
      aria-label={`View ${item.player.name} details`}
      onClick={() => onSelectPlayer(item.player)}
    >
      <PlayerShirt player={item.player} />
      <span className="totw-player-name">
        {item.captain && (
          <b className={`captain-badge${item.multiplier > 2 ? " triple" : ""}`}>
            {item.multiplier > 2 ? "TC" : "C"}
          </b>
        )}
        {formatPlayerName(item.player.name)}
      </span>
      <span className="totw-player-points">
        {item.shown ?? "—"} pts{item.tag && <i>{item.tag}</i>}
      </span>
    </button>
  );
}

/**
 * A team on a small pitch in its formation, with the bench below.
 * @param {{
 *   pitch: { formation: string, starters: object[], bench: object[] },
 *   onSelectPlayer: (player: import('../../../types/league').Player) => void,
 * }} props
 */
export default function TeamPitch({ pitch, onSelectPlayer }) {
  return (
    <>
      <div className="pitch totw-pitch">
        <PitchMarkings />
        {getPitchRows(pitch.starters, pitch.formation).map((row, index) => (
          <div key={index} className="pitch-row">
            {row.map((item) => (
              <PitchPlayer
                key={item.player.id}
                item={item}
                className="totw-player"
                onSelectPlayer={onSelectPlayer}
              />
            ))}
          </div>
        ))}
        <span className="totw-formation">{pitch.formation}</span>
      </div>
      {pitch.bench.length > 0 && (
        <div className="totw-bench">
          <span>BENCH</span>
          {pitch.bench.map((item) => (
            <PitchPlayer
              key={item.player.id}
              item={item}
              className="totw-bench-player"
              onSelectPlayer={onSelectPlayer}
            />
          ))}
        </div>
      )}
    </>
  );
}
