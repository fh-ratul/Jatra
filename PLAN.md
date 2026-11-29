# Jatra — Build Plan

> **Update (2026-11-29):** the app is now split in two: this Next.js web app (`frontend/`) and an Express REST API (`backend/`, separate repo and deployment) with **JWT auth instead of Better Auth**. The data model, business rules and API paths below still apply (served by Express under the same `/api/*` paths; auth endpoints are now `/api/auth/sign-up`, `/sign-in`, `/sign-out` and `/api/me`). See `../backend/README.md`.

Group travel planner. One Next.js app (UI + REST API), Prisma on hosted Neon Postgres, Better Auth.

## 1. Stack (installed versions)

| Concern | Choice | Version |
|---|---|---|
| Framework | Next.js App Router, React | 16.4.6 / 19.3 |
| Language | TypeScript, `strict: true` | 5.x |
| Styling / UI | Tailwind v4, shadcn/ui (base-nova preset), lucide icons, sonner toasts | 4.3 |
| ORM | Prisma ORM + `@prisma/adapter-pg` driver adapter | 7.10.1 (pinned: npm `latest` for the CLI is an 8.0 RC, and Better Auth supports Prisma ≤ 7) |
| DB | PostgreSQL on Neon | — |
| Auth | Better Auth, email + password, Prisma adapter, `nextCookies` plugin | 1.7.x |
| Validation | Zod | 4.x |
| Tests | Vitest (native `resolve.tsconfigPaths`) | 5.x |
| Scripts | `tsx` (seed), `dotenv` (prisma.config.ts) | — |

### Things that changed in current versions and shape the plan

- **Next 16 renamed `middleware.ts` → `proxy.ts`** (`middleware` is deprecated). Route protection will live in `src/proxy.ts`. It does a fast cookie check with Better Auth's `getSessionCookie` and redirects to `/sign-in`. The real checks (session, role, trip membership) still run in every route handler and page.
- **Cache tags in Next 16** are `'use cache'` + `cacheTag()`, which require `cacheComponents: true` in `next.config.ts`. Route handlers invalidate with `revalidateTag(tag, { expire: 0 })` (`updateTag` only works in Server Actions). Side effect: pages that read the session must wrap that part in `<Suspense>`. We'll follow that pattern everywhere.
- **Prisma 7**: the `prisma-client` generator with an explicit `output` (`src/generated/prisma`, git-ignored), the connection is configured in `prisma.config.ts` (not in `schema.prisma`), the runtime uses the `PrismaPg` adapter, and the seed command is configured in `prisma.config.ts`.
- `npm audit` flagged `effect` (a Prisma CLI dev dependency, ReDoS). Fixed with an npm `overrides` entry pinning `effect@^3.22.5`. Audit is clean.

## 2. Environment variables

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string, used by the app at runtime |
| `DIRECT_URL` | Neon **direct** (non-pooler) connection string, used by `prisma migrate`. Optional: falls back to `DATABASE_URL` |
| `BETTER_AUTH_SECRET` | 32+ random chars (`npx @better-auth/cli secret`) |
| `BETTER_AUTH_URL` | `http://localhost:3000` in dev |

`.env.example` is committed. `.env` is git-ignored.

## 3. Data model

The model follows your spec, with these **suggested changes** (marked ✱):

```
User            id, name, email, emailVerified, image, role(USER|ADMIN), timestamps
Session/Account/Verification   ✱ required by Better Auth (string ids)

Trip            id, name, destination, ✱startDate, ✱endDate, createdAt
TripMember      tripId, userId, role(OWNER|EDITOR|VIEWER), joinedAt      @@unique(tripId,userId)
Invite          id, tripId, code @unique, ✱role (granted on join), expiresAt, createdById, ✱revokedAt?

ItineraryItem   id, tripId, day(1-based), startTime "HH:mm", title, location,
                ✱position (order within a day), status(PLANNED|AFFECTED|CANCELLED), ✱notes?
Disruption      id, location, startDate, endDate, type(WEATHER|TRANSPORT|CLOSURE|STRIKE),
                severity ✱enum(LOW|MEDIUM|HIGH), note, ✱createdById, createdAt
ChangeProposal  id, tripId, itemId, ✱disruptionId?, reason, ✱fromDay, ✱fromTime,
                suggestedDay, suggestedTime, status(OPEN|APPLIED|REJECTED), ✱resolvedAt?, ✱resolvedById?
Vote            proposalId, userId, ✱value(APPROVE|REJECT)                @@unique(proposalId,userId)

Expense         id, tripId, paidById, amount Int (whole BDT), description, splitType(EQUAL|CUSTOM), ✱createdById, createdAt
ExpenseSplit    expenseId, userId, amount Int                             @@unique(expenseId,userId)
Settlement      id, tripId, fromUserId, toUserId, amount Int, ✱createdById, createdAt

PriceReport     id, category ✱enum(TRANSPORT|FOOD|LODGING|ACTIVITY|OTHER), itemName,
                ✱itemKey (normalized "itemname|location", indexed), location, amount Int, userId, createdAt
Notification    id, userId, type ✱enum(DISRUPTION|PROPOSAL|MEMBER|EXPENSE|SETTLEMENT), message, ✱link?, read, createdAt
```

Why the changes:
- **Trip.startDate/endDate**: an item stores only `day`, so matching it to a disruption's date range needs the trip's start date (`itemDate = startDate + (day − 1)`).
- **ItineraryItem.position**: needed for "reorder" (items with the same time, or manual ordering within a day).
- **Proposal.fromDay/fromTime + disruptionId**: shows "moved from → to" and links the proposal to its cause. It also prevents duplicate proposals for the same item and disruption.
- **Vote.value**: approve *and* reject, so a majority can also auto-reject.
- **PriceReport.itemKey**: grouping by normalized name and location ("CNG Sylhet to Jaflong" vs "cng sylhet to jaflong ").
- **Notification.link**: the bell can link to the trip or proposal.
- Cascading deletes: deleting a Trip cascades to members, invites, items, proposals, votes, expenses, splits and settlements.

## 4. Business rules (decisions — please confirm)

**Authorization** — `requireTripRole(userId, tripId, minRole)`, rank VIEWER(1) < EDITOR(2) < OWNER(3).
- Not signed in → **401**. Trip doesn't exist **or user is not a member → 404** (doesn't reveal that a private trip exists). Member with too low a role → **403**.
- The ADMIN role gets no automatic trip access. It only unlocks `/admin` and `POST /api/disruptions`.
- Exactly **one OWNER** per trip. Promoting someone to OWNER transfers ownership, and the old owner becomes EDITOR. The owner can't leave without transferring ownership first (or deletes the trip).

**Invites** — the owner creates a code (8 chars, no ambiguous letters) with a granted role (default EDITOR) and an expiry (default 7 days). The shareable link is `/join/<code>`. Joining with an expired or revoked code → 410. Joining when already a member → returns the trip (no-op).

**Disruption matching** (pure function, unit-tested)
- An item matches when `normalize(item.location)` *contains* `normalize(disruption.location)` (case/whitespace-insensitive; "Sylhet" matches "Jaflong, Sylhet"), **and** the item's computed date falls within `[startDate, endDate]` inclusive, **and** status ≠ CANCELLED.
- Only items in trips whose dates overlap the disruption are scanned.

**Next free slot** (pure function, unit-tested)
- Slots are hourly, 08:00–20:00, and an item occupies one slot.
- Search forward from the item's original day and time, inside the trip's days, skipping any day inside the disruption's range (for that location) and any slot already used by a non-cancelled item. The first free slot found is suggested.
- If no slot is free before the trip ends, the proposal is still created with `suggestedDay = null`, so the owner can only reject it or cancel the item.

**Auto re-plan flow** (one DB transaction per disruption): create the Disruption → find matches → mark items AFFECTED → create an OPEN ChangeProposal per item (skip if one is already open for that item) → notify every member of each affected trip.

**Voting** (pure threshold function, unit-tested)
- Only OWNER and EDITORs vote, one vote each, and a vote can be changed while the proposal is OPEN. VIEWERs see the tallies.
- `approvals > floor(eligible / 2)` → **APPLIED**: the item moves to the suggested day and time and goes back to PLANNED.
- `rejections > floor(eligible / 2)` → **REJECTED**: the item stays AFFECTED, and an editor can edit or cancel it manually.
- The OWNER can force-apply or force-reject at any time. Every resolution notifies all members.

**Expenses**
- Amounts are whole BDT (integers > 0).
- EQUAL split: `floor(amount / n)` each. The leftover taka go one each to the first members in a stable order (by userId), so the splits always add up to the amount exactly.
- CUSTOM split: the splits must add up to the amount exactly, and every participant must be a trip member (Zod + service check) → 400 otherwise.
- Balance per member = paid − owed + settlements sent − settlements received (positive = is owed money).
- **Settle up** (greedy, unit-tested): repeatedly match the largest debtor with the largest creditor and transfer `min(debt, credit)`. That gives at most n−1 transactions. Only suggestions are shown. "Mark as settled" records a `Settlement` and can be done by the payer, the payee, or the OWNER.

**Fair-price index**
- Stats per `itemKey`: count, median, p25, p75 (linear interpolation; at least 1 report to show stats, and the UI marks fewer than 3 as "low confidence").
- Check a quote: `amount > p75 × 1.2` → **overpriced**. Otherwise **fair**, or "not enough data" when there are no reports.
- Rate limit: 20 reports per user per **rolling 24 hours** → **429**.
- Caching: lookups are `'use cache'` functions tagged `prices` and `prices:<itemKey>`. `POST /api/prices` calls `revalidateTag` for both.

**Notifications** — rows written inside the same transaction as the event. The bell polls `GET /api/notifications?unread=1` (on mount, on focus, and every 30 s). No websockets.

## 5. Architecture & folder structure

```
prisma/
  schema.prisma
  migrations/
  seed.ts
prisma.config.ts
src/
  proxy.ts                       # cookie check → redirect to /sign-in (Next 16 "proxy", formerly middleware)
  app/
    page.tsx                     # landing
    (auth)/sign-in/page.tsx
    (auth)/sign-up/page.tsx
    (app)/layout.tsx             # signed-in shell: nav + notification bell
    (app)/dashboard/page.tsx     # my trips, create trip, join with code
    (app)/trips/[tripId]/page.tsx    # tabs: Itinerary | Proposals | Expenses | Members (?tab=)
    (app)/join/[code]/page.tsx
    (app)/prices/page.tsx
    (app)/notifications/page.tsx
    (app)/admin/disruptions/page.tsx # ADMIN only (checked server-side)
    api/**/route.ts              # thin REST handlers (table below)
  components/
    ui/                          # shadcn (generated, don't hand-edit)
    trips/ itinerary/ proposals/ expenses/ prices/ notifications/ layout/
  lib/
    auth-client.ts               # better-auth/react client
    api.ts                       # typed fetch helper for client components
    utils.ts                     # cn() etc.
  server/
    db.ts                        # PrismaClient singleton (PrismaPg adapter)
    auth.ts                      # betterAuth({ prismaAdapter, emailAndPassword, user.additionalFields.role })
    session.ts                   # requireUser(), requireAdmin()
    authz.ts                     # requireTripRole(), hasMinRole()
    http.ts                      # HttpError, route() wrapper → JSON + status mapping
    validation/*.ts              # Zod schemas per feature
    domain/*.ts                  # PURE logic, no Prisma: settle-up, splits, disruption-match,
                                 #   free-slot, voting, stats(percentiles), invite-code
    services/*.ts                # business logic + Prisma: trips, invites, members, itinerary,
                                 #   disruptions, proposals, expenses, prices, notifications
  generated/prisma/              # Prisma client output (git-ignored)
tests are colocated: src/server/**/X.test.ts
```

Data flow: **Server Components read through services directly. Client components mutate through the REST API** (`fetch` → `router.refresh()`). The REST API is the only write path.

## 6. API routes

All JSON. Success: `{ data }`. Error: `{ error: { code, message, issues? } }`. Status codes: 400 (Zod), 401, 403, 404, 409 (conflict), 410 (expired invite), 429 (rate limit).

| Method | Path | Access | Purpose |
|---|---|---|---|
| * | `/api/auth/[...all]` | public | Better Auth (sign-up/sign-in/sign-out/session) |
| GET | `/api/trips` | user | My trips (with my role) |
| POST | `/api/trips` | user | Create trip (creator = OWNER) |
| GET | `/api/trips/:tripId` | VIEWER | Trip detail |
| PATCH | `/api/trips/:tripId` | OWNER | Rename / change dates |
| DELETE | `/api/trips/:tripId` | OWNER | Delete trip |
| GET | `/api/trips/:tripId/members` | VIEWER | List members |
| PATCH | `/api/trips/:tripId/members/:userId` | OWNER | Change role (→ OWNER = transfer) |
| DELETE | `/api/trips/:tripId/members/:userId` | OWNER | Remove member |
| POST | `/api/trips/:tripId/leave` | VIEWER | Leave trip (non-owner) |
| GET | `/api/trips/:tripId/invites` | OWNER | List active invites |
| POST | `/api/trips/:tripId/invites` | OWNER | Create invite code |
| DELETE | `/api/trips/:tripId/invites/:inviteId` | OWNER | Revoke invite |
| POST | `/api/invites/join` | user | Join with `{ code }` |
| GET | `/api/trips/:tripId/items` | VIEWER | Itinerary grouped by day |
| POST | `/api/trips/:tripId/items` | EDITOR | Add item |
| PATCH | `/api/trips/:tripId/items/:itemId` | EDITOR | Edit item (incl. move day/time, cancel) |
| DELETE | `/api/trips/:tripId/items/:itemId` | EDITOR | Delete item |
| POST | `/api/trips/:tripId/items/reorder` | EDITOR | `{ day, itemIds[] }` → positions |
| GET | `/api/trips/:tripId/proposals` | VIEWER | Proposals + tallies + my vote |
| PUT | `/api/trips/:tripId/proposals/:proposalId/vote` | EDITOR | `{ value }` cast/change vote → may auto-resolve |
| POST | `/api/trips/:tripId/proposals/:proposalId/apply` | OWNER | Force-apply |
| POST | `/api/trips/:tripId/proposals/:proposalId/reject` | OWNER | Force-reject |
| GET | `/api/trips/:tripId/expenses` | VIEWER | Expenses with splits |
| POST | `/api/trips/:tripId/expenses` | EDITOR | Add expense (EQUAL/CUSTOM) |
| DELETE | `/api/trips/:tripId/expenses/:expenseId` | EDITOR | Delete expense |
| GET | `/api/trips/:tripId/balances` | VIEWER | Per-member balances + suggested transfers |
| GET | `/api/trips/:tripId/settlements` | VIEWER | Settlement history |
| POST | `/api/trips/:tripId/settlements` | VIEWER* | Mark payment settled (*payer, payee or OWNER) |
| GET | `/api/disruptions` | user | List disruptions |
| POST | `/api/disruptions` | ADMIN | Create + run auto re-plan; returns affected counts |
| GET | `/api/prices` | user | Search grouped stats `?q=&location=&category=` |
| POST | `/api/prices` | user | Report a price (20 / 24 h) |
| GET | `/api/prices/check` | user | `?itemName=&location=&amount=` → fair/overpriced verdict |
| GET | `/api/notifications` | user | List + `unreadCount` (`?unread=1`) |
| PATCH | `/api/notifications/:id` | user (own) | Mark read |
| POST | `/api/notifications/read-all` | user | Mark all read |

Every `/api/trips/:tripId/**` handler calls `requireTripRole` first.

## 7. Phases

Each phase ends with `npm run typecheck`, `npm run lint` and `npm test`, a results report, a conventional commit, and a **stop for your review**.

0. **Scaffold** *(done)*: Next app, all dependencies, shadcn components, PLAN.md, CLAUDE.md → `chore: scaffold next.js app` + `docs: add plan and conventions`
   - **Frontend built early** *(done)*: every page renders from `src/lib/sample-data.ts` (shapes in `src/lib/view-types.ts`). Forms and buttons call `previewSave()` instead of the API. In each phase below, swap that page's sample getter for its service and point the form at its route. Delete `sample-data.ts` and `preview.ts` when nothing imports them.
1. **Schema, migration, seed**: `schema.prisma`, `prisma.config.ts`, `src/server/db.ts`, first migration on Neon, seed with an admin, 3 users, 1 trip (members with all three roles), a 3-day itinerary, expenses and ~25 price reports → `feat(db): …`
2. **Auth + requireTripRole**: Better Auth config + route, sign-in/up pages, `proxy.ts`, `requireUser`/`requireAdmin`/`requireTripRole`, the `http.ts` wrapper, app shell → `feat(auth): …`
3. **Trips, invites, itinerary**: services + routes + dashboard + trip page (Itinerary & Members tabs) + join page → `feat(trips): …`
4. **Disruptions, proposals, voting**: pure matching/slot/voting functions, re-plan service, admin page, Proposals tab, notification writes → `feat(replan): …`
5. **Expenses + settle-up**: splits, balances, greedy settle-up, Expenses tab → `feat(expenses): …`
6. **Price index + notifications**: cached stats with tags, rate limit, quote check, prices page, bell + notifications page → `feat(prices): …`, `feat(notifications): …`
7. **Tests, README, polish**: complete the Vitest suites (settle-up, requireTripRole, disruption matching, voting threshold, plus splits/percentiles/free-slot), README (setup, env, API table, demo accounts, demo flow), empty/loading/error states, a final `next build` → `test: …`, `docs: …`, `style(ui): …`

Tests for pure functions are written in the phase that introduces them, and Phase 7 fills the gaps. Unit tests don't touch the DB: `requireTripRole` is tested with a mocked `@/server/db`.

## 8. Demo accounts (seed)

| Email | Password | Role |
|---|---|---|
| admin@jatra.test | `Password123!` | ADMIN |
| rahim@jatra.test | `Password123!` | trip OWNER |
| karim@jatra.test | `Password123!` | trip EDITOR |
| nadia@jatra.test | `Password123!` | trip VIEWER |

Demo trip: "Sylhet Getaway" (3 days, items in Sylhet and Jaflong). Demo flow: admin posts a WEATHER disruption for "Jaflong" on day 2 → items become AFFECTED → proposals appear → Rahim and Karim approve → the items move.

## 9. Out of scope

Email verification and password reset emails, OAuth, realtime push, file uploads, currency conversion, i18n, deployment config.
