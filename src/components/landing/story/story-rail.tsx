import { story } from "@/content/site";
import { cn } from "@/lib/utils";

/**
 * Chapter progress drawn as the dotted route with stop dots: passed stops are tea rings, the current
 * one is filled. Each stop links to its chapter's anchor, so Lenis glides there.
 */
export function StoryRail({ active, className }: { active: number; className?: string }) {
  return (
    <nav aria-label={story.railLabel} className={cn("rounded-full bg-card/90 py-1.5 shadow-sm", className)}>
      <ol className="relative flex flex-col items-center">
        <span
          aria-hidden="true"
          className="absolute inset-y-5 left-1/2 w-0 -translate-x-1/2 border-l-2 border-dotted border-muted-foreground/35"
        />
        {story.chapters.map((chapter, i) => (
          <li key={chapter.place} className="relative">
            <a
              href={`#chapter-${i + 1}`}
              aria-current={i === active ? "step" : undefined}
              aria-label={`Chapter ${i + 1}: ${chapter.title.first} ${chapter.title.lead}${chapter.title.highlight}`}
              className="grid size-9 place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-accent md:size-10"
            >
              <span
                className={cn(
                  "block rounded-full transition-[background-color,border-color,transform] duration-300 ease-out-soft",
                  i === active && "size-3 scale-110 bg-accent",
                  i < active && "size-2.5 border-2 border-accent bg-card",
                  i > active && "size-2.5 border-2 border-muted-foreground/45 bg-card",
                )}
              />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
