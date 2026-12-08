import { describe, expect, it } from "vitest";
import {
  formatAgeAndFoot,
  formatPlayerName,
  formatPlayerValue,
  formatValueDifference,
} from "./format";

describe("formatPlayerValue", () => {
  it("shows millions to one decimal place", () => {
    expect(formatPlayerValue(8.5)).toBe("£8.5m");
    expect(formatPlayerValue("12")).toBe("£12.0m");
  });

  it("treats missing values as zero", () => {
    expect(formatPlayerValue(undefined)).toBe("£0.0m");
    expect(formatPlayerValue(null)).toBe("£0.0m");
  });
});

describe("formatValueDifference", () => {
  it("signs gains and losses", () => {
    expect(formatValueDifference(2.5)).toBe("+£2.5m");
    expect(formatValueDifference(-1)).toBe("−£1.0m");
    expect(formatValueDifference(0)).toBe("+£0.0m");
  });
});

describe("formatPlayerName", () => {
  it("abbreviates the first name", () => {
    expect(formatPlayerName("Leo Hart")).toBe("L. Hart");
    expect(formatPlayerName("  jude  van  ellis ")).toBe("J. ellis");
  });

  it("keeps single names and handles blanks", () => {
    expect(formatPlayerName("Pelé")).toBe("Pelé");
    expect(formatPlayerName("")).toBe("Player");
    expect(formatPlayerName(undefined)).toBe("Player");
  });
});

describe("formatAgeAndFoot", () => {
  it("shows whichever details are known", () => {
    expect(formatAgeAndFoot({ age: 24, foot: "Left" })).toBe("Age 24 · Left foot");
    expect(formatAgeAndFoot({ foot: "Right" })).toBe("Right foot");
    expect(formatAgeAndFoot({})).toBe("");
  });
});
