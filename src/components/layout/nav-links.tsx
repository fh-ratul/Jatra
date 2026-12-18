"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Nav without URL access: safe in the static shell (Suspense fallbacks). */
export function StaticNavLinks({ isAdmin, pathname = "" }: { isAdmin: boolean; pathname?: string }) {
  const links = [
    { href: "/dashboard", label: isAdmin ? "Overview" : "Trips", match: ["/dashboard", "/trips", "/join"] },
    { href: "/prices", label: "Fair prices", match: ["/prices"] },
    ...(isAdmin
      ? [
          { href: "/admin/providers", label: "Operators", match: ["/admin/providers"] },
          { href: "/admin/disruptions", label: "Disruptions", match: ["/admin/disruptions"] },
        ]
      : []),
  ];
  return (
    <nav className="flex items-center gap-1 overflow-x-auto">
      {links.map((link) => {
        const active = pathname !== "" && link.match.some((m) => pathname.startsWith(m));
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-raised hover:text-foreground",
              active && "bg-ink text-ink-foreground hover:bg-ink hover:text-ink-foreground",
            )}
          >
            {active ? <span aria-hidden="true" className="size-1.5 rounded-full bg-route" /> : null}
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Highlights the current section. Must render inside a <Suspense> boundary (reads the URL). */
export function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  return <StaticNavLinks isAdmin={isAdmin} pathname={usePathname()} />;
}
