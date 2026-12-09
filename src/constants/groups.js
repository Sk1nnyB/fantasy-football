import { LEAGUE_NAME, SEASON_START_DATE } from "./league";

/** @type {import('../domain/groups').Group} */
export const MAIN_GROUP = {
  id: "main",
  name: LEAGUE_NAME,
  seasonStartDate: SEASON_START_DATE,
  frozenWeek: null,
};

/** @type {import('../domain/groups').League} */
export const MAIN_LEAGUE = {
  id: "friends",
  groupId: MAIN_GROUP.id,
  name: "Friends League",
  managerUids: null,
};
