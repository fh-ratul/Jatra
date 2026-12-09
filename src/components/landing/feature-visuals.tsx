import { ArrowRight, TriangleAlert } from "lucide-react";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { RoleBadge } from "@/components/shared/badges";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

/* Real UI pieces from the app with the Sylhet demo trip's data. Shared card shell: */
const card = "rounded-2xl border bg-card p-6 text-left text-foreground shadow-[0_32px_64px_-36px_rgb(31_27_22/0.45)]";

const rahim = { id: "u_rahim", name: "Rahim Uddin", email: "" };
const karim = { id: "u_karim", name: "Karim Hossain", email: "" };
const nadia = { id: "u_nadia", name: "Nadia Islam", email: "" };

export function PlanVisual() {
  const members = [
    { person: rahim, role: "OWNER" },
    { person: karim, role: "EDITOR" },
    { person: nadia, role: "VIEWER" },
  ] as const;
  return (
    <div className={card}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">Sylhet Getaway</p>
        <p className="text-sm text-muted-foreground">3 days · 9–11 Dec</p>
      </div>
      <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3">
        <div>
          <p className="text-xs text-muted-foreground">Invite code</p>
          <p className="font-mono text-lg tracking-[0.2em]">HQ7K2XPN</p>
        </div>
        <p className="text-right text-xs leading-5 text-muted-foreground">
          Joins as editor
          <br />
          Expires in 7 days
        </p>
      </div>
      <ul className="mt-5 space-y-3">
        {members.map((m) => (
          <li key={m.person.id} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <PersonAvatar person={m.person} size="sm" /> {m.person.name}
            </span>
            <RoleBadge role={m.role} />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex gap-1.5 border-t pt-5" aria-hidden="true">
        {["Day 1", "Day 2", "Day 3"].map((d, i) => (
          <span
            key={d}
            className={cn("flex-1 rounded-lg border px-3 py-2 text-center text-xs", i === 1 ? "border-accent/40 bg-success text-success-foreground" : "text-muted-foreground")}
          >
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}

const SPENT = 13250;

/** `data-counter` holds the final total; the section counts up to it when this card comes in. */
export function SettleVisual() {
  const balances = [
    { person: rahim, net: 3500 },
    { person: karim, net: -1050 },
    { person: nadia, net: -2450 },
  ];
  return (
    <div className={card}>
      <div className="flex items-baseline justify-between">
        <p className="font-medium">Balances</p>
        <p className="text-sm text-muted-foreground tabular-nums">
          <span data-counter={SPENT}>{formatBDT(SPENT)}</span> spent
        </p>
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

export function QuoteVisual() {
  return (
    <div className={card}>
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
          <span>
            Most pay {formatBDT(1775)}–{formatBDT(2050)}
          </span>
          <span>{formatBDT(2500)}</span>
        </div>
      </div>
      <div className="mt-6 flex gap-3 rounded-xl bg-destructive/8 px-4 py-3 text-sm text-destructive">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        <div>
          <p className="font-medium">Quoted {formatBDT(2600)}: overpriced</p>
          <p className="opacity-85">
            {formatBDT(700)} above typical. Anything over {formatBDT(2460)} is flagged.
          </p>
        </div>
      </div>
    </div>
  );
}
