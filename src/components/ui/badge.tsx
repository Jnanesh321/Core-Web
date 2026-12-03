import * as React from "react";

export type BadgeVariant = "filled" | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  mono?: boolean;
  icon?: React.ReactNode;
}

const variants: Record<BadgeVariant, string> = {
  filled: "border-fg bg-fg text-bg",
  outline: "border-line bg-bg2 text-fg3",
};

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = "outline", mono = false, icon, className = "", children, ...props }, ref) => {
    const combinedClassName = [
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
      "text-[13px] font-medium leading-5",
      mono ? "font-mono" : "",
      variants[variant],
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <span ref={ref} className={combinedClassName} {...props}>
        {icon && (
          <span
            className="inline-flex h-3.5 w-3.5 items-center justify-center"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}

        {children}
      </span>
    );
  },
);

Badge.displayName = "Badge";
