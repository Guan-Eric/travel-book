import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { simplifyDebts } from "@/lib/balances";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId, generateInviteCode } from "@/lib/ids";
import { syncAgendaFromTrip } from "@/services/agenda";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import type {
  MemberRole,
  Trip,
  TripLeg,
  TripMember,
} from "@/types/models";

function tripsCol() {
  return collection(getDb(), "trips");
}

export async function listTripsForUser(uid: string): Promise<Trip[]> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.trips
      .filter((t) => t.members.some((m) => m.uid === uid))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  const snap = await getDocs(
    query(tripsCol(), where("memberIds", "array-contains", uid))
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Trip, "id">) }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getTrip(tripId: string): Promise<Trip | null> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.trips.find((t) => t.id === tripId) ?? null;
  }
  const snap = await getDoc(doc(getDb(), "trips", tripId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Trip, "id">) };
}

export async function createTrip(input: {
  name: string;
  owner: TripMember;
  startDate?: string | null;
  endDate?: string | null;
  datesTbd?: boolean;
  coverPhotoUri?: string | null;
  legs?: TripLeg[];
}): Promise<Trip> {
  const now = Date.now();
  const trip: Trip = {
    id: createId("trip"),
    name: input.name.trim(),
    coverPhotoUri: input.coverPhotoUri ?? null,
    startDate: input.datesTbd ? null : input.startDate ?? null,
    endDate: input.datesTbd ? null : input.endDate ?? null,
    datesTbd: Boolean(input.datesTbd),
    status: "planning",
    inviteCode: generateInviteCode(),
    ownerId: input.owner.uid,
    members: [{ ...input.owner, role: "owner", joinedAt: now }],
    legs: input.legs ?? [],
    balances: [],
    budgetEstimates: {},
    createdAt: now,
    updatedAt: now,
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({ ...db, trips: [trip, ...db.trips] }));
    await syncAgendaFromTrip(trip, []);
    return trip;
  }

  if (input.owner.uid.startsWith("local_")) {
    throw new Error(
      "Not signed into Firebase yet. Reload the app, wait for sign-in, then create the trip."
    );
  }

  await setDoc(doc(getDb(), "trips", trip.id), {
    ...trip,
    memberIds: trip.members.map((m) => m.uid),
  });
  await syncAgendaFromTrip(trip, []);
  return trip;
}

export async function joinTripByCode(input: {
  code: string;
  member: Omit<TripMember, "role" | "joinedAt"> & { role?: MemberRole };
}): Promise<Trip> {
  const code = input.code.trim().toUpperCase();

  if (!isFirebaseConfigured) {
    let joined: Trip | null = null;
    await updateLocalDb((db) => {
      const trips = db.trips.map((trip) => {
        if (trip.inviteCode !== code) return trip;
        if (trip.members.some((m) => m.uid === input.member.uid)) {
          joined = trip;
          return trip;
        }
        const next: Trip = {
          ...trip,
          members: [
            ...trip.members,
            {
              uid: input.member.uid,
              displayName: input.member.displayName,
              role: input.member.role ?? "editor",
              joinedAt: Date.now(),
            },
          ],
          updatedAt: Date.now(),
        };
        joined = next;
        return next;
      });
      return { ...db, trips };
    });
    if (!joined) throw new Error("No trip found for that invite code.");
    return joined;
  }

  const snap = await getDocs(
    query(tripsCol(), where("inviteCode", "==", code))
  );
  if (snap.empty) throw new Error("No trip found for that invite code.");
  const ref = snap.docs[0]!;
  const trip = { id: ref.id, ...(ref.data() as Omit<Trip, "id">) };
  if (trip.members.some((m) => m.uid === input.member.uid)) return trip;

  const members: TripMember[] = [
    ...trip.members,
    {
      uid: input.member.uid,
      displayName: input.member.displayName,
      role: input.member.role ?? "editor",
      joinedAt: Date.now(),
    },
  ];
  await updateDoc(ref.ref, {
    members,
    memberIds: members.map((m) => m.uid),
    updatedAt: Date.now(),
  });
  return { ...trip, members };
}

export async function refreshTripBalances(tripId: string): Promise<void> {
  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => {
      const expenses = db.expenses.filter((e) => e.tripId === tripId);
      const balances = simplifyDebts(expenses);
      return {
        ...db,
        trips: db.trips.map((t) =>
          t.id === tripId ? { ...t, balances, updatedAt: Date.now() } : t
        ),
      };
    });
    return;
  }
  // Cloud Function owns Firestore balance writes when Firebase is configured.
}
