"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function JoinCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    router.push(`/join/${encodeURIComponent(code.trim().toUpperCase())}`);
  }

  return (
    <form className="rl-join" onSubmit={onSubmit}>
      <label htmlFor="landing-invite-code" className="rl-sr">
        Invite code
      </label>
      <input
        id="landing-invite-code"
        required
        minLength={6}
        maxLength={12}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="Invite code, e.g. SYLHET26"
        autoComplete="off"
        spellCheck={false}
      />
      <button type="submit">Join the trip</button>
    </form>
  );
}
