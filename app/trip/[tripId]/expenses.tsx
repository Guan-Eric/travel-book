import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import {
  addExpenseComment,
  categoryTotals,
  createExpense,
  listExpenses,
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

          <View className="mt-4 border-t border-line pt-3">
            {e.comments.map((c) => (
              <Text key={c.id} className="mb-2 font-sans text-sm text-ink">
                <Text className="font-sans-medium">{c.authorName}: </Text>
                {c.body}
              </Text>
            ))}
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
