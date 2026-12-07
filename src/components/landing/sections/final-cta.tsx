import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { finalCta } from "@/content/site";

/** Pattern 12, final CTA. The Introducing panel's gradient again, closing the page: one line, one button. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="relative px-2 pb-8 md:px-4 md:pb-12">
      <div className="reveal relative overflow-hidden rounded-[2rem] bg-linear-150 from-tea to-marigold text-night">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgb(255_255_255/0.35),transparent)]"
        />
        <div className="landing-container relative flex flex-col items-center gap-10 py-20 text-center md:py-28">
          <h2
            id="cta-heading"
            className="max-w-3xl font-landing-display text-[length:var(--text-section)] leading-[1.05] font-semibold tracking-tight text-balance"
          >
            {finalCta.title}
          </h2>
          <ButtonLink
            href={finalCta.action.href}
            variant="ink"
            size="lg"
            className="hover:scale-[1.03] focus-visible:outline-night"
          >
            {finalCta.action.label} <ArrowRight aria-hidden="true" className="size-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
