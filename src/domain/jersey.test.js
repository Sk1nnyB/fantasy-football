import { describe, expect, it } from "vitest";
import { getJerseyTextColor, getPlayerJerseyColor } from "./jersey";

describe("getPlayerJerseyColor", () => {
  it("uses the chosen colour when set", () => {
    expect(getPlayerJerseyColor({ id: "p1", jerseyColor: "#123456" })).toBe("#123456");
  });

  it("picks the same palette colour for the same player every time", () => {
    const player = { id: "p7", name: "Arlo James" };
    expect(getPlayerJerseyColor(player)).toBe(getPlayerJerseyColor({ ...player }));
    expect(getPlayerJerseyColor(player)).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe("getJerseyTextColor", () => {
  it("uses dark text on light shirts and white on dark ones", () => {
    expect(getJerseyTextColor("#D6ED69")).toBe("#173829");
    expect(getJerseyTextColor("#123c2d")).toBe("#FFFFFF");
  });

  it("falls back to dark text for unreadable input", () => {
    expect(getJerseyTextColor("red")).toBe("#173829");
  });
});
