import Link from "next/link";
import { MapPin } from "lucide-react";

import { navLinks } from "./nav-links";
import { Wordmark } from "@/components/brand/Wordmark";
import { SocialLinks } from "@/components/ui/SocialLinks";

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-div bg-bg2">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {/* Brand */}
          <div>
            <Link href="/" aria-label="CoRE VCET home" className="mb-4 inline-flex">
              <Wordmark />
            </Link>

            <p className="max-w-sm text-sm leading-6 text-fg2">
              Center of Research and Excellence, Vivekananda College of
              Engineering and Technology, Puttur.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-fg">
              Quick Links
            </h2>

            <ul className="grid grid-cols-2 gap-3">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-fg2 hover:text-fg"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Location and Social */}
          <div>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-fg">
              Find Us
            </h2>

            <p className="flex items-start gap-2 text-sm leading-6 text-fg2">
              <MapPin
                size={18}
                className="mt-1 shrink-0 text-fg3"
                aria-hidden="true"
              />
              Vivekananda College of Engineering and Technology, Puttur,
              Karnataka, India.
            </p>

            <h3 className="mb-3 mt-6 text-sm font-semibold text-fg">
              Connect With Us
            </h3>

            <SocialLinks
              links={[
                { type: "github", url: "https://github.com/core-vcet" },
                { type: "instagram", url: "https://instagram.com/core.vcet" },
                { type: "linkedin", url: "https://linkedin.com/company/core-vcet" },
              ]}
            />
          </div>
        </div>

        <div className="mt-10 border-t border-line pt-6 text-center">
          <p className="text-xs text-fg3">
            © {currentYear} Centre of Research Excellence (CoRE), VCET Puttur.
          </p>
        </div>
      </div>
    </footer>
  );
}
