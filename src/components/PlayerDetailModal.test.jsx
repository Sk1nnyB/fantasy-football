import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import PlayerDetailModal from "./PlayerDetailModal";
import { makePlayer } from "../test/fixtures";

const striker = makePlayer("p9", {
  name: "Morgan Hayes",
  value: 9,
  weeklyPoints: { 1: 3, 2: 8 },
  valueHistory: { 1: 8, 2: 9 },
});

describe("PlayerDetailModal", () => {
  it("lists previous games, newest first", () => {
    render(<PlayerDetailModal player={striker} onClose={vi.fn()} />);
    const games = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(games.map((game) => game.textContent)).toEqual([
      "Week 28 pts£9.0m (+£1.0m)",
      "Week 13 pts£8.0m",
    ]);
    expect(screen.getByText("8 pts · week 2")).toBeInTheDocument();
  });

  it("shows the manager's own purchase for a player they own", () => {
    render(
      <PlayerDetailModal
        player={striker}
        acquisition={{ acquiredWeek: 1, purchasePrice: 8 }}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getAllByText(/in your squad/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Since week 1 · +£1.0m")).toBeInTheDocument();
  });

  it("says when there are no games yet", () => {
    render(<PlayerDetailModal player={makePlayer("new")} onClose={vi.fn()} />);
    expect(screen.getByText(/no games played yet/i)).toBeInTheDocument();
    expect(screen.queryByText("FUN FACT")).not.toBeInTheDocument();
  });

  it("shows the admin's fun fact", () => {
    const player = { ...striker, funFact: "Once nutmegged the referee." };
    render(<PlayerDetailModal player={player} onClose={vi.fn()} />);
    expect(screen.getByText("FUN FACT")).toBeInTheDocument();
    expect(screen.getByText("Once nutmegged the referee.")).toBeInTheDocument();
  });
});
