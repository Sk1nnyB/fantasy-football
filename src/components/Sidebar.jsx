import { Settings, ShieldCheck, Users } from "lucide-react";
import { CURRENT_SEASON } from "../constants/league";
import { NAV_SECTIONS } from "../constants/navigation";

export default function Sidebar({
  groupName,
  page,
  isAdmin,
  displayName,
  photoURL,
  marketPlayerCount,
  onChangePage,
  onAccountClick,
}) {
  return (
    <>
      <div className="brand">
        <span className="brand-mark">FL</span>
        <span>
          <strong>{groupName}</strong>
          <small>{CURRENT_SEASON}</small>
        </span>
      </div>
      <p className="nav-caption">LEAGUE</p>
      <nav className="main-nav" aria-label="Main navigation">
        {NAV_SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${page === id ? "active" : ""}`}
            onClick={() => onChangePage(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
            {id === "market" && marketPlayerCount > 0 && (
              <span className="nav-count">{marketPlayerCount}</span>
            )}
          </button>
        ))}
        <button
          className={`nav-item ${page === "table" ? "active" : ""}`}
          onClick={() => onChangePage("table")}
        >
          <Users size={18} />
          <span>League table</span>
        </button>
      </nav>
      <div className="sidebar-bottom">
        {isAdmin && (
          <>
            <p className="nav-caption">MANAGEMENT</p>
            <button
              className={`nav-item ${page === "admin" ? "active" : ""}`}
              onClick={() => onChangePage("admin")}
            >
              <ShieldCheck size={18} />
              <span>Admin data</span>
            </button>
          </>
        )}
        <button className="account-row" onClick={onAccountClick}>
          {photoURL ? (
            <img src={photoURL} alt="" className="avatar avatar-photo" />
          ) : (
            <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="account-copy">
            <strong>{displayName}</strong>
            <small>{isAdmin ? "League admin" : "Manager"}</small>
          </span>
          <Settings size={17} />
        </button>
      </div>
    </>
  );
}
