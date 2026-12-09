import { IS_TEST_ENVIRONMENT } from "../constants/environment";
import { MAIN_GROUP, MAIN_LEAGUE } from "../constants/groups";
import { seedManagers, seedPlayers } from "../seed";
import { buildDemoProfile, DEMO_USER } from "../domain/profile";
import {
  buildTestLeague,
  buildTestProfile,
  TEST_GROUP,
  TEST_LEAGUE,
  TEST_USER,
} from "./testLeague";

/**
 * Everything that differs between the real site and the test environment:
 * the group and league shown, and the local data used without Firebase
 * (the demo league on the real site, the test league in the test one).
 */
export const ACTIVE_GROUP = IS_TEST_ENVIRONMENT ? TEST_GROUP : MAIN_GROUP;
export const ACTIVE_LEAGUE = IS_TEST_ENVIRONMENT ? TEST_LEAGUE : MAIN_LEAGUE;
export const LOCAL_USER = IS_TEST_ENVIRONMENT ? TEST_USER : DEMO_USER;

/** Fresh local players and managers. */
export function buildLocalLeague() {
  if (IS_TEST_ENVIRONMENT) return buildTestLeague();
  return { players: seedPlayers, managers: seedManagers };
}

/** The local user's profile for those players and managers. */
export function buildLocalProfile({ players, managers }, formation) {
  return IS_TEST_ENVIRONMENT ? buildTestProfile(managers) : buildDemoProfile(players, formation);
}
