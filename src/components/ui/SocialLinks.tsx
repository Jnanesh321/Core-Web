import { GitBranch, BriefcaseBusiness, Camera, Mail, Globe } from "lucide-react";

export type SocialPlatform = "github" | "linkedin" | "instagram" | "email" | "website";
export type SocialType = SocialPlatform | "twitter" | "youtube";
export interface SocialLinkItem {
  type: SocialType;
  url: string;
  label?: string;
}

export interface SocialLinksProps {
  links: {
    platform?: SocialPlatform;
    type?: SocialType;
    url: string;
    label?: string;
  }[];
  size?: "sm" | "md";
  className?: string;
}

const iconMap = {
  github: GitBranch,
  linkedin: BriefcaseBusiness,
  instagram: Camera,
  email: Mail,
  website: Globe,
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeSafeHref(platform: SocialType, rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (platform === "email") {
    const address = trimmed.toLowerCase().startsWith("mailto:")
      ? trimmed.slice(7).trim()
      : trimmed;
    return EMAIL_REGEX.test(address) ? `mailto:${address}` : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function SocialLinks({ links, size = "md", className = "" }: SocialLinksProps) {
  const valid = links.flatMap((item) => {
    const platform = item.platform ?? item.type;
    if (!platform) return [];
    const href = normalizeSafeHref(platform, item.url);
    if (!href) return [];
    return [{ ...item, platform, href }];
  });

  if (valid.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {valid.map((item, index) => {
        const Icon =
          item.platform === "twitter" || item.platform === "youtube"
            ? Globe
            : iconMap[item.platform as SocialPlatform];
        const ariaLabel =
          item.label?.trim() ||
          `${item.platform.charAt(0).toUpperCase()}${item.platform.slice(1)} profile`;

        return (
          <a
            key={`${item.platform}-${index}`}
            href={item.href}
            target={item.platform === "email" ? undefined : "_blank"}
            rel={item.platform === "email" ? undefined : "noopener noreferrer"}
            aria-label={ariaLabel}
            className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent text-fg2 hover:border-line hover:bg-card-hover hover:text-fg ${
              size === "sm" ? "h-11 w-11" : "h-11 w-11"
            }`}
          >
            <Icon size={size === "sm" ? 18 : 20} aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
