export type Theme = "light" | "dark";

// index.html reads the same key
export const THEME_KEY = "accountable-theme";

export function savedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // Native controls and the blank page follow the mode
  root.style.colorScheme = theme === "dark" ? "dark" : "";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Blocked storage only means the choice is not remembered
  }
}
