import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AgendaDay,
  Booking,
  Expense,
  Proposal,
  Trip,
} from "@/types/models";

const KEY = "travelbook.local.v1";

export type LocalDb = {
  trips: Trip[];
  proposals: Proposal[];
  bookings: Booking[];
  agenda: AgendaDay[];
  expenses: Expense[];
};

const empty: LocalDb = {
  trips: [],
  proposals: [],
  bookings: [],
  agenda: [],
  expenses: [],
};

export async function readLocalDb(): Promise<LocalDb> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { ...empty, trips: [], proposals: [], bookings: [], agenda: [], expenses: [] };
  try {
    return { ...empty, ...JSON.parse(raw) } as LocalDb;
  } catch {
    return { ...empty, trips: [], proposals: [], bookings: [], agenda: [], expenses: [] };
  }
}

export async function writeLocalDb(db: LocalDb): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(db));
}

export async function updateLocalDb(
  mutator: (db: LocalDb) => LocalDb
): Promise<LocalDb> {
  const current = await readLocalDb();
  const next = mutator(current);
  await writeLocalDb(next);
  return next;
}
