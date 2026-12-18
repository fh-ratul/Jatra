"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldMessage, nudge } from "@/components/shared/field-message";
import { api, ApiError } from "@/lib/api";
import {
  authProblems,
  fieldProblem,
  PASSWORD_MIN,
  passwordShortfall,
  type AuthField,
  type AuthValues,
} from "@/lib/domain/auth-validation";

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
  const [values, setValues] = useState<AuthValues>({ name: "", email: "", password: "" });
  // Fields that show their problem live: all of them after a submit, the email once left half-typed.
  const [checked, setChecked] = useState<Set<AuthField>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const isSignUp = mode === "sign-up";

  // Cache Components keeps this page alive (hidden) after a successful sign-in. Clear it as it hides,
  // so signing out doesn't bring back "Signing in…" and the last person's email and password.
  useLayoutEffect(
    () => () => {
      setValues({ name: "", email: "", password: "" });
      setChecked(new Set());
      setError(null);
      setPending(false);
    },
    [],
  );
  const { name, email, password } = values;

  const problem = (field: AuthField) => (checked.has(field) ? fieldProblem(mode, field, values) : null);

  function update(field: AuthField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  function fieldProps(field: AuthField) {
    const invalid = problem(field) !== null;
    return {
      id: field,
      name: field,
      value: values[field],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => update(field, e.target.value),
      "aria-invalid": invalid || undefined,
      "aria-describedby": `${field}-message`,
    };
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const problems = authProblems(mode, values);
    const first = (Object.keys(problems) as AuthField[])[0];
    if (first) {
      setChecked(new Set(["name", "email", "password"]));
      const input = formRef.current?.querySelector<HTMLInputElement>(`#${first}`) ?? null;
      input?.focus();
      nudge(input);
      return;
    }
    setPending(true);
    try {
      // The API sets the httpOnly token cookie on this (proxied, same-origin) response.
      await api(isSignUp ? "/api/auth/sign-up" : "/api/auth/sign-in", {
        body: isSignUp ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password },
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
      <div className="space-y-3">
        <h1 className="font-display text-[48px] leading-[0.95]">{isSignUp ? "Create your account" : "Sign in"}</h1>
        <p className="text-base text-muted-foreground">
          {isSignUp ? "Start planning a trip with your group" : "Pick up where your group left off"}
        </p>
      </div>

      <form ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4 [&_input]:h-10 [&_input]:rounded-[10px] [&_input]:px-3 [&_input]:text-[15px]">
        {isSignUp ? (
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input {...fieldProps("name")} autoComplete="name" placeholder="Rahim Uddin" />
            <Message id="name-message" problem={problem("name")} />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            {...fieldProps("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            onBlur={() => email.trim() && setChecked((c) => new Set(c).add("email"))}
            placeholder="you@example.com"
          />
          <Message id="email-message" problem={problem("email")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            {...fieldProps("password")}
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
          />
          {problem("password") ? (
            <Message id="password-message" problem={problem("password")} />
          ) : isSignUp ? (
            <PasswordProgress id="password-message" password={password} />
          ) : (
            <Message id="password-message" problem={null} />
          )}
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
                  setValues((v) => ({ ...v, email: a.email, password: "Password123!" }));
                  setChecked(new Set());
                  setError(null);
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

/** The field's problem, or an empty anchor so aria-describedby always resolves. */
function Message({ id, problem }: { id: string; problem: string | null }) {
  if (!problem) return <span id={id} hidden />;
  return (
    // A new kind of problem slides in; a countdown ("5 more to go") just updates.
    <FieldMessage key={problem.replace(/\d+/g, "#")} id={id} tone="error">
      {problem}
    </FieldMessage>
  );
}

/** Counts down to a long-enough password, then says so. */
function PasswordProgress({ id, password }: { id: string; password: string }) {
  const left = passwordShortfall(password);
  if (!password) {
    return (
      <FieldMessage id={id} tone="hint">
        At least {PASSWORD_MIN} characters
      </FieldMessage>
    );
  }
  return left > 0 ? (
    <FieldMessage key="hint" id={id} tone="hint">
      {left} more to go
    </FieldMessage>
  ) : (
    <FieldMessage key="ok" id={id} tone="ok">
      Long enough
    </FieldMessage>
  );
}
