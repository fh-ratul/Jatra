/** All landing page copy (DESIGN.md Part 5: no text inside section components). */

export const nav = {
  signIn: { label: "Sign in", href: "/sign-in" },
  cta: { label: "Start a trip", href: "/sign-up" },
} as const;

export const hero = {
  eyebrow: "For friends travelling across Bangladesh",
  /** Split into words for the load stagger; `highlight` gets the gradient. */
  headline: { lead: "Plan the trip together. Re-plan it when the road", highlight: "closes" },
  subtitle:
    "One shared itinerary, votes and money for the whole group. When rain or a hartal hits your route, Jatra flags the stops it touches and suggests a new time.",
  primary: { label: "Start a trip", href: "/sign-up" },
  secondary: { label: "Join with a code", href: "/sign-in" },
} as const;
