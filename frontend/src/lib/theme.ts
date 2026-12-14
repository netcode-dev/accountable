export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

// index.html reads the same key
export const THEME_KEY = "accountable-theme";

const deviceDark = () => window.matchMedia("(prefers-color-scheme: dark)");

export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEMES.find((theme) => theme === saved) ?? "light";
  } catch {
    return "light";
  }
}

// Mark the page light or dark
function show(theme: Theme) {
  const dark = theme === "system" ? deviceDark().matches : theme === "dark";
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  // Native controls and the blank page follow the mode
  root.style.colorScheme = dark ? "dark" : "";
}

export function applyTheme(theme: Theme) {
  show(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Blocked storage only means the choice is not remembered
  }
}

// Keep a System choice in step with the device while the app is open
export function followDevice() {
  const device = deviceDark();
  const update = () => {
    if (savedTheme() === "system") show("system");
  };
  device.addEventListener("change", update);
  return () => device.removeEventListener("change", update);
}
