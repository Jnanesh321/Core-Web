import Link from "next/link";

export interface TechChipProps {
  name: string;
  slug?: string;
  href?: string;
  size?: "sm" | "md";
}

export function TechChip({
  name,
  slug: _slug,
  href,
  size = "md",
}: TechChipProps) {
  const sizeClasses =
    size === "sm"
      ? "px-1.5 py-0.5 text-[0.75rem]"
      : "px-2 py-0.5 text-[0.8125rem]";

  const baseClasses = `inline-flex items-center rounded-md border border-line-strong bg-surface-2 font-mono text-fg-body transition-colors ${sizeClasses}`;

  if (href) {
    return (
      <Link
        href={href}
        className={`${baseClasses} hover:border-brand-cyan/50`}
      >
        {name}
      </Link>
    );
  }

  return <span className={baseClasses}>{name}</span>;
}