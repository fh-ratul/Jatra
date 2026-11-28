import "server-only";
import type { NextRequest } from "next/server";
import { ZodError, type z } from "zod";
import { Prisma } from "@/generated/prisma/client";

/** An expected failure with an HTTP status, thrown by services and helpers. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what = "Not found") => new HttpError(404, "NOT_FOUND", what);
export const badRequest = (message: string) => new HttpError(400, "BAD_REQUEST", message);
export const conflict = (message: string) => new HttpError(409, "CONFLICT", message);
export const forbidden = (message = "You don't have access to do that") => new HttpError(403, "FORBIDDEN", message);

function errorResponse(status: number, code: string, message: string, issues?: unknown) {
  return Response.json({ error: { code, message, ...(issues ? { issues } : {}) } }, { status });
}

export function toErrorResponse(error: unknown): Response {
  if (error instanceof HttpError) return errorResponse(error.status, error.code, error.message);
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return errorResponse(400, "VALIDATION", first?.message ?? "Invalid input", error.issues);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") return errorResponse(404, "NOT_FOUND", "Not found");
    if (error.code === "P2002") return errorResponse(409, "CONFLICT", "That already exists");
  }
  console.error(error);
  return errorResponse(500, "INTERNAL", "Something went wrong");
}

/** Success body `{ data }`. */
export function ok(data: unknown, status = 200) {
  return Response.json({ data: data ?? null }, { status });
}

/**
 * Wraps a route handler: returns `{ data }` for plain values (or passes a Response through)
 * and maps thrown errors to JSON error responses with the right status.
 */
export function route<Ctx>(handler: (req: NextRequest, ctx: Ctx) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      const result = await handler(req, ctx);
      return result instanceof Response ? result : ok(result);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

/** Parse a JSON body with a Zod schema (400 on bad JSON or invalid input). */
export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badRequest("Request body must be JSON");
  }
  return schema.parse(body);
}

/** Parse URL search params with a Zod object schema. */
export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.infer<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}
