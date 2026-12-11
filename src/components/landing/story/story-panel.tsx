import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { Highlight } from "@/components/landing/ui/highlight";
import { story } from "@/content/site";
import { cn } from "@/lib/utils";

type Chapter = (typeof story.chapters)[number];

/** Before, current or after the visible chapter: lines slide up out of their mask and the next slide in. */
function lineState(index: number, active: number) {
  if (index === active) return "translate-y-0";
  return index < active ? "-translate-y-[110%]" : "translate-y-[110%]";
}

const slide = "block transition-transform duration-700 ease-out-soft motion-reduce:transition-none";
const fade = "transition-[opacity,transform] duration-500 ease-out-soft motion-reduce:transition-none";

function Headline({ chapter, index, active }: { chapter: Chapter; index: number; active: number }) {
  const Tag = index === 0 ? "h1" : "h2";
  const { first, lead, highlight, tail } = chapter.title;
  return (
    <Tag
      className={cn(
        "font-display text-[length:clamp(2.1rem,min(4.6vw,8.2svh),4.75rem)] leading-[1.02]",
        "col-start-1 row-start-1",
      )}
    >
      <span className="block overflow-hidden pb-[0.06em]">
        <span className={cn(slide, lineState(index, active))}>{first}</span>
      </span>
      <span className="block overflow-hidden pb-[0.08em]">
        <span className={cn(slide, "delay-75", lineState(index, active))}>
          {lead}
          <Highlight>{highlight}</Highlight>
          {tail}
        </span>
      </span>
    </Tag>
  );
}

function Details({ chapter, shown }: { chapter: Chapter; shown: boolean }) {
  return (
    <div
      inert={!shown}
      aria-hidden={!shown}
      className={cn(
        "col-start-1 row-start-1 flex flex-col items-start gap-4 md:gap-5",
        fade,
        shown ? "opacity-100 delay-150" : "pointer-events-none translate-y-2 opacity-0",
      )}
    >
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">{chapter.body}</p>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={chapter.cta.href} size="md">
          {chapter.cta.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </ButtonLink>
        {"secondary" in chapter && (
          <ButtonLink href={chapter.secondary.href} variant="outline" size="md">
            {chapter.secondary.label}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

/**
 * The fixed text panel under the scene. Every chapter's text stays in the DOM (for search engines and
 * screen readers); only the active one is visible, the rest are hidden and inert.
 */
export function StoryPanel({ active, className }: { active: number; className?: string }) {
  return (
    <div className={cn("relative border-t border-border bg-background", className)}>
      <div className="grid h-full grid-rows-[auto_auto] content-center gap-4 px-5 py-5 md:grid-cols-[minmax(0,1fr)_minmax(18rem,30rem)] md:grid-rows-1 md:gap-0 md:px-0 md:py-0">
        <div className="flex flex-col justify-center md:px-12">
          <div className="grid">
            {story.chapters.map((chapter, i) => (
              <p
                key={chapter.place}
                aria-hidden={i !== active}
                className={cn(
                  "col-start-1 row-start-1 mb-2 text-xs text-muted-foreground md:mb-3 md:text-sm",
                  fade,
                  i === active ? "opacity-100" : "opacity-0",
                )}
              >
                {i + 1} of {story.chapters.length} · {chapter.place}
              </p>
            ))}
          </div>
          <div className="grid">
            {story.chapters.map((chapter, i) => (
              <div key={chapter.place} aria-hidden={i !== active} className="col-start-1 row-start-1 grid">
                <Headline chapter={chapter} index={i} active={active} />
              </div>
            ))}
          </div>
        </div>
        <div className="grid content-center md:border-l md:border-border md:px-12">
          {story.chapters.map((chapter, i) => (
            <Details key={chapter.place} chapter={chapter} shown={i === active} />
          ))}
        </div>
      </div>
    </div>
  );
}
