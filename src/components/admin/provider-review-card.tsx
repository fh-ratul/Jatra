"use client";

import { Ban, BadgeCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProviderStatusBadge } from "@/components/shared/badges";
import { FieldMessage } from "@/components/shared/field-message";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { api } from "@/lib/api";
import { formatBdPhone, formatShortDate, providerTypeLabel } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { AdminProviderView } from "@/lib/view-types";

const MIN_REASON = 5;

function review(id: string, action: "APPROVE" | "SUSPEND", note?: string) {
  return api(`/api/admin/providers/${id}/review`, { body: { action, note } });
}

/** A pending business is declined; an approved one is suspended. Both end up SUSPENDED. */
function SuspendDialog({ provider }: { provider: AdminProviderView }) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const declining = provider.status === "PENDING";
  const verb = declining ? "Decline" : "Suspend";
  const field = `reason-${provider.id}`;
  const copy: FieldCopy = {
    [field]: { valueMissing: `Tell ${provider.name} why, so they can fix it`, tooShort: `A few more words, at least ${MIN_REASON} characters` },
  };
  const { formProps, guard, reset, describe, message, errors } = useFieldMessages(copy);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guard()) return;
    const done = await run(() => review(provider.id, "SUSPEND", reason.trim()), {
      success: `${provider.name} ${declining ? "declined" : "suspended"}. The owner has been told why`,
    });
    if (done === undefined) return;
    setOpen(false);
    setReason("");
    reset();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Ban /> {verb}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form {...formProps} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {verb} {provider.name}?
            </DialogTitle>
            <DialogDescription>
              {declining
                ? "They won't be able to list anything. The owner sees your reason and can fix their details"
                : "Their listings disappear from search until you approve them again. The owner sees your reason"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`reason-${provider.id}`}>Reason for the owner</Label>
            <Textarea
              id={`reason-${provider.id}`}
              value={reason}
              // Spaces alone don't count as a reason.
              onChange={(e) => setReason(e.target.value.trimStart())}
              rows={3}
              minLength={MIN_REASON}
              maxLength={300}
              required
              {...describe(field)}
              placeholder="The phone number doesn't answer; please check it"
            />
            {errors[field] ? (
              message(field)
            ) : (
              <FieldMessage id={`${field}-message`} tone="hint">
                At least {MIN_REASON} characters
              </FieldMessage>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? `${verb === "Decline" ? "Declining" : "Suspending"}…` : verb}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ApproveButton({ provider }: { provider: AdminProviderView }) {
  const { run, pending } = useAction();
  const again = provider.status === "SUSPENDED";
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        run(() => review(provider.id, "APPROVE"), {
          success: `${provider.name} ${again ? "reinstated" : "approved"}. The owner has been notified`,
        })
      }
    >
      <BadgeCheck /> {pending ? "Approving…" : again ? "Reinstate" : "Approve"}
    </Button>
  );
}

/** One business in the review queue: who runs it, what it offers, and the actions its status allows. */
export function ProviderReviewCard({ provider }: { provider: AdminProviderView }) {
  return (
    <article className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{provider.name}</h3>
            <ProviderStatusBadge status={provider.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {providerTypeLabel[provider.type]} in {provider.area} · registered {formatShortDate(provider.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {provider.status !== "APPROVED" ? <ApproveButton provider={provider} /> : null}
          {provider.status !== "SUSPENDED" ? <SuspendDialog provider={provider} /> : null}
        </div>
      </div>

      {provider.description ? <p className="text-sm text-pretty">{provider.description}</p> : null}

      {provider.status === "SUSPENDED" && provider.statusNote ? (
        <p className="rounded-lg bg-destructive/5 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Reason given:</span> {provider.statusNote}
        </p>
      ) : null}

      <dl className="grid gap-x-6 gap-y-2 border-t pt-4 text-sm sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-muted-foreground">Owner</dt>
          <dd className="truncate font-medium">{provider.owner.name}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="truncate">
            <a href={`mailto:${provider.owner.email}`} className="underline-offset-4 hover:underline">
              {provider.owner.email}
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Mobile</dt>
          <dd className="tabular-nums">
            <a href={`tel:${provider.phone}`} className="underline-offset-4 hover:underline">
              {formatBdPhone(provider.phone)}
            </a>
          </dd>
        </div>
      </dl>
      {provider.reviewedAt ? (
        <p className="text-xs text-muted-foreground">Last reviewed {formatShortDate(provider.reviewedAt)}</p>
      ) : null}
    </article>
  );
}
