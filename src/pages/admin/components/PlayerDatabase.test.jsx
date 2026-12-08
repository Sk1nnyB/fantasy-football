import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PlayerDatabase from "./PlayerDatabase";
import { makePlayer } from "../../../test/fixtures";

describe("PlayerDatabase fun facts", () => {
  it("saves an edited fun fact for that player", async () => {
    const onUpdateFunFact = vi.fn();
    const player = makePlayer("p1", { name: "Leo Hart", funFact: "Old fact" });
    render(
      <PlayerDatabase
        players={[player, makePlayer("p2")]}
        managers={[]}
        week={1}
        onRemove={vi.fn()}
        onUpdateWeek={vi.fn()}
        onUpdateFunFact={onUpdateFunFact}
      />,
    );

    const [input] = screen.getAllByPlaceholderText("Something the league should know");
    expect(input).toHaveValue("Old fact");
    await userEvent.clear(input);
    await userEvent.type(input, "Wears odd socks for luck");
    await userEvent.click(screen.getAllByRole("button", { name: "Save fact" })[0]);

    expect(onUpdateFunFact).toHaveBeenCalledWith(player, "Wears odd socks for luck");
  });
});
