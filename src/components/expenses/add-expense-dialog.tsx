"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";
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
import { FieldMessage, nudge } from "@/components/shared/field-message";
import { SimpleSelect } from "@/components/shared/simple-select";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { equalSplit } from "@/lib/domain/splits";
import { api } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { Person, SplitType } from "@/lib/view-types";

const copy: FieldCopy = {
  "exp-desc": { valueMissing: "What was it for? A boat, dinner, the bus…" },
  "exp-amount": { valueMissing: "How much was it?", patternMismatch: "Whole taka, at least ৳1" },
};

export function AddExpenseDialog({ tripId, members, meId }: { tripId: string; members: Person[]; meId: string }) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  const [paidById, setPaidById] = useState(meId);
  const [splitType, setSplitType] = useState<SplitType>("EQUAL");
  const [included, setIncluded] = useState<string[]>(members.map((m) => m.id));
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [splitChecked, setSplitChecked] = useState(false);
  const fields = useFieldMessages(copy);
  const splitRef = useRef<HTMLFieldSetElement>(null);

  const amount = Number.parseInt(amountText, 10) || 0;
  const participants = members.filter((m) => included.includes(m.id));
  // Same rule as the server, so the preview matches what gets saved.
  const equalById = new Map(equalSplit(amount, participants.map((p) => p.id)).map((s) => [s.userId, s.amount]));
  const customTotal = members.reduce((sum, m) => sum + (Number.parseInt(custom[m.id] ?? "", 10) || 0), 0);
  const customDiff = amount - customTotal;
  const splitProblem =
    splitType === "EQUAL"
      ? participants.length === 0
        ? "Pick at least one person to share it"
        : null
      : amount > 0 && customDiff !== 0
        ? "Make the shares add up to the total"
        : null;

  function reset() {
    setDescription("");
    setAmountText("");
    setPaidById(meId);
    setSplitType("EQUAL");
    setIncluded(members.map((m) => m.id));
    setCustom({});
    setSplitChecked(false);
    fields.reset();
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const fieldsOk = fields.guard();
    setSplitChecked(true);
    if (!fieldsOk) return;
    if (splitProblem) {
      nudge(splitRef.current);
      return;
    }
    const common = { description: description.trim(), amount, paidById };
    const body =
      splitType === "EQUAL"
        ? { ...common, splitType, participantIds: participants.map((p) => p.id) }
        : {
            ...common,
            splitType,
            shares: members
              .map((m) => ({ userId: m.id, amount: Number.parseInt(custom[m.id] ?? "", 10) || 0 }))
              .filter((s) => s.amount > 0),
          };
    const saved = await run(() => api(`/api/trips/${tripId}/expenses`, { body }), {
      success: `Added “${common.description}” (${formatBDT(amount)})`,
    });
    if (saved === undefined) return;
    setOpen(false);
    reset();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          fields.reset();
          setSplitChecked(false);
        }
      }}
    >
      <DialogTrigger render={<Button size="sm" />}>
        <Plus /> Add expense
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form {...fields.formProps} onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add an expense</DialogTitle>
            <DialogDescription>Amounts are in whole taka.</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="exp-desc">What was it for?</Label>
            <Input
              id="exp-desc"
              required
              maxLength={120}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Boat at Ratargul"
              {...fields.describe("exp-desc")}
            />
            {fields.message("exp-desc")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="exp-amount">Amount (৳)</Label>
              <Input
                id="exp-amount"
                required
                inputMode="numeric"
                pattern="[1-9][0-9]*"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ""))}
                placeholder="1200"
                className="tabular-nums"
                {...fields.describe("exp-amount")}
              />
              {fields.message("exp-amount")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-paid-by">Paid by</Label>
              <SimpleSelect
                id="exp-paid-by"
                value={paidById}
                onChange={setPaidById}
                options={members.map((m) => ({ value: m.id, label: m.id === meId ? `${m.name} (you)` : m.name }))}
              />
            </div>
          </div>

          <fieldset ref={splitRef} className="space-y-3" aria-describedby="exp-split-message">
            <legend className="text-sm font-medium">Split</legend>
            <div className="inline-flex rounded-full bg-muted p-[3px]" role="radiogroup">
              {(["EQUAL", "CUSTOM"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={splitType === type}
                  onClick={() => setSplitType(type)}
                  className={cn(
                    "rounded-full px-3.5 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                    splitType === type && "bg-ink text-ink-foreground hover:text-ink-foreground",
                  )}
                >
                  {type === "EQUAL" ? "Equally" : "Custom amounts"}
                </button>
              ))}
            </div>

            <ul className="divide-y rounded-lg border">
              {members.map((m) => {
                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    {splitType === "EQUAL" ? (
                      <>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--primary)]"
                            checked={included.includes(m.id)}
                            onChange={(e) =>
                              setIncluded((ids) => (e.target.checked ? [...ids, m.id] : ids.filter((id) => id !== m.id)))
                            }
                          />
                          {m.name}
                        </label>
                        <span className="text-muted-foreground tabular-nums">
                          {amount > 0 && equalById.has(m.id) ? formatBDT(equalById.get(m.id) ?? 0) : "—"}
                        </span>
                      </>
                    ) : (
                      <>
                        <label htmlFor={`share-${m.id}`}>{m.name}</label>
                        <Input
                          id={`share-${m.id}`}
                          inputMode="numeric"
                          className="h-7 w-28 text-right tabular-nums"
                          value={custom[m.id] ?? ""}
                          onChange={(e) => setCustom((c) => ({ ...c, [m.id]: e.target.value.replace(/\D/g, "") }))}
                          placeholder="0"
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
            {splitType === "CUSTOM" && amount > 0 ? (
              <p
                className={cn("text-sm tabular-nums", customDiff === 0 ? "text-success-foreground" : "text-destructive")}
                aria-live="polite"
              >
                {customDiff === 0
                  ? "Shares add up exactly."
                  : customDiff > 0
                    ? `${formatBDT(customDiff)} left to assign`
                    : `${formatBDT(-customDiff)} over the total`}
              </p>
            ) : null}
            {/* Custom splits already say how far off they are, just above. */}
            {splitChecked && splitProblem && splitType === "EQUAL" ? (
              <FieldMessage id="exp-split-message" tone="error">
                {splitProblem}
              </FieldMessage>
            ) : (
              <span id="exp-split-message" hidden />
            )}
          </fieldset>

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              Add expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
