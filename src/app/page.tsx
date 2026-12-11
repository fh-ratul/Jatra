/* eslint-disable @next/next/no-css-tags, @next/next/no-img-element -- the gallery engine owns this markup: its stylesheets load on this page only, and it swaps these images itself */
import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { EngineLoader } from "@/components/landing/engine-loader";

const description = "Plan group trips across Bangladesh together: one shared itinerary, re-planning when the route changes, costs split in taka and fair local prices.";

export const metadata: Metadata = {
  title: { absolute: "Jatra · plan group trips together" },
  description,
  openGraph: { type: "website", title: "Jatra · plan group trips together", description, images: "/assets/og.jpg" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0f0b08" };

const Sound = ({ overlay = false }: { overlay?: boolean }) => (
  <button className={overlay ? "sound sound--overlay caps" : "sound caps"} type="button" data-sound-toggle aria-pressed="true">
    <span className="sound__bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
    <span data-sound-label>Sound [on]</span>
  </button>
);

/*
 * The landing: a gallery film after uberdesigner's "Liberty". The page markup is static; public/js/hero3d.js (loaded
 * by EngineLoader) finds these elements by id and class, fills the scene texts in from public/js/content3d.js and
 * drives them. Links out are plain <a>, so the app's pages load without the engine and its styles.
 */
export default function LandingPage() {
  preload("/assets/fonts/cormorant-unicase-latin-400-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  preload("/assets/fonts/geist-latin-300-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <>
      {/* ?v= makes the browser drop its cached copy: raise the number whenever a file changes */}
      <link rel="stylesheet" href="/css/style.css?v=1" precedence="gallery" />
      <link rel="stylesheet" href="/css/hero3d-responsive.css?v=1" precedence="gallery" />
      <link rel="stylesheet" href="/css/jatra.css?v=1" precedence="gallery" />
      {/* Set before the first paint (the engine takes it off at Enter); the root layout's <body> ignores the mismatch */}
      <script dangerouslySetInnerHTML={{ __html: "document.body.classList.add('is-loading')" }} />

      {/* Preloader */}
      <div className="preloader" id="preloader" role="status" aria-live="polite">
        <p className="preloader__top caps">Sylhet · Cox’s Bazar · Sajek</p>
        <div className="preloader__frame" id="preFrame">
          <p className="preloader__title display">Jatra</p>
        </div>
        <div className="preloader__enter" id="preEnter" hidden>
          <button className="btn-frame display" id="enterBtn" type="button">Enter</button>
          <Sound />
        </div>
        <p className="preloader__count caps" id="preCount">000</p>
        <p className="preloader__status caps" id="preStatus">Packing</p>
        <p className="preloader__hint caps" id="preHint" hidden>Best on a large screen. Scroll slowly.</p>
      </div>

      {/* Fixed stage */}
      <main className="stage" id="stage">
        {/* The whole picture is one WebGL canvas: the room in 3D, then the film it flies into */}
        <canvas className="stage__canvas" id="gl" aria-hidden="true"></canvas>
        <div className="fade fade--top" aria-hidden="true"></div>
        <div className="fade fade--bottom" aria-hidden="true"></div>

        <header className="header">
          <nav className="header__about header__links caps" aria-label="Jatra">
            <a href="/sign-in">Sign in</a>
            <a href="/sign-up">Start a trip</a>
          </nav>
          <a className="header__logo display" href="#top" id="logo" aria-label="Jatra, back to start">Jatra</a>
          <Sound />
        </header>

        {/* Chapter card (top right) */}
        <button className="card" id="card" type="button" aria-label="View the chapter">
          <span className="card__img"><img id="cardImg" alt="" src="/assets/paintings/sylhet-thumb.webp" /></span>
          <span className="card__cap" id="cardCap">I/II, The plan · Sylhet</span>
        </button>

        {/* Scene texts are rendered here by js/hero3d.js from js/content3d.js */}
        <div className="titles" id="titles"></div>
        <div className="bodies" id="bodies"></div>
        <div className="centers" id="centers"></div>

        <button className="btn-frame btn-frame--center display" id="againBtn" type="button">Watch again</button>
        <a className="btn-frame btn-start display" id="startBtn" href="/sign-up">Start a trip</a>

        {/* Chapter rail (bottom left) */}
        <nav className="rail" id="rail" aria-label="Chapters">
          <button className="rail__item" type="button" data-chapter="0">
            <span className="rail__line"><i></i></span>
            <span className="rail__row">
              <img className="rail__thumb" alt="" src="/assets/paintings/sylhet-thumb.webp" />
              <span className="rail__view">Click to view</span>
              <span className="rail__text"><span className="rail__meta">I — The plan</span><span className="rail__name">Sylhet<br />Tea, rail and lilies</span></span>
            </span>
          </button>
          <button className="rail__item" type="button" data-chapter="1">
            <span className="rail__line"><i></i></span>
            <span className="rail__row">
              <img className="rail__thumb" alt="" src="/assets/paintings/sajek-thumb.webp" />
              <span className="rail__view">Click to view</span>
              <span className="rail__text"><span className="rail__meta">II — The trip</span><span className="rail__name">Cox’s Bazar<br />to Sajek</span></span>
            </span>
          </button>
        </nav>

        <p className="hint caps" id="hint">Scroll to<br /><span id="hintWord">step inside</span></p>
      </main>

      {/* The chapter's place, in an overlay */}
      <div className="overlay" id="overlay" role="dialog" aria-modal="true" aria-labelledby="ovTitle" hidden>
        <button className="overlay__close caps" type="button" id="ovClose">Close <span>(Esc)</span></button>
        <div className="overlay__left">
          <p className="overlay__year" id="ovYear"></p>
          <h2 className="overlay__title display" id="ovTitle"></h2>
          <p className="overlay__label" id="ovLabel"></p>
        </div>
        <figure className="overlay__figure"><img id="ovImg" alt="" /></figure>
        <div className="overlay__right" id="ovText"></div>
        <p className="overlay__note" id="ovNote">A still from the film. Photographs from Unsplash, by Riashat Rafat, ATM Arafath Ali, Md Rumon Munshi and others.</p>
        <Sound overlay />
      </div>

      {/* Cursor (shown for a mouse only). Over the picture in the room it turns into the museum's notice. */}
      <div className="cursor" id="cursor" aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none">
          <circle className="cursor__ring" cx="8" cy="8" r="7.75" stroke="#FBF3E4" strokeOpacity="0.25" strokeWidth="0.5" />
          <circle className="cursor__dot" cx="8" cy="8" r="2" fill="#FBF3E4" />
        </svg>
        <span className="cursor__touch"><img src="/assets/ui/cursor-cross.svg" width={8.70711} height={8.70711} alt="" /><span>Please do not touch!</span></span>
      </div>

      {/* Scroll length */}
      <div className="scroll" id="top" aria-hidden="true"></div>

      <div className="no-gl caps" id="noGl"><p>This page needs WebGL 2.<br />Open it in a current browser.</p></div>

      <EngineLoader />
    </>
  );
}
