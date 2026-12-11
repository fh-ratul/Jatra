"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bell, LogOut, ShieldAlert, Store } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { api, errorMessage } from "@/lib/api";
import type { CurrentUser } from "@/lib/view-types";

export function UserMenu({ user }: { user: CurrentUser }) {
  const router = useRouter();

  async function signOut() {
    try {
      await api("/api/auth/sign-out", { method: "POST" });
    } catch (error) {
      toast.error(errorMessage(error));
      return;
    }
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label="Account menu"
      >
        <PersonAvatar person={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <p className="font-medium text-foreground">{user.name}</p>
            <p className="truncate text-xs">{user.email}</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/notifications" />}>
          <Bell /> Notifications
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/operator" />}>
          <Store /> For operators
        </DropdownMenuItem>
        {user.role === "ADMIN" ? (
          <>
            <DropdownMenuItem render={<Link href="/admin/providers" />}>
              <BadgeCheck /> Admin: operators
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/admin/disruptions" />}>
              <ShieldAlert /> Admin: disruptions
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
