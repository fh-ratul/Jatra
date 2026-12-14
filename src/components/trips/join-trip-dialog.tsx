"use client";

import { Ticket } from "lucide-react";
import { useRouter } from "next/navigation";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";

const copy: FieldCopy = {
  "invite-code": { valueMissing: "Type the code the trip owner sent you" },
};

export function JoinTripDialog() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const { formProps, guard, reset, describe, message } = useFieldMessages(copy);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!guard()) return;
    router.push(`/join/${encodeURIComponent(code.trim().toUpperCase())}`);
  }

  return (
    <Dialog onOpenChange={(open) => !open && reset()}>
      <DialogTrigger render={<Button variant="outline" className="h-9 px-3.5" />}>
        <Ticket /> Join with code
      </DialogTrigger>
      <DialogContent>
        <form {...formProps} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Join a trip</DialogTitle>
            <DialogDescription>Enter the 8-character code a trip owner shared with you</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="invite-code">Invite code</Label>
            <Input
              id="invite-code"
              required
              minLength={6}
              maxLength={12}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SYLHET26"
              className="font-mono tracking-widest uppercase"
              autoComplete="off"
              {...describe("invite-code")}
            />
            {message("invite-code")}
          </div>
          <DialogFooter>
            <Button type="submit">Continue</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
