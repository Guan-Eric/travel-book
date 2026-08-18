import {
  collection,
  doc,
  getDocs,
  runTransaction,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import type {
  AgendaBlock,
  AgendaDay,
  Attachment,
  Booking,
  ProposalType,
  Trip,
} from "@/types/models";

function parseDate(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

function toYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateRange(start: string, end: string): string[] {
  const result: string[] = [];
  const cursor = parseDate(start);
  const finish = parseDate(end);

  while (cursor <= finish && result.length < 366) {
    result.push(toYmd(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

function dayLabel(date: string, order: number): string {
  return `Day ${order + 1} · ${parseDate(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

function bookingBlocksForDate(
  bookings: Booking[],
  date: string
): AgendaBlock[] {
  const blocks: AgendaBlock[] = [];

  for (const booking of bookings) {
    const startDate = booking.departureAt ?? booking.checkIn;
    const endDate = booking.arrivalAt ?? booking.checkOut;
    const transport = booking.type === "flight";

    if (startDate === date) {
      const prefix =
        booking.type === "hotel"
          ? "Check in"
          : transport
            ? "Depart"
            : booking.type === "food"
              ? "Reservation"
              : "Booked";
      blocks.push({
        id: `booking_${booking.id}_start`,
        title: `${prefix}: ${booking.title}`,
        note: booking.number ?? null,
        address: booking.address ?? null,
        link: booking.link ?? null,
        time: booking.startTime ?? null,
        timeHint: null,
        attachments: booking.attachments ?? [],
        sourceBookingId: booking.id,
        generated: true,
        legId: booking.legId ?? null,
        fromLegId: booking.fromLegId ?? null,
        toLegId: booking.toLegId ?? null,
        order: blocks.length,
      });
    }

    if (endDate === date && endDate !== startDate) {
      blocks.push({
        id: `booking_${booking.id}_end`,
        title: `${booking.type === "hotel" ? "Check out" : "Arrive"}: ${booking.title}`,
        note: booking.number ?? null,
        address: booking.address ?? null,
        link: booking.link ?? null,
        time: booking.endTime ?? null,
        timeHint: null,
        attachments: booking.attachments ?? [],
        sourceBookingId: booking.id,
        generated: true,
        legId: booking.legId ?? null,
        fromLegId: booking.fromLegId ?? null,
        toLegId: booking.toLegId ?? null,
        order: blocks.length,
      });
    }

    // Single-day activity/food bookings without distinct end date still show once.
    if (
      startDate === date &&
      !endDate &&
      (booking.type === "activity" || booking.type === "food")
    ) {
      // already added as start block
    }
  }

  return blocks;
}

async function writeDayBlocks(
  tripId: string,
  dayId: string,
  blocks: AgendaBlock[]
): Promise<AgendaDay> {
  if (!isFirebaseConfigured) {
    let next: AgendaDay | null = null;
    await updateLocalDb((db) => ({
      ...db,
      agenda: db.agenda.map((day) => {
        if (day.id !== dayId || day.tripId !== tripId) return day;
        next = { ...day, blocks };
        return next;
      }),
    }));
    if (!next) throw new Error("Day not found");
    return next;
  }

  const ref = doc(getDb(), "trips", tripId, "agenda", dayId);
  await updateDoc(ref, { blocks });
  const days = await listAgenda(tripId);
  const day = days.find((item) => item.id === dayId);
  if (!day) throw new Error("Day not found");
  return day;
}

export async function listAgenda(tripId: string): Promise<AgendaDay[]> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.agenda
      .filter((d) => d.tripId === tripId)
      .sort((a, b) => a.order - b.order);
  }
  const snap = await getDocs(collection(getDb(), "trips", tripId, "agenda"));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<AgendaDay, "id">) }))
    .sort((a, b) => a.order - b.order);
}

export async function getAgendaBlock(
  tripId: string,
  dayId: string,
  blockId: string
): Promise<{ day: AgendaDay; block: AgendaBlock } | null> {
  const days = await listAgenda(tripId);
  const day = days.find((item) => item.id === dayId);
  if (!day) return null;
  const block = day.blocks.find((item) => item.id === blockId);
  if (!block) return null;
  return { day, block };
}

export async function findAgendaBlock(
  tripId: string,
  blockId: string
): Promise<{ day: AgendaDay; block: AgendaBlock } | null> {
  const days = await listAgenda(tripId);
  for (const day of days) {
    const block = day.blocks.find((item) => item.id === blockId);
    if (block) return { day, block };
  }
  return null;
}

export async function createAgendaDay(input: {
  tripId: string;
  dayLabel: string;
  date?: string | null;
}): Promise<AgendaDay> {
  const existing = await listAgenda(input.tripId);
  const day: AgendaDay = {
    id: createId("day"),
    tripId: input.tripId,
    dayLabel: input.dayLabel.trim(),
    date: input.date ?? null,
    blocks: [],
    order: existing.length,
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({ ...db, agenda: [...db.agenda, day] }));
    return day;
  }

  await setDoc(doc(getDb(), "trips", input.tripId, "agenda", day.id), day);
  return day;
}

/**
 * Ensures every trip date has an agenda day and refreshes booking-derived
 * blocks. Manual blocks remain untouched.
 */
export async function syncAgendaFromTrip(
  trip: Trip,
  bookings: Booking[]
): Promise<AgendaDay[]> {
  const existing = await listAgenda(trip.id);
  if (!trip.startDate || !trip.endDate || trip.datesTbd) return existing;

  const dates = dateRange(trip.startDate, trip.endDate);
  const byDate = new Map(
    existing.filter((day) => day.date).map((day) => [day.date!, day])
  );
  const synced = dates.map((date, order) => {
    const current = byDate.get(date);
    const manualBlocks =
      current?.blocks.filter((block) => !block.generated) ?? [];
    const generated = bookingBlocksForDate(bookings, date);
    const blocks = [...manualBlocks, ...generated].map((block, blockOrder) => ({
      ...block,
      order: blockOrder,
    }));

    return {
      id: current?.id ?? `day_${date}`,
      tripId: trip.id,
      dayLabel: current?.dayLabel || dayLabel(date, order),
      date,
      blocks,
      order,
    } satisfies AgendaDay;
  });

  if (!isFirebaseConfigured) {
    const dateSet = new Set(dates);
    await updateLocalDb((db) => ({
      ...db,
      agenda: [
        ...db.agenda.filter(
          (day) => day.tripId !== trip.id || !day.date || !dateSet.has(day.date)
        ),
        ...synced,
      ],
    }));
    return synced;
  }

  await Promise.all(
    synced.map((day) =>
      setDoc(doc(getDb(), "trips", trip.id, "agenda", day.id), day)
    )
  );
  return synced;
}

/** Sorts timed blocks first (ascending), then untimed blocks by order. */
export function sortBlocksByTime(blocks: AgendaBlock[]): AgendaBlock[] {
  const minutes = (block: AgendaBlock) => {
    if (!block.time) return Number.MAX_SAFE_INTEGER;
    const [h, m] = block.time.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  return blocks
    .slice()
    .sort(
      (a, b) =>
        minutes(a) - minutes(b) ||
        a.order - b.order ||
        (a.createdAt ?? 0) - (b.createdAt ?? 0)
    );
}

export async function addAgendaBlock(input: {
  tripId: string;
  dayId: string;
  title: string;
  type?: ProposalType | null;
  note?: string | null;
  time?: string | null;
  timeHint?: string | null;
  address?: string | null;
  link?: string | null;
  attachments?: Attachment[];
}): Promise<AgendaDay> {
  const days = await listAgenda(input.tripId);
  const day = days.find((d) => d.id === input.dayId);
  if (!day) throw new Error("Day not found");

  const now = Date.now();
  const block: AgendaBlock = {
    id: createId("blk"),
    title: input.title.trim(),
    type: input.type ?? null,
    note: input.note ?? null,
    time: input.time ?? null,
    timeHint: input.timeHint ?? null,
    address: input.address ?? null,
    link: input.link ?? null,
    attachments: input.attachments ?? [],
    order: day.blocks.length,
    createdAt: now,
    updatedAt: now,
  };
  return writeDayBlocks(input.tripId, input.dayId, [...day.blocks, block]);
}

export async function updateAgendaBlock(input: {
  tripId: string;
  dayId: string;
  blockId: string;
  changes: Partial<
    Pick<
      AgendaBlock,
      "title" | "type" | "note" | "time" | "address" | "link" | "attachments"
    >
  >;
}): Promise<AgendaBlock> {
  if (isFirebaseConfigured) {
    const ref = doc(getDb(), "trips", input.tripId, "agenda", input.dayId);
    return runTransaction(getDb(), async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error("Day not found");
      const day = snap.data() as AgendaDay;
      const index = day.blocks.findIndex((block) => block.id === input.blockId);
      if (index < 0) throw new Error("Activity not found");
      const current = day.blocks[index]!;
      if (current.generated) {
        throw new Error("Edit the booking to change this activity.");
      }
      const nextBlock: AgendaBlock = {
        ...current,
        ...input.changes,
        title: input.changes.title?.trim() || current.title,
        note:
          input.changes.note === undefined
            ? current.note
            : input.changes.note?.trim() || null,
        address:
          input.changes.address === undefined
            ? current.address
            : input.changes.address?.trim() || null,
        link:
          input.changes.link === undefined
            ? current.link
            : input.changes.link?.trim() || null,
        updatedAt: Date.now(),
      };
      const blocks = day.blocks.slice();
      blocks[index] = nextBlock;
      tx.update(ref, { blocks });
      return nextBlock;
    });
  }

  const found = await getAgendaBlock(input.tripId, input.dayId, input.blockId);
  if (!found) throw new Error("Activity not found");
  if (found.block.generated) {
    throw new Error("Edit the booking to change this activity.");
  }
  const nextBlock: AgendaBlock = {
    ...found.block,
    ...input.changes,
    title: input.changes.title?.trim() || found.block.title,
    note:
      input.changes.note === undefined
        ? found.block.note
        : input.changes.note?.trim() || null,
    address:
      input.changes.address === undefined
        ? found.block.address
        : input.changes.address?.trim() || null,
    link:
      input.changes.link === undefined
        ? found.block.link
        : input.changes.link?.trim() || null,
    updatedAt: Date.now(),
  };
  await writeDayBlocks(
    input.tripId,
    input.dayId,
    found.day.blocks.map((block) =>
      block.id === input.blockId ? nextBlock : block
    )
  );
  return nextBlock;
}

export async function deleteAgendaBlock(input: {
  tripId: string;
  dayId: string;
  blockId: string;
}): Promise<void> {
  if (isFirebaseConfigured) {
    const ref = doc(getDb(), "trips", input.tripId, "agenda", input.dayId);
    await runTransaction(getDb(), async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error("Day not found");
      const day = snap.data() as AgendaDay;
      const block = day.blocks.find((item) => item.id === input.blockId);
      if (!block) throw new Error("Activity not found");
      if (block.generated) {
        throw new Error("Remove the booking to clear this activity.");
      }
      tx.update(ref, {
        blocks: day.blocks.filter((item) => item.id !== input.blockId),
      });
    });
    return;
  }

  const found = await getAgendaBlock(input.tripId, input.dayId, input.blockId);
  if (!found) throw new Error("Activity not found");
  if (found.block.generated) {
    throw new Error("Remove the booking to clear this activity.");
  }
  await writeDayBlocks(
    input.tripId,
    input.dayId,
    found.day.blocks.filter((block) => block.id !== input.blockId)
  );
}

export async function reorderAgendaBlocks(input: {
  tripId: string;
  dayId: string;
  blockIds: string[];
}): Promise<AgendaDay> {
  const days = await listAgenda(input.tripId);
  const day = days.find((d) => d.id === input.dayId);
  if (!day) throw new Error("Day not found");

  const byId = new Map(day.blocks.map((b) => [b.id, b]));
  const blocks = input.blockIds
    .map((id, order) => {
      const block = byId.get(id);
      return block ? { ...block, order } : null;
    })
    .filter(Boolean) as AgendaBlock[];

  return writeDayBlocks(input.tripId, input.dayId, blocks);
}
