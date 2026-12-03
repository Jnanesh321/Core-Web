import Link from "next/link";

export interface TechChipProps {
  label?: string;
  name?: string;
  slug?: string;
  href?: string;
  size?: "sm" | "md";
}

export function TechChip({
  name,
  label,
  slug: _slug,
  href,
  size = "md",
}: TechChipProps) {
  const text = label ?? name ?? "";
  const sizeClasses =
    size === "sm"
      ? "px-1.5 py-0.5 text-[0.75rem]"
      : "px-2 py-0.5 text-[0.8125rem]";

  const baseClasses = `inline-flex items-center rounded-full border border-line bg-bg2 font-mono text-fg2 ${sizeClasses}`;

  if (href) {
    return (
      <Link
        href={href}
        className={`${baseClasses} hover:border-fg`}
      >
        {text}
      </Link>
    );
  }

  return <span className={baseClasses}>{text}</span>;
}