import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { BangladeshMap, routeProgressKeyframes } from "@/components/landing/bangladesh-map";
import { FlipCard } from "@/components/landing/flip-card";
import { JoinCodeForm } from "@/components/landing/join-code-form";
import { photos, type Cover } from "@/lib/covers";
import "@/components/landing/route-landing.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], weight: ["500", "700", "800"], style: ["normal", "italic"], variable: "--rl-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--rl-mono" });

const description =
  "Plan group trips across Bangladesh together: one shared itinerary, re-planned when the road changes, decided by vote, split fairly in taka.";

export const metadata: Metadata = {
  title: { absolute: "Jatra · plan group trips together" },
  description,
  openGraph: { type: "website", title: "Jatra · plan group trips together", description, images: photos.sajekSunset.src.src },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#eef0e8" };

/* The hero's example trip. Each card shows while the marker sits at (and leaves) its stop: 2 s apart on a 10 s loop. */
const deck = [
  { tone: "ink", label: "Day 1 · 06:00 · Start", title: "Six people, one plan", foot: "Invite code SYLHET26" },
  { tone: "card", label: "Day 1 · 15:00 · Jaintapur", title: "Lily-lake boat", foot: "Added by Nusrat, seen by everyone" },
  { tone: "card", label: "Day 2 · Train cancelled", title: "Upaban: 06:40 → 08:00", foot: "4 of 6 agreed · moved", bar: true },
  { tone: "card", label: "Day 3 · 17:30 · Sajek", title: "Helipad at sunset", foot: "Jeep fare checked: fair ৳9,500" },
  { tone: "route", label: "Day 4 · Cox’s Bazar", title: "Settled in 3 payments", foot: "Rafi → Nusrat ৳1,250" },
] as const;

const timeline = ["Dhaka", "Jaintapur", "Srimangal", "Sajek", "Cox’s Bazar"];

const rules = [
  { value: "> ½", name: "Majority moves a stop", text: "More than half of the owner and editors must agree." },
  { value: "08–20", name: "Sensible new times", text: "Suggestions land on the next free hour of the day." },
  { value: "৳", name: "Whole taka", text: "Equal or custom splits, never fractions of a taka." },
  { value: "Daily", name: "Capped price reports", text: "A daily limit keeps the fair-price index honest." },
];

const places: { photo: Cover; name: string; text: string }[] = [
  { photo: photos.sajekSunset, name: "Sajek", text: "Clouds below the helipad. Plan the jeep and the cottage with the group." },
  { photo: photos.jaintapur, name: "Jaintapur", text: "Lily lakes and the green water of Lalakhal." },
  { photo: photos.srimangal, name: "Srimangal", text: "Tea estates, Lawachara forest and the rail line through it." },
  { photo: photos.coxsBoat, name: "Cox’s Bazar", text: "The long beach, and a group dinner that’s easy to split." },
  { photo: photos.sylhetTea, name: "Sylhet", text: "Rolling tea gardens, an easy first group trip." },
];

function Logo() {
  return (
    <svg width="34" height="16" viewBox="0 0 34 16" aria-hidden="true">
      <path d="M3 13 C 12 13, 14 3, 31 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2 3.5" />
      <circle cx="3" cy="13" r="3" fill="currentColor" />
      <circle cx="31" cy="3" r="3.2" fill="#ff8a1f" />
    </svg>
  );
}

function Polaroid({ photo, place }: { photo: Cover; place: string }) {
  return (
    <span className="rl-photo" style={{ position: "absolute", inset: 0 }}>
      <span className="rl-photo-img">
        <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 960px) 90vw, 250px" placeholder="blur" />
      </span>
      <span className="rl-photo-cap rl-mono">
        <span>{place}</span>
        <span>Flip for notes</span>
      </span>
    </span>
  );
}

function Notes({ title, lines, tone }: { title: string; lines: string[]; tone?: "route" }) {
  return (
    <span className="rl-notes rl-mono" data-tone={tone} style={{ position: "absolute", inset: 0 }}>
      <b>{title}</b>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </span>
  );
}

function Stop({
  label, title, tone, photo, place, notes, children,
}: {
  label: string; title: string; tone?: "ink" | "route"; photo: Cover; place: string;
  notes: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <article className="rl-stop" data-tone={tone}>
      <p className="rl-stop-label rl-mono">{label}</p>
      <h2 className="rl-h2">{title}</h2>
      <div className="rl-stop-body">
        <FlipCard label={`${place}: flip the photo for notes`} front={<Polaroid photo={photo} place={place} />} back={notes} />
        <div>{children}</div>
      </div>
    </article>
  );
}

export default function LandingPage() {
  return (
    <div className={`rl ${sans.variable} ${mono.variable}`} id="top">
      <style>{routeProgressKeyframes}</style>

      <header className="rl-wrap rl-header">
        <Link href="/" className="rl-logo" aria-label="Jatra, home">
          <Logo />
          jatra
        </Link>
        <nav className="rl-nav rl-mono" aria-label="On this page">
          <a href="#route">The route</a>
          <a href="#rules">The rules</a>
          <a href="#places">Places</a>
          <Link href="/prices">Fair prices</Link>
        </nav>
        <div className="rl-header-actions">
          <Link href="/sign-in">Sign in</Link>
          <Link href="/sign-up" className="rl-pill">Start a trip</Link>
        </div>
      </header>

      <main>
        <section className="rl-wrap rl-hero" aria-labelledby="rl-title">
          <div className="rl-rise">
            <p className="rl-eyebrow rl-mono">Example trip · 6 friends · 5 stops</p>
            <h1 id="rl-title" className="rl-h1">
              Six friends.
              <br />
              One route.
            </h1>
            <p className="rl-lede">
              Jatra turns a group chat into a trip across Bangladesh: one shared plan, re-planned when the road changes, decided together, split fairly in taka.
            </p>
            <div className="rl-cta">
              <Link href="/sign-up" className="rl-btn rl-btn-route">Plan your route</Link>
              <a href="#join" className="rl-btn rl-btn-line">Join with a code</a>
            </div>
            <ol className="rl-timeline rl-mono" aria-hidden="true">
              {timeline.map((stop, i) => (
                <li key={stop} style={{ animationDelay: `${i * 2}s` }}>{stop}</li>
              ))}
            </ol>
          </div>

          <div className="rl-hero-map">
            <BangladeshMap mode="live" id="rl-hero" />
            <div className="rl-deck" aria-hidden="true">
              {deck.map((card, i) => (
                <div key={card.label} className="rl-deck-card" data-tone={card.tone} style={{ animationDelay: `${i * 2}s` }}>
                  <p className="rl-deck-label rl-mono">{card.label}</p>
                  <p className="rl-deck-title">{card.title}</p>
                  {"bar" in card && <div className="rl-deck-bar"><span /></div>}
                  <p className="rl-deck-foot">{card.foot}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rl-wrap rl-statement">
          <p>
            Every group trip starts the same way: hundreds of messages, three spreadsheets, and nobody sure who paid for the boat. Here is the same trip, on one route.
          </p>
        </section>

        <section id="route" className="rl-wrap rl-journey" aria-label="The route, stop by stop">
          <div className="rl-journey-grid">
            <div className="rl-sticky">
              <p className="rl-mono">The route fills in as you read</p>
              <BangladeshMap mode="legs" id="rl-side" />
            </div>
            <div className="rl-stops">
              <Stop
                label="Stop 01 · Jaintapur"
                title="One plan, everyone on it."
                photo={photos.jaintapur}
                place="Jaintapur"
                notes={<Notes title="Trip notes" lines={["Leave Sylhet by 08:00", "Cash for the boatman", "Dry bag for phones", "Lalakhal after lunch", "Added by Nusrat and Arif"]} />}
              >
                <p className="rl-stop-text">Stops, rides and the guesthouse on one itinerary. Editors change it; everyone sees it change.</p>
                <div className="rl-rows">
                  <div><span className="rl-mono">09:00</span>CNG from Sylhet</div>
                  <div data-edited><span className="rl-mono">11:00</span>Lily-lake boat<small className="rl-mono">edited</small></div>
                  <div><span className="rl-mono">15:00</span>Lalakhal river</div>
                </div>
              </Stop>

              <Stop
                label="Stop 02 · Srimangal"
                title="The road changes. So does the plan."
                tone="ink"
                photo={photos.srimangal}
                place="Srimangal"
                notes={<Notes tone="route" title="Disruptions" lines={["Weather", "Transport", "Closure", "Strike", "Flags the stops it hits and suggests the next free hour, 08:00 to 20:00."]} />}
              >
                <div className="rl-alert">
                  <p className="rl-mono">Transport · 15 March</p>
                  <p>Upaban Express cancelled</p>
                </div>
                <div className="rl-moved">
                  Moved to
                  <span className="rl-swap rl-mono" aria-label="06:40 moved to 08:00">
                    <span aria-hidden="true"><s>06:40</s>08:00</span>
                  </span>
                </div>
                <div className="rl-vote" aria-hidden="true"><span /><i /></div>
                <p className="rl-note rl-mono">4 of 6 agreed · more than half · moved for everyone</p>
              </Stop>

              <Stop
                label="Stop 03 · Sajek Valley"
                title="Know the fair price first."
                photo={photos.sajekMist}
                place="Sajek"
                notes={<Notes title="How it’s built" lines={["From what travellers actually paid for rooms, rides and meals.", "Reports are capped per day, so one voice can’t tilt it."]} />}
              >
                <p className="rl-stop-text">Jeep, Khagrachari → Sajek</p>
                <p className="rl-price">৳9,500</p>
                <div className="rl-bars" aria-hidden="true">
                  {[20, 45, 80, 100, 70, 35, 15].map((h, i) => (
                    <span key={i} data-fair={h >= 70 || undefined} style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }} />
                  ))}
                </div>
                <div className="rl-scale" aria-hidden="true"><span /></div>
                <div className="rl-scale-labels rl-mono"><span>low</span><span>fair</span><span>high</span></div>
              </Stop>

              <Stop
                label="Stop 04 · Cox’s Bazar"
                title="Split it in taka. Settle in three."
                tone="route"
                photo={photos.coxsBoat}
                place="Cox’s Bazar"
                notes={<Notes title="How splits work" lines={["Equal, or custom amounts.", "Whole taka only.", "Settle-up finds the fewest payments."]} />}
              >
                <div className="rl-settle">
                  {[["Rafi", "Nusrat", "৳1,250"], ["Tanvir", "Nusrat", "৳800"], ["Mitu", "Arif", "৳450"]].map(([from, to, amount]) => (
                    <div key={from}>
                      <span>{from}</span>
                      <i aria-hidden="true" />
                      <span className="rl-sr">pays</span>
                      <span>{to}</span>
                      <b>{amount}</b>
                    </div>
                  ))}
                  <p className="rl-mono">3 payments square all six</p>
                </div>
              </Stop>
            </div>
          </div>
        </section>

        <section id="rules" className="rl-rules" aria-labelledby="rl-rules-title">
          <div className="rl-wrap">
            <div className="rl-section-head rl-reveal">
              <h2 id="rl-rules-title" className="rl-big">The rules that keep it fair.</h2>
              <p>No one person runs the trip. These are built in, for every group.</p>
            </div>
            <ul className="rl-rule-grid">
              {rules.map((rule) => (
                <li key={rule.name} className="rl-reveal">
                  <div className="rl-rule">
                    <p className="rl-rule-value rl-mono">{rule.value}</p>
                    <p className="rl-rule-name">{rule.name}</p>
                    <p className="rl-rule-text">{rule.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="places" className="rl-wrap rl-places" aria-labelledby="rl-places-title">
          <div className="rl-section-head rl-reveal">
            <h2 id="rl-places-title" className="rl-big">Five places to start.</h2>
            <p className="rl-mono">Hover a place to open it</p>
          </div>
          <div className="rl-acc">
            {places.map((place) => (
              <Link key={place.name} href="/sign-up" aria-label={`${place.name}: plan a trip here`}>
                <Image src={place.photo.src} alt="" fill sizes="(max-width: 960px) 100vw, 560px" placeholder="blur" />
                <span className="rl-acc-shade" />
                <span className="rl-acc-text">
                  <strong>{place.name}</strong>
                  <span className="rl-acc-more">
                    {place.text}
                    <em className="rl-mono">Plan a trip here</em>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="join" className="rl-wrap" aria-labelledby="rl-arrive-title">
          <div className="rl-arrive rl-reveal">
            <Image src={photos.sajekSunset.src} alt={photos.sajekSunset.alt} fill sizes="(max-width: 1280px) 100vw, 1200px" placeholder="blur" />
            <div className="rl-arrive-shade" />
            <div className="rl-arrive-body">
              <div>
                <p className="rl-mono">Final stop · you</p>
                <h2 id="rl-arrive-title">
                  Arrive
                  <br />
                  together.
                </h2>
              </div>
              <JoinCodeForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="rl-wrap rl-footer rl-mono">
        <span>© Jatra · Dhaka → anywhere</span>
        <nav aria-label="Footer">
          <Link href="/sign-up">Start a trip</Link>
          <Link href="/prices">Fair prices</Link>
          <Link href="/sign-in">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
