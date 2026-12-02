import { ArrowDownUp, BookOpen, Home } from "lucide-react";

/** @type {import('../types/league').LeaguePage[]} */
export const LEAGUE_PAGES = ["home", "market", "table", "how", "admin"];

export const NAV_SECTIONS = [
  { id: "home", label: "My pitch", icon: Home },
  { id: "market", label: "Squad & market", icon: ArrowDownUp },
  { id: "how", label: "Rules", icon: BookOpen },
];

export const PAGE_TITLES = {
  home: "My pitch",
  market: "Squad & market",
  table: "League table",
  admin: "Admin data",
  how: "Rules",
};

export const LEAGUE_NAME = "Five-a-sde Fantasy League";

export const SEASON_START_DATE = "2026-12-16T00:00:00";
export const SEASON_LENGTH_WEEKS = 10;
export const STARTING_BUDGET = 100;
export const SQUAD_SIZE = 7;
export const STARTER_COUNT = 5;
export const SUBSTITUTE_COUNT = 2;