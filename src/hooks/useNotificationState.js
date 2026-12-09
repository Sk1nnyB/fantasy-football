import { useEffect, useState } from "react";
import { getInitiallyReadIds } from "../domain/notifications";

const readKey = (uid) => `notifications-read:${uid}`;
const clearedKey = (uid) => `notifications-cleared:${uid}`;

/** A saved id list, or null when nothing has been saved under `key`. */
function loadIds(key) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key));
    return Array.isArray(saved) ? new Set(saved) : null;
  } catch {
    return null;
  }
}

function saveIds(key, ids) {
  try {
    window.localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // Storage can be unavailable (private mode); then it lasts this visit only.
  }
}

const load = (uid) => ({
  uid,
  read: uid ? loadIds(readKey(uid)) : null,
  cleared: uid ? loadIds(clearedKey(uid)) : null,
});

/** "New in the market" news for players who were already read when clearing arrived. */
const playersIn = (ids, notifications) =>
  notifications.filter((item) => item.kind === "player" && ids.has(item.id)).map((item) => item.id);

/**
 * Which notifications a manager has read and which they have cleared with
 * the X, remembered on this device.
 *
 * The first time (nothing saved yet, and only once `ready` says the league
 * data has loaded) older news is marked read and the players already in the
 * pool are cleared, so the bell starts with just what's current.
 *
 * @param {string | undefined} uid
 * @param {import('../domain/notifications').LeagueNotification[]} notifications
 * @param {boolean} ready
 */
export default function useNotificationState(uid, notifications, ready) {
  const [state, setState] = useState(() => load(uid));

  // Switch to another manager's record during render (React's pattern for
  // resetting state on a prop change), then fill in any first-visit defaults.
  let current = state.uid === uid ? state : load(uid);
  if (uid && ready && current.read === null) {
    const read = new Set(getInitiallyReadIds(notifications));
    current = { ...current, read };
  }
  if (uid && ready && current.cleared === null) {
    current = { ...current, cleared: new Set(playersIn(current.read, notifications)) };
  }
  if (current !== state) setState(current);

  useEffect(() => {
    if (!state.uid) return;
    if (state.read) saveIds(readKey(state.uid), state.read);
    if (state.cleared) saveIds(clearedKey(state.uid), state.cleared);
  }, [state]);

  const { read, cleared } = current;
  const visible = notifications.filter((item) => !cleared?.has(item.id));
  const unreadIds = new Set(
    read ? visible.filter((item) => !read.has(item.id)).map((item) => item.id) : [],
  );

  /** Mark everything currently listed as read (older ids are dropped). */
  const markAllRead = () => {
    if (!uid) return;
    setState({ ...current, read: new Set(notifications.map((item) => item.id)) });
  };

  /** Clear one notification for good; it also counts as read. */
  const clear = (id) => {
    if (!uid) return;
    setState({
      ...current,
      read: new Set([...(current.read ?? []), id]),
      cleared: new Set([...(current.cleared ?? []), id]),
    });
  };

  /** Clear everything listed now; later news still shows up. */
  const clearAll = () => {
    if (!uid) return;
    const ids = notifications.map((item) => item.id);
    setState({
      ...current,
      read: new Set([...(current.read ?? []), ...ids]),
      cleared: new Set([...(current.cleared ?? []), ...ids]),
    });
  };

  return {
    notifications: visible,
    unreadIds,
    unreadCount: unreadIds.size,
    markAllRead,
    clear,
    clearAll,
  };
}
