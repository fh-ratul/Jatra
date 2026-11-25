"use client";

import { AlertTriangle, CheckCircle2, Plus, Search, SearchX } from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { SimpleSelect } from "@/components/shared/simple-select";
import { ToneBadge } from "@/components/shared/badges";
import { categoryLabel, formatBDT } from "@/lib/format";
import { previewSave } from "@/lib/preview";
import { cn } from "@/lib/utils";
import type { PriceCategory, PriceStatView } from "@/lib/view-types";

const DAILY_LIMIT = 20;
const OVERPRICED_FACTOR = 1.2;
const LOW_CONFIDENCE = 3;

const categories = Object.keys(categoryLabel) as PriceCategory[];
const categoryOptions = categories.map((c) => ({ value: c, label: categoryLabel[c] }));

/** Track spans min..max; the band is p25..p75; the tick is the median. */
function RangeBar({ stat }: { stat: PriceStatView }) {
  const span = Math.max(1, stat.max - stat.min);
  const pos = (v: number) => `${((v - stat.min) / span) * 100}%`;
  return (
    <div className="w-40 space-y-1">
      <div className="relative h-2 rounded-full bg-muted" aria-hidden="true">
        <span
          className="absolute inset-y-0 rounded-full bg-primary/35"
          style={{ left: pos(stat.p25), width: `calc(${pos(stat.p75)} - ${pos(stat.p25)})` }}
        />
        <span className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-primary" style={{ left: pos(stat.median) }} />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">
        {formatBDT(stat.p25)} – {formatBDT(stat.p75)}
      </p>
    </div>
  );
}

function QuoteChecker({ stats }: { stats: PriceStatView[] }) {
  const [itemKey, setItemKey] = useState(stats[0]?.itemKey ?? "");
  const [amountText, setAmountText] = useState("");
  const stat = stats.find((s) => s.itemKey === itemKey);
  const amount = Number.parseInt(amountText, 10);
  const limit = stat ? Math.round(stat.p75 * OVERPRICED_FACTOR) : 0;
  const checked = stat && Number.isFinite(amount) && amount > 0;
  const overpriced = checked && amount > limit;

  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Check a quote</h2>
      <p className="mb-4 text-sm text-muted-foreground">Someone quoted you a price? See how it compares.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <div className="space-y-1.5">
          <Label htmlFor="quote-item">Item</Label>
          <SimpleSelect
            id="quote-item"
            value={itemKey}
            onChange={setItemKey}
            options={stats.map((s) => ({ value: s.itemKey, label: `${s.itemName} · ${s.location}` }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quote-amount">Quoted (৳)</Label>
          <Input
            id="quote-amount"
            inputMode="numeric"
            className="tabular-nums"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ""))}
            placeholder={stat ? String(stat.median) : "0"}
          />
        </div>
      </div>

      <div aria-live="polite" className="mt-4">
        {checked && stat ? (
          <div
            className={cn(
              "flex gap-3 rounded-lg px-3 py-3 text-sm",
              overpriced ? "bg-destructive/10 text-destructive" : "bg-success text-success-foreground",
            )}
          >
            {overpriced ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
            <div className="space-y-0.5">
              <p className="font-medium">
                {overpriced
                  ? `Overpriced: ${formatBDT(amount - stat.median)} above the typical price`
                  : amount < stat.p25
                    ? "A good deal, below what most people paid"
                    : "Looks fair"}
              </p>
              <p className="opacity-90">
                Typical {formatBDT(stat.median)}, most pay {formatBDT(stat.p25)}–{formatBDT(stat.p75)}. Anything over{" "}
                {formatBDT(limit)} is flagged. Based on {stat.count} reports.
              </p>
            </div>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">
            Enter the quoted amount to get a verdict.
          </p>
        )}
      </div>
    </section>
  );
}

function ReportPriceDialog({ usedToday }: { usedToday: number }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<PriceCategory>("TRANSPORT");
  const left = DAILY_LIMIT - usedToday;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    previewSave(`Thanks! Reported ${String(form.get("itemName"))}`);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus /> Report a price
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Report what you paid</DialogTitle>
            <DialogDescription>
              Helps the next traveller. You have {left} of {DAILY_LIMIT} reports left today.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rp-category">Category</Label>
            <SimpleSelect id="rp-category" value={category} onChange={setCategory} options={categoryOptions} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rp-item">Item</Label>
            <Input id="rp-item" name="itemName" required maxLength={80} placeholder="CNG Sylhet to Jaflong" />
          </div>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div className="space-y-2">
              <Label htmlFor="rp-location">Location</Label>
              <Input id="rp-location" name="location" required maxLength={80} placeholder="Sylhet" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rp-amount">Paid (৳)</Label>
              <Input id="rp-amount" name="amount" required inputMode="numeric" pattern="[0-9]+" className="tabular-nums" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={left <= 0}>
              Submit report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PriceIndex({ stats, usedToday }: { stats: PriceStatView[]; usedToday: number }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PriceCategory | "ALL">("ALL");
  const q = query.trim().toLowerCase();
  const rows = stats.filter(
    (s) =>
      (category === "ALL" || s.category === category) &&
      (!q || s.itemName.toLowerCase().includes(q) || s.location.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <QuoteChecker stats={stats} />
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Paid for something?</h2>
          <p className="text-sm text-muted-foreground">
            Prices come from travellers like you. Each person can add {DAILY_LIMIT} reports a day.
          </p>
          <ReportPriceDialog usedToday={usedToday} />
        </section>
      </div>

      <section className="rounded-xl border bg-card">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search prices"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item or place"
              className="pl-8"
            />
          </div>
          <SimpleSelect
            aria-label="Category"
            className="sm:w-44"
            value={category}
            onChange={setCategory}
            options={[{ value: "ALL" as const, label: "All categories" }, ...categoryOptions]}
          />
        </div>
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={SearchX} title="No prices match" description="Try another word, or be the first to report it." />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Typical</TableHead>
                <TableHead>Most pay</TableHead>
                <TableHead className="pr-4 text-right">Reports</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.itemKey}>
                  <TableCell className="pl-4">
                    <p className="font-medium">{s.itemName}</p>
                    <p className="text-xs text-muted-foreground">{s.location}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{categoryLabel[s.category]}</TableCell>
                  <TableCell className="text-right font-heading text-base font-semibold tabular-nums">
                    {formatBDT(s.median)}
                  </TableCell>
                  <TableCell>
                    <RangeBar stat={s} />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <span className="tabular-nums">{s.count}</span>
                    {s.count < LOW_CONFIDENCE ? (
                      <ToneBadge t="amber" className="ml-2">
                        Few reports
                      </ToneBadge>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
