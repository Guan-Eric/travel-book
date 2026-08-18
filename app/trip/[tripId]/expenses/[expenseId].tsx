import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import {
  buildSplitDetails,
  ExpenseSplitFields,
} from "@/components/ExpenseSplitFields";
import { CommentList } from "@/components/CommentList";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { paramToString, useTripId } from "@/hooks/useTripId";
import { buildEqualSplit } from "@/lib/balances";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
import { updateBooking } from "@/services/bookings";
import {
  addExpenseComment,
  deleteExpense,
  getExpense,
  updateExpense,
} from "@/services/expenses";
import { getTrip } from "@/services/trips";
import type {
  Expense,
  ExpenseCategory,
  SplitType,
  Trip,
} from "@/types/models";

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

export default function ExpenseDetailScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const params = useLocalSearchParams<{ expenseId?: string | string[] }>();
  const expenseId = paramToString(params.expenseId);
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState<ExpenseCategory>("other");
  const [editPayerId, setEditPayerId] = useState("");
  const [editSplitType, setEditSplitType] = useState<SplitType>("equal");
  const [editShares, setEditShares] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!expenseId) return;
    const [nextTrip, nextExpense] = await Promise.all([
      getTrip(tripId),
      getExpense(tripId, expenseId),
    ]);
    setTrip(nextTrip);
    setExpense(nextExpense);
  }, [expenseId, tripId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(console.error)
        .finally(() => setLoading(false));
    }, [load])
  );

  function beginEditing() {
    if (!expense || isSettlement(expense)) return;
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
    setEditing(true);
  }

  async function saveEdits() {
    if (!expense || !trip) return;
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
      const updated = await updateExpense(trip.id, expense.id, {
        title: editTitle,
        amount: nextAmount,
        category: editCategory,
        payerId: payer.uid,
        payerName: payer.displayName,
        splitType: editSplitType,
        splitDetails,
      });
      if (expense.sourceBookingId) {
        await updateBooking(trip.id, expense.sourceBookingId, {
          title: editTitle,
          cost: nextAmount,
        });
      }
      setExpense(updated);
      setEditing(false);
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

  function onDelete() {
    if (!trip || !expense) return;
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
              router.back();
            } catch (error) {
              Alert.alert(
                "Could not delete",
                error instanceof Error ? error.message : "Unknown error"
              );
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  if (!expense) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Text className="font-sans-bold text-xl text-ink">
          Expense not found
        </Text>
      </View>
    );
  }

  const settlement = isSettlement(expense);

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        {editing && trip && !settlement ? (
          <View className="rounded-panel border border-accent bg-card p-4">
            <Text className="mb-4 font-sans-bold text-xl text-ink">
              Edit expense
            </Text>
            {expense.sourceBookingId ? (
              <Text className="mb-4 font-sans text-sm text-muted">
                Linked to a booking. Amount and title changes update both.
              </Text>
            ) : null}
            <Field label="Title" value={editTitle} onChangeText={setEditTitle} />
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
                onPress={saveEdits}
              />
              <Button
                label="Cancel"
                variant="ghost"
                onPress={() => setEditing(false)}
              />
            </View>
          </View>
        ) : (
          <>
            <Text className="font-sans text-xs uppercase tracking-wide text-muted">
              {settlement ? "Payment" : expense.category}
              {expense.isEstimate ? " · estimate" : ""}
            </Text>
            <Text className="mt-2 font-sans-bold text-3xl text-ink">
              {expense.title}
            </Text>
            <Text className="mt-2 font-sans-medium text-xl text-ink">
              ${expense.amount.toFixed(2)}
            </Text>
            {!settlement ? (
              <Text className="mt-2 font-sans text-base text-muted">
                Paid by {expense.payerName} · split {expense.splitType} across{" "}
                {expense.splitDetails.length} people
              </Text>
            ) : null}
            {expense.sourceBookingId ? (
              <Text className="mt-2 font-sans text-xs uppercase tracking-wide text-accent">
                Linked booking
              </Text>
            ) : null}

            <View className="mt-5 gap-2">
              {!settlement ? (
                <Button
                  label="Edit expense"
                  variant="secondary"
                  onPress={beginEditing}
                  disabled={saving}
                />
              ) : null}
              <Button
                label={settlement ? "Delete payment" : "Delete expense"}
                variant="ghost"
                onPress={onDelete}
                disabled={saving}
              />
            </View>

            {!settlement ? (
              <>
                <Text className="mb-3 mt-8 font-sans-medium text-sm uppercase tracking-wide text-muted">
                  Discussion
                </Text>
                <CommentList comments={expense.comments} />
                <Field
                  label="Add a comment"
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Note for the group"
                  multiline
                  variant="box"
                />
                <Button
                  label={saving ? "Posting…" : "Post comment"}
                  disabled={saving || !comment.trim() || !user}
                  onPress={async () => {
                    if (!user || !expenseId || !comment.trim()) return;
                    setSaving(true);
                    try {
                      await addExpenseComment({
                        tripId,
                        expenseId,
                        authorId: user.uid,
                        authorName: user.displayName,
                        body: comment,
                      });
                      setComment("");
                      await load();
                    } catch (error) {
                      Alert.alert(
                        "Could not comment",
                        error instanceof Error ? error.message : "Unknown error"
                      );
                    } finally {
                      setSaving(false);
                    }
                  }}
                />
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </>
  );
}
