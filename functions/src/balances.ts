type ExpenseSplit = { uid: string; amount: number };

type ExpenseDoc = {
  payerId: string;
  amount: number;
  splitDetails: ExpenseSplit[];
  isEstimate?: boolean;
  kind?: "expense" | "settlement";
};

type SimplifiedDebt = {
  fromUid: string;
  toUid: string;
  amount: number;
};

/** Mirrors src/lib/balances.ts — keep in sync. */
export function simplifyDebts(expenses: ExpenseDoc[]): SimplifiedDebt[] {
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
