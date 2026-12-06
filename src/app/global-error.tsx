"use client";

import "./globals.css";
import { useEffect } from "react";
import { inter } from "@/app/fonts";
import ErrorPage from "@/app/error-page";

const darkTokens = {
  colorScheme: "dark",
  "--bg": "#121212",
  "--bg2": "#181818",
  "--card": "#1E1E1E",
  "--card-hover": "#282828",
  "--elev": "#2C2C2C",
  "--text": "#E6E6E6",
  "--text2": "#BDBDBD",
  "--text3": "#9A9A9A",
  "--div": "#2C2C2C",
  "--line": "#3D3D3D",
  "--line-strong": "#707070",
  "--accent": "#E6E6E6",
  "--accent-contrast": "#121212",
  "--btn-primary-bg": "#E6E6E6",
  "--btn-primary-text": "#121212",
  "--nav-bg": "rgba(18,18,18,0.92)",
} as React.CSSProperties;

export default function GlobalError({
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

  return (
    <html lang="en" className={inter.variable} style={darkTokens}>
      <body className="min-h-screen bg-bg text-fg2 antialiased">
        <ErrorPage digest={error.digest} reset={reset} />
      </body>
    </html>
  );
}
