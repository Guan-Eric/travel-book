import type { Expense, SimplifiedDebt } from "@/types/models";

/**
 * Simplify pairwise debts (Splitwise-style).
 * Used by Cloud Functions only for persisted balances — clients may call
 * this for optimistic UI previews, but Firestore `balances` must come from CF.
 *
 * Skips estimate expenses. Settlements are included like normal ledger entries.
 */
export function simplifyDebts(expenses: Expense[]): SimplifiedDebt[] {
  const net = new Map<string, number>();

  for (const expense of expenses) {
    if (expense.isEstimate) continue;
    net.set(expense.payerId, (net.get(expense.payerId) ?? 0) + expense.amount);
    for (const split of expense.splitDetails ?? []) {
      net.set(split.uid, (net.get(split.uid) ?? 0) - split.amount);
    }
  }

  const creditors: { uid: string; amount: number }[] = [];
  const debtors: { uid: string; amount: number }[] = [];

  for (const [uid, balance] of net) {
    const rounded = Math.round(balance * 100) / 100;
    if (rounded > 0.009) creditors.push({ uid, amount: rounded });
    else if (rounded < -0.009) debtors.push({ uid, amount: -rounded });
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const debts: SimplifiedDebt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    const amount = Math.round(pay * 100) / 100;
    if (amount > 0) {
      debts.push({
        fromUid: debtors[i].uid,
        toUid: creditors[j].uid,
        amount,
      });
    }
    debtors[i].amount = Math.round((debtors[i].amount - pay) * 100) / 100;
    creditors[j].amount = Math.round((creditors[j].amount - pay) * 100) / 100;
    if (debtors[i].amount <= 0.009) i += 1;
    if (creditors[j].amount <= 0.009) j += 1;
  }

  return debts;
}

export function buildEqualSplit(
  memberIds: string[],
  total: number
): { uid: string; amount: number }[] {
  if (memberIds.length === 0) return [];
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / memberIds.length);
  let remainder = cents - base * memberIds.length;
  return memberIds.map((uid) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return { uid, amount: (base + extra) / 100 };
  });
}

/** Net amount the user owes (positive) or is owed (negative) from simplified debts. */
export function personalBalance(
  debts: SimplifiedDebt[],
  uid: string
): number {
  let net = 0;
  for (const debt of debts) {
    if (debt.fromUid === uid) net += debt.amount;
    if (debt.toUid === uid) net -= debt.amount;
  }
  return Math.round(net * 100) / 100;
}
