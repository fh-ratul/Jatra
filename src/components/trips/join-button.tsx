"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { previewSave } from "@/lib/preview";

export function JoinButton({ tripId, tripName }: { tripId: string; tripName: string }) {
  const router = useRouter();
  return (
    <Button
      className="h-9 w-full"
      onClick={() => {
        // Phase 3: POST /api/invites/join { code }
        previewSave(`Joined ${tripName}`);
        router.push(`/trips/${tripId}`);
      }}
    >
      Join trip
    </Button>
  );
}
