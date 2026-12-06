"use client";

import { useSyncExternalStore } from "react";

import {
  getTheme,
  setTheme,
  subscribeToTheme,
  toggleTheme,
  type Theme,
} from "@/lib/theme";

export function useTheme(): {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
} {
  const theme = useSyncExternalStore<Theme>(
    subscribeToTheme,
    getTheme,
    (): Theme => "dark"
  );

  return {
    theme,
    setTheme,
    toggleTheme,
  };
}