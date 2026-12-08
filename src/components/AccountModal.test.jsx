import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountModal from "./AccountModal";

const renderModal = (props = {}) => {
  const handlers = { onClose: vi.fn(), onSave: vi.fn(), onLogout: vi.fn(), onThemeChange: vi.fn() };
  render(
    <AccountModal
      open
      displayName="Sam"
      clubName="Northside"
      theme="light"
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

describe("AccountModal", () => {
  it("turns dark mode on and off", async () => {
    const { onThemeChange } = renderModal();
    const toggle = screen.getByRole("switch", { name: /dark mode/i });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(onThemeChange).toHaveBeenCalledWith("dark");
  });

  it("shows dark mode as on when it is", async () => {
    const { onThemeChange } = renderModal({ theme: "dark" });
    const toggle = screen.getByRole("switch", { name: /dark mode/i });
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    expect(onThemeChange).toHaveBeenCalledWith("light");
  });

  it("only enables saving after a change", async () => {
    const { onSave } = renderModal();
    const save = screen.getByRole("button", { name: "Save changes" });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/^Team name/), " FC");
    await userEvent.click(save);
    expect(onSave).toHaveBeenCalledWith({ name: "Sam", club: "Northside FC" });
  });
});
