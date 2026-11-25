"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { previewSave } from "@/lib/preview";

const demoAccounts = [
  { email: "admin@jatra.test", label: "Admin" },
  { email: "rahim@jatra.test", label: "Rahim · owner" },
  { email: "karim@jatra.test", label: "Karim · editor" },
  { email: "nadia@jatra.test", label: "Nadia · viewer" },
];

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isSignUp = mode === "sign-up";

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    // Phase 2: authClient.signIn.email / signUp.email
    previewSave(isSignUp ? "Account created" : "Signed in");
    router.push("/dashboard");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{isSignUp ? "Create your account" : "Welcome back"}</h1>
        <p className="text-sm text-muted-foreground">
          {isSignUp ? "Start planning a trip with your group." : "Sign in to see your trips."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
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
          {isSignUp ? <p className="text-xs text-muted-foreground">At least 8 characters.</p> : null}
        </div>
        <Button type="submit" className="h-9 w-full">
          {isSignUp ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New to Jatra? "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="font-medium text-primary hover:underline">
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>

      {!isSignUp ? (
        <div className="rounded-lg border bg-muted/50 p-3">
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
                className="rounded-md border bg-background px-2 py-1 text-xs hover:border-primary hover:text-primary"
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
