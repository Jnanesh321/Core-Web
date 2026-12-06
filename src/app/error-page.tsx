"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  digest,
  reset,
}: {
  digest?: string;
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center"
    >
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-line-strong bg-bg2 text-fg2">
        <AlertTriangle className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-base text-fg2">
        We hit an unexpected problem. Please try again, or head back home.
      </p>
      <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
      {digest ? (
        <p className="mt-6 text-xs text-fg3" aria-label="Error reference">
          Reference: {digest}
        </p>
      ) : null}
    </section>
  );
}
