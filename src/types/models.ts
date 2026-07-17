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
  price?: number | null;
  photoUri?: string | null;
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
  type: ProposalType;
  title: string;
  address?: string | null;
  link?: string | null;
  confirmationNumber?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  departureAt?: string | null;
  arrivalAt?: string | null;
  number?: string | null;
  cost?: number | null;
  comments: Comment[];
  createdAt: number;
};

export type AgendaBlock = {
  id: string;
  title: string;
  note?: string | null;
  timeHint?: string | null;
  order: number;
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

export type Expense = {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  payerId: string;
  payerName: string;
  splitType: SplitType;
  splitDetails: SplitDetail[];
  isEstimate: boolean;
  comments: Comment[];
  createdAt: number;
  createdBy: string;
};
