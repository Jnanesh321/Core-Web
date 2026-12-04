
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks } from "./nav-links";
import ThemeToggle from "@/components/theme/ThemeToggle";

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation">
      <ul className="flex items-center gap-8">
        {navLinks.map((link) => {
          const isActive = pathname === link.href;

          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative inline-flex min-h-11 items-center text-sm font-medium ${
                  isActive ? "text-fg font-semibold" : "text-fg2 hover:text-fg"
                }`}
              >
                {link.label}

                {isActive && (
                  <span className="absolute bottom-0 left-0 h-0.5 w-full bg-fg" />
                )}
              </Link>
            </li>
          );
        })}

        <li>
          <ThemeToggle />
        </li>
      </ul>
    </nav>
  );
}
