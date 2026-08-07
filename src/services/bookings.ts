import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { syncAgendaFromTrip } from "@/services/agenda";
import { markProposalConfirmed } from "@/services/proposals";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import { getTrip, refreshTripBalances } from "@/services/trips";
import type { Booking, Comment, Proposal } from "@/types/models";

async function syncBookingAgenda(tripId: string): Promise<void> {
  const [trip, bookings] = await Promise.all([
    getTrip(tripId),
    listBookings(tripId),
  ]);
  if (trip) await syncAgendaFromTrip(trip, bookings);
}

export async function listBookings(tripId: string): Promise<Booking[]> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.bookings
      .filter((b) => b.tripId === tripId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  const snap = await getDocs(collection(getDb(), "trips", tripId, "bookings"));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, "id">) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getBooking(
  tripId: string,
  bookingId: string
): Promise<Booking | null> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return (
      db.bookings.find(
        (booking) => booking.tripId === tripId && booking.id === bookingId
      ) ?? null
    );
  }

  const snap = await getDoc(
    doc(getDb(), "trips", tripId, "bookings", bookingId)
  );
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Booking, "id">) };
}

export async function createBookingFromProposal(
  proposal: Proposal,
  extras: Partial<
    Pick<
      Booking,
      | "title"
      | "address"
      | "link"
      | "legId"
      | "fromLegId"
      | "toLegId"
      | "checkIn"
      | "checkOut"
      | "confirmationNumber"
      | "departureAt"
      | "arrivalAt"
      | "startTime"
      | "endTime"
      | "number"
      | "cost"
      | "attachments"
    >
  > = {}
): Promise<Booking> {
  const booking: Booking = {
    id: createId("book"),
    tripId: proposal.tripId,
    proposalId: proposal.id,
    expenseId: null,
    type: proposal.type,
    title: extras.title?.trim() || proposal.title,
    address: extras.address ?? proposal.address ?? null,
    link: extras.link ?? proposal.link ?? null,
    legId: extras.legId ?? proposal.legId ?? null,
    fromLegId: extras.fromLegId ?? proposal.fromLegId ?? null,
    toLegId: extras.toLegId ?? proposal.toLegId ?? null,
    confirmationNumber: extras.confirmationNumber ?? null,
    checkIn: extras.checkIn ?? null,
    checkOut: extras.checkOut ?? null,
    departureAt: extras.departureAt ?? null,
    arrivalAt: extras.arrivalAt ?? null,
    startTime: extras.startTime ?? null,
    endTime: extras.endTime ?? null,
    number: extras.number ?? null,
    cost: extras.cost ?? proposal.price ?? null,
    attachments: extras.attachments ?? proposal.attachments ?? [],
    comments: [],
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      bookings: [booking, ...db.bookings],
    }));
  } else {
    await setDoc(
      doc(getDb(), "trips", proposal.tripId, "bookings", booking.id),
      booking
    );
  }

  await markProposalConfirmed(proposal.tripId, proposal.id);
  await syncBookingAgenda(proposal.tripId);
  return booking;
}

export async function createManualBooking(
  input: Omit<Booking, "id" | "comments" | "createdAt" | "proposalId"> & {
    proposalId?: string | null;
  }
): Promise<Booking> {
  const booking: Booking = {
    ...input,
    id: createId("book"),
    proposalId: input.proposalId ?? null,
    expenseId: input.expenseId ?? null,
    comments: [],
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      bookings: [booking, ...db.bookings],
    }));
    await syncBookingAgenda(input.tripId);
    return booking;
  }

  await setDoc(
    doc(getDb(), "trips", input.tripId, "bookings", booking.id),
    booking
  );
  await syncBookingAgenda(input.tripId);
  return booking;
}

export async function updateBooking(
  tripId: string,
  bookingId: string,
  changes: Partial<
    Pick<
      Booking,
      | "title"
      | "type"
      | "address"
      | "link"
      | "legId"
      | "fromLegId"
      | "toLegId"
      | "confirmationNumber"
      | "checkIn"
      | "checkOut"
      | "departureAt"
      | "arrivalAt"
      | "startTime"
      | "endTime"
      | "number"
      | "cost"
      | "expenseId"
      | "attachments"
    >
  >
): Promise<Booking> {
  const current = await getBooking(tripId, bookingId);
  if (!current) throw new Error("Booking not found");
  const next: Booking = { ...current, ...changes };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      bookings: db.bookings.map((booking) =>
        booking.id === bookingId ? next : booking
      ),
    }));
    await syncBookingAgenda(tripId);
    return next;
  }

  await updateDoc(doc(getDb(), "trips", tripId, "bookings", bookingId), changes);
  await syncBookingAgenda(tripId);
  return next;
}

export async function removeBooking(
  tripId: string,
  bookingId: string
): Promise<void> {
  const booking = await getBooking(tripId, bookingId);
  if (!booking) throw new Error("Booking not found");

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      bookings: db.bookings.filter((item) => item.id !== bookingId),
      expenses: booking.expenseId
        ? db.expenses.filter((expense) => expense.id !== booking.expenseId)
        : db.expenses,
      proposals: booking.proposalId
        ? db.proposals.map((proposal) =>
            proposal.id === booking.proposalId
              ? { ...proposal, status: "open" }
              : proposal
          )
        : db.proposals,
    }));
    if (booking.expenseId) await refreshTripBalances(tripId);
  } else {
    const batch = writeBatch(getDb());
    batch.delete(doc(getDb(), "trips", tripId, "bookings", bookingId));
    if (booking.expenseId) {
      batch.delete(
        doc(getDb(), "trips", tripId, "expenses", booking.expenseId)
      );
    }
    if (booking.proposalId) {
      batch.update(
        doc(getDb(), "trips", tripId, "proposals", booking.proposalId),
        { status: "open" }
      );
    }
    await batch.commit();
  }

  await syncBookingAgenda(tripId);
}

export async function addBookingComment(input: {
  tripId: string;
  bookingId: string;
  authorId: string;
  authorName: string;
  body: string;
}): Promise<Booking> {
  const comment: Comment = {
    id: createId("cmt"),
    authorId: input.authorId,
    authorName: input.authorName,
    body: input.body.trim(),
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    let updated: Booking | null = null;
    await updateLocalDb((db) => ({
      ...db,
      bookings: db.bookings.map((b) => {
        if (b.id !== input.bookingId) return b;
        updated = { ...b, comments: [...b.comments, comment] };
        return updated;
      }),
    }));
    if (!updated) throw new Error("Booking not found");
    return updated;
  }

  const list = await listBookings(input.tripId);
  const current = list.find((b) => b.id === input.bookingId);
  if (!current) throw new Error("Booking not found");
  const comments = [...current.comments, comment];
  await updateDoc(
    doc(getDb(), "trips", input.tripId, "bookings", input.bookingId),
    { comments }
  );
  return { ...current, comments };
}
