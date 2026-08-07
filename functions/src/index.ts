import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { simplifyDebts } from "./balances";
export { resolveAddressFromLink } from "./places";
export { previewLink } from "./preview";

initializeApp();
const db = getFirestore();

/**
 * Recompute trip.balances whenever any expense under the trip changes.
 * Clients must not write balances directly (enforced in security rules).
 */
export const recomputeBalancesOnExpenseWrite = onDocumentWritten(
  "trips/{tripId}/expenses/{expenseId}",
  async (event) => {
    const tripId = event.params.tripId as string;
    const expensesSnap = await db.collection("trips").doc(tripId).collection("expenses").get();
    const expenses = expensesSnap.docs.map((d) => d.data() as {
      payerId: string;
      amount: number;
      splitDetails: { uid: string; amount: number }[];
      isEstimate?: boolean;
      kind?: "expense" | "settlement";
    });
    const balances = simplifyDebts(expenses);
    await db.collection("trips").doc(tripId).update({
      balances,
      updatedAt: Date.now(),
    });
  }
);
