/** All landing page copy (DESIGN.md Part 5: no text inside section components). */

export const nav = {
  /** Section links, shown from the `lg` breakpoint. */
  links: [
    { label: "Re-planning", href: "#replan" },
    { label: "Features", href: "#features" },
    { label: "How it goes", href: "#journey" },
    { label: "Questions", href: "#faq" },
  ],
  signIn: { label: "Sign in", href: "/sign-in" },
  cta: { label: "Start a trip", href: "/sign-up" },
} as const;

export const hero = {
  eyebrow: "For friends travelling across Bangladesh",
  /** Split into words for the load stagger; `highlight` is set in italic. */
  headline: { lead: "Plan the trip together. Re-plan it when the road", highlight: "closes" },
  subtitle:
    "One shared itinerary, votes and money for the whole group. When rain or a hartal hits your route, Jatra flags the stops it touches and suggests a new time.",
  primary: { label: "Start a trip", href: "/sign-up" },
  secondary: { label: "Join with a code", href: "/sign-in" },
  /** Key of `photos` in src/lib/covers.ts: the wide photo under the headline. */
  photo: "srimangal",
  /** The demo trip drawn over the photo; scrolling drives the bus along `route`. */
  trip: { name: "Sylhet Getaway", meta: "9–11 Dec · 3 friends", people: ["R", "N", "T"] },
  route: [
    { place: "Dhaka", when: "Day 1 · 6:00" },
    { place: "Srimangal", when: "Day 1 · 11:00" },
    { place: "Sylhet", when: "Day 1 · 17:00" },
    { place: "Jaflong", when: "Day 2 · 8:00" },
  ],
  /** Pops in when the bus reaches the last stop; the re-planning story picks it up later. */
  alert: { title: "Heavy rain in Jaflong", meta: "10 Dec · 2 stops affected" },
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
      place: "Day 1 · Malnichhara tea estate, sunrise",
      title: { first: "Every trip starts", lead: "in the ", highlight: "group chat", tail: "." },
      body: "Jatra moves it somewhere better: one shared itinerary for the whole group, votes when plans change, and costs split in taka. Made for weekend trips across Bangladesh.",
      cta: { label: "Start a trip", href: "/sign-up" },
    },
    {
      place: "Day 1 · On the road in Sylhet",
      title: { first: "Every stop,", lead: "in ", highlight: "one place", tail: "." },
      body: "Days, times and places on one itinerary the whole group can open. Owners and editors shape it, viewers follow along, and friends join with an invite code.",
      cta: { label: "Join with a code", href: "/sign-in" },
    },
    {
      place: "Day 2 · Rain on the road to Jaflong",
      title: { first: "Rain on the route?", lead: "The plan ", highlight: "bends", tail: "." },
      body: "When weather, a hartal or a closure hits a place on your trip, every stop it touches is marked affected and Jatra suggests a new time, before anyone has to spot it in the chat.",
      cta: { label: "How re-planning works", href: "#faq" },
    },
    {
      place: "Day 2 · Piyain river, Jaflong",
      title: { first: "Decided by the group,", lead: "not the ", highlight: "loudest", tail: "." },
      body: "Every change goes to a vote. When more than half approve, the itinerary updates for everyone; when more than half reject it, the stop stays put. No more polls lost in the scroll.",
      cta: { label: "See how votes work", href: "#faq" },
    },
    {
      place: "Day 2 · Lunch by the river",
      title: { first: "Split in taka,", lead: "settled in ", highlight: "fewer payments", tail: "." },
      body: "Log who paid for the hotel, the CNG and the dinner. Split it equally or by amount, and Jatra works out the fewest payments that square everyone up.",
      cta: { label: "Start a trip", href: "/sign-up" },
    },
    {
      place: "Day 2 · Lalakhal, afternoon",
      title: { first: "Know the fair price", lead: "before you ", highlight: "bargain", tail: "." },
      body: "Travellers report what they actually paid for boats, CNGs, rooms and meals, and Jatra shows a fair price for each. A daily limit on reports keeps it honest.",
      cta: { label: "Check prices", href: "/prices" },
    },
    {
      place: "Day 3 · Ratargul, then the night bus home",
      title: { first: "Your next trip", lead: "starts ", highlight: "here", tail: "." },
      body: "Free for your group. Start a trip, send your friends the code, and keep the whole plan in one place.",
      cta: { label: "Start a trip", href: "/sign-up" },
      secondary: { label: "Join with a code", href: "/sign-in" },
    },
  ],
  /** Words drawn inside the 3D world (boards, tags, notes). */
  scene: {
    stops: [
      { time: "09:00", title: "Osmani Airport" },
      { time: "11:00", title: "Shah Jalal Dargah" },
      { time: "15:00", title: "Malnichhara tea walk" },
      { time: "20:00", title: "Dinner at Panshi" },
    ],
    affected: { tag: "Affected · heavy rain", title: "11:00 Zero Point boat" },
    suggested: { tag: "Suggested · moved to 14:00", title: "Zero Point boat" },
    vote: { tag: "Zero Point boat to 14:00", title: "4 approve · 1 reject", note: "Majority reached" },
    expenses: ["Hotel ৳9,000", "CNG ৳2,400", "Dinner ৳1,850"],
    settle: { tag: "Settle up", lines: ["Karim → Rahim  ৳2,050", "Nadia → Rahim  ৳2,450"] },
    fairPrice: { tag: "Fair price · CNG Sylhet to Jaflong", title: "৳2,050", note: "From 8 traveller reports" },
    tags: ["7-layer tea ৳100", "Ratargul boat ৳875"],
  },
} as const;

export const problems = {
  eyebrow: "Sound familiar?",
  title: { lead: "Group trips fall apart in the", highlight: "chat" },
  /** Decorative outline text that slides behind the cards. */
  marquee: "Scroll up · Road closed · Who paid? · Overpriced · ",
  cards: [
    {
      icon: "chat",
      tag: "Planning",
      title: "The plan is buried in the group chat",
      body: "Which day is Jaflong? Who booked the cottage? Everyone scrolls up, and everyone remembers it differently.",
    },
    {
      icon: "rain",
      tag: "On the road",
      title: "Rain closes the road to Jaflong",
      body: "Half of Day 2 stops working. Nobody knows what to move or when, and the group splits into five opinions.",
    },
    {
      icon: "money",
      tag: "Money",
      title: "“Who paid for the CNG?”",
      body: "One person paid for the cottage, another for the boat, a third for dinner. Settling up turns into a week of messages.",
    },
    {
      icon: "price",
      tag: "Prices",
      title: "Quoted ৳2,600 for a ৳1,900 ride",
      body: "Away from home you can't tell a fair price from a tourist price, so you pay what you're told.",
    },
  ],
} as const;

export const introducing = {
  eyebrow: "Introducing",
  /** Split into letters for the reveal; screen readers get the whole word. */
  name: "Jatra",
  tagline:
    "One shared page for the trip: the days, the votes, the money and the warnings. This is Day 2 of a Sylhet weekend, a few minutes after a rain alert.",
} as const;

export const replan = {
  eyebrow: "When the weather turns",
  title: { lead: "How", highlight: "re-planning", tail: "works" },
  /** Three beats; the pinned scene's timing (`stepAt` in story.ts) assumes exactly three. */
  steps: [
    { title: "A disruption is posted", body: "Rain, a road closure or a hartal, with a place and dates" },
    { title: "Your plan is checked", body: "Stops in that place on those days are flagged, and Jatra finds the next free slot" },
    { title: "The group decides", body: "Owner and editors vote. A majority moves the stop, and everyone is told" },
  ],
  /** The trip card the story plays out on. Two affected stops move from Day 2 to Day 3's free slots. */
  board: {
    trip: "Sylhet Getaway",
    meta: "9–11 Dec · 3 friends",
    alert: "Heavy rain in Jaflong · 10 Dec",
    days: ["Day 2 · Thu 10 Dec", "Day 3 · Fri 11 Dec"],
    moving: [
      { time: "8:00", title: "CNG to Jaflong" },
      { time: "11:00", title: "Zero Point boat" },
    ],
    stay: { time: "17:00", title: "Lalakhal" },
    dayThree: { time: "15:00", title: "Tea estate walk" },
    affected: "Affected",
    moved: "Moved",
    free: "Free slot",
    movedNote: "Moved to Day 3",
    vote: { title: "Move 2 stops to Day 3", pending: "Voting…", done: "2 of 2 approved" },
  },
} as const;

export const features = {
  eyebrow: "What's inside",
  title: { lead: "The whole trip in", highlight: "one place" },
  items: [
    {
      key: "plan",
      title: "Plan together",
      body: "Create the trip and share an 8-letter code. Friends join as editors who can change the plan or viewers who follow along, and everyone sees the same days and stops.",
    },
    {
      key: "money",
      title: "Split costs in taka",
      body: "Add the hotel, the CNG or the dinner with an equal or custom split. Everyone sees what they owe, and Jatra works out the fewest payments to make it square.",
    },
    {
      key: "prices",
      title: "Know the fair price",
      body: "Travellers report what they paid for CNGs, boats and rooms. Check a quote against what most people pay, and anything more than 20% over the usual range is flagged.",
    },
  ],
} as const;

export const journey = {
  eyebrow: "How a trip goes",
  title: { lead: "From the group chat to", highlight: "settled up" },
  /** The callout above the track. */
  trip: "Sylhet Getaway · 9–11 Dec · 3 friends",
  steps: [
    { icon: "create", when: "A week before", title: "Create the trip", body: "Name it, pick the place and the dates. You're the owner." },
    { icon: "invite", when: "Same evening", title: "Invite the group", body: "Share the code. Friends join as editors or viewers." },
    { icon: "plan", when: "Before you go", title: "Plan the days", body: "Add stops with times and places, day by day." },
    { icon: "travel", when: "On the road", title: "Adjust to the weather", body: "Rain hits Jaflong. Affected stops are flagged and the group votes on a new time." },
    { icon: "settle", when: "Back home", title: "Settle up", body: "Everyone's costs are in. Square it in the fewest payments." },
  ],
} as const;

export const destinations = {
  eyebrow: "Where groups go",
  title: { lead: "Made for weekends like", highlight: "these" },
  description: "Hill tracts, tea country and the longest beach. Plan any of them together.",
  pause: "Pause the photos",
  play: "Play the photos",
  /** `photo` is a key of `photos` in src/lib/covers.ts. Two rows, sliding in opposite directions. */
  rows: [
    [
      { photo: "sylhetTea", name: "Sylhet tea gardens", note: "Malnichhara, Lakkatura" },
      { photo: "coxsBoat", name: "Cox's Bazar", note: "Marine Drive, Himchari" },
      { photo: "sajekSunset", name: "Sajek Valley", note: "Rangamati hill tracts" },
    ],
    [
      { photo: "jaintapur", name: "Jaintapur", note: "Lalakhal, Shapla Bil" },
      { photo: "srimangal", name: "Srimangal", note: "Forest railway and tea estates" },
      { photo: "sajekMist", name: "Sajek at dawn", note: "Clouds over the hills" },
    ],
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
  title: "Where is the group going next?",
  action: { label: "Start a trip", href: "/sign-up" },
} as const;

export const footer = {
  tagline: "A group travel planner for friends travelling across Bangladesh.",
  columns: [
    {
      title: "On this page",
      links: [
        { label: "How re-planning works", href: "#replan" },
        { label: "What's inside", href: "#features" },
        { label: "How a trip goes", href: "#journey" },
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
