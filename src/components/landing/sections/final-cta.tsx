import Image from "next/image";
import { ArrowRight } from "lucide-react";
import sunrise from "@/assets/landing/sunrise.jpg";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { Highlight } from "@/components/landing/ui/highlight";
import { finalCta } from "@/content/site";

/**
 * Closes the page where the story began: the river at sunrise, full bleed, with a paper panel in
 * the same language as the story's own.
 */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="relative px-2 pb-2 md:px-4 md:pb-4">
      <div className="reveal relative flex flex-col overflow-hidden rounded-[2rem] bg-card md:min-h-[36rem] md:aspect-[16/7.5] md:justify-end">
        <div className="relative aspect-[16/10] md:absolute md:inset-0 md:aspect-auto">
          <Image src={sunrise} alt={finalCta.image} fill placeholder="blur" sizes="100vw" className="object-cover object-[42%_50%]" />
        </div>
        <div className="relative flex max-w-xl flex-col gap-6 p-6 md:m-6 md:ml-auto md:rounded-[1.5rem] md:bg-background/92 md:p-10 md:backdrop-blur-xl">
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {finalCta.eyebrow}
          </p>
          <h2 id="cta-heading" className="font-display text-[length:var(--text-section)] leading-none text-balance text-foreground">
            {finalCta.title.lead} <Highlight>{finalCta.title.highlight}</Highlight>
          </h2>
          <p className="text-base text-pretty text-muted-foreground md:text-lg">{finalCta.description}</p>
          <div className="flex flex-wrap gap-3">
            {finalCta.actions.map((action) => (
              <ButtonLink key={action.href} href={action.href} variant={action.variant} size="lg">
                {action.label}
                {action.variant === "primary" && <ArrowRight aria-hidden="true" className="size-4" />}
              </ButtonLink>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
