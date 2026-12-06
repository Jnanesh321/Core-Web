"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";

export interface PhotoSlotProps {
  aspect: "16:9" | "4:3" | "4:5";
  src?: string;
  alt: string;
  placeholder?: string;
  priority?: boolean;
  className?: string;
}

const ASPECT_CLASSES: Record<PhotoSlotProps["aspect"], string> = {
  "16:9": "aspect-video",
  "4:3": "aspect-[4/3]",
  "4:5": "aspect-[4/5]",
};

export function PhotoSlot({
  aspect,
  src,
  alt,
  placeholder,
  priority = false,
  className = "",
}: PhotoSlotProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const aspectClass = ASPECT_CLASSES[aspect];
  const trimmedSrc = src?.trim();
  const showImage = Boolean(trimmedSrc) && !hasError;

  const placeholderLabel = placeholder?.trim()
    ? placeholder.trim().startsWith("[")
      ? placeholder.trim()
      : `[${placeholder.trim()}]`
    : `[Photo here: ${alt || "image"}]`;

  if (!showImage) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden border border-dashed border-line bg-bg2 p-4 text-center ${aspectClass} ${className}`}
      >
        <ImageIcon className="h-5 w-5 shrink-0 text-fg3" aria-hidden="true" />
        <span className="font-sans text-[13px] leading-snug text-fg3">
          {placeholderLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`photo-slot relative overflow-hidden border border-line bg-bg2 ${aspectClass} ${className}`}
    >
      <Image
        src={trimmedSrc!}
        alt={alt}
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        priority={priority}
        className="object-cover"
        onError={() => setHasError(true)}
      />
    </div>
  );
}
