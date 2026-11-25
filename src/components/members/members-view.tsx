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
import { formatShortDate, roleLabel } from "@/lib/format";
import { previewSave } from "@/lib/preview";
import type { InviteView, MemberView, TripRole } from "@/lib/view-types";

const roleOptions = (["OWNER", "EDITOR", "VIEWER"] as const).map((r) => ({ value: r, label: roleLabel[r] }));
const inviteRoleOptions = (["EDITOR", "VIEWER"] as const).map((r) => ({ value: r, label: `Joins as ${roleLabel[r].toLowerCase()}` }));
const expiryOptions = [
  { value: "1", label: "Expires in 1 day" },
  { value: "7", label: "Expires in 7 days" },
  { value: "30", label: "Expires in 30 days" },
];

// Same alphabet the server will use: no 0/O, 1/I/L.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function previewCode() {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");
}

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
  tripName,
  meId,
  myRole,
  initialMembers,
  initialInvites,
}: {
  tripName: string;
  meId: string;
  myRole: TripRole;
  initialMembers: MemberView[];
  initialInvites: InviteView[];
}) {
  const router = useRouter();
  const [members, setMembers] = useState(initialMembers);
  const [invites, setInvites] = useState(initialInvites);
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [expiryDays, setExpiryDays] = useState("7");
  const isOwner = myRole === "OWNER";

  function changeRole(member: MemberView, role: TripRole) {
    setMembers((all) =>
      all.map((m) => {
        if (m.id === member.id) return { ...m, role };
        // Exactly one owner: promoting someone else hands over ownership.
        if (role === "OWNER" && m.role === "OWNER") return { ...m, role: "EDITOR" };
        return m;
      }),
    );
    previewSave(role === "OWNER" ? `${member.name} is now the owner` : `${member.name} is now ${roleLabel[role].toLowerCase()}`);
  }

  function createInvite() {
    const expiresAt = new Date(Date.now() + Number(expiryDays) * 86_400_000).toISOString();
    setInvites((all) => [{ id: `tmp-${Date.now()}`, code: previewCode(), role: inviteRole, expiresAt }, ...all]);
    previewSave("Invite code created");
  }

  async function copyLink(code: string) {
    await navigator.clipboard.writeText(`${window.location.origin}/join/${code}`);
    toast.success("Invite link copied");
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <section className="rounded-xl border bg-card">
        <h2 className="border-b px-4 py-3 font-semibold">
          {members.length} {members.length === 1 ? "member" : "members"}
        </h2>
        <ul className="divide-y">
          {members.map((m) => {
            const isMe = m.id === meId;
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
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
                      onClick={() => {
                        setMembers((all) => all.filter((x) => x.id !== m.id));
                        previewSave(`Removed ${m.name}`);
                      }}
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
          Owner manages members and can delete the trip · Editors plan stops and add expenses · Viewers follow along.
        </div>
      </section>

      <div className="space-y-6">
        {isOwner ? (
          <section className="rounded-xl border bg-card">
            <h2 className="border-b px-4 py-3 font-semibold">Invite people</h2>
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
              <Button className="w-full" variant="outline" onClick={createInvite}>
                <Link2 /> Create invite code
              </Button>
            </div>
            {invites.length > 0 ? (
              <ul className="divide-y border-t">
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-lg font-semibold tracking-[0.2em]">{inv.code}</p>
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
                      onClick={() => {
                        setInvites((all) => all.filter((x) => x.id !== inv.id));
                        previewSave("Invite revoked");
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-xl border border-destructive/25 bg-card px-4 py-4">
          <h2 className="font-semibold">{isOwner ? "Delete trip" : "Leave trip"}</h2>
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
              onConfirm={() => {
                previewSave(`Deleted ${tripName}`);
                router.push("/dashboard");
              }}
            />
          ) : (
            <ConfirmButton
              label="Leave trip"
              icon={LogOut}
              title={`Leave ${tripName}?`}
              description="You'll need a new invite code to rejoin."
              confirmLabel="Leave"
              onConfirm={() => {
                previewSave(`You left ${tripName}`);
                router.push("/dashboard");
              }}
            />
          )}
        </section>
      </div>
    </div>
  );
}
