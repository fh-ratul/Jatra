import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { nav } from "@/content/site";

/** Floating glass bar, fixed over every section. */
export function Navbar() {
  return (
    <header className="animate-nav-drop fixed inset-x-0 top-0 z-40 pt-3 md:pt-4">
      <div className="landing-container">
        <nav
          aria-label="Main"
          className="flex h-14 items-center justify-between rounded-full border border-white/10 bg-night/55 pr-2 pl-4 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.7)] backdrop-blur-xl"
        >
          <Logo />
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href={nav.signIn.href}
              className="rounded-full px-3 py-2 text-sm font-medium text-night-muted transition-colors hover:text-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold"
            >
              {nav.signIn.label}
            </Link>
            <ButtonLink href={nav.cta.href} size="sm">
              {nav.cta.label}
            </ButtonLink>
          </div>
        </nav>
      </div>
    </header>
  );
}
