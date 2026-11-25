import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CloudRain, MapPin, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ToneBadge } from "@/components/shared/badges";
import { RailDot } from "@/components/itinerary/rail";
import { buttonVariants } from "@/components/ui/button";
import { photos } from "@/lib/covers";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ItemStatus } from "@/lib/view-types";

const rahim = { id: "u_rahim", name: "Rahim Uddin", email: "" };
const karim = { id: "u_karim", name: "Karim Hossain", email: "" };
const nadia = { id: "u_nadia", name: "Nadia Islam", email: "" };

const heroButton = "h-11 rounded-[10px] px-5 text-[15px]";

/* ─── Hero product view: one day of the Sylhet trip after a rain warning ─── */

const dayTwo: { time: string; title: string; place: string; status: ItemStatus }[] = [
  { time: "8:00", title: "CNG to Jaflong", place: "Sylhet to Jaflong", status: "AFFECTED" },
  { time: "11:00", title: "Zero Point boat ride", place: "Jaflong, Sylhet", status: "AFFECTED" },
  { time: "14:00", title: "Lunch by the river", place: "Jaflong, Sylhet", status: "CANCELLED" },
  { time: "17:00", title: "Lalakhal blue water", place: "Jaintiapur, Sylhet", status: "PLANNED" },
];

function ProductWindow() {
  return (
    <div className="animate-rise-in overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(31_27_22/0.06),0_32px_64px_-32px_rgb(31_27_22/0.35)]">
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
            <div className="flex items-center gap-2 text-sm">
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

/* ─── Feature snippets (real UI pieces, plausible data) ─── */

function SettleSnippet() {
  const balances = [
    { person: rahim, net: 3500 },
    { person: karim, net: -1050 },
    { person: nadia, net: -2450 },
  ];
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-[0_8px_24px_rgb(31_27_22/0.06)]">
      <div className="flex items-baseline justify-between">
        <p className="font-medium">Balances</p>
        <p className="text-sm text-muted-foreground tabular-nums">{formatBDT(13250)} spent</p>
      </div>
      <ul className="mt-5 space-y-4">
        {balances.map((b) => (
          <li key={b.person.id} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <PersonAvatar person={b.person} size="sm" /> {b.person.name}
              </span>
              <span className={cn("font-medium tabular-nums", b.net > 0 ? "text-success-foreground" : "text-destructive")}>
                {b.net > 0 ? "+" : ""}
                {formatBDT(b.net)}
              </span>
            </div>
            <div className="relative h-1.5 rounded-full bg-muted" aria-hidden="true">
              <span className="absolute inset-y-0 left-1/2 w-px bg-foreground/15" />
              <span
                className={cn("absolute inset-y-0 rounded-full", b.net > 0 ? "left-1/2 bg-accent" : "right-1/2 bg-destructive/60")}
                style={{ width: `${(Math.abs(b.net) / 3500) * 50}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 space-y-2 border-t pt-5">
        <p className="text-sm text-muted-foreground">Settle up in 2 payments</p>
        {[
          { from: "Nadia", amount: 2450 },
          { from: "Karim", amount: 1050 },
        ].map((t) => (
          <p key={t.from} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm">
            <span className="flex items-center gap-2">
              {t.from} <ArrowRight className="size-3.5 text-muted-foreground" /> Rahim
            </span>
            <span className="font-medium tabular-nums">{formatBDT(t.amount)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

function QuoteSnippet() {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-[0_8px_24px_rgb(31_27_22/0.06)]">
      <p className="text-sm text-muted-foreground">CNG Sylhet to Jaflong · 8 reports</p>
      <p className="mt-1 text-[28px] leading-8 font-medium tabular-nums">{formatBDT(1900)}</p>
      <p className="text-sm text-muted-foreground">typical price</p>
      <div className="mt-6 space-y-2">
        <div className="relative h-2 rounded-full bg-muted" aria-hidden="true">
          <span className="absolute inset-y-0 left-[27.5%] w-[27.5%] rounded-full bg-accent/25" />
          <span className="absolute -top-0.5 left-[40%] h-3 w-0.5 rounded-full bg-accent" />
          <span className="absolute -top-1 left-[96%] size-4 -translate-x-1/2 rounded-full border-2 border-card bg-destructive" />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>{formatBDT(1500)}</span>
          <span>Most pay {formatBDT(1775)}–{formatBDT(2050)}</span>
          <span>{formatBDT(2500)}</span>
        </div>
      </div>
      <div className="mt-6 flex gap-3 rounded-xl bg-destructive/8 px-4 py-3 text-sm text-destructive">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        <div>
          <p className="font-medium">Quoted {formatBDT(2600)}: overpriced</p>
          <p className="opacity-85">{formatBDT(700)} above typical. Anything over {formatBDT(2460)} is flagged.</p>
        </div>
      </div>
    </div>
  );
}

const steps = [
  { title: "A disruption is posted", body: "Rain, a road closure or a hartal, with a place and dates" },
  { title: "Your plan is checked", body: "Stops in that place on those days are flagged, and Jatra finds the next free slot" },
  { title: "The group decides", body: "Owner and editors vote. A majority moves the stop, and everyone is told" },
];

const destinations = [
  { photo: photos.sylhetTea, name: "Sylhet tea gardens", note: "Srimangal, Malnichhara" },
  { photo: photos.coxsBoat, name: "Cox's Bazar", note: "Marine Drive, Himchari" },
  { photo: photos.sajekSunset, name: "Sajek Valley", note: "Rangamati hill tracts" },
  { photo: photos.jaintapur, name: "Jaintapur", note: "Lalakhal, Shapla Bil" },
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Scene hero: the headline sits on the calm sky of the photo */}
      <section className="relative isolate min-h-[720px] overflow-hidden pb-64 sm:pb-72">
        <Image
          src={photos.sajekMist.src}
          alt={photos.sajekMist.alt}
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          className="-z-10 object-cover object-[center_65%]"
        />
        {/* Tone shifts within the paper neutral: lift the sky behind the text, fade into the page below */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-background/85 via-background/70 to-background/30 sm:bg-gradient-to-r sm:from-background/90 sm:via-background/55 sm:to-background/0" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-background to-background/0" />

        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/sign-in" className="rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-accent">
              Sign in
            </Link>
            <Link href="/sign-up" className={buttonVariants({ className: "h-9 rounded-[10px] px-4" })}>
              Get started
            </Link>
          </nav>
        </header>

        <div className="mx-auto max-w-6xl px-6 pt-20 sm:pt-28">
          <div className="max-w-2xl space-y-6">
            <p className="animate-enter text-sm font-medium text-accent">For friends travelling across Bangladesh</p>
            <h1 className="animate-enter font-display text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[68px]" style={{ "--i": 1 } as React.CSSProperties}>
              Plan the trip together. Re-plan it when the road closes
            </h1>
            <p className="animate-enter max-w-[34rem] text-lg leading-8 text-foreground/75" style={{ "--i": 2 } as React.CSSProperties}>
              One shared itinerary, votes and money for the whole group. When rain or a hartal hits your route, Jatra
              flags the stops it touches and suggests a new time.
            </p>
            <div className="animate-enter flex flex-wrap gap-3 pt-2" style={{ "--i": 3 } as React.CSSProperties}>
              <Link href="/sign-up" className={buttonVariants({ className: heroButton })}>
                Start a trip <ArrowRight />
              </Link>
              <Link href="/sign-in" className={buttonVariants({ variant: "outline", className: cn(heroButton, "bg-card/70 backdrop-blur-sm") })}>
                Join with a code
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-56 w-full max-w-5xl px-6 sm:-mt-64">
        <ProductWindow />
      </div>

      <main className="flex-1">
        {/* How re-planning works, on the route line */}
        <section className="reveal mx-auto max-w-6xl px-6 pt-32 pb-24">
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">How re-planning works</h2>
          <ol className="relative mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            <span aria-hidden="true" className="absolute top-[7px] right-0 left-0 hidden border-t-2 border-dotted border-foreground/15 sm:block" />
            {steps.map((step, i) => (
              <li key={step.title} className="relative space-y-3">
                <span
                  className={cn(
                    "relative block size-4 rounded-full border-2 bg-background",
                    i === steps.length - 1 ? "border-[#e0b155] bg-[#e0b155]" : "border-foreground/70",
                  )}
                />
                <p className="pt-2 text-sm text-muted-foreground tabular-nums">Step {i + 1}</p>
                <p className="text-lg font-medium">{step.title}</p>
                <p className="max-w-xs text-[15px] leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Money */}
        <section className="reveal mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div className="max-w-md space-y-4">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">Split costs in taka, settle in a few payments</h2>
            <p className="text-[17px] leading-7 text-muted-foreground">
              Add the hotel, the CNG or the dinner with an equal or custom split. Everyone sees what they owe, and Jatra
              works out the fewest payments to make it square.
            </p>
          </div>
          <SettleSnippet />
        </section>

        {/* Fair prices */}
        <section className="reveal mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div className="lg:order-2 max-w-md space-y-4 lg:justify-self-end">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">Know the fair price before you haggle</h2>
            <p className="text-[17px] leading-7 text-muted-foreground">
              Travellers report what they paid for CNGs, boats and rooms. Check a quote against what most people pay,
              and see at once if it&apos;s too high.
            </p>
          </div>
          <div className="lg:order-1">
            <QuoteSnippet />
          </div>
        </section>

        {/* Places */}
        <section className="reveal mx-auto max-w-6xl px-6 py-24">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">Made for weekends like these</h2>
            <p className="text-muted-foreground">Hill tracts, tea country and the longest beach</p>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {destinations.map((d) => (
              <li key={d.name} className="space-y-3">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-raised">
                  <Image
                    src={d.photo.src}
                    alt={d.photo.alt}
                    fill
                    placeholder="blur"
                    sizes="(min-width: 1024px) 280px, 50vw"
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5" strokeWidth={1.75} /> {d.note}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="reveal mx-auto max-w-6xl px-6 pb-24">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink px-8 py-12 text-ink-foreground sm:flex-row sm:items-center sm:px-12">
            <div className="space-y-2">
              <h2 className="font-display text-4xl leading-tight">Where is the group going next?</h2>
              <p className="text-ink-foreground/70">Create the trip, share the code, plan the days together</p>
            </div>
            <Link
              href="/sign-up"
              className="pressable inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink-foreground px-5 text-[15px] font-medium text-ink hover:bg-ink-foreground/90"
            >
              Start a trip <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <p>Jatra · যাত্রা means journey</p>
          <p>A university project · Photos from Unsplash</p>
        </div>
      </footer>
    </div>
  );
}
