"use client";

import * as React from "react";

const BOOT_SESSION_KEY = "core_boot_seen";

export interface CoreLoaderProps {
  mode?: "boot" | "route";
  fadingOut?: boolean;
}

/**
 * Full-viewport strict-monochrome CoRE loading screen featuring the centered
 * geometric CoRE emblem with a subtle orbit ring, followed by the lowercase
 * `core` wordmark rendered in Pixelify Sans (`--font-display`).
 */
export function CoreLoader({
  mode = "route",
  fadingOut = false,
}: CoreLoaderProps) {
  return (
    <div
      role="status"
      aria-label="Loading CoRE"
      aria-live="polite"
      data-loader-mode={mode}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--text)] transition-opacity duration-300 ${
        fadingOut ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <span className="sr-only">Loading CoRE</span>

      {/* Stage 1: Centered CoRE Emblem with subtle dashed orbit ring */}
      <div className="core-loader-emblem relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
        <div
          aria-hidden="true"
          className="emblem-orbit absolute inset-0 rounded-full border border-dashed border-[var(--line)]"
        />
        <svg
          className="h-16 w-16 text-current sm:h-20 sm:w-20"
          viewBox="0 0 500 500"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="m221.644 59.778 5.722 5.73c12.66 12.659 33.181 12.659 45.841 0l6.302-6.302c12.652-12.653 33.174-12.653 45.826 0l115.17 115.17c12.653 12.652 12.653 33.174 0 45.826l-6.302 6.302c-12.659 12.66-12.659 33.181 0 45.841l6.302 6.302c12.66 12.659 12.66 33.181 0 45.84L324.769 440.216c-12.659 12.66-33.174 12.66-45.833 0l-6.302-6.302c-12.66-12.659-33.181-12.659-45.841 0l-6.875 6.875c-12.659 12.66-33.181 12.66-45.84 0L163.2 429.904c-12.66-12.653-12.66-33.181 0-45.84l12.604-12.605c12.652-12.652 33.181-12.652 45.84 0l5.729 5.736c12.653 12.653 33.181 12.653 45.841 0l104.264-104.271c12.659-12.659 12.659-33.18 0-45.84-12.653-12.659-33.174-12.659-45.827 0l-58.437 58.438c-12.66 12.659-33.188 12.659-45.841 0l-12.031-12.032c-12.659-12.659-12.659-33.18 0-45.84l58.438-58.437c12.659-12.653 12.659-33.174 0-45.834l-.573-.573c-12.66-12.652-33.181-12.652-45.841 0L123.095 227.077c-12.659 12.66-12.659 33.181 0 45.841l6.875 6.875c12.66 12.652 12.66 33.18 0 45.84l-12.604 12.604c-12.659 12.653-33.18 12.653-45.84 0l-12.031-12.031c-12.66-12.66-12.66-33.181 0-45.841l6.875-6.875c12.659-12.659 12.659-33.18 0-45.84l-6.303-6.295c-12.652-12.659-12.652-33.174 0-45.833L175.804 59.778c12.652-12.652 33.181-12.652 45.84 0" />
        </svg>
      </div>

      {/* Stage 2: Lowercase `core` wordmark in Pixelify Sans */}
      <span
        aria-hidden="true"
        className="font-display core-loader-wordmark mt-4 select-none text-4xl tracking-tight text-[var(--text)] sm:text-5xl"
      >
        core
      </span>
    </div>
  );
}

/**
 * Plays the CoRE boot sequence once per browser session (~1100ms total,
 * or 300ms under prefers-reduced-motion) without blocking SSR hydration.
 */
export function InitialBootLoader() {
  const [phase, setPhase] = React.useState<"visible" | "fading" | "done">(
    "visible"
  );

  React.useEffect(() => {
    try {
      if (window.sessionStorage.getItem(BOOT_SESSION_KEY) === "1") {
        setPhase("done");
        return;
      }
    } catch {
      // Ignore storage restrictions in private browsing
    }

    const markSeen = () => {
      try {
        window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    };

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const doneTimer = window.setTimeout(() => {
        markSeen();
        setPhase("done");
      }, 450);
      return () => window.clearTimeout(doneTimer);
    }

    const fadeTimer = window.setTimeout(() => {
      markSeen();
      setPhase("fading");
    }, 1450);
    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 1750);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") {
    return null;
  }

  return <CoreLoader mode="boot" fadingOut={phase === "fading"} />;
}
