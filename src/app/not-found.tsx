import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section
      role="alert"
      className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center"
    >
      <Compass
        className="mb-5 h-8 w-8 text-fg3"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span
        className="font-sans text-[clamp(6rem,24vw,12rem)] font-extrabold leading-none tracking-[-0.08em] text-fg"
        aria-hidden="true"
      >
        404
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-base text-fg2">
        We couldn’t find that page. The link may be out of date, or the page may have moved.
      </p>
      <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Button asChild size="lg">
          <Link href="/">Back to Home</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/projects">Browse projects</Link>
        </Button>
      </div>
    </section>
  );
}
