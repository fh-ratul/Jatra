// TEMPORARY design-preview data. Each phase replaces these getters with service calls
// (Phase 2: current user · 3: trips/itinerary/members · 4: proposals/disruptions ·
// 5: expenses · 6: prices/notifications). Delete this file once nothing imports it.

import type {
  CurrentUser,
  DisruptionView,
  ExpenseView,
  ItineraryItemView,
  MemberView,
  NotificationView,
  Person,
  PriceStatView,
  ProposalView,
  TripDetail,
  TripRole,
  TripSummary,
} from "./view-types";

const rahim: Person = { id: "u_rahim", name: "Rahim Uddin", email: "rahim@jatra.test" };
const karim: Person = { id: "u_karim", name: "Karim Hossain", email: "karim@jatra.test" };
const nadia: Person = { id: "u_nadia", name: "Nadia Islam", email: "nadia@jatra.test" };
const tanvir: Person = { id: "u_tanvir", name: "Tanvir Ahmed", email: "tanvir@jatra.test" };

export function getSampleCurrentUser(): CurrentUser {
  return { ...rahim, role: "ADMIN" };
}

function item(
  id: string,
  day: number,
  startTime: string,
  position: number,
  title: string,
  location: string,
  extra: Partial<ItineraryItemView> = {},
): ItineraryItemView {
  return { id, day, startTime, position, title, location, notes: null, status: "PLANNED", openProposalId: null, ...extra };
}

// ─── Trip 1: Sylhet (I'm OWNER) — the full demo ─────────────────────────────

const sylhetMembers: MemberView[] = [
  { ...rahim, role: "OWNER", joinedAt: "2026-11-02T10:00:00Z" },
  { ...karim, role: "EDITOR", joinedAt: "2026-11-03T08:30:00Z" },
  { ...nadia, role: "VIEWER", joinedAt: "2026-11-05T14:10:00Z" },
];

const sylhetItems: ItineraryItemView[] = [
  item("i1", 1, "09:00", 0, "Arrive at Osmani Airport", "Sylhet", { notes: "US-Bangla BS 601, lands 8:40" }),
  item("i2", 1, "11:00", 1, "Hazrat Shah Jalal Dargah", "Dargah Gate, Sylhet"),
  item("i3", 1, "15:00", 2, "Malnichhara Tea Estate walk", "Airport Road, Sylhet"),
  item("i4", 1, "20:00", 3, "Dinner at Panshi", "Zindabazar, Sylhet", { notes: "Try the shatkora beef" }),
  item("i5", 2, "08:00", 0, "CNG to Jaflong", "Sylhet to Jaflong", { status: "AFFECTED", openProposalId: "p1" }),
  item("i6", 2, "11:00", 1, "Zero Point and Piyain river boat", "Jaflong, Sylhet", {
    status: "AFFECTED",
    openProposalId: "p2",
  }),
  item("i7", 2, "14:00", 2, "Lunch by the river", "Jaflong, Sylhet", { status: "CANCELLED" }),
  item("i8", 2, "17:00", 3, "Lalakhal blue water", "Jaintiapur, Sylhet"),
  item("i9", 3, "09:00", 0, "Ratargul Swamp Forest boat", "Gowainghat, Sylhet"),
  item("i10", 3, "14:00", 1, "Bisnakandi stone fields", "Companiganj, Sylhet"),
  item("i11", 3, "19:00", 2, "Night bus back to Dhaka", "Kadamtali, Sylhet", { notes: "Ena Paribahan, seats C1–C3" }),
];

const sylhetProposals: ProposalView[] = [
  {
    id: "p1",
    itemId: "i5",
    itemTitle: "CNG to Jaflong",
    itemLocation: "Sylhet to Jaflong",
    reason: "Heavy rain warning; Piyain river boats suspended",
    disruptionType: "WEATHER",
    fromDay: 2,
    fromTime: "08:00",
    suggestedDay: 3,
    suggestedTime: "08:00",
    status: "OPEN",
    approvals: 1,
    rejections: 0,
    eligible: 2,
    myVote: "APPROVE",
    createdAt: "2026-11-25T06:20:00Z",
    resolvedAt: null,
  },
  {
    id: "p2",
    itemId: "i6",
    itemTitle: "Zero Point and Piyain river boat",
    itemLocation: "Jaflong, Sylhet",
    reason: "Heavy rain warning; Piyain river boats suspended",
    disruptionType: "WEATHER",
    fromDay: 2,
    fromTime: "11:00",
    suggestedDay: 3,
    suggestedTime: "10:00",
    status: "OPEN",
    approvals: 0,
    rejections: 0,
    eligible: 2,
    myVote: null,
    createdAt: "2026-11-25T06:20:00Z",
    resolvedAt: null,
  },
  {
    id: "p3",
    itemId: "i8",
    itemTitle: "Lalakhal blue water",
    itemLocation: "Jaintiapur, Sylhet",
    reason: "Ghat closed for repairs until 3 pm",
    disruptionType: "CLOSURE",
    fromDay: 2,
    fromTime: "15:00",
    suggestedDay: 2,
    suggestedTime: "17:00",
    status: "APPLIED",
    approvals: 2,
    rejections: 0,
    eligible: 2,
    myVote: "APPROVE",
    createdAt: "2026-11-20T09:00:00Z",
    resolvedAt: "2026-11-20T11:45:00Z",
  },
];

const sylhetExpenses: ExpenseView[] = [
  {
    id: "e1",
    description: "Hotel Noorjahan Grand, 2 nights",
    amount: 9000,
    paidBy: rahim,
    splitType: "EQUAL",
    createdAt: "2026-11-10T12:00:00Z",
    splits: [
      { user: rahim, amount: 3000 },
      { user: karim, amount: 3000 },
      { user: nadia, amount: 3000 },
    ],
  },
  {
    id: "e2",
    description: "CNG reserve for Jaflong day",
    amount: 2400,
    paidBy: karim,
    splitType: "EQUAL",
    createdAt: "2026-11-12T09:30:00Z",
    splits: [
      { user: rahim, amount: 800 },
      { user: karim, amount: 800 },
      { user: nadia, amount: 800 },
    ],
  },
  {
    id: "e3",
    description: "Dinner at Panshi",
    amount: 1850,
    paidBy: nadia,
    splitType: "CUSTOM",
    createdAt: "2026-11-14T20:15:00Z",
    splits: [
      { user: rahim, amount: 700 },
      { user: karim, amount: 650 },
      { user: nadia, amount: 500 },
    ],
  },
];

const sylhet: TripDetail = {
  id: "sylhet-getaway",
  name: "Sylhet Getaway",
  destination: "Sylhet",
  startDate: "2026-12-09",
  endDate: "2026-12-11",
  myRole: "OWNER",
  members: sylhetMembers,
  invites: [{ id: "inv1", code: "SYLHET26", role: "EDITOR", expiresAt: "2026-12-25T00:00:00Z" }],
  items: sylhetItems,
  proposals: sylhetProposals,
  expenses: sylhetExpenses,
  // paid − owed − settlements received + settlements sent (Karim already sent Rahim ৳1,000)
  balances: [
    { user: rahim, paid: 9000, owed: 4500, net: 3500 },
    { user: karim, paid: 2400, owed: 4450, net: -1050 },
    { user: nadia, paid: 1850, owed: 4300, net: -2450 },
  ],
  transfers: [
    { from: nadia, to: rahim, amount: 2450 },
    { from: karim, to: rahim, amount: 1050 },
  ],
  settlements: [{ id: "s1", from: karim, to: rahim, amount: 1000, createdAt: "2026-11-18T16:00:00Z" }],
};

// ─── Trip 2: Cox's Bazar (I'm EDITOR) ───────────────────────────────────────

const coxs: TripDetail = {
  id: "coxs-bazar-weekend",
  name: "Cox's Bazar weekend",
  destination: "Cox's Bazar",
  startDate: "2027-01-15",
  endDate: "2027-01-17",
  myRole: "EDITOR",
  members: [
    { ...tanvir, role: "OWNER", joinedAt: "2026-11-15T10:00:00Z" },
    { ...rahim, role: "EDITOR", joinedAt: "2026-11-16T10:00:00Z" },
    { ...karim, role: "VIEWER", joinedAt: "2026-11-16T12:00:00Z" },
  ],
  invites: [],
  items: [
    item("c1", 1, "07:00", 0, "Bus from Dhaka (Green Line)", "Arambagh, Dhaka"),
    item("c2", 1, "17:00", 1, "Sunset at Laboni Beach", "Laboni Point, Cox's Bazar"),
    item("c3", 2, "08:00", 0, "Marine Drive to Himchari", "Himchari, Cox's Bazar"),
    item("c4", 2, "13:00", 1, "Lunch at Poushee", "Kolatoli, Cox's Bazar"),
  ],
  proposals: [],
  expenses: [
    {
      id: "ce1",
      description: "Green Line tickets × 3",
      amount: 6000,
      paidBy: tanvir,
      splitType: "EQUAL",
      createdAt: "2026-11-17T10:00:00Z",
      splits: [
        { user: tanvir, amount: 2000 },
        { user: rahim, amount: 2000 },
        { user: karim, amount: 2000 },
      ],
    },
  ],
  balances: [
    { user: tanvir, paid: 6000, owed: 2000, net: 4000 },
    { user: rahim, paid: 0, owed: 2000, net: -2000 },
    { user: karim, paid: 0, owed: 2000, net: -2000 },
  ],
  transfers: [
    { from: rahim, to: tanvir, amount: 2000 },
    { from: karim, to: tanvir, amount: 2000 },
  ],
  settlements: [],
};

// ─── Trip 3: Sajek (I'm VIEWER, nothing planned yet) ────────────────────────

const sajek: TripDetail = {
  id: "sajek-valley",
  name: "Sajek Valley clouds",
  destination: "Sajek, Rangamati",
  startDate: "2027-02-20",
  endDate: "2027-02-23",
  myRole: "VIEWER",
  members: [
    { ...nadia, role: "OWNER", joinedAt: "2026-11-21T10:00:00Z" },
    { ...rahim, role: "VIEWER", joinedAt: "2026-11-22T10:00:00Z" },
  ],
  invites: [],
  items: [],
  proposals: [],
  expenses: [],
  balances: [
    { user: nadia, paid: 0, owed: 0, net: 0 },
    { user: rahim, paid: 0, owed: 0, net: 0 },
  ],
  transfers: [],
  settlements: [],
};

const trips = [sylhet, coxs, sajek];

export function getSampleTrips(): TripSummary[] {
  return trips.map((t) => ({
    id: t.id,
    name: t.name,
    destination: t.destination,
    startDate: t.startDate,
    endDate: t.endDate,
    myRole: t.myRole,
    members: t.members,
    itemCount: t.items.length,
    openProposals: t.proposals.filter((p) => p.status === "OPEN").length,
    totalSpent: t.expenses.reduce((sum, e) => sum + e.amount, 0),
  }));
}

export function getSampleTrip(id: string): TripDetail | null {
  return trips.find((t) => t.id === id) ?? null;
}

export type InviteLookup =
  | { status: "valid"; trip: TripSummary; role: TripRole; invitedBy: string }
  | { status: "expired" }
  | { status: "invalid" };

export function getSampleInvite(code: string): InviteLookup {
  if (code.toUpperCase() === "SYLHET26") {
    return { status: "valid", trip: getSampleTrips()[0], role: "EDITOR", invitedBy: rahim.name };
  }
  if (code.toUpperCase() === "EXPIRED1") return { status: "expired" };
  return { status: "invalid" };
}

// ─── Prices ─────────────────────────────────────────────────────────────────

export function getSamplePriceStats(): PriceStatView[] {
  return [
    {
      itemKey: "cng sylhet to jaflong|sylhet",
      itemName: "CNG Sylhet to Jaflong",
      location: "Sylhet",
      category: "TRANSPORT",
      count: 8,
      median: 1900,
      p25: 1775,
      p75: 2050,
      min: 1500,
      max: 2500,
    },
    {
      itemKey: "hotel room per night|sylhet",
      itemName: "Hotel room per night",
      location: "Sylhet",
      category: "LODGING",
      count: 6,
      median: 3350,
      p25: 3050,
      p75: 3875,
      min: 2500,
      max: 4500,
    },
    {
      itemKey: "boat ride ratargul|gowainghat",
      itemName: "Boat ride Ratargul",
      location: "Gowainghat",
      category: "ACTIVITY",
      count: 6,
      median: 775,
      p25: 713,
      p75: 875,
      min: 600,
      max: 1000,
    },
    {
      itemKey: "seven-layer tea|srimangal",
      itemName: "Seven-layer tea",
      location: "Srimangal",
      category: "FOOD",
      count: 5,
      median: 80,
      p25: 70,
      p75: 100,
      min: 60,
      max: 120,
    },
    {
      itemKey: "rickshaw zindabazar to amberkhana|sylhet",
      itemName: "Rickshaw Zindabazar to Amberkhana",
      location: "Sylhet",
      category: "TRANSPORT",
      count: 2,
      median: 60,
      p25: 55,
      p75: 65,
      min: 50,
      max: 70,
    },
  ];
}

export const SAMPLE_REPORTS_TODAY = 3;

// ─── Notifications ──────────────────────────────────────────────────────────

export function getSampleNotifications(): NotificationView[] {
  return [
    {
      id: "n1",
      type: "DISRUPTION",
      message: "Heavy rain in Jaflong on 10 Dec: 3 items in Sylhet Getaway are affected",
      link: "/trips/sylhet-getaway?tab=itinerary",
      read: false,
      createdAt: "2026-11-25T06:20:00Z",
    },
    {
      id: "n2",
      type: "PROPOSAL",
      message: "New proposal: move “CNG to Jaflong” to Day 3, 8:00 am",
      link: "/trips/sylhet-getaway?tab=proposals",
      read: false,
      createdAt: "2026-11-25T06:20:00Z",
    },
    {
      id: "n3",
      type: "PROPOSAL",
      message: "New proposal: move “Zero Point and Piyain river boat” to Day 3, 10:00 am",
      link: "/trips/sylhet-getaway?tab=proposals",
      read: false,
      createdAt: "2026-11-25T06:20:00Z",
    },
    {
      id: "n4",
      type: "SETTLEMENT",
      message: "Karim Hossain paid you ৳1,000 for Sylhet Getaway",
      link: "/trips/sylhet-getaway?tab=expenses",
      read: true,
      createdAt: "2026-11-18T16:00:00Z",
    },
    {
      id: "n5",
      type: "EXPENSE",
      message: "Nadia Islam added “Dinner at Panshi” (৳1,850)",
      link: "/trips/sylhet-getaway?tab=expenses",
      read: true,
      createdAt: "2026-11-14T20:15:00Z",
    },
    {
      id: "n6",
      type: "MEMBER",
      message: "Nadia Islam joined Sylhet Getaway as a viewer",
      link: "/trips/sylhet-getaway?tab=members",
      read: true,
      createdAt: "2026-11-05T14:10:00Z",
    },
  ];
}

// ─── Disruptions (admin) ────────────────────────────────────────────────────

export function getSampleDisruptions(): DisruptionView[] {
  return [
    {
      id: "d1",
      location: "Jaflong",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      type: "WEATHER",
      severity: "HIGH",
      note: "Heavy rain warning; Piyain river boats suspended",
      createdAt: "2026-11-25T06:20:00Z",
      affectedItems: 3,
      affectedTrips: 1,
    },
    {
      id: "d2",
      location: "Lalakhal",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      type: "CLOSURE",
      severity: "MEDIUM",
      note: "Ghat closed for repairs until 3 pm",
      createdAt: "2026-11-20T09:00:00Z",
      affectedItems: 1,
      affectedTrips: 1,
    },
    {
      id: "d3",
      location: "Dhaka–Sylhet highway",
      startDate: "2026-11-02",
      endDate: "2026-11-03",
      type: "STRIKE",
      severity: "LOW",
      note: "Transport strike, buses running late",
      createdAt: "2026-10-30T12:00:00Z",
      affectedItems: 0,
      affectedTrips: 0,
    },
  ];
}
