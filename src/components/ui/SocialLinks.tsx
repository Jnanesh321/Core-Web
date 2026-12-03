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

export function SocialLinks({ links, size = "md", className = "" }: SocialLinksProps) {
  const valid = links.filter((item) => item.url.trim() && (item.platform || item.type));
  if (valid.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {valid.map((item, index) => {
        const platform = (item.platform ?? item.type)!;
        const Icon =
          platform === "twitter" || platform === "youtube"
            ? Globe
            : iconMap[platform as SocialPlatform];
        const href = platform === "email" && !item.url.startsWith("mailto:")
          ? `mailto:${item.url}`
          : item.url;
        return (
          <a
            key={`${platform}-${index}`}
            href={href}
            target={platform === "email" ? undefined : "_blank"}
            rel={platform === "email" ? undefined : "noopener noreferrer"}
            aria-label={`${platform.charAt(0).toUpperCase()}${platform.slice(1)} profile`}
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
