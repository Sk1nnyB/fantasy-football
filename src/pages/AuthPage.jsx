import { Sparkles } from "lucide-react";
import { LEAGUE_NAME } from "../constants/league";
import "./auth.css";

/** @typedef {import('../types/league').AuthMode} AuthMode */

/** @param {{ mode: AuthMode, setMode: (mode: AuthMode) => void, onSubmit: (event: React.FormEvent<HTMLFormElement>) => void, onDemo: () => void, configured: boolean, notice: string }} props */
export default function AuthPage({
  mode,
  setMode,
  onSubmit,
  onDemo,
  configured,
  notice,
}) {
  return (
    <div className="auth-screen">
      <div className="auth-visual">
        <div className="auth-visual-grid" />
        <div className="auth-topline">
          <span className="brand-mark">FL</span>
          <span> FIVE-A-SDE FANTASY LEAGUE<b>·</b> EST. 2026
          </span>
        </div>
        <div className="auth-story">
          <span className="eyebrow">
            <Sparkles size={14} /> Trade. Score. Win
          </span>
          <h1>
            Football is
            <br />
            <em>better with numbers.</em>
          </h1>
          <p>The Stoke Gifford-based five-a-sde fantasy league.</p>
          <div className="mini-lineup">
            <span className="mini-shirt">10</span>
            <span className="mini-shirt">7</span>
            <span className="mini-shirt">9</span>
            <span className="mini-line-label">
              TUESDAY, 8:30PM-ISH <i /> GOALS NORTH BRISTOL
            </span>
          </div>
        </div>
        <span className="auth-visual-foot">STOKE GIFFORD PREMIER LEAGUE</span>
      </div>
      <div className="auth-panel">
        <div className="auth-mobile-brand">
          <span className="brand-mark">FL</span>
          <strong>{LEAGUE_NAME}</strong>
        </div>
        <div className="auth-form-wrap">
          <span className="auth-kicker">WELCOME TO THE CLUB</span>
          <h2>
            {mode === "login"
              ? "Sign in."
              : "Sign up."}
          </h2>
          <p className="auth-intro">
            {mode === "login"
              ? "Complete your transfers by Tuesday."
              : "Create your manager account to join the league."}
          </p>
          {configured && (
            <form className="auth-form" onSubmit={onSubmit}>
              {mode === "signup" && (
                <label>
                  Manager name
                  <input
                    name="name"
                    type="text"
                    placeholder="e.g. Hugh Jass"
                    required
                  />
                </label>
              )}
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  placeholder="At least 6 characters"
                  minLength="6"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                />
              </label>
              <button className="button-primary auth-submit" type="submit">
                {mode === "login" ? "Sign in" : "Create account"}
                <span>→</span>
              </button>
            </form>
          )}
          {!configured && (
            <button className="button-primary auth-submit" onClick={onDemo}>
              Enter the demo league <span>→</span>
            </button>
          )}
          {configured && (
            <div className="auth-switch">
              {mode === "login" ? "New around here?" : "Already in the league?"}{" "}
              <button
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
              >
                {mode === "login" ? "Create account" : "Sign in"}
              </button>
            </div>
          )}
          {!configured && (
            <div className="auth-switch demo-switch">
              Want to connect a real account? Add Firebase settings in{" "}
              <code>.env</code>.
            </div>
          )}
          {notice && (
            <p className="auth-error" role="alert">
              {notice}
            </p>
          )}
          <div className="auth-terms">
            By joining, you agree to give Ben your first born son.
            <span> (They're for the mines.)</span>
          </div>
        </div>
        <div className="auth-footer">
          <span>© BEN BARROW</span>
          <span>VIBECODED FOR FUN</span>
        </div>
      </div>
    </div>
  );
}
