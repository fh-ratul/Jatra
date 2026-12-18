// Shapes the UI renders. Services return these (dates as "YYYY-MM-DD" / ISO strings) so
// server and client components share one contract. String unions mirror the Prisma enums.

export type UserRole = "USER" | "ADMIN";
export type TripRole = "OWNER" | "EDITOR" | "VIEWER";
export type ItemStatus = "PLANNED" | "AFFECTED" | "CANCELLED";
export type DisruptionType = "WEATHER" | "TRANSPORT" | "CLOSURE" | "STRIKE";
export type Severity = "LOW" | "MEDIUM" | "HIGH";
export type ProposalStatus = "OPEN" | "APPLIED" | "REJECTED";
export type VoteValue = "APPROVE" | "REJECT";
export type SplitType = "EQUAL" | "CUSTOM";
export type PriceCategory = "TRANSPORT" | "FOOD" | "LODGING" | "ACTIVITY" | "OTHER";
export type NotificationType = "DISRUPTION" | "PROPOSAL" | "MEMBER" | "EXPENSE" | "SETTLEMENT" | "PROVIDER" | "BOOKING";
export type ProviderType = "TRANSPORT" | "STAY" | "ACTIVITY";
export type ProviderStatus = "PENDING" | "APPROVED" | "SUSPENDED";
export type ListingStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export type SlotStatus = "OPEN" | "CANCELLED";

export type Person = { id: string; name: string; email: string };
export type CurrentUser = Person & { role: UserRole };

export type TripSummary = {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  myRole: TripRole;
  members: Person[];
  itemCount: number;
  openProposals: number;
  totalSpent: number;
};

export type ItineraryItemView = {
  id: string;
  day: number;
  startTime: string;
  position: number;
  title: string;
  location: string;
  notes: string | null;
  status: ItemStatus;
  openProposalId: string | null;
};

export type MemberView = Person & { role: TripRole; joinedAt: string };

export type InviteView = { id: string; code: string; role: TripRole; expiresAt: string };

export type ProposalView = {
  id: string;
  itemId: string;
  itemTitle: string;
  itemLocation: string;
  reason: string;
  disruptionType: DisruptionType | null;
  fromDay: number;
  fromTime: string;
  suggestedDay: number | null;
  suggestedTime: string | null;
  status: ProposalStatus;
  approvals: number;
  rejections: number;
  /** OWNER + EDITOR count when the proposal was evaluated. */
  eligible: number;
  myVote: VoteValue | null;
  createdAt: string;
  resolvedAt: string | null;
};

export type ExpenseView = {
  id: string;
  description: string;
  amount: number;
  paidBy: Person;
  splitType: SplitType;
  createdAt: string;
  splits: { user: Person; amount: number }[];
};

export type BalanceView = { user: Person; paid: number; owed: number; net: number };
export type TransferView = { from: Person; to: Person; amount: number };
export type SettlementView = { id: string; from: Person; to: Person; amount: number; createdAt: string };

export type TripDetail = {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  myRole: TripRole;
  members: MemberView[];
  invites: InviteView[];
  items: ItineraryItemView[];
  proposals: ProposalView[];
  expenses: ExpenseView[];
  balances: BalanceView[];
  transfers: TransferView[];
  settlements: SettlementView[];
};

export type PriceStatView = {
  itemKey: string;
  itemName: string;
  location: string;
  category: PriceCategory;
  count: number;
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
};

export type NotificationView = {
  id: string;
  type: NotificationType;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type DisruptionView = {
  id: string;
  location: string;
  startDate: string;
  endDate: string;
  type: DisruptionType;
  severity: Severity;
  note: string | null;
  createdAt: string;
  affectedItems: number;
  affectedTrips: number;
};

/** GET /api/invites/:code */
export type InviteLookup =
  | { status: "valid"; trip: TripSummary; role: TripRole; invitedBy: string; alreadyMember: boolean }
  | { status: "expired" }
  | { status: "invalid" };

/** GET /api/me: the signed-in user plus the header's notification summary. */
export type MeView = {
  user: CurrentUser;
  notifications: { items: NotificationView[]; unreadCount: number };
};

export type ProviderView = {
  id: string;
  name: string;
  type: ProviderType;
  phone: string;
  area: string;
  description: string | null;
  status: ProviderStatus;
  /** The admin's reason when suspended. */
  statusNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

/** A provider in the admin review list, with who runs it. */
export type AdminProviderView = ProviderView & { owner: Person };

/** An operator's own listing. Its kind is the provider's type. */
export type ListingView = {
  id: string;
  type: ProviderType;
  title: string;
  description: string | null;
  /** Transport only. */
  fromPlace: string | null;
  place: string;
  /** Whole BDT per seat, room-night or person; new slots start at this price. */
  price: number;
  capacity: number;
  /** Null for stays (one night). */
  durationMinutes: number | null;
  status: ListingStatus;
  /** Open slots from now on, and when the next one starts. */
  upcomingSlots: number;
  nextSlotAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** One departure, night (check-in) or session of a listing. */
export type SlotView = {
  id: string;
  listingId: string;
  /** ISO instant; show it in Asia/Dhaka. */
  startsAt: string;
  capacity: number;
  price: number;
  booked: number;
  seatsLeft: number;
  status: SlotStatus;
};

export type BookingStatus = "CONFIRMED" | "CANCELLED";

/** Places a trip member booked on a slot for the group. Paid to the operator directly. */
export type BookingView = {
  id: string;
  slotId: string;
  status: BookingStatus;
  title: string;
  type: ProviderType;
  operatorName: string;
  /** E.164; travellers pay and contact the operator directly. */
  operatorPhone: string;
  /** Transport only. */
  fromPlace: string | null;
  place: string;
  /** ISO instant. */
  startsAt: string;
  /** 1-based trip day and "HH:mm", both on the Dhaka clock. */
  day: number;
  time: string;
  durationMinutes: number | null;
  /** Seats, rooms or spots. */
  quantity: number;
  /** Whole BDT, the price when booked. */
  unitPrice: number;
  total: number;
  bookedBy: { id: string; name: string };
  createdAt: string;
  cancelledAt: string | null;
  cancelledByName: string | null;
  /** The operator called the slot off; the booking still holds until someone cancels it. */
  slotCancelled: boolean;
  /** The stop and expense it added; null once removed by hand (or a free booking's expense). */
  itemId: string | null;
  expenseId: string | null;
  /** Whether the viewer may cancel it now (they booked it or own the trip, and it hasn't started). */
  canCancel: boolean;
};

/** One booking on an operator's slot, as the operator sees it (no traveller contact details). */
export type SlotBookingView = {
  id: string;
  status: BookingStatus;
  /** Seats, rooms or spots. */
  quantity: number;
  unitPrice: number;
  total: number;
  bookedByName: string;
  createdAt: string;
  cancelledAt: string | null;
};

/** A slot a traveller can book during a trip (trip search). */
export type OfferView = {
  slotId: string;
  listingId: string;
  title: string;
  description: string | null;
  type: ProviderType;
  operatorName: string;
  /** Transport only. */
  fromPlace: string | null;
  place: string;
  /** ISO instant. */
  startsAt: string;
  /** 1-based trip day and "HH:mm", both on the Dhaka clock. */
  day: number;
  time: string;
  /** Null for stays (one night). */
  durationMinutes: number | null;
  /** Whole BDT per seat, room-night or person. */
  price: number;
  seatsLeft: number;
};

/** What creating slots from a weekly schedule did. */
export type SlotScheduleResult = { created: number; skippedPast: number; skippedExisting: number };

/** Platform numbers for the admin's home page ("this week" = the last 7 days). */
export type AdminOverview = {
  users: { total: number; joinedThisWeek: number };
  trips: { total: number; ongoing: number; upcoming: number };
  operators: { pending: number; approved: number; suspended: number };
  listings: { activeListings: number; openSlots: number };
  bookings: { confirmed: number; thisWeek: number };
  disruptions: { active: number };
  votes: { open: number };
  priceReports: { total: number; thisWeek: number };
};
