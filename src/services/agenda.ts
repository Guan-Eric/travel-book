import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import type { AgendaBlock, AgendaDay } from "@/types/models";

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

export async function addAgendaBlock(input: {
  tripId: string;
  dayId: string;
  title: string;
  note?: string | null;
  timeHint?: string | null;
}): Promise<AgendaDay> {
  const days = await listAgenda(input.tripId);
  const day = days.find((d) => d.id === input.dayId);
  if (!day) throw new Error("Day not found");

  const block: AgendaBlock = {
    id: createId("blk"),
    title: input.title.trim(),
    note: input.note ?? null,
    timeHint: input.timeHint ?? null,
    order: day.blocks.length,
  };
  const next = { ...day, blocks: [...day.blocks, block] };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      agenda: db.agenda.map((d) => (d.id === input.dayId ? next : d)),
    }));
    return next;
  }

  await updateDoc(doc(getDb(), "trips", input.tripId, "agenda", input.dayId), {
    blocks: next.blocks,
  });
  return next;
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

  const next = { ...day, blocks };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      agenda: db.agenda.map((d) => (d.id === input.dayId ? next : d)),
    }));
    return next;
  }

  await updateDoc(doc(getDb(), "trips", input.tripId, "agenda", input.dayId), {
    blocks,
  });
  return next;
}
