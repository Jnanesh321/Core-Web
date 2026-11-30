
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Pause,
  Play,
} from "lucide-react";

export interface Announcement {
  id: string;
  message: string;
  href?: string;
  type: "info" | "deadline" | "success";
  publishedAt: string;
}

export interface AnnouncementBannerProps {
  announcements: Announcement[];
  autoRotateMs?: number;
}

const announcementStyles = {
  info: {
    icon: Megaphone,
    iconClassName: "text-brand-cyan",
  },
  deadline: {
    icon: Clock,
    iconClassName: "text-warning",
  },
  success: {
    icon: CheckCircle2,
    iconClassName: "text-success",
  },
};

export function AnnouncementBanner({
  announcements,
  autoRotateMs = 6000,
}: AnnouncementBannerProps) {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = React.useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    React.useState(false);
  const [isFading, setIsFading] = React.useState(false);

  const fadeTimeoutRef = React.useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const announcementCount = announcements.length;
  const currentAnnouncement = announcements[currentIndex];

  React.useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const updateMotionPreference = () => {
      setPrefersReducedMotion(mediaQuery.matches);
    };

    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);

    return () => {
      mediaQuery.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  React.useEffect(() => {
    if (currentIndex >= announcementCount) {
      setCurrentIndex(0);
    }
  }, [announcementCount, currentIndex]);

  React.useEffect(() => {
    return () => {
      if (fadeTimeoutRef.current) {
        clearTimeout(fadeTimeoutRef.current);
      }
    };
  }, []);

  const changeAnnouncement = React.useCallback(
    (nextIndex: number) => {
      if (announcementCount <= 1) return;

      if (fadeTimeoutRef.current) {
        clearTimeout(fadeTimeoutRef.current);
      }

      if (prefersReducedMotion) {
        setCurrentIndex(nextIndex);
        setIsFading(false);
        return;
      }

      setIsFading(true);

      fadeTimeoutRef.current = setTimeout(() => {
        setCurrentIndex(nextIndex);
        setIsFading(false);
        fadeTimeoutRef.current = null;
      }, 100);
    },
    [announcementCount, prefersReducedMotion],
  );

  const showPrevious = () => {
    const nextIndex =
      (currentIndex - 1 + announcementCount) % announcementCount;

    changeAnnouncement(nextIndex);
  };

  const showNext = React.useCallback(() => {
    const nextIndex = (currentIndex + 1) % announcementCount;
    changeAnnouncement(nextIndex);
  }, [announcementCount, changeAnnouncement, currentIndex]);

  React.useEffect(() => {
    const shouldPause =
      announcementCount <= 1 ||
      autoRotateMs <= 0 ||
      isHovered ||
      isFocused ||
      isManuallyPaused ||
      prefersReducedMotion;

    if (shouldPause) return;

    const interval = setInterval(() => {
      showNext();
    }, autoRotateMs);

    return () => clearInterval(interval);
  }, [
    announcementCount,
    autoRotateMs,
    isHovered,
    isFocused,
    isManuallyPaused,
    prefersReducedMotion,
    showNext,
  ]);

  if (announcementCount === 0 || !currentAnnouncement) {
    return null;
  }

  const { icon: Icon, iconClassName } =
    announcementStyles[currentAnnouncement.type];

  return (
    <section
      role="region"
      aria-label="Announcements"
      className="w-full border-y border-line bg-surface-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;

        if (
          !(nextTarget instanceof Node) ||
          !event.currentTarget.contains(nextTarget)
        ) {
          setIsFocused(false);
        }
      }}
    >
      <div className="mx-auto flex min-h-12 w-full max-w-screen-xl items-center gap-3 px-4 py-2">
        <Icon
          size={18}
          aria-hidden="true"
          className={`shrink-0 ${iconClassName}`}
        />

        <div
          aria-live="polite"
          aria-atomic="true"
          className={[
            "min-w-0 flex-1 text-sm font-normal text-text-body",
            prefersReducedMotion ? "" : "transition-opacity duration-200",
            isFading ? "opacity-0" : "opacity-100",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <p className="break-words">{currentAnnouncement.message}</p>

          {currentAnnouncement.href && (
            <Link
              href={currentAnnouncement.href}
              className="mt-1 inline-flex min-h-8 items-center gap-1 font-medium text-brand-cyan hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
            >
              Learn more
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>

        {announcementCount > 1 && (
          <div className="flex shrink-0 items-center gap-1">
            <span className="sr-only" aria-live="off">
              Announcement {currentIndex + 1} of {announcementCount}
            </span>

            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous announcement"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-body hover:bg-white/5 hover:text-text-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={showNext}
              aria-label="Next announcement"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-body hover:bg-white/5 hover:text-text-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsManuallyPaused((paused) => !paused)}
              aria-label={
                isManuallyPaused
                  ? "Resume announcement rotation"
                  : "Pause announcement rotation"
              }
              aria-pressed={isManuallyPaused}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-body hover:bg-white/5 hover:text-text-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
            >
              {isManuallyPaused ? (
                <Play size={16} aria-hidden="true" />
              ) : (
                <Pause size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
