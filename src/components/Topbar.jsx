import { Menu } from "lucide-react";
import { getPageTitle } from "../constants/navigation";
import { getSeasonLabel } from "../domain/season";

/** Breadcrumb, season status and (on mobile) the menu button. */
export default function Topbar({ page, marketStatus, onOpenMenu }) {
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Open navigation" onClick={onOpenMenu}>
        <Menu size={22} />
      </button>
      <div className="breadcrumb">
        <span>Friends League</span>
        <span className="crumb-sep">/</span>
        <strong>{getPageTitle(page)}</strong>
      </div>
      <div className="topbar-right">
        <span className="round-pill">
          <span className="live-dot" /> {getSeasonLabel(marketStatus)}
        </span>
      </div>
    </header>
  );
}
