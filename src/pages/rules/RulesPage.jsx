import "./rules.css";

export default function RulesPage() {
  const rules = [
    [
      "01",
      "You make one full team",
      "Every manager builds a personal squad of five starters and two substitutes from the shared player pool. Only your starting five score.",
    ],
    [
      "02",
      "Seasons last for 10 weeks",
      "Each week ends with its game on a Tuesday, when points are entered. Week 1 is the first game; every week after runs Wednesday to the next game. The season ends with the tenth game. Before the first game is pre-season, with unlimited transfers. Managers on the same points share a place in the table.",
    ],
    [
      "03",
      "Start with £100m",
      "Each manager gets their own £100m budget. A swap uses the outgoing player's current value against the incoming player's value.",
    ],
    [
      "04",
      "Points start when you buy a player",
      "A player's points count for your squad only from the week you acquire them onward.",
    ],
    [
      "05",
      "No full squad, no points",
      "You only score in weeks where you have all seven players. If your squad is short of seven, you score zero for that week.",
    ],
    [
      "06",
      "Transfers pause on Tuesdays",
      "You can add players or swap on every other day. The market locks for all of Tuesday, then reopens Wednesday.",
    ],
    [
      "07",
      "Transfers are one-for-one",
      "Fill your seven places and make as many transfers as you like during pre-season. After that, choose one player per week to replace (or play Unlimited Transfers).",
    ],
    [
      "08",
      "Subs play when your players don't",
      "When one of your main five players doesn't play, your highest-scoring substitutes will automatically fill in for them.",
    ],
    [
      "09",
      "Pick a captain",
      "Your captain scores double points. If they don't play, nobody gets the bonus.",
    ],
    [
      "10",
      "Picks lock in for the next game",
      "Line-up, captain and stratagem choices count for the week's game, the coming Tuesday; pre-season choices count for week 1. On the Tuesday itself everything is locked while points go in. Leading the table, climbing it and the record score only count towards achievements from week 3.",
    ],
    [
      "11",
      "Stratagems",
      "Triple Captain (your captain scores triple), Unlimited Transfers (swap as many players as you like in that window) and Bench Boost (your two subs score too). Each is free once a season, then £5m from your budget. One per week, and they can't be taken back.",
    ],
    [
      "12",
      "Have fun",
      "Remember, this is a fantasy league that is just for fun. If you think you are under-costed, then back yourself and buy yourself!",
    ],
  ];

  const scoring = [
    ["+1 pt", "Goal"],
    ["+1 pt", "Assist"],
    ["+1 pt", "Save"],
    ["+1 pt", "Significant Defensive Contribution*"],
    ["+5 pts", "Turning up"],
    ["+5 pts", "Man of the Match"],
    ["-1 pt", "Being Late"],
    ["-1 pt", "Yellow Card"],
    ["-2 pts", "Own Goal"],
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">THE HOUSE RULES</span>
          <h1>How this works</h1>
          <p>Rules subject to change if necessary.</p>
        </div>
        <span className="table-gameweek">£100M STARTING BUDGET</span>
      </div>
      <div className="how-grid">
        {rules.map(([number, title, copy]) => (
          <article className="how-item" key={number}>
            <span className="how-number">{number}</span>
            <h2>{title}</h2>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      <section className="scoring-section" aria-labelledby="scoring-heading">
        <div className="scoring-heading">
          <span className="eyebrow">MATCHDAY</span>
          <h2 id="scoring-heading">Scoring</h2>
        </div>
        <div className="scoring-table">
          {scoring.map(([points, action]) => (
            <div className="scoring-row" key={action}>
              <strong className={points.startsWith("-") ? "points-negative" : "points-positive"}>
                {points}
              </strong>
              <span>{action}</span>
            </div>
          ))}
        </div>
        <p className="scoring-footnote">
          * A block that stops a goal or a 1-on-1 challenge that stops an opponent in a dangerous
          position.
        </p>
      </section>
    </>
  );
}
