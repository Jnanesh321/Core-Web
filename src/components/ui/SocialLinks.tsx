import Link from "next/link";
import { Globe, Mail } from "lucide-react";
import type { ComponentType } from "react";

export type SocialType =
  | "github"
  | "linkedin"
  | "instagram"
  | "twitter"
  | "youtube"
  | "website"
  | "email";

export interface SocialLinkItem {
  type: SocialType;
  url: string;
  label?: string;
}

export interface SocialLinksProps {
  links: SocialLinkItem[];
  size?: "sm" | "md";
  className?: string;
}

interface IconProps {
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

function GithubIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function InstagramIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TwitterIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
    </svg>
  );
}

function YoutubeIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  );
}

const ICON_MAP: Record<SocialType, ComponentType<IconProps>> = {
  github: GithubIcon,
  linkedin: LinkedinIcon,
  instagram: InstagramIcon,
  twitter: TwitterIcon,
  youtube: YoutubeIcon,
  website: Globe,
  email: Mail,
};

function normalizeHref(type: SocialType, rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (type === "email") {
    const cleaned = trimmed.replace(/^mailto:/i, "").trim();
    if (!cleaned || !cleaned.includes("@")) return null;
    return `mailto:${cleaned}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatDefaultLabel(type: SocialType): string {
  const capitalized = type.charAt(0).toUpperCase() + type.slice(1);
  return `${capitalized} profile`;
}

export function SocialLinks({
  links,
  size = "md",
  className = "",
}: SocialLinksProps) {
  if (!Array.isArray(links) || links.length === 0) {
    return null;
  }

  const validItems = links
    .map((item) => {
      const href = normalizeHref(item.type, item.url);
      if (!href) return null;
      return {
        ...item,
        href,
        ariaLabel: item.label?.trim() || formatDefaultLabel(item.type),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (validItems.length === 0) {
    return null;
  }

  const buttonSizeClass =
    size === "sm" ? "h-11 w-11 md:h-9 md:w-9" : "h-11 w-11";
  const iconSizeClass = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {validItems.map((item, idx) => {
        const Icon = ICON_MAP[item.type];

        if (item.type === "email") {
          return (
            <a
              key={`${item.type}-${idx}`}
              href={item.href}
              aria-label={item.ariaLabel}
              className={`inline-flex shrink-0 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-white/5 hover:text-fg-high ${buttonSizeClass}`}
            >
              <Icon className={iconSizeClass} aria-hidden="true" />
            </a>
          );
        }

        return (
          <Link
            key={`${item.type}-${idx}`}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.ariaLabel}
            className={`inline-flex shrink-0 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-white/5 hover:text-fg-high ${buttonSizeClass}`}
          >
            <Icon className={iconSizeClass} aria-hidden="true" />
          </Link>
        );
      })}
    </div>
  );
}