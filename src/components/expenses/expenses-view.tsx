"use client";

import { ArrowRight, HandCoins, Receipt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { AddExpenseDialog } from "@/components/expenses/add-expense-dialog";
import { formatBDT, formatShortDate } from "@/lib/format";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import type { BalanceView, ExpenseView, MemberView, SettlementView, TransferView } from "@/lib/view-types";

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "pos" | "neg" }) {
  return (
    <div className="rounded-2xl border bg-card px-5 py-4">
      <p className="eyebrow">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-[36px] leading-9 tabular-nums",
          tone === "pos" && "text-success-foreground",
          tone === "neg" && "text-destructive",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ExpensesView({
  tripId,
  meId,
  isOwner,
  canAdd,
  members,
  expenses,
  balances,
  transfers,
  settlements,
}: {
  tripId: string;
  meId: string;
  isOwner: boolean;
  canAdd: boolean;
  members: MemberView[];
  expenses: ExpenseView[];
  balances: BalanceView[];
  transfers: TransferView[];
  settlements: SettlementView[];
}) {
  const { run, pending } = useAction();
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const mine = balances.find((b) => b.user.id === meId);
  const maxAbs = Math.max(1, ...balances.map((b) => Math.abs(b.net)));

  function markPaid(t: TransferView) {
    void run(
      () => api(`/api/trips/${tripId}/settlements`, { body: { fromUserId: t.from.id, toUserId: t.to.id, amount: t.amount } }),
      { success: `Recorded: ${t.from.name} paid ${t.to.name} ${formatBDT(t.amount)}` },
    );
  }

  function removeExpense(e: ExpenseView) {
    void run(() => api(`/api/trips/${tripId}/expenses/${e.id}`, { method: "DELETE" }), {
      success: `Deleted “${e.description}”`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Group spent" value={formatBDT(total)} hint={`${expenses.length} expenses`} />
        <Stat
          label="Your balance"
          value={mine ? formatBDT(mine.net) : "—"}
          hint={!mine || mine.net === 0 ? "You're square" : mine.net > 0 ? "You're owed" : "You owe"}
          tone={mine && mine.net > 0 ? "pos" : mine && mine.net < 0 ? "neg" : undefined}
        />
        <Stat
          label="Payments to settle"
          value={String(transfers.length)}
          hint={transfers.length ? "Fewest possible transfers" : "All settled"}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border bg-card">
          <header className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-lg font-bold tracking-[-0.025em]">Expenses</h2>
            {canAdd ? (
              <AddExpenseDialog tripId={tripId} members={members} meId={meId} />
            ) : null}
          </header>
          {expenses.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={Receipt} title="No expenses yet" description="Add the first one and Jatra keeps the balances" />
            </div>
          ) : (
            <ul className="divide-y">
              {expenses.map((e) => (
                <li key={e.id} className="group flex items-start gap-3 px-5 py-4">
                  <PersonAvatar person={e.paidBy} size="sm" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-medium">{e.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {e.paidBy.id === meId ? "You" : e.paidBy.name} paid · {formatShortDate(e.createdAt)} ·{" "}
                      {e.splitType === "EQUAL" ? "split equally" : "custom split"}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {e.splits.map((s) => `${s.user.name.split(" ")[0]} ${formatBDT(s.amount)}`).join(" · ")}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatBDT(e.amount)}</p>
                  {canAdd ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="-mr-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${e.description}`}
                      disabled={pending}
                      onClick={() => removeExpense(e)}
                    >
                      <Trash2 />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border bg-card">
            <h2 className="border-b px-5 py-4 text-lg font-bold tracking-[-0.025em]">Balances</h2>
            <ul className="space-y-3 px-4 py-4">
              {balances.map((b) => (
                <li key={b.user.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span>{b.user.id === meId ? `${b.user.name} (you)` : b.user.name}</span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        b.net > 0 && "text-success-foreground",
                        b.net < 0 && "text-destructive",
                      )}
                    >
                      {b.net > 0 ? "+" : ""}
                      {formatBDT(b.net)}
                    </span>
                  </div>
                  {/* Diverging bar: owes to the left of centre, is owed to the right. */}
                  <div className="relative h-1.5 rounded-full bg-muted" aria-hidden="true">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-border" />
                    <span
                      className={cn("absolute inset-y-0 rounded-full", b.net >= 0 ? "left-1/2 bg-accent" : "right-1/2 bg-destructive/70")}
                      style={{ width: `${(Math.abs(b.net) / maxAbs) * 50}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border bg-card">
            <h2 className="border-b px-5 py-4 text-lg font-bold tracking-[-0.025em]">Settle up</h2>
            {transfers.length === 0 ? (
              <p className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
                <HandCoins className="size-4" /> Everyone is square.
              </p>
            ) : (
              <ul className="divide-y">
                {transfers.map((t) => {
                  const canMark = isOwner || t.from.id === meId || t.to.id === meId;
                  return (
                    <li key={`${t.from.id}-${t.to.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2 text-sm">
                        <span className="truncate">{t.from.id === meId ? "You" : t.from.name.split(" ")[0]}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">{t.to.id === meId ? "you" : t.to.name.split(" ")[0]}</span>
                        <span className="font-semibold tabular-nums">{formatBDT(t.amount)}</span>
                      </div>
                      {canMark ? (
                        <Button size="xs" variant="outline" disabled={pending} onClick={() => markPaid(t)}>
                          Mark paid
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {settlements.length > 0 ? (
              <div className="border-t px-4 py-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Paid back</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {settlements.map((s) => (
                    <li key={s.id} className="flex justify-between gap-2">
                      <span>
                        {s.from.name.split(" ")[0]} → {s.to.name.split(" ")[0]}
                      </span>
                      <span className="tabular-nums">
                        {formatBDT(s.amount)} · {formatShortDate(s.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
