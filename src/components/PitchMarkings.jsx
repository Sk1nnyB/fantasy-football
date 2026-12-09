import "./pitch.css";

/** The white lines of a pitch; place inside an element with the `pitch` class. */
export default function PitchMarkings() {
  return (
    <div className="pitch-lines">
      <span className="halfway-line" />
      <span className="center-circle" />
      <span className="penalty-box penalty-top" />
      <span className="penalty-box penalty-bottom" />
      <span className="goal goal-top" />
      <span className="goal goal-bottom" />
    </div>
  );
}
