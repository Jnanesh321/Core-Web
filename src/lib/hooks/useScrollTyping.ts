"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

interface UseScrollTypingResult {
  containerRef: RefObject<HTMLDivElement>;
  displayedText: string;
  hasStarted: boolean;
  isComplete: boolean;
}

/**
 * Types text once when its container first enters the viewport.
 * The full text is exposed by ScrollTyping separately for assistive technology.
 */
export function useScrollTyping(
  text: string,
  charDelayMs = 25,
): UseScrollTypingResult {
  const containerRef = useRef<HTMLDivElement>(null);
  const [displayedText, setDisplayedText] = useState("");
  const [hasStarted, setHasStarted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const textRef = useRef(text);
  const hasStartedRef = useRef(false);
  const isCompleteRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const charDelayRef = useRef(charDelayMs);
  charDelayRef.current = charDelayMs;

  textRef.current = text;

  const showImmediately = useCallback(() => {
    hasStartedRef.current = true;
    isCompleteRef.current = true;
    setHasStarted(true);
    setIsComplete(true);
    setDisplayedText(textRef.current);
  }, []);

  const startTyping = useCallback(() => {
    if (hasStartedRef.current || isCompleteRef.current) return;

    hasStartedRef.current = true;
    setHasStarted(true);

    let index = 0;
    const delay = Math.max(0, charDelayRef.current);

    const typeNextCharacter = () => {
      const currentText = textRef.current;

      if (index >= currentText.length) {
        isCompleteRef.current = true;
        setIsComplete(true);
        timerRef.current = null;
        return;
      }

      index += 1;
      setDisplayedText(currentText.slice(0, index));

      if (index >= currentText.length) {
        isCompleteRef.current = true;
        setIsComplete(true);
        timerRef.current = null;
        return;
      }

      timerRef.current = setTimeout(typeNextCharacter, delay);
    };

    if (textRef.current.length === 0) {
      isCompleteRef.current = true;
      setIsComplete(true);
      return;
    }

    timerRef.current = setTimeout(typeNextCharacter, delay);
  }, []);

  useEffect(() => {
    const node = containerRef.current;

    if (!node) {
      showImmediately();
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    if (reducedMotion.matches) {
      showImmediately();
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      showImmediately();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const hasIntersected = entries.some((entry) => entry.isIntersecting);

        if (!hasIntersected) return;

        observer.disconnect();
        observerRef.current = null;
        startTyping();
      },
      { threshold: 0.05 },
    );

    observerRef.current = observer;
    observer.observe(node);

    return () => {
      observer.disconnect();
      observerRef.current = null;

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [showImmediately, startTyping]);

  useEffect(() => {
    textRef.current = text;

    // Once the animation has finished, updated content is shown immediately.
    // It never replays just because the text prop changed.
    if (isCompleteRef.current) {
      setDisplayedText(text);
      return;
    }

    // If content changes during typing, replace it immediately rather than
    // displaying a partial string with characters from the previous value.
    if (hasStartedRef.current) {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      isCompleteRef.current = true;
      setDisplayedText(text);
      setIsComplete(true);
    }
  }, [text]);

  return {
    containerRef,
    displayedText,
    hasStarted,
    isComplete,
  };
}
