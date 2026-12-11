# Rich Scroll-Animated Landing Page — Design & Build Guide

Use this file with Claude Code to build a premium, scroll-driven landing page (dark gradients, pinned sections, 3D card stacks, glowing UI, animated counters).

**Scope in this repo:** the landing page (`/`, `src/app/page.tsx`) only. App pages (`/trips`, `/prices`, sign-in…) keep the design system in `CLAUDE.md`.

**How to use it**
1. Copy this file into your project root as `DESIGN.md`.
2. Fill in the **Project brief** below.
3. Add one line to `CLAUDE.md`: `Follow DESIGN.md for all UI work.`
4. Build section by section using the prompts in **Part 6**.

---

## Part 1 — Project brief

```
Brand name:        Jatra
What it is:        A group trip planner for friends travelling across Bangladesh: one shared
                   itinerary, votes, costs split in taka, and re-planning when rain or a hartal
                   hits the route.
Audience:          Groups of friends and students planning weekend trips (Sylhet, Sajek,
                   Cox's Bazar). They arrive from a shared invite link or a friend's
                   recommendation and want to know if it is worth moving the plan out of the chat.
Main goal (CTA):   Start a trip (secondary: Join with a code)
Tone:              Warm, confident, local. Plain words, no hype.
Theme:             Light (changed from the guide's dark-first default): the app's own warm
                   paper, ink and fonts (Instrument Serif headlines, Instrument Sans text).
                   The opening is a 3D scroll story (see "The scroll story" below); the
                   sections after it stay light DOM with scroll animation.
Primary color:     #2f6b4f  deep tea (the app's accent); soft #7fb89a for fills only
Accent color:      #f0c873  marigold (the app's "affected" colour)
Sections wanted:   Scroll story (7 chapters, replaces the hero, card stack, Introducing,
                   re-planning story, features and journey), places index (replaces the
                   marquee), FAQ, a closing panel on the world at sunrise, footer
Real content:      Real feature rules (majority vote, fewest payments, 20 price reports a
                   day) and real places after the story. The story's trip and its prices are
                   illustrative. No invented testimonials or usage stats.
```

### The scroll story (`src/components/landing/story/`)

The page opens with one tall section (7 chapters × 120svh) holding a `sticky top-0 h-svh` stage: an
illustrated 3D river country on top (72% desktop, 58% phone) and a text panel below. It is not a
real place: a storybook valley with a river, a hill railway on a viaduct, a ghat, a temple town
with a bazaar and a floating market. Scrolling never moves the stage; it drives a 0..1 progress
that flies the camera along a spline and picks the chapter in the panel. Three days of a friends'
trip: sunrise on the river → the hill railway → rain at the ghat → the temple town → tea at the
bazaar → the floating market → golden hour, heading home.

- **Timeline** (`timeline.ts`): each chapter holds still for its first 30% of scroll, then travels
  with smoothstep to the next. The panel text switches halfway through travel. `#chapter-n`
  anchors sit at each hold, for the rail, nav and footer links.
- **World** (`scene/world/`): plain three.js, no drei. `layout.ts` holds every placement (river
  and creek paths, hills, town, viaduct, camera path, key light, shadow frames, the 7 moods);
  `nature.ts`, `architecture.ts` and `vehicles.ts` make pieces from primitives painted with vertex
  colours (`geometry.ts`); `populate.ts` places them. `build.ts` merges everything into 100-unit
  tiles per material (solid, leaf, glow), floating boats into two meshes that bob in the vertex
  shader, and builds the terrain grid and water ribbons.
- **Worker** (`scene/world.worker.ts`, `use-world.ts`): the whole build runs in a Web Worker and
  comes back as transferable typed arrays (`world/arrays.ts`), so the main thread only wraps
  buffers. Without workers it falls back to a dynamic import on the main thread. Shaders compile
  through `compileAsync` before the first frame (`Precompile` in `valley-canvas.tsx`).
- **Painted look**: Lambert materials, a fixed key light with soft PCF shadows (the shadow map is
  re-rendered only while the camera travels, framed per chapter), shader-painted paddy plots and
  tea rows on the ground, water with shallows, foam and drifting streaks, a sky shader with sun
  rays, sprite clouds, rain and birds.
- **Product cards** (`scene/cards.tsx`): real DOM cards (trip, itinerary, re-plan, vote, settle-up,
  fair price) pinned to 3D anchors and faded in while their chapter holds. On desktop they stay
  below the navbar and left of the rail; on phones they dock top left. Copy is `story.scene` in
  `src/content/site.ts`.
- **Clock and moods** (`scene/clock.tsx`): one `StoryClock` in context, advanced in `useFrame`
  (priority -2, camera -1, cards 0; never a positive priority, which takes over rendering). Sky,
  fog, light, water, rain and dusk windows blend between the moods. R3F mutates three.js objects
  every frame, so `react-hooks/immutability` is off for `scene/**` only.
- **Quality** (`scene/quality.tsx`): measures frame time and steps the device pixel ratio
  (0.85–1.75 desktop, 0.75–1.5 phone, capped by the screen). Budget: about 170–220k triangles and
  35–50 draw calls per close shot on desktop (300k and 90 in the wide finale), half that on phones.
- **Loading and fallbacks**: the canvas is `next/dynamic` with `ssr: false`, mounted after
  `document.fonts.ready`, paused off screen and faded in over a poster of chapter 1. Without
  WebGL, each chapter shows its own poster (`src/assets/story/chapter-n.jpg`); an error boundary
  keeps the poster if the scene fails. Re-capture the posters (and `src/assets/landing/sunrise.jpg`,
  the closing panel) whenever the scene changes, with the cards and overlays hidden.
- **Phones** (`< 768px`): fewer trees and boats, coarser ground, no antialias, smaller shadow
  map. The lens widens for tall frames (`fovFor` in `camera-rig.tsx`).
- **Reduced motion**: the camera jumps to each chapter's framing instead of flying; headlines and
  details switch without sliding.
- **Accessibility**: the canvas and the cards are `aria-hidden`; everything they show is also in
  the panel copy. One `h1` (chapter 1), `h2` for the rest, a polite live region announces the
  chapter, inactive details are `inert`. Tab order: nav → chapter CTA → progress dots.
- **UI colour rules still hold** in the DOM (panel, rail, cards, buttons): app tokens, no glows
  or hue gradients. The scene has its own sky and light per chapter, in the same warm palette.

### After the story

- **Places** (`sections/destinations.tsx`): a numbered index of five real places. On wide screens
  one sticky photo crossfades to the row nearest the middle of the screen (or under the pointer);
  on phones every row has its own photo.
- **FAQ**: numbered accordion, heading sticky on wide screens.
- **Closing panel** (`sections/final-cta.tsx`): the river at sunrise, full bleed, with a paper
  panel in the story's language; on phones the image sits above the panel.

---

## Part 2 — Tech stack

| Purpose | Tool |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS |
| Scroll animation, pinning, scrub | GSAP + ScrollTrigger (`@gsap/react` → `useGSAP`) |
| Smooth scroll | Lenis |
| Simple enter animations | Framer Motion (optional) |
| 3D scroll story | three + React Three Fiber (no drei) |
| Icons | lucide-react |
| Fonts | `next/font` — a display font + a clean sans |

```bash
npx create-next-app@latest my-site --ts --tailwind --app --eslint
cd my-site
npm i gsap @gsap/react lenis lucide-react
# optional
npm i framer-motion @react-three/fiber @react-three/drei three
```

### Smooth scroll provider (required — keeps Lenis and ScrollTrigger in sync)

```tsx
// components/SmoothScroll.tsx
'use client'
import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.1 })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis.destroy() }
  }, [])
  return <>{children}</>
}
```

Wrap `{children}` in `app/layout.tsx` with `<SmoothScroll>`. (Here: wrap the landing page only, not the app.)

---

## Part 3 — Design system

### Colors (dark-first, light sections for contrast)

```css
/* landing tokens, scoped to the landing page */
:root {
  --bg:          #12110f;  /* warm near-black */
  --bg-elevated: #1c1a17;
  --surface:     rgba(255,255,255,0.04);
  --border:      rgba(255,255,255,0.08);
  --text:        #f3eee4;
  --text-muted:  #a8a091;
  --primary:     #7fb89a;  /* tea green */
  --accent:      #f0c873;  /* marigold */
  --highlight:   #f0c873;  /* for one emphasized word per headline */
  --light-bg:    #f7f4ee;  /* the app's paper, for alternating light sections */
}
```

Rules:
- Base is dark. Use 1–2 **light sections** mid-page (stats, timeline) to reset the eye.
- Gradients go **primary → accent**. Use them on buttons, one headline word, glows, borders — not on everything.
- One **highlight color** word per big headline max.

### Typography

- **Display font** (headings): Clash Display, Satoshi, Cabinet Grotesk, or Space Grotesk.
- **Body font**: Plus Jakarta Sans, Inter, or Manrope.
- Scale: hero `clamp(2.5rem, 5vw, 4.75rem)`, section titles `clamp(2rem, 4vw, 3.5rem)`, body `1rem–1.125rem`.
- Headings: tight tracking (`tracking-tight`), line-height `1.05`.
- Small eyebrow labels above titles: uppercase, wide letter-spacing (`tracking-[0.3em]`), `text-xs`, muted.

### Spacing & layout

- Max content width `1200px`, side padding `px-6 md:px-10`.
- Section vertical padding `py-24 md:py-32`.
- Rounded corners: cards `rounded-2xl`, big panels `rounded-[2rem]`, buttons `rounded-full`.

### Signature visual effects

| Effect | How |
|---|---|
| Glow blobs | Absolutely positioned divs, `bg-[var(--primary)] blur-[120px] opacity-30 rounded-full`, behind content |
| Glass cards | `bg-white/5 backdrop-blur-xl border border-white/10` |
| Gradient border | Wrapper with gradient background + `p-[1px]`, inner card with solid bg |
| Gradient text | `bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent` |
| Grid/dot background | CSS `background-image` radial-gradient dots at low opacity, masked with a radial fade |
| Noise texture | Tiny SVG noise overlay at `opacity-[0.03]` for a premium feel |
| Glow button | Gradient bg + `shadow-[0_0_40px_-5px_var(--accent)]`, slight scale on hover |

---

## Part 4 — Section patterns catalog

Pick 6–9 of these. Each has a layout and an animation recipe.

### 1. Hero — dark glow
- Centered headline (one word gradient or highlight), short subtitle, glowing CTA button, sticky glass navbar.
- **Animation:** headline words stagger up from `y: 40, opacity: 0` on load; glow blobs drift slowly (CSS keyframes).

### 2. Pinned 3D card stack ("problems" / "features")
- Section pins for ~300vh of scroll. 4–6 cards stacked in the center with slight 3D rotation; a huge headline scrolls horizontally behind them.
- **Animation:** GSAP timeline with `scrollTrigger: { pin: true, scrub: 1, end: '+=300%' }`. Each card animates `rotateY`, `x`, `opacity` in sequence. Headline animates `xPercent: -50`.

```tsx
useGSAP(() => {
  const cards = gsap.utils.toArray<HTMLElement>('.stack-card')
  const tl = gsap.timeline({
    scrollTrigger: { trigger: ref.current, pin: true, scrub: 1, end: `+=${cards.length * 100}%` },
  })
  tl.to('.marquee-title', { xPercent: -60, ease: 'none' }, 0)
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return
    tl.to(card, { rotateY: -25, x: -120, opacity: 0, scale: 0.9, ease: 'power2.inOut' }, i)
  })
}, { scope: ref })
```
Parent needs `style={{ perspective: 1200 }}`; cards absolutely stacked with descending `z-index`.

### 3. Big statement + centerpiece
- Two short lines in opposite corners ("The world is changing." / "Are you?") with a large logo/shape in the middle.
- **Animation:** pinned; centerpiece scales from 0.6 → 1 and rotates; text lines slide in from opposite sides.

### 4. Numbered feature scroller
- Left: big number (01–06) + title + description. Right: visual card that swaps. Vertical progress bar on the side.
- **Animation:** pinned; each scroll step crossfades to next item; progress bar `scaleY` scrubs 0 → 1; number rolls like an odometer.

### 5. Full-bleed "Introducing" reveal
- Wide gradient panel (purple → orange), spaced uppercase "INTRODUCING", then product name in large display type.
- **Animation:** panel `clip-path` expands from a small rounded rect to full screen on scroll; letters fade in with stagger.

### 6. Path / roadmap split
- "Foundation" block, then a split into two tracks (cards with lists), connected by animated lines.
- **Animation:** SVG connector lines draw with `strokeDashoffset` on scroll; track cards fade up in stagger.

### 7. Stats with counters
- 3–4 big numbers with labels; light or dark section.
- **Animation:** count up when entering view.

```tsx
useGSAP(() => {
  gsap.utils.toArray<HTMLElement>('.counter').forEach((el) => {
    const end = Number(el.dataset.value)
    const obj = { v: 0 }
    gsap.to(obj, {
      v: end, duration: 2, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => (el.textContent = Math.round(obj.v).toLocaleString()),
    })
  })
}, { scope: ref })
```

### 8. Process cards grid (glowing)
- 2×3 grid of glass cards with gradient borders, number + title + one line.
- **Animation:** stagger fade-up; on hover, border glow intensifies and a radial spotlight follows the cursor (CSS variable `--x/--y` set on mousemove).

### 9. Journey timeline (light section)
- Horizontal track with 4–5 circular icon steps and labels; a badge/callout above.
- **Animation:** track line fills left → right on scroll (`scaleX` scrub); each step lights up when the fill reaches it.

### 10. Venn / concept diagram
- 2–3 overlapping translucent circles with labels, result in the middle.
- **Animation:** circles slide in from edges and overlap; center label pops in last.

### 11. Infinite logo / skills marquee
- Two rows scrolling opposite directions, edges faded with a mask.
- **Animation:** pure CSS keyframes `translateX(-50%)` on a duplicated list; pause on hover.

### 12. Testimonials, FAQ, final CTA, footer
- Testimonials: horizontal draggable cards or marquee.
- FAQ: accordion with smooth height animation.
- Final CTA: big gradient panel, one line, one button.
- Footer: dark, multi-column, large faded brand wordmark at the bottom.

---

## Part 5 — Rules Claude Code must follow

**Structure**
- One component per section in `components/sections/`. Shared UI in `components/ui/` (Button, GlassCard, GradientText, SectionHeading).
  (Here: `src/components/landing/sections/` and `src/components/landing/ui/`, because `src/components/ui/` holds the generated shadcn components.)
- All copy lives in `content/site.ts` — no hardcoded text inside components. (Here: `src/content/site.ts`.)
- Every animated component is `'use client'` and uses `useGSAP` with a `scope` ref (auto cleanup).

**Animation**
- Animate only `transform` and `opacity` (and `clip-path` sparingly). Never animate `width`, `height`, `top`, `left`.
- Use `scrub: 1` for scroll-linked motion, `ease: 'none'` for horizontal marquees, `power2/power3` elsewhere.
- Max 3 pinned sections per page — more feels tiring. (Here: only the scroll story pins.)
- Call `ScrollTrigger.refresh()` after fonts/images load if layout shifts.
- Respect `prefers-reduced-motion`: disable pinning/scrub, show static layouts.

**Responsive**
- Design desktop and mobile separately for pinned sections. On `< 768px`, replace pinning with simple stacked cards + fade-in (`gsap.matchMedia()`).
- Keep 3D light on mobile: the scroll story runs on phones in its low setting (see "The scroll story").

**Performance**
- Use `next/image` for all images, `next/font` for fonts.
- Lazy-load below-the-fold 3D with `dynamic(() => import(...), { ssr: false })`.
- Target Lighthouse: Performance ≥ 85, Accessibility ≥ 95.

**Accessibility**
- Real `<h1>`–`<h3>` hierarchy, one `<h1>`.
- Text contrast ≥ 4.5:1 (check muted text on dark bg).
- All buttons/links keyboard-focusable with visible focus ring.
- Decorative elements `aria-hidden="true"`.

**Originality**
- Use these as *patterns*. Do not copy any specific site's text, logo, illustrations, or exact layout.

---

## Part 6 — Build prompts (run in order)

**Prompt 1 — Plan**
```
Read DESIGN.md. Using the Project brief, propose a section list (6–9 sections from Part 4),
the content for each, and which animation recipe each uses. Show the folder structure.
Don't write code yet.
```

**Prompt 2 — Foundation**
```
Set up the design system from Part 3: CSS variables, fonts with next/font, Tailwind config,
SmoothScroll provider, and UI primitives (Button, GlassCard, GradientText, SectionHeading,
GlowBlob). Make a /playground page showing all primitives.
```

**Prompt 3 — Navbar + Hero**
```
Build the sticky glass navbar and the Hero (pattern 1) with load animations. Desktop and mobile.
```

**Prompt 4+ — One section per prompt**
```
Build section [N] using pattern [X] from DESIGN.md. Content is in content/site.ts.
Add the mobile fallback and reduced-motion fallback. Don't touch other sections.
```

**Prompt — Polish**
```
Review the whole page against Part 5. Fix: animation jank, layout shift, contrast issues,
missing focus states, mobile layout. Run a production build and report Lighthouse-relevant problems.
```

**Feedback phrases that work well**
- "Cards rotate too fast — stretch the pin to 400%."
- "Add more breathing room between sections."
- "The glow is too strong — reduce opacity to 20%."
- "On mobile this section feels cramped — stack vertically and drop the pin."

---

## Part 7 — Final checklist

- [ ] No lorem ipsum; all copy from `content/site.ts`
- [ ] Smooth scroll works and pinned sections don't jump
- [ ] Every pinned section has a mobile fallback
- [ ] Reduced-motion mode shows a clean static page
- [ ] One `<h1>`, logical heading order, alt text on images
- [ ] CTA buttons visible above the fold and at the end
- [ ] `npm run build` passes with no errors
- [ ] Tested on a real phone
- [ ] Deployed (Vercel) and checked on the live URL
