import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { simplifyDebts } from "@/lib/balances";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId, generateInviteCode } from "@/lib/ids";
import { syncAgendaFromTrip } from "@/services/agenda";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import { BRAND, normalizeHex } from "@/theme/palette";
import type {
  MemberRole,
  Trip,
  TripLeg,
  TripMember,
} from "@/types/models";

function tripsCol() {
  return collection(getDb(), "trips");
}

async function deleteSubcollection(
  tripId: string,
  name: string
): Promise<void> {
  const snap = await getDocs(collection(getDb(), "trips", tripId, name));
  if (snap.empty) return;
  const batchSize = 400;
  for (let i = 0; i < snap.docs.length; i += batchSize) {
    const batch = writeBatch(getDb());
    for (const d of snap.docs.slice(i, i + batchSize)) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }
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

/** Backfill memberIds used by Storage security rules (firestore.get). */
export async function ensureTripMemberIds(tripId: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const ref = doc(getDb(), "trips", tripId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const data = snap.data() as {
    memberIds?: string[];
    members?: TripMember[];
  };
  if (Array.isArray(data.memberIds) && data.memberIds.length > 0) return;
  const ids = (data.members ?? []).map((m) => m.uid).filter(Boolean);
  if (ids.length === 0) return;
  await updateDoc(ref, { memberIds: ids });
}

export async function createTrip(input: {
  name: string;
  owner: TripMember;
  startDate?: string | null;
  endDate?: string | null;
  datesTbd?: boolean;
  coverPhotoUri?: string | null;
  accentColor?: string | null;
  legs?: TripLeg[];
}): Promise<Trip> {
  const now = Date.now();
  const trip: Trip = {
    id: createId("trip"),
    name: input.name.trim(),
    coverPhotoUri: input.coverPhotoUri ?? null,
    accentColor: normalizeHex(input.accentColor) ?? BRAND.accent,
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

export async function leaveTrip(tripId: string, uid: string): Promise<void> {
  const trip = await getTrip(tripId);
  if (!trip) throw new Error("Trip not found.");
  if (trip.ownerId === uid) {
    throw new Error("Owners can’t leave. Delete the trip instead.");
  }
  if (!trip.members.some((m) => m.uid === uid)) {
    throw new Error("You’re not a member of this trip.");
  }

  const members = trip.members.filter((m) => m.uid !== uid);
  const memberIds = members.map((m) => m.uid);
  const updatedAt = Date.now();

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      trips: db.trips.map((t) =>
        t.id === tripId ? { ...t, members, updatedAt } : t
      ),
    }));
    return;
  }

  await updateDoc(doc(getDb(), "trips", tripId), {
    members,
    memberIds,
    updatedAt,
  });
}

export async function deleteTrip(tripId: string, uid: string): Promise<void> {
  const trip = await getTrip(tripId);
  if (!trip) throw new Error("Trip not found.");
  if (trip.ownerId !== uid) {
    throw new Error("Only the trip owner can delete this trip.");
  }

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      trips: db.trips.filter((t) => t.id !== tripId),
      expenses: db.expenses.filter((e) => e.tripId !== tripId),
      bookings: db.bookings.filter((b) => b.tripId !== tripId),
      agenda: db.agenda.filter((a) => a.tripId !== tripId),
      proposals: db.proposals.filter((p) => p.tripId !== tripId),
    }));
    return;
  }

  await Promise.all([
    deleteSubcollection(tripId, "expenses"),
    deleteSubcollection(tripId, "bookings"),
    deleteSubcollection(tripId, "agenda"),
    deleteSubcollection(tripId, "proposals"),
    deleteSubcollection(tripId, "memberPrefs"),
  ]);
  await deleteDoc(doc(getDb(), "trips", tripId));
}

export async function updateTrip(
  tripId: string,
  changes: Partial<
    Pick<
      Trip,
      | "name"
      | "startDate"
      | "endDate"
      | "datesTbd"
      | "legs"
      | "coverPhotoUri"
      | "accentColor"
    >
  >
): Promise<Trip> {
  const existing = await getTrip(tripId);
  if (!existing) throw new Error("Trip not found.");

  const datesTbd =
    changes.datesTbd !== undefined ? changes.datesTbd : existing.datesTbd;
  const next: Trip = {
    ...existing,
    name: changes.name?.trim() || existing.name,
    coverPhotoUri:
      changes.coverPhotoUri !== undefined
        ? changes.coverPhotoUri
        : existing.coverPhotoUri,
    accentColor:
      changes.accentColor !== undefined
        ? normalizeHex(changes.accentColor) ?? BRAND.accent
        : existing.accentColor ?? BRAND.accent,
    datesTbd,
    startDate: datesTbd
      ? null
      : changes.startDate !== undefined
        ? changes.startDate
        : existing.startDate,
    endDate: datesTbd
      ? null
      : changes.endDate !== undefined
        ? changes.endDate
        : existing.endDate,
    legs: changes.legs !== undefined ? changes.legs : existing.legs,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      trips: db.trips.map((t) => (t.id === tripId ? next : t)),
    }));
    const { listBookings } = await import("@/services/bookings");
    await syncAgendaFromTrip(next, await listBookings(tripId));
    return next;
  }

  await updateDoc(doc(getDb(), "trips", tripId), {
    name: next.name,
    coverPhotoUri: next.coverPhotoUri ?? null,
    accentColor: next.accentColor ?? BRAND.accent,
    datesTbd: next.datesTbd,
    startDate: next.startDate ?? null,
    endDate: next.endDate ?? null,
    legs: next.legs,
    updatedAt: next.updatedAt,
  });
  const { listBookings } = await import("@/services/bookings");
  await syncAgendaFromTrip(next, await listBookings(tripId));
  return next;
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
