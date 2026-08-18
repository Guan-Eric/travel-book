import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import {
  buildSplitDetails,
  ExpenseSplitFields,
} from "@/components/ExpenseSplitFields";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { buildEqualSplit } from "@/lib/balances";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
import { createExpense } from "@/services/expenses";
import { getTrip } from "@/services/trips";
import type { ExpenseCategory, SplitType, Trip } from "@/types/models";

const CATEGORY_OPTIONS: { value: ExpenseCategory; label: string }[] = [
  { value: "flights", label: "flights" },
  { value: "lodging", label: "lodging" },
  { value: "activities", label: "activities" },
  { value: "food", label: "food" },
  { value: "other", label: "other" },
];

export default function NewExpenseScreen() {
  const tripId = useTripId();
  const accent = useAccentColor();
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [payerId, setPayerId] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [shares, setShares] = useState<Record<string, string>>({});
  const [isEstimate, setIsEstimate] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTrip(tripId)
      .then((next) => {
        setTrip(next);
        if (next && user) {
          setPayerId((current) => current || user.uid);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [tripId, user]);

  async function onAddExpense() {
    if (!user || !trip || !title.trim() || !amount) {
      Alert.alert("Missing details", "Enter a title and amount.");
      return;
    }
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
      router.back();
    } catch (error) {
      Alert.alert(
        "Could not add expense",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  if (!trip) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="font-sans-bold text-xl text-ink">Trip not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas px-5"
      contentContainerClassName="pb-12 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="mb-6 font-sans text-base leading-6 text-muted">
        Log a split for the group — dinners, taxis, and anything that isn’t a
        booking.
      </Text>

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
    </ScrollView>
  );
}
