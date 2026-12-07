@AGENTS.md

# Jatra frontend — conventions

Group travel planner (university assignment). This folder is the **Next.js 16 App Router web app** only. All data, auth and business rules live in the **Express API in `../backend`** (separate repo and deployment). See `../backend/CLAUDE.md` for the API side and `PLAN.md` for scope, data model and business rules.

## Hard constraints
- Keep it simple: no Docker, microservices, queues, Redis, websockets or extra infrastructure.
- Every feature must work end to end (UI → API → DB). The web app never talks to the database.
- Commits: Conventional Commits (`feat(scope): …`, `fix:`, `docs:`, `chore:`, `refactor:`, `style:`). **Never** add a `Co-Authored-By` trailer or a "Generated with Claude Code" footer.
- Before using a Next.js API, read `node_modules/next/dist/docs/` (Next 16: `proxy.ts` instead of `middleware.ts`, `'use cache'` + `cacheTag`, async `params`/`cookies()`/`headers()`).

## Commands
```
npm run dev         # next dev on :3000 (needs the API running on API_URL, default :4000)
npm run build
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
```

## How the web app talks to the API
- `API_URL` (env) points at the Express API. `next.config.ts` rewrites `/api/:path*` → `${API_URL}/api/:path*`, so browser calls are same-origin and the API's httpOnly `jatra_token` cookie is first-party on this domain. Rewrites are evaluated at build time: set `API_URL` before `next build`.
- Server Components fetch with `serverApi<T>(path)` from `src/lib/server-api.ts`: forwards the token as `Authorization: Bearer`, maps 401 → `/auth/sign-out` (clears the cookie, then sign-in) and 404 → `notFound()`. `getMe()` (user + notification summary) is wrapped in React `cache()` so the layout and page share one call.
- Client Components mutate via `api()` from `src/lib/api.ts` (`fetch('/api/…')`, unwraps `{ data }`, throws `ApiError`), then `router.refresh()` and a `sonner` toast (`useAction` in `src/lib/use-action.ts`).
- Auth is JWT (issued by the API). `src/proxy.ts` only checks the cookie exists and isn't expired (`src/lib/token.ts`); the API verifies the signature and roles on every request.
- The fair-price index is cached here with `'use cache'` + `cacheTag("prices")` (`src/lib/price-index.ts`). The API calls `POST /api/revalidate` (this app's only route handler, matched before the rewrite) with `REVALIDATE_SECRET` after a new report.
- Response types the API returns live in `src/lib/view-types.ts` (keep in sync with `../backend/src/view-types.ts`). Pure helpers used for client-side previews (`src/lib/domain/`: equal split, quote verdict, majority) are copies of the API's tested domain functions; the API stays the source of truth.

## UI conventions
- Use shadcn/ui components from `src/components/ui` (generated; add with `npx shadcn@latest add <name>`, don't hand-edit). Feature components go in `src/components/<feature>/`.
- `cacheComponents` is on: anything reading cookies/headers or calling `serverApi` must sit inside `<Suspense>` with a skeleton fallback (and `await connection()`).
- Hide actions the user's role can't perform, but never rely on that for security; the API enforces it.
- Show money as `৳1,250` (`Intl.NumberFormat('en-BD')`).

## Design system
Follow DESIGN.md for all UI work on the landing page (`/`). Its dark-first look (gradients, glows) applies there only; the rules below stay in force for every app page.
- Landing tokens are fixed colours in `globals.css` (`night`, `night-raised`, `night-fg`, `night-muted`, `tea`, `marigold`, `paper`, `paper-fg`, `paper-muted`), never the shadcn tokens. The root element gets `landing dark` (so shadcn tokens and the 3D palette resolve to the dark theme inside it) plus `landingFonts` (`src/components/landing/fonts.ts`: Space Grotesk `font-landing-display`, Plus Jakarta Sans) and sits inside `<SmoothScroll>` (Lenis).
- Primitives in `src/components/landing/ui/`: `ButtonLink`, `GlassCard`, `GradientText`, `SectionHeading`, `GlowBlob`. Inside `cn()`, write custom font sizes as `text-[length:var(--text-hero)]` and put `leading-*` after them, or tailwind-merge drops one of them.

- Tokens live in `src/app/globals.css`. Warm paper neutrals; `primary`/`ink` = near-black for primary actions; `accent` = tea green for links, selection, progress and positive numbers; `warning` (marigold) only for "affected". No hue gradients, glows or coloured shadows.
- Type: Instrument Sans for UI (weights 400/500), `font-display` (Instrument Serif) only for page titles and hero headlines, Geist Mono for codes. Sentence case, no trailing periods on short labels.
- Signature: the dotted route line with stop dots (`RailDot`), used in the logo, itinerary rail and step lists, and in 3D on the landing page. Nowhere else.
- 3D: only on the landing page (`src/components/landing/`), never in the app pages. Both scenes are React Three Fiber, client-only via `next/dynamic`, colours from the CSS tokens (`palette.ts`), and animate through refs read in `useFrame` (no React state per tick).
  - Hero island (`hero-scene.tsx`): one-time intro, then idle loop (CNG, boat, rain) and pointer lean. `frameloop` is `"never"` while off screen; reduced motion renders it as a still. HTML labels are projected from the pins each frame.
  - "How re-planning works" (`route-story*.tsx`): GSAP ScrollTrigger (`useGSAP`) writes scroll progress to a ref, `frameloop="demand"`; reduced motion gets the static steps.
- Photos: `src/assets/photos` (Unsplash, credits in `CREDITS.md`), referenced through `src/lib/covers.ts`. Trip covers come from `coverFor(destination)`.
- Motion: one curve (`--ease-out-soft`). `animate-enter` (stagger with `--i`) for a view's main content, `reveal` for landing sections, React `<ViewTransition>` for route crossfades, the trip-cover morph (`TripCover`) and Suspense reveals (`skeleton-out` / `content-in`). Only transform and opacity animate; `prefers-reduced-motion` turns it all off.

## TypeScript & style
- `strict` on. No `any` (use `unknown` + Zod). No non-null `!` on external data.
- Named exports (except Next page/layout/route files). kebab-case filenames.
- Small functions, early returns, no comments that restate code. Comment only the non-obvious *why*.

## Deploy
- Vercel project `jatra`, region `sin1` (`vercel.json`), next to the API and the database (Singapore).
- Env: `API_URL` (the API's production URL), `REVALIDATE_SECRET` (same value as the API's).

## Secrets
- `.env` is git-ignored; `.env.example` lists the variables. Never print or commit secret values.
