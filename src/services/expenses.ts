import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { buildEqualSplit } from "@/lib/balances";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { readLocalDb, updateLocalDb } from "@/services/localStore";
import { refreshTripBalances } from "@/services/trips";
import type {
  Comment,
  Expense,
  ExpenseCategory,
  ExpenseKind,
  SplitDetail,
  SplitType,
} from "@/types/models";

export async function listExpenses(tripId: string): Promise<Expense[]> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return db.expenses
      .filter((e) => e.tripId === tripId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }
  const snap = await getDocs(collection(getDb(), "trips", tripId, "expenses"));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, "id">) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function createExpense(input: {
  tripId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  payerId: string;
  payerName: string;
  memberIds: string[];
  splitType: SplitType;
  splitDetails?: SplitDetail[];
  isEstimate?: boolean;
  kind?: ExpenseKind;
  createdBy: string;
  currency?: string;
  sourceBookingId?: string | null;
}): Promise<Expense> {
  let splitDetails = input.splitDetails;
  if (!splitDetails || input.splitType === "equal") {
    splitDetails = buildEqualSplit(input.memberIds, input.amount);
  }

  const expense: Expense = {
    id: createId("exp"),
    tripId: input.tripId,
    title: input.title.trim(),
    amount: input.amount,
    currency: input.currency ?? "USD",
    category: input.category,
    kind: input.kind ?? "expense",
    payerId: input.payerId,
    payerName: input.payerName,
    splitType: input.splitType,
    splitDetails,
    isEstimate: Boolean(input.isEstimate),
    comments: [],
    createdAt: Date.now(),
    createdBy: input.createdBy,
    sourceBookingId: input.sourceBookingId ?? null,
  };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      expenses: [expense, ...db.expenses],
    }));
    await refreshTripBalances(input.tripId);
    return expense;
  }

  await setDoc(
    doc(getDb(), "trips", input.tripId, "expenses", expense.id),
    expense
  );
  // Balances recomputed by Cloud Function on write.
  return expense;
}

/**
 * Record that `fromUid` paid `toUid` `amount` to settle debt.
 * Ledger: payer = who paid cash; sole split = recipient.
 */
export async function createSettlement(input: {
  tripId: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  amount: number;
  createdBy: string;
}): Promise<Expense> {
  const amount = Math.round(input.amount * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a valid payment amount.");
  }
  if (input.fromUid === input.toUid) {
    throw new Error("Cannot settle with yourself.");
  }

  return createExpense({
    tripId: input.tripId,
    title: `Payment: ${input.fromName} → ${input.toName}`,
    amount,
    category: "other",
    kind: "settlement",
    payerId: input.fromUid,
    payerName: input.fromName,
    memberIds: [input.toUid],
    splitType: "itemized",
    splitDetails: [
      {
        uid: input.toUid,
        amount,
        label: "Settlement",
      },
    ],
    isEstimate: false,
    createdBy: input.createdBy,
  });
}

export async function getExpense(
  tripId: string,
  expenseId: string
): Promise<Expense | null> {
  if (!isFirebaseConfigured) {
    const db = await readLocalDb();
    return (
      db.expenses.find(
        (expense) => expense.tripId === tripId && expense.id === expenseId
      ) ?? null
    );
  }
  const snap = await getDoc(
    doc(getDb(), "trips", tripId, "expenses", expenseId)
  );
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Expense, "id">) };
}

export async function updateExpense(
  tripId: string,
  expenseId: string,
  changes: Partial<
    Pick<
      Expense,
      | "title"
      | "amount"
      | "category"
      | "payerId"
      | "payerName"
      | "splitType"
      | "splitDetails"
    >
  >
): Promise<Expense> {
  const current = await getExpense(tripId, expenseId);
  if (!current) throw new Error("Expense not found");
  const next = { ...current, ...changes };

  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      expenses: db.expenses.map((expense) =>
        expense.id === expenseId ? next : expense
      ),
    }));
    await refreshTripBalances(tripId);
    return next;
  }

  await updateDoc(doc(getDb(), "trips", tripId, "expenses", expenseId), changes);
  return next;
}

export async function deleteExpense(
  tripId: string,
  expenseId: string
): Promise<void> {
  if (!isFirebaseConfigured) {
    await updateLocalDb((db) => ({
      ...db,
      expenses: db.expenses.filter((expense) => expense.id !== expenseId),
    }));
    await refreshTripBalances(tripId);
    return;
  }
  await deleteDoc(doc(getDb(), "trips", tripId, "expenses", expenseId));
}

export async function addExpenseComment(input: {
  tripId: string;
  expenseId: string;
  authorId: string;
  authorName: string;
  body: string;
}): Promise<Expense> {
  const comment: Comment = {
    id: createId("cmt"),
    authorId: input.authorId,
    authorName: input.authorName,
    body: input.body.trim(),
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    let updated: Expense | null = null;
    await updateLocalDb((db) => ({
      ...db,
      expenses: db.expenses.map((e) => {
        if (e.id !== input.expenseId) return e;
        updated = { ...e, comments: [...e.comments, comment] };
        return updated;
      }),
    }));
    if (!updated) throw new Error("Expense not found");
    return updated;
  }

  const list = await listExpenses(input.tripId);
  const current = list.find((e) => e.id === input.expenseId);
  if (!current) throw new Error("Expense not found");
  const comments = [...current.comments, comment];
  await updateDoc(
    doc(getDb(), "trips", input.tripId, "expenses", input.expenseId),
    { comments }
  );
  return { ...current, comments };
}

export function categoryTotals(expenses: Expense[]) {
  const actual: Partial<Record<ExpenseCategory, number>> = {};
  const estimated: Partial<Record<ExpenseCategory, number>> = {};
  for (const e of expenses) {
    if ((e.kind ?? "expense") === "settlement") continue;
    const bucket = e.isEstimate ? estimated : actual;
    bucket[e.category] = (bucket[e.category] ?? 0) + e.amount;
  }
  return { actual, estimated };
}
