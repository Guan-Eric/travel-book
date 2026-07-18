import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  buildSplitDetails,
  ExpenseSplitFields,
} from "@/components/ExpenseSplitFields";
import { CommentList } from "@/components/CommentList";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { buildEqualSplit } from "@/lib/balances";
import { useAuth } from "@/providers/AuthProvider";
import { updateBooking } from "@/services/bookings";
import {
  addExpenseComment,
  categoryTotals,
  createExpense,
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

const SPLIT_OPTIONS: { value: SplitType; label: string }[] = [
  { value: "equal", label: "Equal split" },
  { value: "percent", label: "Custom %" },
  { value: "itemized", label: "Itemized" },
];

export default function ExpensesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [splitType, setSplitType] = useState<SplitType>("equal");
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

  const load = useCallback(async () => {
    if (!tripId) return;
    const [t, e] = await Promise.all([getTrip(tripId), listExpenses(tripId)]);
    setTrip(t);
    setExpenses(e);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  const totals = categoryTotals(expenses);

  function beginEditing(expense: Expense) {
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
    }
  }

  return (
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Add expenses and split equally (custom % / itemized fields ready in the
        model). Balances update from the ledger — never guess from the UI alone.
      </Text>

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
              trip.members.find((m) => m.uid === b.fromUid)?.displayName ?? "Someone";
            const to =
              trip.members.find((m) => m.uid === b.toUid)?.displayName ?? "Someone";
            return (
              <Text key={`${b.fromUid}-${b.toUid}-${idx}`} className="mt-2 font-sans text-base text-ink">
                {from} owes {to} ${b.amount.toFixed(2)}
              </Text>
            );
          })}
        </View>
      ) : null}

      <View className="mb-6 rounded-panel border border-line bg-card p-4">
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="Dinner" />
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
        <SelectField
          label="Split type"
          value={splitType}
          options={SPLIT_OPTIONS}
          onChange={setSplitType}
        />
        {splitType !== "equal" ? (
          <Text className="mb-3 font-sans text-sm text-muted">
            {splitType === "percent"
              ? "Custom % splits use equal shares for now — editable splits come next."
              : "Itemized splits use equal shares for now — line items come next."}
          </Text>
        ) : null}        <View className="mb-4">
          <Button
            label={isEstimate ? "Estimate ✓" : "Mark as estimate"}
            variant={isEstimate ? "primary" : "secondary"}
            onPress={() => setIsEstimate((v) => !v)}
          />
        </View>
        <Button
          label="Add expense"
          onPress={async () => {
            if (!user || !trip || !tripId || !title.trim() || !amount) return;
            await createExpense({
              tripId,
              title,
              amount: Number(amount),
              category,
              payerId: user.uid,
              payerName: user.displayName,
              memberIds: trip.members.map((m) => m.uid),
              splitType,
              isEstimate,
              createdBy: user.uid,
            });
            setTitle("");
            setAmount("");
            setIsEstimate(false);
            await load();
          }}
        />
      </View>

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
            <Button label="Save expense" onPress={saveExpenseEdits} />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={() => setEditingExpense(null)}
            />
          </View>
        </View>
      ) : null}

      {expenses.map((e) => (
        <View key={e.id} className="mb-4 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans text-xs uppercase tracking-wide text-muted">
            {e.category}
            {e.isEstimate ? " · estimate" : ""}
          </Text>
          <Text className="mt-1 font-display text-xl text-ink">{e.title}</Text>
          <Text className="mt-1 font-sans text-base text-ink">
            ${e.amount.toFixed(2)} · paid by {e.payerName}
          </Text>
          <Text className="mt-1 font-sans text-sm text-muted">
            Split {e.splitType} across {e.splitDetails.length} people
          </Text>
          {e.sourceBookingId ? (
            <Text className="mt-1 font-sans text-xs uppercase tracking-wide text-accent">
              Linked booking
            </Text>
          ) : null}
          <View className="mt-3">
            <Button
              label="Edit expense & split"
              variant="secondary"
              onPress={() => beginEditing(e)}
            />
          </View>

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
        </View>
      ))}
    </ScrollView>
  );
}
