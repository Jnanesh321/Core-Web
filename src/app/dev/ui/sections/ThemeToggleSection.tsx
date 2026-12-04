
"use client";

import ThemeToggle from "@/components/theme/ThemeToggle";
import { useTheme } from "@/lib/hooks/useTheme";

export default function ThemeToggleSection() {
  const { theme } = useTheme();

  return (
    <section className="rounded-xl border border-line bg-card p-6">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-fg">
          Theme Toggle
        </h2>
        <p className="mt-1 text-sm text-fg2">
          Both buttons share the same theme state. Try either one!
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <span className="text-sm text-fg2">Toggle A</span>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <span className="text-sm text-fg2">Toggle B</span>
        </div>
      </div>

      <p className="mt-5 text-sm text-fg2">
        Current theme: <span className="font-semibold text-fg">{theme}</span>
      </p>
    </section>
  );
}
