import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import useLineup from "./useLineup";
import { makePlayer, SEVEN } from "../../../test/fixtures";

const players = SEVEN.map((id) => makePlayer(id));
const ids = (lineup) => lineup.map((player) => player.id);

describe("useLineup", () => {
  it("swaps a starter with a substitute and saves the new order", () => {
    const onOrderChange = vi.fn();
    const { result } = renderHook(() => useLineup(players, { onOrderChange }));
    const [starter] = ids(result.current.lineup);
    const substitute = ids(result.current.lineup).at(-1);

    act(() => result.current.movePlayer(starter, substitute));

    expect(ids(result.current.lineup)[0]).toBe(substitute);
    expect(onOrderChange).toHaveBeenCalledTimes(1);
  });

  it("does not change the line-up while locked on a Tuesday", () => {
    const onOrderChange = vi.fn();
    const { result } = renderHook(() => useLineup(players, { onOrderChange, locked: true }));
    const before = ids(result.current.lineup);

    act(() => result.current.movePlayer(before[0], before.at(-1)));

    expect(ids(result.current.lineup)).toEqual(before);
    expect(onOrderChange).not.toHaveBeenCalled();
  });
});
