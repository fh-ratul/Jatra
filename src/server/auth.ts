import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/server/db";

// On Vercel, accept the production alias and the per-deployment URL as same-site origins.
const vercelOrigins = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]
  .filter((host): host is string => Boolean(host))
  .map((host) => `https://${host}`);

export const auth = betterAuth({
  trustedOrigins: vercelOrigins,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      // Never settable from sign-up; admins are promoted in the database (see seed).
      role: { type: "string", required: false, defaultValue: "USER", input: false },
    },
  },
  // Lets server actions / route handlers set auth cookies through next/headers.
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
