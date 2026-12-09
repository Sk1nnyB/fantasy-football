import { describe, expect, it } from "vitest";
import { planBuy, planSell, planSwap, resolveSwapIntent, TransferError } from "./transfers";
import { makeManager, makePlayer, SEVEN } from "../test/fixtures";

const ME = "m1";

describe("planBuy", () => {
  const player = makePlayer("x", { value: 8, ownerUids: ["other"] });

  it("adds the player, charges the budget and records the purchase", () => {
    const manager = makeManager(["a"], { budget: 20 });
    const plan = planBuy({ manager, managerId: ME, player, playerId: "x", acquiredWeek: 3 });
    expect(plan.managerChanges.budget).toBe(12);
    expect(plan.managerChanges.squad.x).toEqual({ acquiredWeek: 3, purchasePrice: 8 });
    expect(plan.managerChanges.playerHistory.x).toEqual([
      { acquiredWeek: 3, purchasePrice: 8, soldWeek: null },
    ]);
    expect(plan.managerChanges.playerHistory.a).toEqual(manager.playerHistory.a);
    expect(plan.ownerChanges).toEqual({ x: ["other", ME] });
    expect(plan.result).toEqual({ price: 8, budget: 12 });
  });

  it("keeps earlier spells when buying a player back", () => {
    const manager = makeManager([], {
      playerHistory: { x: [{ acquiredWeek: 1, purchasePrice: 6, soldWeek: 2 }] },
    });
    const plan = planBuy({ manager, managerId: ME, player, playerId: "x", acquiredWeek: 4 });
    expect(plan.managerChanges.playerHistory.x).toHaveLength(2);
  });

  it("starts managers without a stored budget on £100m", () => {
    const manager = makeManager([], { budget: undefined });
    expect(
      planBuy({ manager, managerId: ME, player, playerId: "x", acquiredWeek: 1 }).result.budget,
    ).toBe(92);
  });

  it("refuses duplicates, a full squad and an empty wallet", () => {
    const args = { managerId: ME, player, playerId: "x", acquiredWeek: 1 };
    expect(() => planBuy({ ...args, manager: makeManager(["x"]) })).toThrow(
      "already have this player",
    );
    expect(() => planBuy({ ...args, manager: makeManager(SEVEN) })).toThrow("squad is full");
    expect(() => planBuy({ ...args, manager: makeManager([], { budget: 7.9 }) })).toThrow(
      TransferError,
    );
  });

  it("doesn't change the records it was given", () => {
    const manager = makeManager(["a"]);
    const before = JSON.stringify(manager);
    planBuy({ manager, managerId: ME, player, playerId: "x", acquiredWeek: 1 });
    expect(JSON.stringify(manager)).toBe(before);
  });
});

describe("planSell", () => {
  const player = makePlayer("c", { value: 9, ownerUids: [ME, "other"] });

  it("refunds today's value, frees the place and closes the purchase", () => {
    const manager = makeManager(SEVEN, { budget: 1, weeklyTransfer: { week: 2 } });
    const plan = planSell({ manager, managerId: ME, player, playerId: "c", soldWeek: 3 });
    expect(plan.result).toEqual({ salePrice: 9, budget: 10 });
    expect(plan.managerChanges.squad).not.toHaveProperty("c");
    expect(Object.keys(plan.managerChanges.squad)).toHaveLength(6);
    expect(plan.managerChanges.playerHistory.c.at(-1).soldWeek).toBe(3);
    expect(plan.managerChanges.lineupOrder).not.toContain("c");
    expect(plan.managerChanges.weeklyTransfer).toBeNull();
    expect(plan.ownerChanges).toEqual({ c: ["other"] });
  });

  it("doesn't invent history for a player with none", () => {
    const manager = makeManager(SEVEN, { playerHistory: {} });
    const plan = planSell({ manager, managerId: ME, player, playerId: "c", soldWeek: 3 });
    expect(plan.managerChanges.playerHistory).toEqual({});
  });

  it("refuses a player not in the squad", () => {
    expect(() =>
      planSell({ manager: makeManager(["a"]), managerId: ME, player, playerId: "c", soldWeek: 1 }),
    ).toThrow("not in your squad");
  });
});

describe("resolveSwapIntent", () => {
  const transfer = { week: 3, outgoingId: "a", incomingId: "x" };

  it("is a plain swap when no transfer has been made this week", () => {
    const manager = makeManager(SEVEN);
    expect(resolveSwapIntent({ manager, clickedOutgoingId: "b", week: 3, inSeason: true })).toEqual(
      {
        realOutgoingId: "b",
        previousIncomingId: null,
        changingMind: false,
      },
    );
  });

  it("treats swapping out this week's signing as changing mind", () => {
    const manager = makeManager(SEVEN, { weeklyTransfer: transfer });
    expect(resolveSwapIntent({ manager, clickedOutgoingId: "x", week: 3, inSeason: true })).toEqual(
      {
        realOutgoingId: "a",
        previousIncomingId: "x",
        changingMind: true,
      },
    );
  });

  it("blocks a second transfer in the same week", () => {
    const manager = makeManager(SEVEN, { weeklyTransfer: transfer });
    expect(() =>
      resolveSwapIntent({ manager, clickedOutgoingId: "b", week: 3, inSeason: true }),
    ).toThrow("already used your transfer this week");
  });

  it("ignores last week's transfer and pre-season", () => {
    const manager = makeManager(SEVEN, { weeklyTransfer: transfer });
    expect(
      resolveSwapIntent({ manager, clickedOutgoingId: "b", week: 4, inSeason: true }).changingMind,
    ).toBe(false);
    expect(
      resolveSwapIntent({ manager, clickedOutgoingId: "b", week: 0, inSeason: false }).changingMind,
    ).toBe(false);
  });
});

describe("planSwap", () => {
  const outgoing = makePlayer("a", { value: 6, ownerUids: [ME] });
  const incoming = makePlayer("x", { value: 9, ownerUids: ["other"] });
  const swapArgs = (manager, week, overrides = {}) => ({
    manager,
    managerId: ME,
    week,
    outgoing,
    realOutgoingId: "a",
    incoming,
    incomingId: "x",
    ...overrides,
  });

  it("swaps players, settles the budget and hands over the line-up place", () => {
    const manager = makeManager(SEVEN, { budget: 10 });
    const plan = planSwap(swapArgs(manager, 3));
    expect(plan.result).toEqual({ salePrice: 6, purchasePrice: 9, budget: 7, undone: false });
    expect(plan.managerChanges.squad).not.toHaveProperty("a");
    expect(plan.managerChanges.squad.x).toEqual({ acquiredWeek: 3, purchasePrice: 9 });
    expect(plan.managerChanges.playerHistory.a.at(-1).soldWeek).toBe(3);
    expect(plan.managerChanges.lineupOrder[0]).toBe("x");
    expect(plan.ownerChanges).toEqual({ a: [], x: ["other", ME] });
  });

  it("records the week's transfer in season so it can be changed", () => {
    const manager = makeManager(SEVEN, { budget: 10 });
    const { weeklyTransfer } = planSwap(swapArgs(manager, 3)).managerChanges;
    expect(weeklyTransfer).toMatchObject({
      week: 3,
      outgoingId: "a",
      incomingId: "x",
      originalBudget: 10,
    });
    expect(weeklyTransfer.originalSquad).toBe(manager.squad);
    expect(weeklyTransfer.originalLineupOrder).toEqual(SEVEN);
  });

  it("allows extra swaps with Unlimited Transfers, leaving the week's record alone", () => {
    const earlier = { week: 3, outgoingId: "b", incomingId: "y" };
    const manager = makeManager(SEVEN, { budget: 10, weeklyTransfer: earlier });
    expect(() => planSwap(swapArgs(manager, 3))).toThrow(TransferError);
    const plan = planSwap(swapArgs(manager, 3, { unlimited: true }));
    expect(plan.managerChanges.squad).toHaveProperty("x");
    expect(plan.managerChanges).not.toHaveProperty("weeklyTransfer");
    expect(
      resolveSwapIntent({
        manager,
        clickedOutgoingId: "y",
        week: 3,
        inSeason: true,
        unlimited: true,
      }),
    ).toEqual({ realOutgoingId: "y", previousIncomingId: null, changingMind: false });
  });

  it("saves the new line-up as the picks for the next week, dropping a departed captain", () => {
    const manager = makeManager(SEVEN, { budget: 10, captainId: "a" });
    const changes = planSwap(swapArgs(manager, 3, { pickWeek: 4 })).managerChanges;
    expect(changes.captainId).toBeNull();
    expect(changes.weeklyPicks[4]).toEqual({
      lineupOrder: changes.lineupOrder,
      captainId: null,
      formation: "1-1-2-1",
    });
    expect(changes).not.toHaveProperty("formation");
    const kept = planSwap(swapArgs({ ...manager, captainId: "b" }, 3, { pickWeek: 4 }));
    expect(kept.managerChanges.weeklyPicks[4].captainId).toBe("b");
    expect(planSwap(swapArgs(manager, 3)).managerChanges).not.toHaveProperty("weeklyPicks");
  });

  it("doesn't record a transfer in pre-season, and signings count from week 1", () => {
    const plan = planSwap(swapArgs(makeManager(SEVEN, { budget: 10 }), 0));
    expect(plan.managerChanges.weeklyTransfer).toBeNull();
    expect(plan.managerChanges.squad.x.acquiredWeek).toBe(1);
  });

  it("refuses an unaffordable swap", () => {
    expect(() => planSwap(swapArgs(makeManager(SEVEN, { budget: 2 }), 3))).toThrow(
      "budget is too low",
    );
  });

  it("needs a full squad, an owned outgoing player and a new incoming one", () => {
    expect(() => planSwap(swapArgs(makeManager(SEVEN.slice(0, 6)), 3))).toThrow("Fill all seven");
    expect(() => planSwap(swapArgs(makeManager(SEVEN), 3, { realOutgoingId: "zzz" }))).toThrow(
      "Choose a player",
    );
    expect(() => planSwap(swapArgs(makeManager(SEVEN), 3, { incomingId: "b" }))).toThrow(
      "already have that player",
    );
  });

  describe("changing mind later in the week", () => {
    // Week 3: swapped a (6.0) for x (9.0), budget 10 -> 7. Now x is swapped for y.
    const afterFirstSwap = () => {
      const start = makeManager(SEVEN, { budget: 10 });
      const first = planSwap(swapArgs(start, 3));
      return { ...start, ...first.managerChanges };
    };
    const y = makePlayer("y", { value: 4 });
    const xOwned = makePlayer("x", { value: 9, ownerUids: ["other", ME] });

    it("replaces the original player, priced from before the first swap", () => {
      const manager = afterFirstSwap();
      const plan = planSwap(
        swapArgs(manager, 3, {
          incoming: y,
          incomingId: "y",
          previousIncoming: xOwned,
          previousIncomingId: "x",
        }),
      );
      expect(plan.result.budget).toBe(12); // 10 + 6 - 4
      expect(Object.keys(plan.managerChanges.squad).sort()).toEqual([
        "b",
        "c",
        "d",
        "e",
        "f",
        "g",
        "y",
      ]);
      expect(plan.managerChanges.playerHistory).not.toHaveProperty("x");
      expect(plan.managerChanges.weeklyTransfer).toMatchObject({
        outgoingId: "a",
        incomingId: "y",
        originalBudget: 10,
      });
      expect(plan.managerChanges.lineupOrder).toEqual(["y", ...SEVEN.slice(1)]);
      expect(plan.ownerChanges.x).toEqual(["other"]);
    });

    it("undoes the week's transfer when swapping the original player back", () => {
      const manager = afterFirstSwap();
      const plan = planSwap(
        swapArgs(manager, 3, {
          incoming: outgoing,
          incomingId: "a",
          previousIncoming: xOwned,
          previousIncomingId: "x",
        }),
      );
      expect(plan.result).toMatchObject({ budget: 10, undone: true });
      expect(plan.managerChanges.squad).toEqual(makeManager(SEVEN).squad);
      expect(plan.managerChanges.lineupOrder).toEqual(SEVEN);
      expect(plan.managerChanges.weeklyTransfer).toBeNull();
      expect(plan.ownerChanges).toEqual({ a: [ME], x: ["other"] });
    });
  });
});

describe("lastTransfer", () => {
  // firestore.rules checks transfers against this instead of searching the squad.
  it("names the player bought, sold, or swapped in and out", () => {
    const buyer = makeManager(["a"], { budget: 20 });
    const bought = makePlayer("x", { value: 8 });
    expect(
      planBuy({ manager: buyer, managerId: ME, player: bought, playerId: "x", acquiredWeek: 1 })
        .managerChanges.lastTransfer,
    ).toEqual({ inId: "x", outId: null });

    const seller = makeManager(SEVEN);
    const sold = makePlayer("c", { value: 5 });
    expect(
      planSell({ manager: seller, managerId: ME, player: sold, playerId: "c", soldWeek: 1 })
        .managerChanges.lastTransfer,
    ).toEqual({ inId: null, outId: "c" });

    const swap = planSwap({
      manager: makeManager(SEVEN, { budget: 10 }),
      managerId: ME,
      week: 3,
      outgoing: makePlayer("a", { value: 5 }),
      realOutgoingId: "a",
      incoming: makePlayer("x", { value: 5 }),
      incomingId: "x",
    });
    expect(swap.managerChanges.lastTransfer).toEqual({ inId: "x", outId: "a" });
  });
});
