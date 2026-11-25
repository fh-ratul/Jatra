import Link from "next/link";
import { ArrowRight, CloudRain, Check } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ToneBadge } from "@/components/shared/badges";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const rahim = { id: "u_rahim", name: "Rahim Uddin", email: "" };
const karim = { id: "u_karim", name: "Karim Hossain", email: "" };

function HeroSpecimen() {
  const rows = [
    { time: "8:00", title: "CNG to Jaflong", place: "Sylhet to Jaflong", affected: true },
    { time: "11:00", title: "Zero Point boat ride", place: "Jaflong", affected: true },
    { time: "17:00", title: "Lalakhal blue water", place: "Jaintiapur", affected: false },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl border bg-card p-5 shadow-[0_1px_0_oklch(0_0_0/0.04),0_24px_48px_-24px_oklch(0.3_0.05_160/0.25)]">
        <div className="mb-4 flex items-baseline justify-between">
          <p className="font-heading font-semibold">Day 2 · Thu, 10 Dec</p>
          <p className="text-xs text-muted-foreground">Sylhet Getaway</p>
        </div>
        <ol className="space-y-2">
          {rows.map((r) => (
            <li
              key={r.title}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3 py-2.5",
                r.affected && "border-warning-foreground/25 bg-warning/50",
              )}
            >
              <span className="w-11 text-sm font-medium tabular-nums text-muted-foreground">{r.time}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{r.place}</span>
              </span>
              {r.affected ? <ToneBadge t="amber">Affected</ToneBadge> : null}
            </li>
          ))}
        </ol>
      </div>

      <div className="relative -mt-6 ml-8 rounded-2xl border bg-card p-4 shadow-[0_24px_48px_-24px_oklch(0.3_0.05_160/0.35)] sm:ml-14">
        <div className="flex items-center gap-2 text-xs text-warning-foreground">
          <CloudRain className="size-4" /> Heavy rain in Jaflong
        </div>
        <p className="mt-2 text-sm">
          Move <span className="font-medium">CNG to Jaflong</span> to{" "}
          <span className="font-medium">Day 3, 8:00 am</span>?
        </p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PersonAvatar person={rahim} size="sm" />
            <PersonAvatar person={karim} size="sm" />
            <span className="text-xs text-muted-foreground">2 of 2 approved</span>
          </div>
          <ToneBadge t="green">
            <Check /> Applied
          </ToneBadge>
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    title: "A disruption is posted",
    body: "Rain, a road closure or a strike, with a place and dates.",
  },
  {
    title: "Your plan is checked",
    body: "Every item in that place on those days is flagged, and Jatra finds the next free slot.",
  },
  {
    title: "The group decides",
    body: "Owner and editors vote. A majority moves the item, and everyone is notified.",
  },
];

const features = [
  {
    title: "One itinerary, day by day",
    body: "Add, edit and reorder stops together. Viewers follow along, editors plan.",
  },
  {
    title: "Costs split fairly",
    body: "Equal or custom splits in taka, live balances, and the fewest payments to settle up.",
  },
  {
    title: "Know the fair price",
    body: "Travellers report what they paid. Check a CNG or boat quote before you agree to it.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>
            Sign in
          </Link>
          <Link href="/sign-up" className={buttonVariants()}>
            Get started
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div className="space-y-6">
            <p className="text-sm font-medium text-primary">Group travel, planned together</p>
            <h1 className="text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl">
              Plan the trip together. Re-plan it when the road closes.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Jatra keeps your group&apos;s itinerary, votes and money in one place. When rain or a hartal hits
              your route, it flags what&apos;s affected and suggests a new slot.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up" className={buttonVariants({ size: "lg", className: "h-10 px-4" })}>
                Start a trip <ArrowRight />
              </Link>
              <Link href="/sign-in" className={buttonVariants({ size: "lg", variant: "outline", className: "h-10 px-4" })}>
                I have an invite code
              </Link>
            </div>
          </div>
          <HeroSpecimen />
        </section>

        <section className="border-y bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-2xl font-semibold sm:text-3xl">How re-planning works</h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title} className="space-y-2">
                  <span className="font-heading text-sm font-semibold text-primary tabular-nums">0{i + 1}</span>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="space-y-2 border-t-2 border-primary pt-4">
                <p className="font-heading text-lg font-semibold">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p>Jatra · যাত্রা means “journey”</p>
          <p>A university project</p>
        </div>
      </footer>
    </div>
  );
}
