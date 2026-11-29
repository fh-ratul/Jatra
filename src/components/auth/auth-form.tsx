"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";

const demoAccounts = [
  { email: "admin@jatra.test", label: "Admin" },
  { email: "rahim@jatra.test", label: "Rahim · owner" },
  { email: "karim@jatra.test", label: "Karim · editor" },
  { email: "nadia@jatra.test", label: "Nadia · viewer" },
];

/** Only follow same-site paths from ?next= (no open redirects). */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    try {
      // The API sets the httpOnly token cookie on this (proxied, same-origin) response.
      await api(isSignUp ? "/api/auth/sign-up" : "/api/auth/sign-in", {
        body: isSignUp ? { name, email, password } : { email, password },
      });
    } catch (authError) {
      setPending(false);
      setError(
        authError instanceof ApiError && authError.status === 401
          ? "That email and password don't match"
          : authError instanceof ApiError
            ? authError.message
            : "Something went wrong, please try again",
      );
      return;
    }
    router.push(nextPath());
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-[40px] leading-[1.05]">{isSignUp ? "Create your account" : "Sign in"}</h1>
        <p className="text-sm text-muted-foreground">
          {isSignUp ? "Start planning a trip with your group" : "Pick up where your group left off"}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 [&_input]:h-10 [&_input]:rounded-[10px] [&_input]:px-3 [&_input]:text-[15px]">
        {isSignUp ? (
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" autoComplete="name" required placeholder="Rahim Uddin" />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isSignUp ? <p className="text-xs text-muted-foreground">At least 8 characters</p> : null}
        </div>
        {error ? (
          <p role="alert" className="rounded-[10px] bg-destructive/8 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending} className="h-10 w-full rounded-[10px] text-[15px]">
          {pending ? (isSignUp ? "Creating account…" : "Signing in…") : isSignUp ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New to Jatra? "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="font-medium text-accent hover:underline">
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>

      {!isSignUp ? (
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs font-medium">Demo accounts · password Password123!</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {demoAccounts.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword("Password123!");
                }}
                className="pressable rounded-md border bg-background px-2.5 py-1 text-xs hover:border-accent/40 hover:text-accent"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
