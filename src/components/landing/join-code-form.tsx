"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldMessages, type FieldCopy } from "@/components/shared/use-field-messages";

const FIELD = "landing-invite-code";

const copy: FieldCopy = {
  [FIELD]: { valueMissing: "Paste the code your group sent you" },
};

export function JoinCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const { formProps, guard, describe, errors } = useFieldMessages(copy);
  const problem = errors[FIELD];

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!guard()) return;
    router.push(`/join/${encodeURIComponent(code.trim().toUpperCase())}`);
  }

  return (
    <div className="rl-join-wrap">
      <form {...formProps} className="rl-join" data-invalid={problem ? "" : undefined} onSubmit={onSubmit}>
        <label htmlFor={FIELD} className="rl-sr">
          Invite code
        </label>
        <input
          id={FIELD}
          required
          minLength={6}
          maxLength={12}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Invite code, e.g. SYLHET26"
          autoComplete="off"
          spellCheck={false}
          {...describe(FIELD)}
        />
        <button type="submit">Join the trip</button>
      </form>
      {/* The landing's own palette: route-orange on the dark photo, not the app's red. */}
      {problem ? (
        <p key={problem.replace(/\d+/g, "#")} id={`${FIELD}-message`} className="rl-join-msg">
          <CircleAlert aria-hidden="true" />
          {problem}
        </p>
      ) : (
        <span id={`${FIELD}-message`} hidden />
      )}
    </div>
  );
}
