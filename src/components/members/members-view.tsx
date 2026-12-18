"use client";

import { Copy, Link2, LogOut, Trash2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RoleBadge } from "@/components/shared/badges";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { SimpleSelect } from "@/components/shared/simple-select";
import { api } from "@/lib/api";
import { formatShortDate, roleLabel } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { InviteView, MemberView, TripRole } from "@/lib/view-types";

const roleOptions = (["OWNER", "EDITOR", "VIEWER"] as const).map((r) => ({ value: r, label: roleLabel[r] }));
const inviteRoleOptions = (["EDITOR", "VIEWER"] as const).map((r) => ({ value: r, label: `Joins as ${roleLabel[r].toLowerCase()}` }));
const expiryOptions = [
  { value: "1", label: "Expires in 1 day" },
  { value: "7", label: "Expires in 7 days" },
  { value: "30", label: "Expires in 30 days" },
];

function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  icon: Icon,
  onConfirm,
}: {
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  icon: typeof Trash2;
  onConfirm: () => void;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>
        <Icon /> {label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose render={<Button variant="destructive" onClick={onConfirm} />}>{confirmLabel}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MembersView({
  tripId,
  tripName,
  meId,
  myRole,
  members,
  invites,
}: {
  tripId: string;
  tripName: string;
  meId: string;
  myRole: TripRole;
  members: MemberView[];
  invites: InviteView[];
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [expiryDays, setExpiryDays] = useState("7");
  const isOwner = myRole === "OWNER";
  const base = `/api/trips/${tripId}`;

  function changeRole(member: MemberView, role: TripRole) {
    if (role === member.role) return;
    // One owner per trip: making someone the owner hands it over, and you become an editor.
    void run(() => api(`${base}/members/${member.id}`, { method: "PATCH", body: { role } }), {
      success:
        role === "OWNER"
          ? `${member.name} is now the owner. You're an editor`
          : `${member.name} is now ${roleLabel[role].toLowerCase()}`,
    });
  }

  function removeMember(member: MemberView) {
    void run(() => api(`${base}/members/${member.id}`, { method: "DELETE" }), { success: `Removed ${member.name}` });
  }

  function createInvite() {
    void run(() => api(`${base}/invites`, { body: { role: inviteRole, expiresInDays: Number(expiryDays) } }), {
      success: "Invite code created",
    });
  }

  function revokeInvite(invite: InviteView) {
    void run(() => api(`${base}/invites/${invite.id}`, { method: "DELETE" }), { success: `Revoked ${invite.code}` });
  }

  async function leaveOrDelete() {
    const done = await run(() => (isOwner ? api(base, { method: "DELETE" }) : api(`${base}/leave`, { method: "POST" })), {
      success: isOwner ? `Deleted ${tripName}` : `You left ${tripName}`,
      refresh: false,
    });
    if (done !== undefined) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function copyLink(code: string) {
    await navigator.clipboard.writeText(`${window.location.origin}/join/${code}`);
    toast.success("Invite link copied");
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <section className="rounded-2xl border bg-card">
        <h2 className="border-b px-5 py-4 text-lg font-bold tracking-[-0.025em]">
          {members.length} {members.length === 1 ? "member" : "members"}
        </h2>
        <ul className="divide-y">
          {members.map((m) => {
            const isMe = m.id === meId;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <PersonAvatar person={m} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.name} {isMe ? <span className="font-normal text-muted-foreground">(you)</span> : null}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {m.email} · joined {formatShortDate(m.joinedAt)}
                  </p>
                </div>
                {isOwner && !isMe ? (
                  <div className="flex items-center gap-1">
                    <SimpleSelect
                      size="sm"
                      className="w-28"
                      aria-label={`Role for ${m.name}`}
                      value={m.role}
                      onChange={(role) => changeRole(m, role)}
                      options={roleOptions}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${m.name}`}
                      disabled={pending}
                      onClick={() => removeMember(m)}
                    >
                      <UserMinus />
                    </Button>
                  </div>
                ) : (
                  <RoleBadge role={m.role} />
                )}
              </li>
            );
          })}
        </ul>
        <div className="border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          Owner manages members and can delete the trip · Editors plan stops and add expenses · Viewers follow along
        </div>
      </section>

      <div className="space-y-6">
        {isOwner ? (
          <section className="rounded-2xl border bg-card">
            <h2 className="border-b px-5 py-4 text-lg font-bold tracking-[-0.025em]">Invite people</h2>
            <div className="space-y-3 px-4 py-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="invite-role" className="sr-only">
                    Role
                  </Label>
                  <SimpleSelect id="invite-role" value={inviteRole} onChange={setInviteRole} options={inviteRoleOptions} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="invite-expiry" className="sr-only">
                    Expiry
                  </Label>
                  <SimpleSelect id="invite-expiry" value={expiryDays} onChange={setExpiryDays} options={expiryOptions} />
                </div>
              </div>
              <Button className="w-full" variant="outline" disabled={pending} onClick={createInvite}>
                <Link2 /> Create invite code
              </Button>
            </div>
            {invites.length > 0 ? (
              <ul className="divide-y border-t">
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-lg font-medium tracking-[0.2em]">{inv.code}</p>
                      <p className="text-xs text-muted-foreground">
                        {roleLabel[inv.role]} · until {formatShortDate(inv.expiresAt)}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => copyLink(inv.code)}>
                      <Copy /> Copy link
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Revoke ${inv.code}`}
                      disabled={pending}
                      onClick={() => revokeInvite(inv)}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-2xl border border-destructive/25 bg-card px-5 py-5">
          <h2 className="text-lg font-bold tracking-[-0.025em]">{isOwner ? "Delete trip" : "Leave trip"}</h2>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            {isOwner
              ? "Removes the itinerary, proposals and expenses for everyone. To leave instead, make someone else the owner first."
              : "You'll lose access until someone invites you again."}
          </p>
          {isOwner ? (
            <ConfirmButton
              label="Delete trip"
              icon={Trash2}
              title={`Delete ${tripName}?`}
              description="This can't be undone. Everyone loses access to the itinerary, proposals and expenses."
              confirmLabel="Delete trip"
              onConfirm={leaveOrDelete}
            />
          ) : (
            <ConfirmButton
              label="Leave trip"
              icon={LogOut}
              title={`Leave ${tripName}?`}
              description="You'll need a new invite code to rejoin."
              confirmLabel="Leave"
              onConfirm={leaveOrDelete}
            />
          )}
        </section>
      </div>
    </div>
  );
}
