/** All landing page copy (DESIGN.md Part 5: no text inside section components). */

export const nav = {
  /** Section links, shown from the `lg` breakpoint. */
  links: [
    { label: "Re-planning", href: "#chapter-3" },
    { label: "Fair prices", href: "#chapter-6" },
    { label: "Destinations", href: "#destinations" },
    { label: "Questions", href: "#faq" },
  ],
  signIn: { label: "Sign in", href: "/sign-in" },
  cta: { label: "Start a trip", href: "/sign-up" },
} as const;

/**
 * The scroll story at the top of the page: one camera flight through a Sylhet valley along the demo
 * trip (Sylhet Getaway). Each chapter is a camera stop; `place` labels the scene, `title` is two lines
 * and `highlight` is the italic part of the second one. Figures come from the API's demo seed.
 */
export const story = {
  scrollHint: "Scroll to start the trip",
  railLabel: "Story chapters",
  chapters: [
    {
      place: "Day 1 · Sunrise on the river",
      title: { first: "Every trip starts", lead: "in the ", highlight: "group chat", tail: "." },
      body: "Jatra moves it somewhere better: one shared itinerary for the whole group, votes when plans change, and costs split in taka. Made for weekend trips across Bangladesh.",
      cta: { label: "Start a trip", href: "/sign-up" },
    },
    {
      place: "Day 1 · The hill railway",
      title: { first: "Every stop,", lead: "in ", highlight: "one place", tail: "." },
      body: "Days, times and places on one itinerary the whole group can open. Owners and editors shape it, viewers follow along, and friends join with an invite code.",
      cta: { label: "Join with a code", href: "/sign-in" },
    },
    {
      place: "Day 2 · Rain at the ghat",
      title: { first: "Rain on the route?", lead: "The plan ", highlight: "bends", tail: "." },
      body: "When weather, a hartal or a closure hits a place on your trip, every stop it touches is marked affected and Jatra suggests a new time, before anyone has to spot it in the chat.",
      cta: { label: "How re-planning works", href: "#faq" },
    },
    {
      place: "Day 2 · The temple town",
      title: { first: "Decided by the group,", lead: "not the ", highlight: "loudest", tail: "." },
      body: "Every change goes to a vote. When more than half approve, the itinerary updates for everyone; when more than half reject it, the stop stays put. No more polls lost in the scroll.",
      cta: { label: "See how votes work", href: "#faq" },
    },
    {
      place: "Day 2 · Tea at the bazaar",
      title: { first: "Split in taka,", lead: "settled in ", highlight: "fewer payments", tail: "." },
      body: "Log who paid for the hotel, the CNG and the dinner. Split it equally or by amount, and Jatra works out the fewest payments that square everyone up.",
      cta: { label: "Start a trip", href: "/sign-up" },
    },
    {
      place: "Day 2 · The floating market",
      title: { first: "Know the fair price", lead: "before you ", highlight: "bargain", tail: "." },
      body: "Travellers report what they actually paid for boats, CNGs, rooms and meals, and Jatra shows a fair price for each. A daily limit on reports keeps it honest.",
      cta: { label: "Check prices", href: "/prices" },
    },
    {
      place: "Day 3 · Golden hour, heading home",
      title: { first: "Your next trip", lead: "starts ", highlight: "here", tail: "." },
      body: "Free for your group. Start a trip, send your friends the code, and keep the whole plan in one place.",
      cta: { label: "Start a trip", href: "/sign-up" },
      secondary: { label: "Join with a code", href: "/sign-in" },
    },
  ],
  /** The product cards pinned into the 3D world, one per chapter (amounts from the demo seed). */
  scene: {
    trip: { name: "Weekend on the river", meta: "3 days · 5 friends", people: ["R", "N", "K", "T", "S"], note: "One itinerary, shared with the group" },
    day: "Day 1",
    stops: [
      { time: "06:30", title: "Sunrise boat" },
      { time: "11:30", title: "Hill railway" },
      { time: "15:00", title: "Temple town" },
      { time: "17:30", title: "Floating market" },
    ],
    affected: { tag: "Affected · heavy rain", title: "11:00 Boat from the ghat" },
    suggested: { tag: "Suggested", title: "Move to 14:00, after the rain" },
    vote: { title: "Boat from the ghat to 14:00", approve: 4, reject: 1, note: "Majority reached · itinerary updated" },
    expenses: [
      { label: "Hotel", amount: "৳9,000" },
      { label: "CNG", amount: "৳2,400" },
      { label: "Dinner", amount: "৳1,850" },
    ],
    settle: { tag: "Settle up · 2 payments", lines: [{ from: "Karim", to: "Rahim", amount: "৳2,050" }, { from: "Nadia", to: "Rahim", amount: "৳2,450" }] },
    fairPrice: { tag: "Fair price · Country boat, 2 hours", value: "৳875", note: "From traveller reports", also: "7-layer tea ৳100" },
  },
} as const;

export const destinations = {
  eyebrow: "Where groups go",
  title: { lead: "Made for weekends like", highlight: "these" },
  description: "Tea country, hill tracts and the longest beach. Plan any of them together.",
  /** `photo` is a key of `photos` in src/lib/covers.ts. */
  places: [
    { photo: "sylhetTea", name: "Sylhet tea gardens", region: "Sylhet", kind: "Tea country", note: "Malnichhara and Lakkatura, estates you can walk from the city" },
    { photo: "srimangal", name: "Srimangal", region: "Moulvibazar", kind: "Tea country", note: "The forest railway through Lawachara and rows of tea on every hill" },
    { photo: "jaintapur", name: "Jaintapur", region: "Sylhet", kind: "Rivers and haors", note: "Lalakhal's green water and the lilies of Shapla Bil" },
    { photo: "sajekSunset", name: "Sajek Valley", region: "Rangamati", kind: "Hill tracts", note: "Cottages on the ridge, and clouds below them at dawn" },
    { photo: "coxsBoat", name: "Cox's Bazar", region: "Chattogram", kind: "Sea", note: "Marine Drive to Himchari along the longest beach" },
  ],
} as const;

export const faq = {
  eyebrow: "Questions",
  title: { lead: "The rules, in", highlight: "plain words" },
  description: "How the app decides things, so nobody in the group has to guess.",
  items: [
    {
      q: "Who gets a say when the plan changes?",
      a: "The owner and every editor get one vote each, and can change it while the vote is open. Viewers see the tally. When more than half approve, the stop moves to the suggested time. When more than half reject, it stays where it was and an editor can fix it by hand. The owner can also decide early.",
    },
    {
      q: "Where do the rain and road warnings come from?",
      a: "An admin posts a disruption with a place, dates and a type: weather, transport, a closure or a strike. Jatra flags every stop in that place on those days and suggests the next free hourly slot between 08:00 and 20:00, outside the disrupted days. If nothing is free before the trip ends, the owner can turn the change down or the stop can be cancelled.",
    },
    {
      q: "How do invite codes work?",
      a: "The owner makes an 8-character code without look-alike characters and chooses whether it adds people as editors or viewers. Codes expire after 7 days by default, and the owner can revoke one at any time. Using a code for a trip you're already in just takes you to it.",
    },
    {
      q: "Who can see our trip?",
      a: "Only its members. Anyone else who opens the link gets a “not found” page, so a private trip doesn't even show that it exists.",
    },
    {
      q: "How does Jatra split the bill?",
      a: "Amounts are whole taka. An equal split shares the cost evenly and hands out any leftover taka one at a time, so the shares always add up to the total. A custom split has to add up exactly. Settle up then suggests who pays whom: a group of four squares up in three payments or fewer. The payer, the person paid or the owner can mark a payment as settled.",
    },
    {
      q: "How is a fair price decided?",
      a: "From what other travellers reported paying for the same thing in the same place. Jatra takes the price that three out of four reports come in at or under, and flags a quote as overpriced when it's more than 20% above that. Under three reports the result is marked low confidence, and each person can report up to 20 prices in any 24 hours, so nobody can flood the numbers.",
    },
  ],
} as const;

export const finalCta = {
  eyebrow: "Day one, again",
  title: { lead: "Where is the group", highlight: "going next?" },
  description: "Make the trip, send the code, and plan it together from the first boat to the last payment.",
  actions: [
    { label: "Start a trip", href: "/sign-up", variant: "primary" },
    { label: "Check a fair price", href: "/prices", variant: "outline" },
  ],
  image: "A river at sunrise with a patched sail, a viaduct and a temple town in the hills",
} as const;

export const footer = {
  tagline: "A group travel planner for friends travelling across Bangladesh.",
  columns: [
    {
      title: "On this page",
      links: [
        { label: "One shared itinerary", href: "#chapter-2" },
        { label: "Re-planning", href: "#chapter-3" },
        { label: "Group votes", href: "#chapter-4" },
        { label: "Splitting costs", href: "#chapter-5" },
        { label: "Fair prices", href: "#chapter-6" },
        { label: "Questions", href: "#faq" },
      ],
    },
    {
      title: "Get started",
      links: [
        { label: "Start a trip", href: "/sign-up" },
        { label: "Sign in", href: "/sign-in" },
        { label: "Check a price", href: "/prices" },
      ],
    },
  ],
  copyright: "© 2026 Jatra",
  credit: { label: "Photos from Unsplash", href: "https://unsplash.com" },
  /** The large faded name at the very bottom. */
  wordmark: "Jatra",
} as const;
