# Landing page — the gallery film

The landing (`/`) is one continuous film you scroll through, built on uberdesigner's "Liberty" template and told
as a Jatra trip. A real three.js museum salon (red walls, gilded frames, a skylight, a parquet that mirrors the room)
has a photograph of Sylhet's tea gardens in the frame at the far end. Scrolling glides the camera down the room and
into the picture, which comes alive as a 24 fps film scrubbed by the scroll:

| Chapter | Film | Scenes (copy in `public/js/content3d.js`) |
| --- | --- | --- |
| I — The plan | tea gardens of Sreemangal → the Srimangal railway → the Jaintapur water lilies | "One plan, everyone on it" (shared itinerary) · "When the route changes" (re-planning) · "Then the group votes…" |
| II — The trip | Cox's Bazar → mist over Sajek → Sajek at sunset | "Cox's Bazar, on the Bay of Bengal." · "Split it in taka" · "Know the fair price first" |

The camera then pulls back out into the same salon at night (blue skylight, fireflies, Sajek now in the frame):
"Your next trip starts here.", then **Watch again** and **Start a trip** (`/sign-up`). Scrolling on brings the day
and the tea garden back, and the page wraps to the top unseen.

## How it is built

- `src/app/page.tsx` renders the static markup (ids and classes the engine looks up) and loads three stylesheets on
  this page only. `src/components/landing/engine-loader.tsx` adds `public/js/hero3d.js` once the markup has hydrated.
  React never re-renders that tree; the engine owns it from then on.
- The engine is plain ES modules in `public/js/`, kept as close to the template as possible:
  - `hero3d.js`: renderer, the painted end wall and frame, the lens, the glide, the dive, the film, the fireflies, the
    interface, sound and the preloader;
  - `hall.js`: the salon;
  - `content3d.js`: every text, and where it stands on the timeline (film seconds, `at('ch1', 4.3)`).
  - Jatra's edits to the template engine: the fireflies (the template's snow), the night glass, the preloader words ("Packing", "Boarding", "Arriving"), the console prefix, and Bangladesh's green
    and red on the rail's progress line.
- three.js r187 is vendored in `public/js/vendor/` (minified from the npm package, MIT licence alongside). It is not
  an npm dependency.
- `public/css/style.css` (desktop, 1440 grid sized by `--u`) and `hero3d-responsive.css` (phone 390, phone held
  sideways, tablet 768, screens over 1680) are the template's. `public/css/jatra.css` adds the scroll length, the
  no-WebGL note, the header links and the "Start a trip" button.
- Every link out of the landing is a plain `<a>`, so app pages load with a full page load, without the engine and
  its global styles.
- `public/` is not linted (`eslint.config.mjs`).

## Assets (`public/assets/`)

- From the template, byte for byte: fonts (Cormorant Unicase, Geist, both OFL), the room's materials
  (`hall/floor`, `marble`, `plaster`), the three ambient loops (`audio/`) and the cursor's cross.
- Made for Jatra from `src/assets/photos` (Unsplash, credits in `CREDITS.md` there) by
  `scripts/make-film.py`:
  - `film/ch1-*.bin` (frames 0–242) and `ch2-*.bin` (242–501), at 1080p (`-hd`) and 720p (`-720`, phones). Each file
    is a uint32 count, count + 1 uint32 byte offsets, then the WebP frames.
  - `hall/painting.webp` is exactly film frame 0, and `hall/painting-night.webp` exactly frame 501. Frames 0–36 must
    show exactly the part of the picture in the engine's `FILM_IN_PAINTING` table, because the engine lays them over the
    framed picture.
  - `hall/side-left.webp` and `side-right.webp` (side walls) and `paintings/` (card, rail, overlay).
- `og.jpg`, the share card: `paintings/sylhet.webp` with the opening title, set in the landing's fonts.
- If you change the film, keep the frame counts and the registration table. Re-time the texts in `content3d.js` to the
  new shots, and raise the `?v=` numbers in `page.tsx` and `engine-loader.tsx`.

## Checking it

- `/?q=0` fixes the best of the seven quality levels.
- `__hero3d.pose(7, 20)` holds the camera mid-glide, `__hero3d.pose(39.5, 20)` shows the night salon with the closing
  words, and `__hero3d.pose(null)` lets go. `__hero3d.shown` tells the part and the film frame on screen.
- At 390 × 844 (touch) the phone layout loads the `-720` films; at 768 × 1024 the tablet layout.
- Without WebGL 2 the page shows "This page needs WebGL 2."

## The rest of the app

The app pages keep their own design system: see "UI conventions" in `CLAUDE.md` and the tokens in
`src/app/globals.css`.
