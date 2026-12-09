import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import useNotificationState from "./useNotificationState";

const older = { id: "points:1", kind: "points", week: 1 };
const latest = { id: "prices:2", kind: "prices", week: 2 };
const player = { id: "player:p", kind: "player", week: 2 };
const saved = (key) => JSON.parse(window.localStorage.getItem(key));
const ids = (list) => list.map((item) => item.id);

afterEach(() => window.localStorage.clear());

describe("useNotificationState", () => {
  it("waits for the league data before taking the first-visit baseline", () => {
    const { result, rerender } = renderHook(
      ({ ready }) => useNotificationState("m1", [older, latest, player], ready),
      { initialProps: { ready: false } },
    );
    expect(result.current.unreadCount).toBe(0);
    expect(window.localStorage.getItem("notifications-read:m1")).toBeNull();

    rerender({ ready: true });
    expect([...result.current.unreadIds]).toEqual(["prices:2"]);
    // Players already in the pool start cleared, so the list isn't the whole pool.
    expect(ids(result.current.notifications)).toEqual(["points:1", "prices:2"]);
    expect(saved("notifications-read:m1")).toEqual(["points:1", "player:p"]);
    expect(saved("notifications-cleared:m1")).toEqual(["player:p"]);
  });

  it("shows new notifications as unread until marked read, and remembers that", () => {
    window.localStorage.setItem("notifications-read:m1", JSON.stringify(["points:1"]));
    const { result } = renderHook(() => useNotificationState("m1", [older, latest], true));
    expect(result.current.unreadCount).toBe(1);

    act(() => result.current.markAllRead());
    expect(result.current.unreadCount).toBe(0);

    const again = renderHook(() => useNotificationState("m1", [older, latest], true));
    expect(again.result.current.unreadCount).toBe(0);
  });

  it("clears a notification for good, counting it as read", () => {
    window.localStorage.setItem("notifications-read:m1", JSON.stringify([]));
    window.localStorage.setItem("notifications-cleared:m1", JSON.stringify([]));
    const { result } = renderHook(() => useNotificationState("m1", [older, latest], true));
    expect(result.current.unreadCount).toBe(2);

    act(() => result.current.clear("prices:2"));
    expect(ids(result.current.notifications)).toEqual(["points:1"]);
    expect(result.current.unreadCount).toBe(1);

    const again = renderHook(() => useNotificationState("m1", [older, latest], true));
    expect(ids(again.result.current.notifications)).toEqual(["points:1"]);
  });

  it("clears everything at once, but still shows news that arrives later", () => {
    window.localStorage.setItem("notifications-read:m1", JSON.stringify([]));
    window.localStorage.setItem("notifications-cleared:m1", JSON.stringify([]));
    const { result, rerender } = renderHook(({ list }) => useNotificationState("m1", list, true), {
      initialProps: { list: [older, latest] },
    });
    act(() => result.current.clearAll());
    expect(result.current.notifications).toEqual([]);
    expect(result.current.unreadCount).toBe(0);
    rerender({ list: [older, latest, player] });
    expect(ids(result.current.notifications)).toEqual(["player:p"]);
  });

  it("clears market news that was read before clearing existed", () => {
    window.localStorage.setItem("notifications-read:m1", JSON.stringify(["player:p"]));
    const { result } = renderHook(() => useNotificationState("m1", [latest, player], true));
    expect(ids(result.current.notifications)).toEqual(["prices:2"]);
  });

  it("keeps each manager's state separate", () => {
    window.localStorage.setItem("notifications-read:m1", JSON.stringify(["prices:2"]));
    window.localStorage.setItem("notifications-read:m2", JSON.stringify([]));
    const { result, rerender } = renderHook(
      ({ uid }) => useNotificationState(uid, [latest], true),
      { initialProps: { uid: "m1" } },
    );
    expect(result.current.unreadCount).toBe(0);
    rerender({ uid: "m2" });
    expect(result.current.unreadCount).toBe(1);
  });
});
