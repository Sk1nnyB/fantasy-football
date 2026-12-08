import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MySquadPanel from "./MySquadPanel";
import { makeManager, makePlayer, SEVEN } from "../../../test/fixtures";

const renderPanel = (ids, props = {}) => {
  const owned = ids.map((id) => makePlayer(id, { name: `Player ${id.toUpperCase()}`, value: 6 }));
  const handlers = { onSell: vi.fn(), onSelectOutgoing: vi.fn() };
  render(
    <MySquadPanel
      owned={owned}
      squad={makeManager(ids).squad}
      budget={10}
      canTrade
      outgoingId=""
      weeklyTransferInId={null}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

describe("MySquadPanel", () => {
  it("warns that an incomplete squad won't score", () => {
    renderPanel(SEVEN.slice(0, 5));
    expect(screen.getByRole("status")).toHaveTextContent("You won't score points until you have 7");
    expect(screen.getByText("2 OPEN PLACES")).toBeInTheDocument();
  });

  it("shows no warning for a full squad", () => {
    renderPanel(SEVEN);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("SQUAD COMPLETE")).toBeInTheDocument();
  });

  it("sells the chosen player", async () => {
    const { onSell } = renderPanel(SEVEN);
    await userEvent.click(screen.getByRole("button", { name: "Sell Player C" }));
    expect(onSell).toHaveBeenCalledWith(expect.objectContaining({ id: "c" }));
  });

  it("only lets this week's signing be swapped again", async () => {
    const { onSelectOutgoing } = renderPanel(SEVEN, { weeklyTransferInId: "c" });
    expect(screen.getByRole("button", { name: /A\. A|P\. A/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /P\. C/ }));
    expect(onSelectOutgoing).toHaveBeenCalledWith("c");
  });

  it("disables selling while the market is shut", () => {
    renderPanel(SEVEN, { canTrade: false });
    expect(screen.getByRole("button", { name: "Sell Player A" })).toBeDisabled();
  });
});
