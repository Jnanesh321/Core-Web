
export type Theme = "dark" | "light";

const THEME_STORAGE_KEY = "core_theme";

type ThemeListener = () => void;

const listeners = new Set<ThemeListener>();

function getThemeFromDOM(): Theme {
  if (typeof document === "undefined") {
    return "dark";
  }

  return document.documentElement.classList.contains("light")
    ? "light"
    : "dark";
}

export function getTheme(): Theme {
  return getThemeFromDOM();
}

export function subscribeToTheme(listener: ThemeListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function notifyThemeChange(): void {
  listeners.forEach((listener) => listener());
}

export function setTheme(theme: Theme): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;

  root.classList.remove("dark", "light");
  root.classList.add(theme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Continue using the selected theme if storage is unavailable.
  }

  notifyThemeChange();
}

export function toggleTheme(): void {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}
