import { useEffect, useState } from "react";

const STORAGE_KEY = "theme";

/** The saved choice, else the device's preference. index.html applies the
 * same rule before React loads so the page never flashes the wrong theme. */
function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Storage can be unavailable (private mode); fall through to the device.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#161614" : "#123c2d");
  }, [theme]);

  const changeTheme = (nextTheme) => {
    setTheme(nextTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  };

  return { theme, setTheme: changeTheme };
}
