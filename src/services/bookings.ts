import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { markProposalConfirmed } from "@/services/proposals";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import type { Booking, Comment, Proposal } from "@/types/models";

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

export async function createBookingFromProposal(
  proposal: Proposal,
  extras: Partial<
    Pick<
      Booking,
      | "address"
      | "checkIn"
      | "checkOut"
      | "confirmationNumber"
      | "departureAt"
      | "arrivalAt"
      | "number"
      | "cost"
    >
  > = {}
): Promise<Booking> {
  const booking: Booking = {
    id: createId("book"),
    tripId: proposal.tripId,
    proposalId: proposal.id,
    type: proposal.type,
    title: proposal.title,
    address: extras.address ?? null,
    link: proposal.link ?? null,
    confirmationNumber: extras.confirmationNumber ?? null,
    checkIn: extras.checkIn ?? null,
    checkOut: extras.checkOut ?? null,
    departureAt: extras.departureAt ?? null,
    arrivalAt: extras.arrivalAt ?? null,
    number: extras.number ?? null,
    cost: extras.cost ?? proposal.price ?? null,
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
    comments: [],
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      bookings: [booking, ...db.bookings],
    }));
    return booking;
  }

  await setDoc(
    doc(getDb(), "trips", input.tripId, "bookings", booking.id),
    booking
  );
  return booking;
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
