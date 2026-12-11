import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { disruptionLabel, roleLabel } from "@/lib/format";
import type {
  DisruptionType,
  ItemStatus,
  ListingStatus,
  ProposalStatus,
  ProviderStatus,
  Severity,
  TripRole,
} from "@/lib/view-types";

const tone = {
  neutral: "bg-raised text-muted-foreground",
  green: "bg-success text-success-foreground",
  amber: "bg-warning text-warning-foreground",
  red: "bg-destructive/10 text-destructive",
  ink: "bg-ink text-ink-foreground",
} as const;

type Tone = keyof typeof tone;

export function ToneBadge({ t, className, children }: { t: Tone; className?: string; children: React.ReactNode }) {
  return <Badge className={cn("rounded-md font-medium", tone[t], className)}>{children}</Badge>;
}

/** Roles are quiet labels, not loud pills. */
export function RoleBadge({ role, className }: { role: TripRole; className?: string }) {
  return (
    <Badge variant="outline" className={cn("rounded-md font-normal text-muted-foreground", className)}>
      {roleLabel[role]}
    </Badge>
  );
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  if (status === "PLANNED") return null;
  return status === "AFFECTED" ? <ToneBadge t="amber">Affected</ToneBadge> : <ToneBadge t="neutral">Cancelled</ToneBadge>;
}

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  const map: Record<ProposalStatus, [Tone, string]> = {
    OPEN: ["amber", "Voting"],
    APPLIED: ["green", "Applied"],
    REJECTED: ["red", "Rejected"],
  };
  const [t, label] = map[status];
  return <ToneBadge t={t}>{label}</ToneBadge>;
}

export function DisruptionBadge({ type }: { type: DisruptionType }) {
  return (
    <Badge variant="outline" className="rounded-md font-normal">
      {disruptionLabel[type]}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const t: Tone = severity === "HIGH" ? "red" : severity === "MEDIUM" ? "amber" : "neutral";
  return <ToneBadge t={t}>{severity.charAt(0) + severity.slice(1).toLowerCase()}</ToneBadge>;
}

export function ProviderStatusBadge({ status }: { status: ProviderStatus }) {
  const map: Record<ProviderStatus, [Tone, string]> = {
    PENDING: ["amber", "Waiting for approval"],
    APPROVED: ["green", "Approved"],
    SUSPENDED: ["red", "Suspended"],
  };
  const [t, label] = map[status];
  return <ToneBadge t={t}>{label}</ToneBadge>;
}

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  const map: Record<ListingStatus, [Tone, string]> = {
    ACTIVE: ["green", "Active"],
    PAUSED: ["neutral", "Paused"],
    ARCHIVED: ["neutral", "Archived"],
  };
  const [t, label] = map[status];
  return <ToneBadge t={t}>{label}</ToneBadge>;
}
