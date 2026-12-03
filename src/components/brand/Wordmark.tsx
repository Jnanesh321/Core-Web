import * as React from "react";

export interface WordmarkProps {
  size?: "header" | "hero";
  className?: string;
}

export function Wordmark({ size = "header", className = "" }: WordmarkProps) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className={`font-display ${size === "hero" ? "text-4xl sm:text-5xl lg:text-7xl" : "text-2xl"}`}>
        core
      </span>
      <span className={size === "hero" ? "text-xl font-semibold sm:text-2xl lg:text-3xl" : "text-base font-semibold"}>
        VCET
      </span>
    </span>
  );
}
