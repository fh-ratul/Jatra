@AGENTS.md

# Jatra — conventions

Group travel planner (university assignment). One Next.js 16 App Router app: UI + REST API + Prisma/Postgres (Neon) + Better Auth. See `PLAN.md` for scope, data model, business rules, API table and phases.

## Hard constraints
- Keep it simple: no Docker, microservices, queues, Redis, websockets or extra infrastructure.
- Every feature must work end to end (DB → service → route → UI).
- Build one phase at a time (PLAN.md §7). After each phase: `npm run typecheck && npm run lint && npm test`, report the results, commit, then **stop for review**.
- Commits: Conventional Commits (`feat(scope): …`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `style:`). **Never** add a `Co-Authored-By` trailer or a "Generated with Claude Code" footer.
- Before using a Next.js API, read `node_modules/next/dist/docs/` (Next 16 differs from older versions: `proxy.ts` instead of `middleware.ts`, `'use cache'` + `cacheTag`, async `params`/`cookies()`/`headers()`).
- Follow Prisma 7 docs: `prisma-client` generator, output in `src/generated/prisma`, config in `prisma.config.ts`, `PrismaPg` adapter. Keep `prisma`/`@prisma/client` on 7.x (Better Auth peer range); don't take the 8.0 RC.

## Commands
```
npm run dev            # next dev
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm test               # vitest run (via scripts/vitest.mjs: fixes a Windows drive-letter-case bug)
npm run db:migrate     # prisma migrate dev
npm run db:seed        # prisma db seed
npm run db:reset       # drop + migrate + seed
```

## Layering (strict)
- `src/app/api/**/route.ts`: **thin**. Parse params/body with Zod, get the user (`requireUser`/`requireAdmin`), check access (`requireTripRole`), call **one** service function, return JSON. No Prisma calls and no business rules in handlers.
- `src/server/services/**`: business logic + Prisma. Uses transactions (`db.$transaction`) for multi-write operations. Throws `HttpError` for expected failures.
- `src/server/domain/**`: **pure** functions (no Prisma, no I/O, no `Date.now()` — pass `now` in). This is where algorithms live: settle-up, splits, disruption matching, free slot, voting threshold, percentiles. These are the unit-tested core.
- `src/server/validation/**`: Zod schemas, shared by routes and client forms (export inferred types).
- `src/server/db.ts`: the only place that constructs `PrismaClient` (global singleton in dev).
- `src/server/auth.ts`: Better Auth config. `src/lib/auth-client.ts`: browser client.
- `src/server/**` is server-only (`import "server-only"` in db/auth/services). Never import it from client components.

## API conventions
- Wrap every handler in `route(async (req, ctx) => …)` from `src/server/http.ts`. It maps `ZodError`→400, `HttpError`→its status, Prisma `P2025`→404, `P2002`→409, anything else→500 (logged, generic message).
- Response shape: success `{ data }`; error `{ error: { code, message, issues? } }`.
- Status codes: 401 not signed in · 403 signed in but insufficient role · 404 not found **or not a member of the trip** · 409 conflict · 410 expired/revoked invite · 429 rate limit.
- **Every** `/api/trips/[tripId]/**` handler calls `requireTripRole(user.id, tripId, minRole)` before anything else. Also verify that nested resources (item, expense, proposal, invite) belong to `tripId`.
- Route `params` are a Promise in Next 16: `const { tripId } = await ctx.params`.
- After writes that affect cached data, call `revalidateTag(tag, { expire: 0 })` (route handlers can't use `updateTag`).

## Data conventions
- Money: **integer BDT** (`Int`), never floats. Splits must sum exactly to the expense amount.
- Dates: trip/disruption dates are calendar dates (`@db.Date`). Item time is a `"HH:mm"` string. Item date = `trip.startDate + (day − 1)` days. Compare dates as `YYYY-MM-DD` strings or UTC midnight, never local time.
- Roles compare by rank: `VIEWER < EDITOR < OWNER`; use `hasMinRole()`, never string comparisons scattered around.
- IDs are strings (`cuid()`); Better Auth tables use its own string ids.
- Normalize free-text keys (locations, price items) with one shared `normalize()` (trim, lowercase, collapse whitespace).

## UI conventions
- Server Components fetch by calling services directly. Client Components mutate via `fetch('/api/…')` (helper in `src/lib/api.ts`), then `router.refresh()` and show a `sonner` toast.
- Use shadcn/ui components from `src/components/ui` (generated; add with `npx shadcn@latest add <name>`, don't hand-edit). Feature components go in `src/components/<feature>/`.
- `cacheComponents` is on: anything reading the session/cookies/headers must sit inside `<Suspense>` with a skeleton fallback.
- Hide actions the user's role can't perform, but never rely on that for security; the API enforces it.
- Show money as `৳1,250` (`Intl.NumberFormat('en-BD')`).

## Design system
- Tokens live in `src/app/globals.css`. Warm paper neutrals; `primary`/`ink` = near-black for primary actions; `accent` = tea green for links, selection, progress and positive numbers; `warning` (marigold) only for "affected". No hue gradients, glows or coloured shadows.
- Type: Instrument Sans for UI (weights 400/500), `font-display` (Instrument Serif) only for page titles and hero headlines, Geist Mono for codes. Sentence case, no trailing periods on short labels.
- Signature: the dotted route line with stop dots (`RailDot`), used in the logo, itinerary rail and step lists. Nowhere else.
- Photos: `src/assets/photos` (Unsplash, credits in `CREDITS.md`), referenced through `src/lib/covers.ts`. Trip covers come from `coverFor(destination)`.
- Motion: one curve (`--ease-out-soft`). `animate-enter` (stagger with `--i`) for a view's main content, `reveal` for landing sections, React `<ViewTransition>` for route crossfades, the trip-cover morph (`TripCover`) and Suspense reveals (`skeleton-out` / `content-in`). Only transform and opacity animate; `prefers-reduced-motion` turns it all off.

## TypeScript & style
- `strict` on. No `any` (use `unknown` + Zod). No non-null `!` on external data.
- Named exports (except Next page/layout/route files). kebab-case filenames.
- Small functions, early returns, no comments that restate code. Comment only the non-obvious *why*.

## Testing
- Vitest, colocated `*.test.ts` next to the code under `src/server/**`.
- Unit tests must not hit the database: test `domain/` functions directly; mock `@/server/db` with `vi.mock` for `requireTripRole`.
- Required suites: settle-up, requireTripRole, disruption matching, voting threshold (also splits, percentiles, free slot).

## Secrets
- `.env` is git-ignored; `.env.example` lists the variables (PLAN.md §2). Never print or commit secret values.
