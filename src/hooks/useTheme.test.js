import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import useTheme from "./useTheme";

const preferDark = (dark) =>
  vi
    .spyOn(window, "matchMedia")
    .mockImplementation((query) => ({ matches: dark && query.includes("dark") }));

describe("useTheme", () => {
  it("follows the device until a choice is saved", () => {
    window.matchMedia = () => ({ matches: false });
    preferDark(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("remembers the choice and applies it to the page", () => {
    window.matchMedia = () => ({ matches: false });
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setTheme("dark"));
    expect(window.localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    const { result: again } = renderHook(() => useTheme());
    expect(again.current.theme).toBe("dark");
  });
});
