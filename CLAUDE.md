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
Follow DESIGN.md for all UI work on the landing page (`/`): a light page (GSAP ScrollTrigger + Lenis) that opens with a 3D scroll story (`src/components/landing/story/`, three + React Three Fiber): a sticky stage with an illustrated 3D river country (built in a Web Worker, see DESIGN.md) above a text panel, 7 chapters, with product cards pinned in the scene. The scene's sky and light apply there only; the rules below stay in force for every app page and for the story's DOM (panel, rail, buttons).
- The landing uses the app's own light tokens (`background`, `foreground`, `muted-foreground`, `card`, `accent`, `success`, `warning`) and fonts (`font-display` for headlines, which has one weight: never add `font-semibold`/`bold` to it). `tea` and `marigold` in `globals.css` are soft fills only, never text. The root element gets `landing` and sits inside `<SmoothScroll>` (Lenis).
- Primitives in `src/components/landing/ui/`: `ButtonLink` (`primary` ink / `outline`), `Highlight` (the one italic tea word per headline), `SectionHeading`. Inside `cn()`, write custom font sizes as `text-[length:var(--text-hero)]` and put `leading-*` after them, or tailwind-merge drops one of them.
- Scroll story: one ScrollTrigger writes progress into a ref; the scene reads it in `useFrame` (never through React state), and only the chapter index goes through state. Copy and the in-scene cards live in `story` in `src/content/site.ts`. After changing the scene, re-capture the chapter posters in `src/assets/story/` (shown while loading and without WebGL) and the closing panel image `src/assets/landing/sunrise.jpg`. `react-hooks/immutability` is off for `story/scene/**` only, because R3F mutates three.js objects every frame.
- Other scroll motion: `useGSAP` with `gsap.matchMedia` branches (desktop, phone, reduced motion). Render the finished state in the DOM and animate from the "before" state, so reduced motion shows the outcome. In scrubbed timelines, add one `from()` tween per element instead of `stagger` (staggered `from()` only set the first element's start state).

- Tokens live in `src/app/globals.css`. Warm paper neutrals; `primary`/`ink` = near-black for primary actions; `accent` = tea green for links, selection, progress and positive numbers; `warning` (marigold) only for "affected". No hue gradients, glows or coloured shadows.
- Type: Instrument Sans for UI (weights 400/500), `font-display` (Instrument Serif) only for page titles and hero headlines, Geist Mono for codes. Sentence case, no trailing periods on short labels.
- Signature: the dotted route line with stop dots (`RailDot`), used in the logo, itinerary rail and step lists, and on the landing page's story rail and in-scene route. Nowhere else.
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
