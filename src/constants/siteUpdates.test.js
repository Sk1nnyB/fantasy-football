import { describe, expect, it } from "vitest";
import { SITE_UPDATES } from "./siteUpdates";
import { PAGE_TITLES } from "./navigation";

// Guards for hand-written release notes: a mistake here would show a broken
// notification to every manager, or re-show old news.
describe("SITE_UPDATES", () => {
  it("has unique ids", () => {
    const ids = SITE_UPDATES.map((update) => update.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(SITE_UPDATES)("$id is complete and valid", (update) => {
    expect(update.id).toMatch(/^[a-z0-9-]+$/);
    expect(update.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(new Date(`${update.date}T00:00:00`).getTime())).toBe(false);
    expect(update.title.trim()).not.toBe("");
    expect(update.body.trim()).not.toBe("");
    if (update.page) expect(Object.keys(PAGE_TITLES)).toContain(update.page);
  });
});
