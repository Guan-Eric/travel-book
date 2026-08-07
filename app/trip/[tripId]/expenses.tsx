import { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import {
  buildSplitDetails,
  ExpenseSplitFields,
} from "@/components/ExpenseSplitFields";
import { CommentList } from "@/components/CommentList";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { buildEqualSplit, personalBalance } from "@/lib/balances";
import { useAuth } from "@/providers/AuthProvider";
import { updateBooking } from "@/services/bookings";
import {
  addExpenseComment,
  categoryTotals,
  createExpense,
  createSettlement,
  deleteExpense,
  listExpenses,
  updateExpense,
} from "@/services/expenses";
import { getTrip } from "@/services/trips";
import type { Expense, ExpenseCategory, SplitType, Trip } from "@/types/models";

const CATEGORIES: ExpenseCategory[] = [
  "flights",
  "lodging",
  "activities",
  "food",
  "other",
];

const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({
  value,
  label: value,
}));

function isSettlement(expense: Expense) {
  return (expense.kind ?? "expense") === "settlement";
}

export default function ExpensesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [payerId, setPayerId] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [shares, setShares] = useState<Record<string, string>>({});
  const [isEstimate, setIsEstimate] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] =
    useState<ExpenseCategory>("other");
  const [editPayerId, setEditPayerId] = useState("");
  const [editSplitType, setEditSplitType] =
    useState<SplitType>("equal");
  const [editShares, setEditShares] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!tripId) return;
    const [t, e] = await Promise.all([getTrip(tripId), listExpenses(tripId)]);
    setTrip(t);
    setExpenses(e);
    if (t && user && !payerId) {
      setPayerId(user.uid);
    }
  }, [tripId, user, payerId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  const totals = categoryTotals(expenses);
  const youNet = useMemo(() => {
    if (!trip || !user) return 0;
    return personalBalance(trip.balances, user.uid);
  }, [trip, user]);

  function beginEditing(expense: Expense) {
    if (isSettlement(expense)) return;
    setEditingExpense(expense);
    setEditTitle(expense.title);
    setEditAmount(String(expense.amount));
    setEditCategory(expense.category);
    setEditPayerId(expense.payerId);
    setEditSplitType(expense.splitType);
    setEditShares(
      Object.fromEntries(
        expense.splitDetails.map((detail) => [
          detail.uid,
          String(
            expense.splitType === "percent"
              ? (detail.percent ?? 0)
              : detail.amount
          ),
        ])
      )
    );
  }

  async function saveExpenseEdits() {
    if (!editingExpense || !trip) return;
    const nextAmount = Number(editAmount);
    const payer = trip.members.find((member) => member.uid === editPayerId);
    if (!payer || !Number.isFinite(nextAmount) || nextAmount <= 0) {
      Alert.alert("Invalid expense", "Enter an amount and choose who paid.");
      return;
    }

    try {
      setSaving(true);
      const splitDetails =
        editSplitType === "equal"
          ? buildEqualSplit(
              trip.members.map((member) => member.uid),
              nextAmount
            )
          : buildSplitDetails({
              members: trip.members,
              amount: nextAmount,
              splitType: editSplitType,
              shares: editShares,
            });
      if (!splitDetails) {
        throw new Error("Could not build split details.");
      }
      await updateExpense(trip.id, editingExpense.id, {
        title: editTitle,
        amount: nextAmount,
        category: editCategory,
        payerId: payer.uid,
        payerName: payer.displayName,
        splitType: editSplitType,
        splitDetails,
      });
      if (editingExpense.sourceBookingId) {
        await updateBooking(trip.id, editingExpense.sourceBookingId, {
          title: editTitle,
          cost: nextAmount,
        });
      }
      setEditingExpense(null);
      await load();
    } catch (error) {
      Alert.alert(
        "Could not update expense",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function onAddExpense() {
    if (!user || !trip || !tripId || !title.trim() || !amount) return;
    const nextAmount = Number(amount);
    const payer = trip.members.find((m) => m.uid === (payerId || user.uid));
    if (!payer || !Number.isFinite(nextAmount) || nextAmount <= 0) {
      Alert.alert("Invalid expense", "Enter an amount and choose who paid.");
      return;
    }
    try {
      setSaving(true);
      const splitDetails =
        splitType === "equal"
          ? buildEqualSplit(
              trip.members.map((m) => m.uid),
              nextAmount
            )
          : buildSplitDetails({
              members: trip.members,
              amount: nextAmount,
              splitType,
              shares,
            });
      await createExpense({
        tripId,
        title,
        amount: nextAmount,
        category,
        payerId: payer.uid,
        payerName: payer.displayName,
        memberIds: trip.members.map((m) => m.uid),
        splitType,
        splitDetails: splitDetails ?? undefined,
        isEstimate,
        createdBy: user.uid,
      });
      setTitle("");
      setAmount("");
      setShares({});
      setSplitType("equal");
      setIsEstimate(false);
      await load();
    } catch (error) {
      Alert.alert(
        "Could not add expense",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function onRecordPayment(fromUid: string, toUid: string, amt: number) {
    if (!user || !trip || !tripId) return;
    const from =
      trip.members.find((m) => m.uid === fromUid)?.displayName ?? "Someone";
    const to =
      trip.members.find((m) => m.uid === toUid)?.displayName ?? "Someone";
    Alert.alert(
      "Record payment",
      `Mark ${from} as having paid ${to} $${amt.toFixed(2)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Record",
          onPress: async () => {
            try {
              setSaving(true);
              await createSettlement({
                tripId,
                fromUid,
                fromName: from,
                toUid,
                toName: to,
                amount: amt,
                createdBy: user.uid,
              });
              await load();
            } catch (error) {
              Alert.alert(
                "Could not record payment",
                error instanceof Error ? error.message : "Unknown error"
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  async function onDeleteExpense(expense: Expense) {
    if (!trip) return;
    const label = isSettlement(expense) ? "payment" : "expense";
    Alert.alert(
      `Delete ${label}?`,
      isSettlement(expense)
        ? "This removes the payment from the ledger."
        : expense.sourceBookingId
          ? "This also unlinks the booking cost."
          : "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);
              if (expense.sourceBookingId) {
                await updateBooking(trip.id, expense.sourceBookingId, {
                  expenseId: null,
                  cost: null,
                });
              }
              await deleteExpense(trip.id, expense.id);
              if (editingExpense?.id === expense.id) setEditingExpense(null);
              await load();
            } catch (error) {
              Alert.alert(
                "Could not delete",
                error instanceof Error ? error.message : "Unknown error"
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  const balanceLabel =
    youNet > 0.009
      ? `You owe $${youNet.toFixed(2)}`
      : youNet < -0.009
        ? `You’re owed $${Math.abs(youNet).toFixed(2)}`
        : "You’re settled up";

  return (
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <View className="mb-5 rounded-panel border border-line bg-card p-4">
        <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
          Your balance
        </Text>
        <Text className="mt-2 font-display text-2xl text-ink">{balanceLabel}</Text>
      </View>

      <View className="mb-5 rounded-panel border border-line bg-card p-4">
        <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
          Category totals
        </Text>
        {CATEGORIES.map((cat) => (
          <View key={cat} className="mt-2 flex-row justify-between">
            <Text className="font-sans capitalize text-ink">{cat}</Text>
            <Text className="font-sans text-muted">
              est ${(totals.estimated[cat] ?? 0).toFixed(0)} · actual $
              {(totals.actual[cat] ?? 0).toFixed(0)}
            </Text>
          </View>
        ))}
      </View>

      {trip && trip.balances.length > 0 ? (
        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Settle up
          </Text>
          {trip.balances.map((b, idx) => {
            const from =
              trip.members.find((m) => m.uid === b.fromUid)?.displayName ??
              "Someone";
            const to =
              trip.members.find((m) => m.uid === b.toUid)?.displayName ??
              "Someone";
            return (
              <View
                key={`${b.fromUid}-${b.toUid}-${idx}`}
                className="mt-3 border-t border-line pt-3 first:border-t-0 first:pt-0"
              >
                <Text className="font-sans text-base text-ink">
                  {from} owes {to} ${b.amount.toFixed(2)}
                </Text>
                <AnimatedPressable
                  disabled={saving}
                  onPress={() => onRecordPayment(b.fromUid, b.toUid, b.amount)}
                  className="mt-2 self-start rounded-card bg-accent-soft px-3 py-2"
                >
                  <Text className="font-sans-medium text-sm text-accent">
                    Record payment
                  </Text>
                </AnimatedPressable>
              </View>
            );
          })}
        </View>
      ) : trip ? (
        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Settle up
          </Text>
          <Text className="mt-2 font-sans text-base text-muted">
            No outstanding balances.
          </Text>
        </View>
      ) : null}

      {trip ? (
        <View className="mb-6 rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-display text-xl text-ink">Add expense</Text>
          <Field
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Dinner"
          />
          <Field
            label="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
          <SelectField
            label="Category"
            value={category}
            options={CATEGORY_OPTIONS}
            onChange={setCategory}
          />
          <ExpenseSplitFields
            members={trip.members}
            payerId={payerId || user?.uid || ""}
            onPayerChange={setPayerId}
            splitType={splitType}
            onSplitTypeChange={setSplitType}
            shares={shares}
            onSharesChange={setShares}
          />
          <View className="mb-4">
            <Button
              label={isEstimate ? "Estimate ✓" : "Mark as estimate"}
              variant={isEstimate ? "primary" : "secondary"}
              onPress={() => setIsEstimate((v) => !v)}
            />
          </View>
          <Button
            label={saving ? "Saving…" : "Add expense"}
            disabled={saving}
            onPress={() => onAddExpense().catch(console.error)}
          />
        </View>
      ) : null}

      {editingExpense && trip ? (
        <View className="mb-6 rounded-panel border border-accent bg-card p-4">
          <Text className="mb-4 font-display text-xl text-ink">
            Edit expense
          </Text>
          {editingExpense.sourceBookingId ? (
            <Text className="mb-4 font-sans text-sm text-muted">
              Linked to a booking. Amount and title changes update both.
            </Text>
          ) : null}
          <Field
            label="Title"
            value={editTitle}
            onChangeText={setEditTitle}
          />
          <Field
            label="Amount"
            value={editAmount}
            onChangeText={setEditAmount}
            keyboardType="decimal-pad"
          />
          <SelectField
            label="Category"
            value={editCategory}
            options={CATEGORY_OPTIONS}
            onChange={setEditCategory}
          />
          <ExpenseSplitFields
            members={trip.members}
            payerId={editPayerId}
            onPayerChange={setEditPayerId}
            splitType={editSplitType}
            onSplitTypeChange={setEditSplitType}
            shares={editShares}
            onSharesChange={setEditShares}
          />
          <View className="gap-2">
            <Button
              label={saving ? "Saving…" : "Save expense"}
              disabled={saving}
              onPress={saveExpenseEdits}
            />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={() => setEditingExpense(null)}
            />
          </View>
        </View>
      ) : null}

      <Text className="mb-3 font-sans-medium text-sm uppercase tracking-wide text-muted">
        History
      </Text>
      {expenses.length === 0 ? (
        <Text className="font-sans text-base text-muted">
          No expenses or payments yet.
        </Text>
      ) : null}
      {expenses.map((e) => {
        const settlement = isSettlement(e);
        return (
          <View
            key={e.id}
            className="mb-4 rounded-panel border border-line bg-card p-4"
          >
            <Text className="font-sans text-xs uppercase tracking-wide text-muted">
              {settlement ? "Payment" : e.category}
              {e.isEstimate ? " · estimate" : ""}
            </Text>
            <Text className="mt-1 font-display text-xl text-ink">{e.title}</Text>
            <Text className="mt-1 font-sans text-base text-ink">
              ${e.amount.toFixed(2)}
              {settlement ? "" : ` · paid by ${e.payerName}`}
            </Text>
            {!settlement ? (
              <Text className="mt-1 font-sans text-sm text-muted">
                Split {e.splitType} across {e.splitDetails.length} people
              </Text>
            ) : null}
            {e.sourceBookingId ? (
              <Text className="mt-1 font-sans text-xs uppercase tracking-wide text-accent">
                Linked booking
              </Text>
            ) : null}
            <View className="mt-3 flex-row flex-wrap gap-2">
              {!settlement ? (
                <Button
                  label="Edit"
                  variant="secondary"
                  onPress={() => beginEditing(e)}
                />
              ) : null}
              <Button
                label="Delete"
                variant="ghost"
                onPress={() => onDeleteExpense(e)}
              />
            </View>

            {!settlement ? (
              <View className="mt-4 border-t border-line pt-3">
                <CommentList comments={e.comments} emptyLabel="No comments yet." />
                <Field
                  label="Comment"
                  value={commentDrafts[e.id] ?? ""}
                  onChangeText={(text) =>
                    setCommentDrafts((prev) => ({ ...prev, [e.id]: text }))
                  }
                />
                <Button
                  label="Post comment"
                  variant="ghost"
                  onPress={async () => {
                    if (!user || !tripId) return;
                    const body = commentDrafts[e.id]?.trim();
                    if (!body) return;
                    await addExpenseComment({
                      tripId,
                      expenseId: e.id,
                      authorId: user.uid,
                      authorName: user.displayName,
                      body,
                    });
                    setCommentDrafts((prev) => ({ ...prev, [e.id]: "" }));
                    await load();
                  }}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}
