# Jatra · web

Group travel planner: plan a trip together, re-plan automatically when a disruption hits, vote on changes, split costs and check fair prices.

This repo is the **Next.js 16 web app**. The REST API (Express, Prisma, Postgres, JWT auth) is a separate project in `../backend`.

## Run locally

1. Start the API first (see `../backend/README.md`). It listens on `http://localhost:4000`.
2. Configure and start the web app:

```bash
cp .env.example .env    # API_URL and REVALIDATE_SECRET (same value as the API's)
npm install
npm run dev             # http://localhost:3000
```

Demo accounts (after seeding the API's database), password `Password123!`:
`admin@jatra.test` (admin), `rahim@jatra.test` (trip owner), `karim@jatra.test` (editor), `nadia@jatra.test` (viewer). Invite code `SYLHET26`.

## How it fits together

```
browser ──/api/* (rewrite, same origin)──▶ Express API ──▶ Postgres
   │                                          ▲
   └── pages (Server Components) ──serverApi──┘   API ──POST /api/revalidate──▶ web (cache tags)
```

- Auth: the API issues a JWT and sets it as an httpOnly cookie through the proxied response. `src/proxy.ts` redirects signed-out visitors; the API verifies the token on every call.
- Data: Server Components call the API with the user's token (`src/lib/server-api.ts`). Client components call `/api/*` and refresh.
- The fair-price index is cached with `'use cache'` + `cacheTag`, and refreshed when the API reports a new price.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` | Production build (set `API_URL` first; rewrites are resolved at build time) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

## Deploy (Vercel)

```bash
vercel env add API_URL production            # the API's production URL
vercel env add REVALIDATE_SECRET production  # same value as the API's
vercel deploy --prod
```

Functions run in `sin1` (Singapore), next to the API and the database.
