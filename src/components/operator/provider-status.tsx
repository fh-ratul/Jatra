import { Ban, BadgeCheck, Clock } from "lucide-react";
import { ProviderStatusBadge } from "@/components/shared/badges";
import { formatBdPhone, formatShortDate, providerTypeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProviderStatus, ProviderView } from "@/lib/view-types";

const panel: Record<ProviderStatus, { icon: typeof Clock; tone: string; title: string }> = {
  PENDING: { icon: Clock, tone: "bg-warning text-warning-foreground", title: "Waiting for approval" },
  APPROVED: { icon: BadgeCheck, tone: "bg-success text-success-foreground", title: "You're approved to sell on Jatra" },
  SUSPENDED: { icon: Ban, tone: "bg-destructive/10 text-destructive", title: "Your business is suspended" },
};

function explanation(provider: ProviderView) {
  if (provider.status === "PENDING") {
    return "An admin checks every new business before travellers see it. You'll get a notification when it's done, and you can still edit your details meanwhile";
  }
  if (provider.status === "APPROVED") return "Next, add your buses, rooms or trips as listings so groups can find them";
  return "Travellers can't book you while you're suspended. Fix the issue in your details and an admin can reinstate you";
}

/** Where the business stands, and what happens next. */
export function ProviderStatusCard({ provider }: { provider: ProviderView }) {
  const { icon: Icon, tone, title } = panel[provider.status];
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5">
      <div className="flex items-start gap-4">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tone)}>
          <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="font-medium">{title}</h2>
          {provider.status === "SUSPENDED" && provider.statusNote ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Reason:</span> {provider.statusNote}
            </p>
          ) : null}
          <p className="text-sm text-pretty text-muted-foreground">{explanation(provider)}</p>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Business</dt>
          <dd className="font-medium">{provider.name}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <ProviderStatusBadge status={provider.status} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Offers</dt>
          <dd>
            {providerTypeLabel[provider.type]} in {provider.area}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Mobile</dt>
          <dd className="tabular-nums">{formatBdPhone(provider.phone)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Registered</dt>
          <dd>{formatShortDate(provider.createdAt)}</dd>
        </div>
        {provider.reviewedAt ? (
          <div>
            <dt className="text-muted-foreground">Last reviewed</dt>
            <dd>{formatShortDate(provider.reviewedAt)}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
