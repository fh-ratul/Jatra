import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { nav } from "@/content/site";

const linkClass =
  "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * Floating light glass bar, fixed over every section. Mostly opaque, so it stays readable over
 * photos and the tinted panels as well as the plain paper.
 */
export function Navbar() {
  return (
    <header className="animate-nav-drop fixed inset-x-0 top-0 z-40 pt-3 md:pt-4">
      <div className="landing-container">
        <nav
          aria-label="Main"
          className="flex h-14 items-center justify-between rounded-full border border-border bg-card/85 pr-2 pl-4 shadow-[0_12px_32px_-18px_rgb(31_27_22/0.3)] backdrop-blur-xl"
        >
          <Logo />
          <ul className="hidden items-center gap-1 lg:flex">
            {nav.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href={nav.signIn.href} className={linkClass}>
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
