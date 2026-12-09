import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NotificationBell from "./NotificationBell";

const prices = {
  id: "prices:2",
  kind: "prices",
  week: 2,
  title: "New prices for week 2",
  body: "3 players changed value.",
  action: { page: "market" },
};
const closed = {
  id: "closed:x",
  kind: "closed",
  week: 2,
  title: "Transfer window closed today",
  body: "Reopens tomorrow.",
};
const oldPlayer = {
  id: "player:p",
  kind: "player",
  week: 1,
  title: "New in the market: Kit",
  body: "Northside",
  action: { playerId: "p" },
};

const setup = (unread = ["prices:2"]) => {
  const handlers = {
    onMarkAllRead: vi.fn(),
    onSelect: vi.fn(),
    onClear: vi.fn(),
    onClearAll: vi.fn(),
  };
  render(
    <NotificationBell
      notifications={[closed, prices, oldPlayer]}
      unreadIds={new Set(unread)}
      {...handlers}
    />,
  );
  return handlers;
};

describe("NotificationBell", () => {
  it("shows the unread count and marks everything read when opened", async () => {
    const { onMarkAllRead } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Notifications, 1 unread" }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    expect(screen.getByText("New")).toBeInTheDocument();
  });

  it("clears everything with Clear all", async () => {
    const { onClearAll, onClear } = setup();
    await userEvent.click(screen.getByRole("button", { name: /notifications/i }));
    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClearAll).toHaveBeenCalledTimes(1);
    expect(onClear).not.toHaveBeenCalled();
  });

  it("keeps read news listed until it is cleared with its X", async () => {
    const { onClear, onSelect } = setup();
    await userEvent.click(screen.getByRole("button", { name: /notifications/i }));
    expect(screen.getByText("New in the market: Kit")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: 'Clear "New in the market: Kit"' }));
    expect(onClear).toHaveBeenCalledWith("player:p");
    expect(onSelect).not.toHaveBeenCalled();
    // The panel stays open so several can be cleared in a row.
    expect(screen.getByText("Transfer window closed today")).toBeInTheDocument();
  });

  it("has an X on items that don't link anywhere too", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: /notifications/i }));
    expect(
      screen.getByRole("button", { name: 'Clear "Transfer window closed today"' }),
    ).toBeInTheDocument();
  });

  it("follows a notification and closes", async () => {
    const { onSelect } = setup();
    await userEvent.click(screen.getByRole("button", { name: /notifications/i }));
    await userEvent.click(screen.getByRole("button", { name: /^new prices for week 2/i }));
    expect(onSelect).toHaveBeenCalledWith(prices);
    expect(screen.queryByText("Transfer window closed today")).not.toBeInTheDocument();
  });
});
