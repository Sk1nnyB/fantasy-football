import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Lock,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import "./notifications.css";

const ICONS = {
  update: Sparkles,
  closed: Lock,
  injury: Stethoscope,
  points: Trophy,
  prices: TrendingUp,
  squad: Users,
  player: UserPlus,
};

/**
 * The top bar's bell. Opening it marks everything read; items that were
 * unread stay highlighted until it closes. The X on each item clears it.
 *
 * @param {{
 *   notifications: import('../domain/notifications').LeagueNotification[],
 *   unreadIds: Set<string>,
 *   onMarkAllRead: () => void,
 *   onSelect: (notification: import('../domain/notifications').LeagueNotification) => void,
 *   onClear: (id: string) => void,
 *   onClearAll?: () => void,
 * }} props
 */
export default function NotificationBell({
  notifications,
  unreadIds,
  onMarkAllRead,
  onSelect,
  onClear,
  onClearAll,
}) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(() => new Set());
  const rootRef = useRef(null);
  const unreadCount = unreadIds.size;

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setHighlighted(new Set(unreadIds));
    setOpen(true);
    if (unreadCount > 0) onMarkAllRead();
  };

  const choose = (notification) => {
    setOpen(false);
    onSelect(notification);
  };

  return (
    <div className="notification-bell" ref={rootRef}>
      <button
        type="button"
        className={`notification-button${open ? " is-open" : ""}`}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={toggle}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="notification-panel" role="region" aria-label="Notifications">
          <div className="notification-panel-head">
            <strong>Notifications</strong>
            {notifications.length > 0 && onClearAll ? (
              <button type="button" className="notification-clear-all" onClick={onClearAll}>
                Clear all
              </button>
            ) : (
              <small>{notifications.length ? "Latest league news" : ""}</small>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="notification-empty">
              All clear. News about prices, points and the site lands here.
            </p>
          ) : (
            <ul className="notification-list">
              {notifications.map((notification) => {
                const Icon = ICONS[notification.kind] || Bell;
                const isNew = highlighted.has(notification.id);
                const content = (
                  <>
                    <span className={`notification-icon notification-${notification.kind}`}>
                      <Icon size={15} />
                    </span>
                    <span className="notification-copy">
                      <strong>
                        {notification.title}
                        {isNew && <span className="notification-new">New</span>}
                      </strong>
                      <small>{notification.body}</small>
                    </span>
                  </>
                );
                return (
                  <li key={notification.id} className={isNew ? "is-unread" : ""}>
                    {notification.action ? (
                      <button
                        type="button"
                        className="notification-main"
                        onClick={() => choose(notification)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="notification-main">{content}</div>
                    )}
                    <button
                      type="button"
                      className="notification-clear"
                      aria-label={`Clear "${notification.title}"`}
                      title="Clear"
                      onClick={() => onClear(notification.id)}
                    >
                      <X size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
