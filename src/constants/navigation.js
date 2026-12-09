import { ArrowDownUp, BookOpen, CalendarDays, Home } from "lucide-react";

export const NAV_SECTIONS = [
  { id: "home", label: "My pitch", icon: Home },
  { id: "market", label: "Squad & market", icon: ArrowDownUp },
  { id: "weekly", label: "Weekly", icon: CalendarDays },
  { id: "how", label: "Rules", icon: BookOpen },
];

export const PAGE_TITLES = {
  home: "My pitch",
  market: "Squad & market",
  table: "League table",
  weekly: "Weekly",
  admin: "Admin data",
  how: "Rules",
};

/** @param {import('../types/league').LeaguePage} page */
export function getPageTitle(page) {
  return PAGE_TITLES[page] || PAGE_TITLES.home;
}
