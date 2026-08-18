export type MemberRole = "owner" | "editor" | "viewer";

export type TripStatus = "planning" | "traveling" | "past";

export type ProposalType = "hotel" | "flight" | "activity" | "food";

export type VoteValue = "up" | "down" | "love";

export type ExpenseCategory =
  | "flights"
  | "lodging"
  | "activities"
  | "food"
  | "other";

export type SplitType = "equal" | "percent" | "itemized";

export type Attachment = {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  size: number;
  createdAt: number;
  createdBy: string;
};

export type TripMember = {
  uid: string;
  displayName: string;
  role: MemberRole;
  joinedAt: number;
};

export type TripLeg = {
  id: string;
  city: string;
  startDate?: string | null;
  endDate?: string | null;
};

export type SimplifiedDebt = {
  fromUid: string;
  toUid: string;
  amount: number;
};

export type Trip = {
  id: string;
  name: string;
  coverPhotoUri?: string | null;
  /** Hex accent for this trip's UI; null/undefined uses brand plum. */
  accentColor?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  datesTbd: boolean;
  status: TripStatus;
  inviteCode: string;
  ownerId: string;
  members: TripMember[];
  legs: TripLeg[];
  balances: SimplifiedDebt[];
  budgetEstimates: Partial<Record<ExpenseCategory, number>>;
  createdAt: number;
  updatedAt: number;
};

export type Comment = {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: number;
};

export type ProposalVote = {
  uid: string;
  value: VoteValue;
};

export type Proposal = {
  id: string;
  tripId: string;
  type: ProposalType;
  title: string;
  link?: string | null;
  address?: string | null;
  /** Optional trip leg this proposal belongs to (hotel / activity / food) */
  legId?: string | null;
  /** Transport: departure city leg */
  fromLegId?: string | null;
  /** Transport: arrival city leg */
  toLegId?: string | null;
  price?: number | null;
  photoUri?: string | null;
  /** @deprecated Prefer attachments */
  noteImageUris?: string[];
  attachments?: Attachment[];
  notes?: string | null;
  createdBy: string;
  createdByName: string;
  votes: ProposalVote[];
  comments: Comment[];
  status: "open" | "confirmed" | "rejected";
  createdAt: number;
};

export type Booking = {
  id: string;
  tripId: string;
  proposalId?: string | null;
  expenseId?: string | null;
  type: ProposalType;
  title: string;
  address?: string | null;
  link?: string | null;
  /** Optional trip leg this booking belongs to (hotel / activity / food) */
  legId?: string | null;
  /** Transport: departure city leg */
  fromLegId?: string | null;
  /** Transport: arrival city leg */
  toLegId?: string | null;
  confirmationNumber?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  departureAt?: string | null;
  arrivalAt?: string | null;
  /** 24h "HH:mm" for start of booking activity */
  startTime?: string | null;
  /** 24h "HH:mm" for end / checkout / arrival */
  endTime?: string | null;
  number?: string | null;
  cost?: number | null;
  attachments?: Attachment[];
  comments: Comment[];
  createdAt: number;
};

export type AgendaBlock = {
  id: string;
  title: string;
  /** Optional category for icons and filters; unset on older blocks. */
  type?: ProposalType | null;
  note?: string | null;
  /** 24h "HH:mm" used for sorting blocks within a day */
  time?: string | null;
  timeHint?: string | null;
  address?: string | null;
  link?: string | null;
  attachments?: Attachment[];
  sourceBookingId?: string | null;
  generated?: boolean;
  /** City / route tags for agenda display */
  legId?: string | null;
  fromLegId?: string | null;
  toLegId?: string | null;
  order: number;
  createdAt?: number;
  updatedAt?: number;
};

export type AgendaDay = {
  id: string;
  tripId: string;
  dayLabel: string;
  date?: string | null;
  blocks: AgendaBlock[];
  order: number;
};

export type SplitDetail = {
  uid: string;
  /** Absolute amount owed by this member for the expense */
  amount: number;
  /** For percent splits, the percentage (0–100) */
  percent?: number | null;
  /** For itemized, a label */
  label?: string | null;
};

export type ExpenseKind = "expense" | "settlement";

export type Expense = {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  /** Defaults to "expense" for legacy docs. */
  kind?: ExpenseKind;
  payerId: string;
  payerName: string;
  splitType: SplitType;
  splitDetails: SplitDetail[];
  isEstimate: boolean;
  comments: Comment[];
  createdAt: number;
  createdBy: string;
  sourceBookingId?: string | null;
};
