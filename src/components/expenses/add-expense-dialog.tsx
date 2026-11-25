"use client";

import { Plus } from "lucide-react";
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
import { SimpleSelect } from "@/components/shared/simple-select";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ExpenseView, Person, SplitType } from "@/lib/view-types";

/** Equal split in whole taka; leftover taka go one each to the first participants. Mirrors domain/splits.ts. */
function equalShares(amount: number, count: number): number[] {
  if (count === 0) return [];
  const base = Math.floor(amount / count);
  const remainder = amount - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

export function AddExpenseDialog({
  members,
  meId,
  onAdd,
}: {
  members: Person[];
  meId: string;
  onAdd: (expense: ExpenseView) => void;
}) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [amountText, setAmountText] = useState("");
  const [paidById, setPaidById] = useState(meId);
  const [splitType, setSplitType] = useState<SplitType>("EQUAL");
  const [included, setIncluded] = useState<string[]>(members.map((m) => m.id));
  const [custom, setCustom] = useState<Record<string, string>>({});

  const amount = Number.parseInt(amountText, 10) || 0;
  const participants = members.filter((m) => included.includes(m.id));
  const equal = equalShares(amount, participants.length);
  const customTotal = members.reduce((sum, m) => sum + (Number.parseInt(custom[m.id] ?? "", 10) || 0), 0);
  const customDiff = amount - customTotal;
  const valid =
    description.trim().length > 0 &&
    amount > 0 &&
    (splitType === "EQUAL" ? participants.length > 0 : customDiff === 0);

  function reset() {
    setDescription("");
    setAmountText("");
    setPaidById(meId);
    setSplitType("EQUAL");
    setIncluded(members.map((m) => m.id));
    setCustom({});
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    const paidBy = members.find((m) => m.id === paidById) ?? members[0];
    const splits =
      splitType === "EQUAL"
        ? participants.map((user, i) => ({ user, amount: equal[i] }))
        : members
            .map((user) => ({ user, amount: Number.parseInt(custom[user.id] ?? "", 10) || 0 }))
            .filter((s) => s.amount > 0);
    onAdd({
      id: `tmp-${crypto.randomUUID()}`,
      description: description.trim(),
      amount,
      paidBy,
      splitType,
      createdAt: new Date().toISOString(),
      splits,
    });
    setOpen(false);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus /> Add expense
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} className="space-y-4">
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
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="exp-amount">Amount (৳)</Label>
              <Input
                id="exp-amount"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ""))}
                placeholder="1200"
                className="tabular-nums"
              />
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

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Split</legend>
            <div className="inline-flex rounded-lg bg-muted p-[3px]" role="radiogroup">
              {(["EQUAL", "CUSTOM"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={splitType === type}
                  onClick={() => setSplitType(type)}
                  className={cn(
                    "rounded-md px-3 py-1 text-sm font-medium text-muted-foreground",
                    splitType === type && "bg-background text-foreground shadow-sm",
                  )}
                >
                  {type === "EQUAL" ? "Equally" : "Custom amounts"}
                </button>
              ))}
            </div>

            <ul className="divide-y rounded-lg border">
              {members.map((m) => {
                const shareIndex = participants.findIndex((p) => p.id === m.id);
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
                          {shareIndex >= 0 && amount > 0 ? formatBDT(equal[shareIndex]) : "—"}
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
          </fieldset>

          <DialogFooter>
            <Button type="submit" disabled={!valid}>
              Add expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
