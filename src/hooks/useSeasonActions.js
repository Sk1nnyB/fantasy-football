import { STARTING_BUDGET } from "../constants/league";
import { db } from "../lib/firebase";
import { resetForNewSeason, saveSeasonArchive } from "../lib/repository/season";
import {
  applySeasonArchive,
  applySeasonReset,
  buildSeasonArchive,
  planSeasonReset,
} from "../domain/seasonArchive";

/**
 * The admin's end-of-season steps: save the season's results, then reset
 * squads and scores for the next one. Without Firebase they change local state.
 */
export default function useSeasonActions({
  season,
  managers,
  players,
  weekCount,
  setManagers,
  setPlayers,
  setProfile,
  notify,
}) {
  const attempt = async (action, successMessage) => {
    try {
      await action();
      notify(successMessage);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  const saveSeasonResults = () =>
    attempt(async () => {
      const archive = buildSeasonArchive({ managers, players, weekCount });
      if (db) {
        await saveSeasonArchive(season, archive);
        return;
      }
      const next = applySeasonArchive({ managers, players }, archive, season);
      setManagers(next.managers);
      setPlayers(next.players);
    }, `${season} results saved. Trophies and the Weekly page now use them.`);

  const resetSeason = () =>
    attempt(async () => {
      const plan = planSeasonReset({ managers, players });
      if (db) {
        await resetForNewSeason(plan);
        return;
      }
      const next = applySeasonReset({ managers, players }, plan);
      setManagers(next.managers);
      setPlayers(next.players);
      // The demo manager's squad lives in their profile.
      setProfile((profile) => {
        if (!profile) return profile;
        const { weeklyTransfer: _cleared, ...rest } = profile;
        return {
          ...rest,
          squad: {},
          playerHistory: {},
          budget: STARTING_BUDGET,
          lineupOrder: [],
          captainId: null,
          weeklyPicks: {},
          stratagems: {},
          stratagemUses: {},
        };
      });
    }, "Squads, budgets and scores are reset for the next season.");

  return { saveSeasonResults, resetSeason };
}
