import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import type {
  Attachment,
  Comment,
  Proposal,
  ProposalType,
  VoteValue,
} from "@/types/models";

function proposalsCol(tripId: string) {
  return collection(getDb(), "trips", tripId, "proposals");
}

function proposalRef(tripId: string, proposalId: string) {
  return doc(getDb(), "trips", tripId, "proposals", proposalId);
}

export async function listProposals(tripId: string): Promise<Proposal[]> {
  if (!tripId) return [];

  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.proposals
      .filter((p) => p.tripId === tripId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  const snap = await getDocs(proposalsCol(tripId));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Proposal, "id">) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getProposal(
  tripId: string,
  proposalId: string
): Promise<Proposal | null> {
  if (!tripId || !proposalId) return null;

  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.proposals.find((p) => p.id === proposalId && p.tripId === tripId) ?? null;
  }

  const snap = await getDoc(proposalRef(tripId, proposalId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Proposal, "id">) };
}

export async function createProposal(input: {
  tripId: string;
  type: ProposalType;
  title: string;
  link?: string | null;
  address?: string | null;
  legId?: string | null;
  fromLegId?: string | null;
  toLegId?: string | null;
  price?: number | null;
  photoUri?: string | null;
  noteImageUris?: string[];
  attachments?: Attachment[];
  notes?: string | null;
  createdBy: string;
  createdByName: string;
}): Promise<Proposal> {
  if (!input.tripId?.trim()) {
    throw new Error("Missing trip id — open the trip again and retry.");
  }
  if (!input.createdBy?.trim()) {
    throw new Error("Not signed in — wait for auth, then retry.");
  }
  if (input.createdBy.startsWith("local_") && isFirebaseConfigured) {
    throw new Error(
      "Still using a local session. Sign in with your account, then try again."
    );
  }

  const proposal: Proposal = {
    id: createId("prop"),
    tripId: input.tripId,
    type: input.type,
    title: input.title.trim(),
    link: input.link?.trim() || null,
    address: input.address?.trim() || null,
    legId: input.legId?.trim() || null,
    fromLegId: input.fromLegId?.trim() || null,
    toLegId: input.toLegId?.trim() || null,
    price:
      input.price != null && !Number.isNaN(input.price) ? input.price : null,
    photoUri: input.photoUri ?? null,
    noteImageUris: input.noteImageUris ?? [],
    attachments: input.attachments ?? [],
    notes: input.notes?.trim() || null,
    createdBy: input.createdBy,
    createdByName: input.createdByName,
    votes: [],
    comments: [],
    status: "open",
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      proposals: [proposal, ...db.proposals],
    }));
    return proposal;
  }

  const payload = {
    id: proposal.id,
    tripId: proposal.tripId,
    type: proposal.type,
    title: proposal.title,
    link: proposal.link,
    address: proposal.address,
    legId: proposal.legId,
    fromLegId: proposal.fromLegId,
    toLegId: proposal.toLegId,
    price: proposal.price,
    photoUri: proposal.photoUri,
    noteImageUris: proposal.noteImageUris,
    attachments: proposal.attachments,
    notes: proposal.notes,
    createdBy: proposal.createdBy,
    createdByName: proposal.createdByName,
    votes: [] as Proposal["votes"],
    comments: [] as Proposal["comments"],
    status: proposal.status,
    createdAt: proposal.createdAt,
  };

  const ref = proposalRef(input.tripId, proposal.id);
  await setDoc(ref, payload);

  const verify = await getDoc(ref);
  if (!verify.exists()) {
    throw new Error(
      "Proposal write did not persist to Firestore. Check your connection and security rules."
    );
  }

  return proposal;
}

export async function castVote(input: {
  tripId: string;
  proposalId: string;
  uid: string;
  value: VoteValue;
}): Promise<Proposal> {
  const apply = (proposal: Proposal): Proposal => {
    const existing = proposal.votes.find((v) => v.uid === input.uid);
    // Heart toggle: tapping love again removes the like.
    if (input.value === "love" && existing?.value === "love") {
      return {
        ...proposal,
        votes: proposal.votes.filter((v) => v.uid !== input.uid),
      };
    }
    const votes = proposal.votes.filter((v) => v.uid !== input.uid);
    votes.push({ uid: input.uid, value: input.value });
    return { ...proposal, votes };
  };

  if (!isFirebaseConfigured) {
    let updated: Proposal | null = null;
    await updateLocalDb((db) => ({
      ...db,
      proposals: db.proposals.map((p) => {
        if (p.id !== input.proposalId) return p;
        updated = apply(p);
        return updated;
      }),
    }));
    if (!updated) throw new Error("Proposal not found");
    return updated;
  }

  const current = await getProposal(input.tripId, input.proposalId);
  if (!current) throw new Error("Proposal not found");
  const next = apply(current);
  await updateDoc(proposalRef(input.tripId, input.proposalId), {
    votes: next.votes,
  });
  return next;
}

export async function updateProposal(
  tripId: string,
  proposalId: string,
  changes: Partial<
    Pick<
      Proposal,
      | "type"
      | "title"
      | "link"
      | "address"
      | "legId"
      | "fromLegId"
      | "toLegId"
      | "price"
      | "notes"
      | "noteImageUris"
      | "attachments"
    >
  >
): Promise<Proposal> {
  const current = await getProposal(tripId, proposalId);
  if (!current) throw new Error("Proposal not found");
  const sanitized = {
    ...changes,
    title: changes.title?.trim() || current.title,
    link:
      changes.link === undefined ? current.link : changes.link?.trim() || null,
    address:
      changes.address === undefined
        ? current.address
        : changes.address?.trim() || null,
    legId:
      changes.legId === undefined
        ? current.legId
        : changes.legId?.trim() || null,
    fromLegId:
      changes.fromLegId === undefined
        ? current.fromLegId
        : changes.fromLegId?.trim() || null,
    toLegId:
      changes.toLegId === undefined
        ? current.toLegId
        : changes.toLegId?.trim() || null,
    notes:
      changes.notes === undefined
        ? current.notes
        : changes.notes?.trim() || null,
    price:
      changes.price === undefined || Number.isNaN(changes.price)
        ? current.price
        : changes.price,
  };
  const next: Proposal = { ...current, ...sanitized };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      proposals: db.proposals.map((proposal) =>
        proposal.id === proposalId ? next : proposal
      ),
    }));
    return next;
  }

  await updateDoc(proposalRef(tripId, proposalId), sanitized);
  return next;
}

export async function addProposalComment(input: {
  tripId: string;
  proposalId: string;
  authorId: string;
  authorName: string;
  body: string;
}): Promise<Proposal> {
  const comment: Comment = {
    id: createId("cmt"),
    authorId: input.authorId,
    authorName: input.authorName,
    body: input.body.trim(),
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    let updated: Proposal | null = null;
    await updateLocalDb((db) => ({
      ...db,
      proposals: db.proposals.map((p) => {
        if (p.id !== input.proposalId) return p;
        updated = { ...p, comments: [...p.comments, comment] };
        return updated;
      }),
    }));
    if (!updated) throw new Error("Proposal not found");
    return updated;
  }

  const current = await getProposal(input.tripId, input.proposalId);
  if (!current) throw new Error("Proposal not found");
  const comments = [...current.comments, comment];
  await updateDoc(proposalRef(input.tripId, input.proposalId), { comments });
  return { ...current, comments };
}

export async function markProposalConfirmed(
  tripId: string,
  proposalId: string
): Promise<void> {
  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      proposals: db.proposals.map((p) =>
        p.id === proposalId ? { ...p, status: "confirmed" } : p
      ),
    }));
    return;
  }
  await updateDoc(proposalRef(tripId, proposalId), {
    status: "confirmed",
  });
}

export async function reopenProposal(
  tripId: string,
  proposalId: string
): Promise<void> {
  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      proposals: db.proposals.map((proposal) =>
        proposal.id === proposalId
          ? { ...proposal, status: "open" }
          : proposal
      ),
    }));
    return;
  }
  await updateDoc(proposalRef(tripId, proposalId), { status: "open" });
}
