"use client";

import { Save, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SimpleSelect } from "@/components/shared/simple-select";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";
import { api, fieldErrors } from "@/lib/api";
import { formatBdPhone, providerTypeHint, providerTypeLabel } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { ProviderType, ProviderView } from "@/lib/view-types";

const typeOptions = (Object.keys(providerTypeLabel) as ProviderType[]).map((t) => ({
  value: t,
  label: providerTypeLabel[t],
}));

const sameName = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

const copy: FieldCopy = {
  name: { valueMissing: "What's your business called?" },
  phone: { valueMissing: "A mobile number travellers and admins can call" },
  area: { valueMissing: "Where do you mostly operate? Like Sylhet" },
};

/** Registers a business (no `provider`) or edits the caller's own. */
export function ProviderForm({ provider }: { provider?: ProviderView }) {
  const { run, pending } = useAction();
  const [name, setName] = useState(provider?.name ?? "");
  const [type, setType] = useState<ProviderType>(provider?.type ?? "TRANSPORT");
  const editing = provider !== undefined;
  const { formProps, guard, describe, message } = useFieldMessages(copy);
  // The API checks the phone number's format; its message shows under the field.
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  // The API sends an approved business back to review when these change; say so before saving.
  const reReview = provider?.status === "APPROVED" && (!sameName(name, provider.name) || type !== provider.type);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guard()) return;
    setServerErrors({});
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const body = { name, type, phone: form.phone, area: form.area, description: form.description };
    if (!editing) {
      await run(() => api<ProviderView>("/api/providers", { body }), {
        success: "Sent for review. You'll get a notification when it's approved",
        onError: (error) => setServerErrors(fieldErrors(error)),
      });
      return;
    }
    await run(() => api<ProviderView>("/api/providers/me", { method: "PATCH", body }), {
      success: (saved) =>
        provider.status === "APPROVED" && saved.status === "PENDING" ? "Saved. Your business is back in review" : "Saved",
      onError: (error) => setServerErrors(fieldErrors(error)),
    });
  }

  return (
    <form
      {...formProps}
      onInput={(e) => {
        formProps.onInput();
        const { name } = e.target as HTMLInputElement;
        if (!serverErrors[name]) return;
        setServerErrors((current) => {
          const next = { ...current };
          delete next[name];
          return next;
        });
      }}
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border bg-card p-5"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-[-0.025em]">{editing ? "Business details" : "Register your business"}</h2>
        <p className="text-sm text-muted-foreground">
          {editing ? "Travellers see these on your listings" : "An admin checks every new business before travellers see it"}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="p-name">Business name</Label>
        <Input
          id="p-name"
          name="name"
          required
          minLength={3}
          maxLength={60}
          placeholder="Surma Express"
          value={name}
          onChange={(e) => setName(e.target.value)}
          {...describe("name")}
        />
        {message("name", serverErrors.name)}
      </div>

      <div className="space-y-2">
        <Label htmlFor="p-type">What you offer</Label>
        <SimpleSelect id="p-type" value={type} onChange={setType} options={typeOptions} />
        <p className="text-xs text-muted-foreground">{providerTypeHint[type]}</p>
      </div>

      {reReview ? (
        <p role="status" className="rounded-lg bg-warning px-3 py-2 text-sm text-warning-foreground">
          Changing the name or what you offer sends your business back for approval
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="p-phone">Mobile number</Label>
          <Input
            id="p-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={25}
            placeholder="01711-000101"
            defaultValue={provider ? formatBdPhone(provider.phone) : undefined}
            {...describe("phone")}
            aria-invalid={serverErrors.phone ? true : describe("phone")["aria-invalid"]}
          />
          {message("phone", serverErrors.phone)}
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-area">Main area</Label>
          <Input
            id="p-area"
            name="area"
            required
            minLength={2}
            maxLength={60}
            placeholder="Sylhet"
            defaultValue={provider?.area}
            {...describe("area")}
          />
          {message("area", serverErrors.area)}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="p-description">
          About <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="p-description"
          name="description"
          rows={3}
          maxLength={300}
          placeholder="AC coaches between Dhaka and Sylhet, plus CNG hire to Jaflong"
          defaultValue={provider?.description ?? undefined}
        />
      </div>

      <Button type="submit" className="h-10 w-full" disabled={pending}>
        {editing ? <Save /> : <Send />}
        {pending ? "Saving…" : editing ? "Save changes" : "Send for review"}
      </Button>
    </form>
  );
}
