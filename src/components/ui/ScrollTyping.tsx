"use client";

import { useScrollTyping } from "@/lib/hooks/useScrollTyping";

export interface ScrollTypingProps {
  text: string;
  as?: "p" | "h1" | "h2" | "span";
  reservedHeightClass: string;
  charDelayMs?: number;
  className?: string;
}

export function ScrollTyping({
  text,
  as: Tag = "p",
  reservedHeightClass,
  charDelayMs = 25,
  className = "",
}: ScrollTypingProps) {
  const { containerRef, displayedText } = useScrollTyping(text, charDelayMs);

  return (
    <div ref={containerRef} className={reservedHeightClass}>
      <span className="sr-only">{text}</span>
      <Tag aria-hidden="true" className={className}>
        {displayedText}
      </Tag>
    </div>
  );
}

export default ScrollTyping;
