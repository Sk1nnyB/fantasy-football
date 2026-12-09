import { Menu } from "lucide-react";
import { getPageTitle } from "../constants/navigation";
import { getSeasonLabel } from "../domain/season";
import NotificationBell from "./NotificationBell";

/** Breadcrumb, season status, notifications and (on mobile) the menu button. */
export default function Topbar({ leagueName, page, marketStatus, onOpenMenu, notifications }) {
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Open navigation" onClick={onOpenMenu}>
        <Menu size={22} />
      </button>
      <div className="breadcrumb">
        <span>{leagueName}</span>
        <span className="crumb-sep">/</span>
        <strong>{getPageTitle(page)}</strong>
      </div>
      <div className="topbar-right">
        <span className="round-pill">
          <span className="live-dot" /> {getSeasonLabel(marketStatus)}
        </span>
        {notifications && <NotificationBell {...notifications} />}
      </div>
    </header>
  );
}
