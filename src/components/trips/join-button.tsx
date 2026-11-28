"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

export function JoinButton({ code, tripName }: { code: string; tripName: string }) {
  const router = useRouter();
  const { run, pending } = useAction();

  async function join() {
    const result = await run(() => api<{ tripId: string; alreadyMember: boolean }>("/api/invites/join", { body: { code } }), {
      success: (r) => (r.alreadyMember ? `You're already on ${tripName}` : `Welcome to ${tripName}`),
      refresh: false,
    });
    if (result) {
      router.push(`/trips/${result.tripId}`);
      router.refresh();
    }
  }

  return (
    <Button className="h-10 w-full rounded-[10px] text-[15px]" disabled={pending} onClick={join}>
      {pending ? "Joining…" : "Join trip"}
    </Button>
  );
}
