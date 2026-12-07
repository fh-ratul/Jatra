import { ArrowRight, CloudRain } from "lucide-react";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ToneBadge } from "@/components/shared/badges";
import { RailDot } from "@/components/itinerary/rail";
import { cn } from "@/lib/utils";
import type { ItemStatus } from "@/lib/view-types";

const rahim = { id: "u_rahim", name: "Rahim Uddin", email: "" };
const karim = { id: "u_karim", name: "Karim Hossain", email: "" };

/** One day of the Sylhet demo trip after a rain warning, drawn with the app's own UI pieces. */
const dayTwo: { time: string; title: string; place: string; status: ItemStatus }[] = [
  { time: "8:00", title: "CNG to Jaflong", place: "Sylhet to Jaflong", status: "AFFECTED" },
  { time: "11:00", title: "Zero Point boat ride", place: "Jaflong, Sylhet", status: "AFFECTED" },
  { time: "14:00", title: "Lunch by the river", place: "Jaflong, Sylhet", status: "CANCELLED" },
  { time: "17:00", title: "Lalakhal blue water", place: "Jaintiapur, Sylhet", status: "PLANNED" },
];

export function ProductWindow({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border bg-card text-left text-foreground shadow-[0_1px_2px_rgb(31_27_22/0.06),0_32px_64px_-32px_rgb(31_27_22/0.55)]",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b bg-muted/60 px-4 py-3">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-raised" />
          <span className="size-2.5 rounded-full bg-raised" />
          <span className="size-2.5 rounded-full bg-raised" />
        </div>
        <p className="text-sm text-muted-foreground">Sylhet Getaway · Itinerary</p>
      </div>

      <div className="grid md:grid-cols-[1.25fr_1fr]">
        <div className="border-b p-5 md:border-r md:border-b-0">
          <div className="mb-4 flex items-baseline justify-between">
            <p className="font-medium">Day 2 · Thu, 10 Dec</p>
            <p className="text-sm text-muted-foreground">4 stops</p>
          </div>
          <ol className="relative">
            <span aria-hidden="true" className="absolute top-3 bottom-3 left-[59px] border-l-2 border-dotted border-foreground/15" />
            {dayTwo.map((s) => (
              <li
                key={s.title}
                className={cn(
                  "relative grid grid-cols-[44px_16px_1fr_auto] items-start gap-x-2 rounded-lg px-1 py-2.5",
                  s.status === "AFFECTED" && "bg-warning/60",
                )}
              >
                <span className="pt-px text-sm text-muted-foreground tabular-nums">{s.time}</span>
                <span className="flex justify-center pt-1.5">
                  <RailDot status={s.status} />
                </span>
                <span className="min-w-0">
                  <span className={cn("block truncate text-sm font-medium", s.status === "CANCELLED" && "text-muted-foreground line-through")}>
                    {s.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{s.place}</span>
                </span>
                {s.status === "AFFECTED" ? <ToneBadge t="amber">Affected</ToneBadge> : null}
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4 bg-muted/30 p-5">
          <p className="flex items-center gap-2 text-sm text-warning-foreground">
            <CloudRain className="size-4" strokeWidth={1.75} /> Heavy rain in Jaflong, 10 Dec
          </p>
          <div className="space-y-3 rounded-2xl border bg-card p-4">
            <p className="text-sm">
              Move <span className="font-medium">CNG to Jaflong</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-lg border bg-muted px-2.5 py-1.5 text-muted-foreground line-through decoration-foreground/30">
                Day 2 · 8:00 am
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
              <span className="rounded-lg border border-accent/30 bg-success px-2.5 py-1.5 font-medium text-success-foreground">
                Day 3 · 8:00 am
              </span>
            </div>
            <div className="flex h-1.5 gap-1" aria-hidden="true">
              <span className="flex-1 rounded-full bg-accent" />
              <span className="flex-1 rounded-full bg-accent" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1.5">
                  <PersonAvatar person={rahim} size="sm" />
                  <PersonAvatar person={karim} size="sm" />
                </div>
                <span className="text-xs text-muted-foreground">2 of 2 approved</span>
              </div>
              <ToneBadge t="green">Applied</ToneBadge>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Nadia and the group were notified.</p>
        </div>
      </div>
    </div>
  );
}
