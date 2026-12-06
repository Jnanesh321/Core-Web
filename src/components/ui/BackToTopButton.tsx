"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";

export interface BackToTopButtonProps {
  /** Forces the button to stay visible (useful for UI showcase previews). */
  forceVisible?: boolean;
  /** Scroll distance in pixels before the button appears. */
  threshold?: number;
  className?: string;
}

export function BackToTopButton({
  forceVisible = false,
  threshold = 400,
  className = "",
}: BackToTopButtonProps) {
  const [isScrolledPastThreshold, setIsScrolledPastThreshold] =
    React.useState(false);

  React.useEffect(() => {
    const updateVisibility = () => {
      setIsScrolledPastThreshold(window.scrollY > threshold);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateVisibility);
    };
  }, [threshold]);

  const isVisible = forceVisible || isScrolledPastThreshold;

  const handleClick = () => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

    window.scrollTo({ top: 0, behavior });
    document.documentElement.scrollTo({ top: 0, behavior });

    const focusMain = () => {
      const mainElement = document.getElementById("main") as HTMLElement | null;
      if (mainElement) {
        if (!mainElement.hasAttribute("tabindex")) {
          mainElement.setAttribute("tabindex", "-1");
        }
        mainElement.focus({ preventScroll: true });
      }
    };

    if (prefersReducedMotion || window.scrollY === 0) {
      focusMain();
    } else {
      window.addEventListener("scrollend", focusMain, { once: true });
      window.setTimeout(focusMain, 600);
    }
  };

  return (
    <button
      type="button"
      aria-label="Back to top"
      inert={!isVisible}
      onClick={handleClick}
      className={[
        "fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-fg transition-opacity duration-200 hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        isVisible
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}