"use client";

import { ScrollTyping } from "@/components/ui/ScrollTyping";

export default function ScrollTypingSection() {
  return (
    <section className="space-y-6" id="scroll-typing">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">ScrollTyping</h2>
        <p className="text-sm text-fg3">
          Text types once when it enters the viewport. The full text remains
          available to screen readers, and the reserved space prevents layout
          shift.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-line-strong bg-card p-5">
        <h3 className="text-sm font-medium text-fg3">Short tagline</h3>
        <ScrollTyping
          text="Ideas become impact when we build together."
          as="h2"
          reservedHeightClass="min-h-[2.5rem]"
          className="text-2xl font-semibold leading-tight text-fg"
        />
        <p className="text-xs text-fg3">
          Default typing speed: 25 milliseconds per character.
        </p>
      </div>

      <div className="flex h-[420px] items-center justify-center rounded-xl border border-dashed border-line-strong bg-card/50 p-6 text-center">
        <div className="space-y-2">
          <p className="font-medium text-fg">Scroll to trigger</p>
          <p className="text-sm text-fg3">
            Keep scrolling. The long paragraph below starts typing only when
            it enters the viewport.
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-line-strong bg-card p-5">
        <h3 className="text-sm font-medium text-fg3">Long paragraph</h3>
        <ScrollTyping
          text="At CoRE, we believe that curiosity, collaboration, and consistent learning can turn thoughtful ideas into meaningful experiences. We bring students together to explore technology, solve real problems, share knowledge, and create things that make a positive difference in our campus and beyond."
          as="p"
          reservedHeightClass="min-h-[8rem]"
          className="max-w-prose text-base leading-relaxed text-fg2"
          charDelayMs={25}
        />
      </div>

      <p className="text-sm text-fg3" role="note">
        Reduced-motion note: when your device is set to prefer reduced motion,
        the complete text appears immediately without the typing animation.
        Browsers without IntersectionObserver also show the complete text.
      </p>
    </section>
  );
}
