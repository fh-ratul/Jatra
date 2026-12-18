# Landing page — The Route

The landing (`/`) tells Jatra as one example trip across Bangladesh: six friends, five stops (Dhaka → Jaintapur →
Srimangal → Sajek → Cox's Bazar), one route. Each product feature is a stop on that route.

| Section | What it shows |
| --- | --- |
| Hero | "Six friends. One route." beside a map of Bangladesh. A marker travels the route on a 10 s loop; the orange line fills behind it, each pin lights up as it arrives, the stop list under the headline and a card ("Train cancelled · 4 of 6 agreed", "Settled in 3 payments") change in step. |
| Statement | The group-chat problem in one paragraph that inks in as it scrolls. |
| The route | Four stop cards (shared itinerary, re-planning and the vote, fair prices, splitting in taka) beside a pinned map whose legs draw in as each card arrives. Each card's photo flips to show notes. |
| The rules | The real rules: more than half moves a stop, new times between 08:00 and 20:00, whole taka, capped price reports. |
| Places | Five destination panels; the one under the pointer opens wide with a line about it. Stacked and open on touch screens. |
| Arrive together | The Sajek sunset with the invite-code form (goes to `/join/<code>`). |

Names, times and amounts on the page are an example trip and say so ("Example trip" in the hero). Invite codes in
examples use the real 8-character format (`SYLHET26`).

## How it is built

- `src/app/page.tsx`: a static Server Component (prerendered). Fonts are Schibsted Grotesk and JetBrains Mono, loaded
  once in the root layout and mapped to `--rl-sans` / `--rl-mono`. Photos come from `src/lib/covers.ts`.
- `src/components/landing/route-landing.css`: every style, scoped under `.rl` so nothing reaches the app pages.
  Palette: sage paper `#eef0e8`, forest ink `#0f2621`, one route orange `#ff8a1f`.
- `src/components/landing/bangladesh-map.tsx`: the map. The outline is Natural Earth's 1:110m polygon (public domain)
  smoothed with Catmull-Rom curves; the rivers (Padma, Jamuna, Meghna, Old Brahmaputra) and the route are
  hand-placed by longitude and latitude. All paths are computed at build time. The route passes unnamed waypoints so it
  stays on land (round Tripura, not through it). It also exports the keyframes for the progress line, built from where
  each stop sits along the route, so the line and the SMIL `<animateMotion>` marker stay in step.
- Two small Client Components: `flip-card.tsx` (turns on hover with a mouse, on tap or Enter everywhere, since iOS
  never focuses a button on tap) and `join-code-form.tsx`.

## Motion

- One 10 s loop drives the hero: the marker reaches stop *i* at 20% × *i*, waits 12%, then travels on. The pins, the
  stop list and the cards use the same cycle, offset 2 s per stop.
- Scroll-driven, where supported (`animation-timeline: view()`): stop cards tip up and wipe open, the statement inks
  in, and with `timeline-scope` each leg of the pinned map draws while its card scrolls in. Without support everything
  simply shows in its final state.
- `prefers-reduced-motion` stops all of it, hides the marker and shows only the first hero card.

## Checking it

- Desktop at 1440 wide: the map pins beside the stop cards and fills leg by leg.
- Phone at 375 wide: no sideways scroll, the map sits under the hero text with the card below it, cards flip on tap,
  places are stacked.

## The rest of the app

The app pages carry the same identity: sage paper, forest ink, the route orange for "you are here", and Schibsted
Grotesk with heavy display titles and mono eyebrows. The tokens are in `src/app/globals.css` (they match the `--rl-*`
values here); the rules are under "Design system" in `CLAUDE.md`.
