
import type { Metadata } from "next";
import ThemeScript from "@/components/theme/ThemeScript";
import Header from "@/components/navigation/Header";
import Footer from "@/components/navigation/Footer";
import { BackToTopButton } from "@/components/ui/BackToTopButton";
import { InitialBootLoader } from "@/components/ui/CoreLoader";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { inter, jetBrainsMono, pixelifySans } from "@/app/fonts";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CoRE Web",
    template: "%s | CoRE VCET",
  },
  description: "Center of Research and Excellence Platform, VCET Puttur",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetBrainsMono.variable} ${pixelifySans.variable}`}
    >
      <head>
  <ThemeScript />
</head>
      <body
        className="min-h-screen bg-bg text-fg2 antialiased"
      >
        <ToastProvider>
          <InitialBootLoader />
          <div id="app-root" className="flex min-h-screen flex-col">
            <a
              href="#main"
              className="sr-only z-[100] rounded-md bg-accent px-4 py-3 text-accent-contrast focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
            >
              Skip to main content
            </a>

            <Header />

            <main id="main" className="flex-1">
              {children}
            </main>

            <Footer />
            <BackToTopButton />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
