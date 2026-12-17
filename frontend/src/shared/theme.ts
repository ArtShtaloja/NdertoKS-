export type ThemePreference = "light" | "dark";

const THEME_STORAGE_KEY = "ndertoks_theme";

export function getThemePreference(): ThemePreference {
  if (typeof localStorage === "undefined") return "light";
  return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
}

export function setThemePreference(theme: ThemePreference): void {
  if (typeof localStorage !== "undefined") localStorage.setItem(THEME_STORAGE_KEY, theme);
  if (typeof document !== "undefined") document.documentElement.dataset.theme = theme;
}

export function initializeTheme(): void {
  setThemePreference(getThemePreference());
}
