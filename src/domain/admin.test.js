import { describe, expect, it } from "vitest";
import {
  buildPlayerFromForm,
  cleanFunFact,
  findPlayerByName,
  FUN_FACT_MAX_LENGTH,
  parsePriceList,
} from "./admin";

describe("parsePriceList", () => {
  it("reads prices with or without £ and m, and comma-separated names", () => {
    const text = "£28m  Connor\n15 Harrison, Seb ,Jake\n\n£11.5M Sam";
    expect(parsePriceList(text)).toEqual([
      { name: "Connor", value: 28 },
      { name: "Harrison", value: 15 },
      { name: "Seb", value: 15 },
      { name: "Jake", value: 15 },
      { name: "Sam", value: 11.5 },
    ]);
  });

  it("skips lines that don't start with a price", () => {
    expect(parsePriceList("Prices this week:\nConnor £28m")).toEqual([]);
  });
});

describe("findPlayerByName", () => {
  const players = [{ name: "Sam Jones" }, { name: "Samuel Reed" }, { name: "Ben Sam" }];

  it("prefers an exact name, then a whole word, then any match", () => {
    expect(findPlayerByName(players, "samuel reed")).toBe(players[1]);
    expect(findPlayerByName(players, "Sam")).toBe(players[0]);
    expect(findPlayerByName(players, "reed")).toBe(players[1]);
    expect(findPlayerByName(players, "uel")).toBe(players[1]);
  });

  it("returns null when nobody matches", () => {
    expect(findPlayerByName(players, "Connor")).toBeNull();
  });
});

describe("buildPlayerFromForm", () => {
  const formFrom = (fields) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    return form;
  };

  it("builds a new market player for the week", () => {
    const player = buildPlayerFromForm(
      formFrom({
        name: " Morgan Hayes ",
        club: "Northside",
        number: "10",
        value: "8.5",
        age: "25",
        foot: "Left",
        injured: "on",
        jerseyColor: "#78BFA2",
        funFact: "  Once scored\nfrom his own half. ",
      }),
      3,
    );
    expect(player).toMatchObject({
      funFact: "Once scored from his own half.",
      name: "Morgan Hayes",
      club: "Northside",
      number: 10,
      value: 8.5,
      age: 25,
      foot: "Left",
      injured: true,
      listed: true,
      listedPrice: 8.5,
      valueHistory: { 3: 8.5 },
      weeklyPoints: { 3: 0 },
      ownerUids: [],
    });
  });

  it("leaves optional details empty", () => {
    const player = buildPlayerFromForm(
      formFrom({ name: "Kit", club: "X", value: "5", age: "", foot: "" }),
      1,
    );
    expect(player).toMatchObject({
      age: null,
      foot: null,
      funFact: null,
      injured: false,
      jerseyColor: null,
    });
  });
});

describe("cleanFunFact", () => {
  it("trims, joins lines and treats blank as no fact", () => {
    expect(cleanFunFact("  Plays in\n\ngoalkeeper gloves  ")).toBe("Plays in goalkeeper gloves");
    expect(cleanFunFact("   ")).toBeNull();
    expect(cleanFunFact(undefined)).toBeNull();
  });

  it("caps the length", () => {
    expect(cleanFunFact("x".repeat(500))).toHaveLength(FUN_FACT_MAX_LENGTH);
  });
});
