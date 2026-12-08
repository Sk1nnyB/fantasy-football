import { ClipboardList, Plus } from "lucide-react";
import { DEFAULT_JERSEY_COLOR } from "../../../domain/jersey";
import { buildPlayerFromForm, FUN_FACT_MAX_LENGTH } from "../../../domain/admin";

/** Add a new player to the shared pool. `onAdd` resolves true when saved. */
export default function AddPlayerForm({ week, onAdd }) {
  const submit = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const player = buildPlayerFromForm(new FormData(formElement), week);
    if (!player.name) return;
    if (await onAdd(player)) formElement.reset();
  };

  return (
    <section className="admin-form-panel">
      <div className="admin-panel-head">
        <span className="admin-icon">
          <ClipboardList size={18} />
        </span>
        <div>
          <h2>Add a player</h2>
          <p>New players are added to the league pool.</p>
        </div>
      </div>
      <form className="player-form" onSubmit={submit}>
        <label>
          Player name
          <input name="name" placeholder="e.g. Morgan Hayes" required />
        </label>
        <div className="form-two">
          <label>
            Shirt number
            <input name="number" type="number" min="1" max="99" placeholder="10" />
          </label>
          <label>
            Club
            <input name="club" placeholder="e.g. Northside FC" required />
          </label>
        </div>
        <div className="form-two">
          <label>
            Age
            <input name="age" type="number" min="16" max="50" placeholder="25" />
          </label>
          <label>
            Preferred foot
            <select name="foot" defaultValue="">
              <option value="">—</option>
              <option value="Left">Left</option>
              <option value="Right">Right</option>
              <option value="Both">Both</option>
            </select>
          </label>
        </div>
        <label>
          Value (£m)
          <input name="value" type="number" min="0" step="0.1" placeholder="8.5" required />
        </label>
        <div className="form-two">
          <label>
            Shirt colour
            <input name="jerseyColor" type="color" defaultValue={DEFAULT_JERSEY_COLOR} />
          </label>
          <label className="injury-toggle">
            <input name="injured" type="checkbox" />
            Injured
          </label>
        </div>
        <label>
          Fun fact (optional)
          <textarea
            name="funFact"
            rows={2}
            maxLength={FUN_FACT_MAX_LENGTH}
            placeholder="e.g. Has never once passed the ball to his left"
          />
        </label>
        <label>
          <small>
            New players are available to every manager. Each manager buys into their own squad using
            their own budget.
          </small>
        </label>
        <button className="button-primary admin-submit" type="submit">
          <Plus size={17} /> Add to league
        </button>
      </form>
    </section>
  );
}
