import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { disruptionLabel, roleLabel } from "@/lib/format";
import type { DisruptionType, ItemStatus, ProposalStatus, Severity, TripRole } from "@/lib/view-types";

const tone = {
  neutral: "bg-muted text-muted-foreground",
  green: "bg-success text-success-foreground",
  amber: "bg-warning text-warning-foreground",
  red: "bg-destructive/10 text-destructive",
  primary: "bg-primary text-primary-foreground",
} as const;

type Tone = keyof typeof tone;

export function ToneBadge({ t, className, children }: { t: Tone; className?: string; children: React.ReactNode }) {
  return <Badge className={cn(tone[t], className)}>{children}</Badge>;
}

export function RoleBadge({ role }: { role: TripRole }) {
  const t: Tone = role === "OWNER" ? "primary" : role === "EDITOR" ? "green" : "neutral";
  return <ToneBadge t={t}>{roleLabel[role]}</ToneBadge>;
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
  return <Badge variant="outline">{disruptionLabel[type]}</Badge>;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const t: Tone = severity === "HIGH" ? "red" : severity === "MEDIUM" ? "amber" : "neutral";
  return <ToneBadge t={t}>{severity.charAt(0) + severity.slice(1).toLowerCase()}</ToneBadge>;
}
