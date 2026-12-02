import "./rules.css";

export default function RulesPage({ marketStatus }) {
  const rules = [
    ["01", "One team, your own fantasy squad", "We all play for the same in-house team. Every manager builds a personal squad of five starters and two substitutes from the shared player pool."],
    ["02", "Ten weeks, starting soon", "Pre-season is open now. Week 1 begins December 16, 2026, and the season runs for ten weeks. Points are entered for each player each week."],
    ["03", "Start with £100m", "Each manager gets their own £100m budget. A swap uses the outgoing player's current value against the incoming player's value."],
    ["04", "Points start when you buy", "A player's points count for your squad only from the week you acquire them onward. Earlier weeks are never added retroactively."],
    ["05", "Transfers pause on Tuesdays", "You can add players or swap on every other day. The market locks for all of Tuesday, then reopens Wednesday."],
    ["06", "Transfers are one-for-one", "Fill your seven places during pre-season. After that, choose one player to replace and one player to bring in."],
  ];

  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">THE HOUSE RULES</span><h1>How this works</h1><p>A ten-week fantasy league built around your Tuesday kickabout.</p></div><span className="table-gameweek">£100M STARTING BUDGET</span></div>
      <div className="how-grid">{rules.map(([number, title, copy]) => <article className="how-item" key={number}><span className="how-number">{number}</span><h2>{title}</h2><p>{copy}</p></article>)}</div>
      <div className={`market-notice ${marketStatus.canTrade ? "" : "market-notice-closed"}`}>{marketStatus.locked ? "The transfer market is closed today and reopens tomorrow." : marketStatus.phase === "preseason" ? `Pre-season is open. Week 1 starts in ${marketStatus.daysUntilStart} days.` : marketStatus.phase === "complete" ? "This season is complete." : `The market is open. You are currently in Week ${marketStatus.currentWeek}.`}</div>
    </>
  );
}
