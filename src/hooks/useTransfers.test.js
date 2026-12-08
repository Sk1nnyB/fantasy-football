import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import useTransfers from "./useTransfers";
import { getOwnedPlayers } from "../domain/players";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

// Demo mode only: nothing here should reach Firestore.
vi.mock("../lib/firebase", () => ({ db: null }));
vi.mock("../lib/repository/transfers", () => ({
  buyPlayer: vi.fn(),
  sellPlayer: vi.fn(),
  swapPlayers: vi.fn(),
}));

const OPEN = { phase: "season", currentWeek: 3, nextWeek: 3, canTrade: true, locked: false };

/** Runs useTransfers against real local state, like demo mode in the app. */
function setup({ squadIds = SEVEN, marketStatus = OPEN, budget = 20 } = {}) {
  const notify = vi.fn();
  const initialPlayers = [...SEVEN, "x", "y"].map((id) =>
    makePlayer(id, { value: id === "x" ? 9 : 6, ownerUids: squadIds.includes(id) ? ["demo"] : [] }),
  );
  const { result } = renderHook(() => {
    const [players, setPlayers] = useState(initialPlayers);
    const [profile, setProfile] = useState(makeManager(squadIds, { budget }));
    const owned = getOwnedPlayers(players, "demo", profile.squad);
    const actions = useTransfers({
      user: { uid: "demo" },
      profile,
      setProfile,
      demoMode: true,
      owned,
      players,
      setPlayers,
      notify,
      marketStatus,
    });
    return { ...actions, players, profile };
  });
  const player = (id) => result.current.players.find((p) => p.id === id);
  return { result, notify, player };
}

describe("useTransfers in demo mode", () => {
  it("buys into an open squad place", async () => {
    const { result, notify, player } = setup({ squadIds: SEVEN.slice(0, 6) });
    await act(() => result.current.buyPlayer(player("x")));
    expect(result.current.profile.squad).toHaveProperty("x");
    expect(result.current.profile.budget).toBe(11);
    expect(player("x").ownerUids).toContain("demo");
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining("added for £9.0m"));
  });

  it("sells a player", async () => {
    const { result, player } = setup();
    await act(() => result.current.sellPlayer(player("a")));
    expect(result.current.profile.squad).not.toHaveProperty("a");
    expect(result.current.profile.budget).toBe(26);
    expect(player("a").ownerUids).not.toContain("demo");
  });

  it("swaps, then lets the manager change their mind", async () => {
    const { result, player, notify } = setup();
    await act(() => result.current.swapPlayers(player("a"), player("x")));
    expect(result.current.profile.budget).toBe(17);
    expect(result.current.profile.weeklyTransfer).toMatchObject({
      outgoingId: "a",
      incomingId: "x",
    });

    await act(() => result.current.swapPlayers(player("x"), player("y")));
    expect(Object.keys(result.current.profile.squad)).toContain("y");
    expect(result.current.profile.squad).not.toHaveProperty("x");
    expect(result.current.profile.budget).toBe(20);
    expect(player("x").ownerUids).not.toContain("demo");
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining("swapped for"));
  });

  it("blocks a second transfer in the same week", async () => {
    const { result, player, notify } = setup();
    await act(() => result.current.swapPlayers(player("a"), player("x")));
    await act(() => result.current.swapPlayers(player("b"), player("y")));
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining("already used your transfer"));
    expect(result.current.profile.squad).toHaveProperty("b");
  });

  it("does nothing while the market is shut", async () => {
    const { result, player, notify } = setup({
      squadIds: SEVEN.slice(0, 6),
      marketStatus: { ...OPEN, canTrade: false, locked: true },
    });
    await act(() => result.current.buyPlayer(player("x")));
    expect(notify).toHaveBeenCalledWith("The transfer window is closed on Tuesdays.");
    expect(result.current.profile.squad).not.toHaveProperty("x");
  });
});
