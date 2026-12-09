import { STRATAGEMS } from "../constants/stratagems";
import { db } from "../lib/firebase";
import { playStratagem as playInFirestore } from "../lib/repository/stratagems";
import { formatPlayerValue } from "../domain/format";
import { getPickWeek, planStratagem } from "../domain/stratagems";
import { hasFreeTransfers } from "../domain/season";

/** Play a stratagem for the signed-in manager. Demo mode changes local state. */
export default function useStratagems({
  user,
  profile,
  setProfile,
  demoMode,
  marketStatus,
  notify,
}) {
  const pickWeek = getPickWeek(marketStatus);
  const when = {
    pickWeek,
    locked: marketStatus.locked,
    // Unlimited Transfers is pointless while transfers are already free.
    inSeason: marketStatus.phase === "season" && !hasFreeTransfers(marketStatus),
  };

  const playStratagem = async (stratagemId) => {
    const title = STRATAGEMS.find((item) => item.id === stratagemId)?.title ?? "Stratagem";
    try {
      let result;
      if (!db || demoMode) {
        const plan = planStratagem({ ...when, manager: profile, stratagemId });
        setProfile((current) => ({ ...current, ...plan.changes }));
        result = plan.result;
      } else {
        result = await playInFirestore(user.uid, { ...when, stratagemId });
      }
      notify(
        `${title} played for week ${pickWeek}${
          result.price ? ` for ${formatPlayerValue(result.price)}` : " (free)"
        }. Budget: ${formatPlayerValue(result.budget)}.`,
      );
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  return { playStratagem, stratagemWhen: when };
}
