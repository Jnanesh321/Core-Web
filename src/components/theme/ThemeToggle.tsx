
"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/hooks/useTheme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <button
      type="button"
      className="theme-toggle-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line-strong text-fg transition-colors hover:bg-card-hover"
      aria-label="Light theme"
      aria-pressed={mounted ? theme === "light" : undefined}
      onClick={toggleTheme}
    >
      {theme === "light" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
