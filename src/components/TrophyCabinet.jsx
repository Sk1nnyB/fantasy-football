import {
  Anchor,
  Crown,
  Flame,
  Lock,
  PiggyBank,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Utensils,
  Zap,
} from "lucide-react";
import "./trophy-cabinet.css";

const ICONS = {
  "manager-of-the-week": Star,
  "back-to-back": Flame,
  "top-of-the-table": Crown,
  "on-the-up": TrendingUp,
  "record-breaker": Zap,
  "full-house": Users,
  "set-and-forget": Anchor,
  "shrewd-buy": PiggyBank,
  "wooden-spoon": Utensils,
};
const PLACES = { 1: "1st", 2: "2nd", 3: "3rd" };

/**
 * Season trophies and achievements. With `showLocked`, achievements not yet
 * earned are shown greyed out (for your own cabinet); otherwise only earned
 * ones appear.
 * @param {{ honours: ReturnType<typeof import('../domain/achievements').getHonours>, showLocked?: boolean }} props
 */
export default function TrophyCabinet({ honours, showLocked = false }) {
  const shown = honours.achievements.filter((achievement) => showLocked || achievement.count > 0);
  const earnedCount = honours.achievements.filter((achievement) => achievement.count > 0).length;

  return (
    <div className="trophy-cabinet">
      <div className="trophy-shelf" aria-label="Season trophies">
        {honours.trophies.length === 0 ? (
          <p className="trophy-shelf-empty">
            <Trophy size={16} /> Finish in the top three to put a trophy here.
          </p>
        ) : (
          honours.trophies.map((trophy) => (
            <div
              className={`trophy place-${trophy.place}`}
              key={`${trophy.season}-${trophy.place}`}
            >
              <Trophy size={26} />
              <strong>{PLACES[trophy.place]}</strong>
              <small>{trophy.season}</small>
            </div>
          ))
        )}
      </div>
      <p className="achievement-count">
        Achievements · {earnedCount} / {honours.achievements.length}
      </p>
      {shown.length === 0 ? (
        <p className="achievement-empty">No achievements yet.</p>
      ) : (
        <ul className="achievement-grid">
          {shown.map((achievement) => {
            const Icon = ICONS[achievement.id] || Star;
            const earned = achievement.count > 0;
            return (
              <li
                key={achievement.id}
                className={`achievement ${earned ? "earned" : "locked"} achievement-${achievement.id}`}
              >
                <span className="achievement-icon">
                  {earned ? <Icon size={17} /> : <Lock size={14} />}
                </span>
                <span className="achievement-copy">
                  <strong>
                    {achievement.title}
                    {achievement.repeatable && achievement.count > 1 && (
                      <span className="achievement-times"> ×{achievement.count}</span>
                    )}
                  </strong>
                  <small>{achievement.description}</small>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
