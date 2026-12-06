"use client";

import { useEffect } from "react";
import ErrorPage from "@/app/error-page";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error(error);
    }
  }, [error]);

  return <ErrorPage digest={error.digest} reset={reset} />;
}
