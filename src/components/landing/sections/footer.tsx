import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { footer } from "@/content/site";

const linkClass =
  "rounded-sm text-sm text-night-muted transition-colors hover:text-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold";

/** Pattern 12, footer. Dark, a few columns, and the name in large faded type at the very bottom. */
export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10">
      <div className="landing-container grid grid-cols-2 gap-x-8 gap-y-12 pt-16 pb-10 md:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))] md:pt-20">
        <div className="col-span-2 flex max-w-xs flex-col gap-4 md:col-span-1">
          <Logo />
          <p className="text-sm text-pretty text-night-muted">{footer.tagline}</p>
        </div>

        {footer.columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="flex flex-col gap-4">
            <p className="text-xs font-semibold tracking-[0.3em] text-night-muted/80 uppercase">{column.title}</p>
            <ul className="flex flex-col gap-3">
              {column.links.map((link) => (
                <li key={link.label}>
                  {/* In-page links stay plain anchors so Lenis can glide to them. */}
                  {link.href.startsWith("#") ? (
                    <a href={link.href} className={linkClass}>
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="landing-container">
        <div className="flex flex-col gap-2 border-t border-white/5 py-6 text-sm text-night-muted sm:flex-row sm:justify-between">
          <p>{footer.copyright}</p>
          <a href={footer.credit.href} target="_blank" rel="noreferrer" className={linkClass}>
            {footer.credit.label}
          </a>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none -mb-[0.2em] text-center font-landing-display text-[33vw] leading-none font-bold tracking-[-0.05em] text-transparent select-none bg-linear-to-b from-night-fg/10 to-night-fg/0 bg-clip-text"
      >
        {footer.wordmark}
      </p>
    </footer>
  );
}
