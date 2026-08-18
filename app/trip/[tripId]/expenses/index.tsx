import { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { InsetScreen } from "@/components/InsetScreen";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { personalBalance } from "@/lib/balances";
import { typeLabel } from "@/lib/legs";
import { useAuth } from "@/providers/AuthProvider";
import { listBookings } from "@/services/bookings";
import {
  categoryTotals,
  createSettlement,
  listExpenses,
} from "@/services/expenses";
import { getTrip } from "@/services/trips";
import type { Booking, Expense, ExpenseCategory, Trip } from "@/types/models";
import { useAccentColor } from "@/providers/TripThemeProvider";

const CATEGORIES: ExpenseCategory[] = [
  "flights",
  "lodging",
  "activities",
  "food",
  "other",
];

function isSettlement(expense: Expense) {
  return (expense.kind ?? "expense") === "settlement";
}

function commentCountLabel(count: number) {
  if (count <= 0) return null;
  return count === 1 ? "1 comment" : `${count} comments`;
}

export default function ExpensesScreen() {
  const tripId = useTripId();
  const router = useRouter();
  const accent = useAccentColor();
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [saving, setSaving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);

  const load = useCallback(async () => {
    const [t, e, b] = await Promise.all([
      getTrip(tripId),
      listExpenses(tripId),
      listBookings(tripId),
    ]);
    setTrip(t);
    setExpenses(e);
    setBookings(b);
  }, [tripId]);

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

  async function onRecordPayment(fromUid: string, toUid: string, amt: number) {
    if (!user || !trip) return;
    const from =
      trip.members.find((m) => m.uid === fromUid)?.displayName ?? "Someone";
    const to =
      trip.members.find((m) => m.uid === toUid)?.displayName ?? "Someone";
    Alert.alert(
      "Settle?",
      `Mark ${from} as having paid ${to} $${amt.toFixed(2)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Settle",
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
                "Could not settle",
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

  const hasExpenses = expenses.length > 0;
  const balanceLabel = !hasExpenses
    ? "No expenses yet"
    : youNet > 0.009
      ? `You owe $${youNet.toFixed(2)}`
      : youNet < -0.009
        ? `You’re owed $${Math.abs(youNet).toFixed(2)}`
        : "Settled";
  const balanceColor = !hasExpenses
    ? "text-muted"
    : youNet > 0.009
      ? "text-terracotta"
      : youNet < -0.009
        ? "text-sage"
        : "text-muted";

  const youOwe = useMemo(() => {
    if (!trip || !user) return [];
    return trip.balances.filter((b) => b.fromUid === user.uid);
  }, [trip, user]);

  const owedYou = useMemo(() => {
    if (!trip || !user) return [];
    return trip.balances.filter((b) => b.toUid === user.uid);
  }, [trip, user]);

  const bookingsWithCost = useMemo(
    () =>
      bookings
        .filter((b) => b.cost != null && Number(b.cost) > 0)
        .sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0)),
    [bookings]
  );

  const estTotal = CATEGORIES.reduce(
    (sum, cat) => sum + (totals.estimated[cat] ?? 0),
    0
  );
  const actualTotal = CATEGORIES.reduce(
    (sum, cat) => sum + (totals.actual[cat] ?? 0),
    0
  );

  return (
    <InsetScreen top bottom={false}>
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-28 pt-2"
      >
        <View className="mb-6 border-b border-line pb-5">
          <Text className="font-sans-medium text-sm text-muted">
            Your balance
          </Text>
          <Text className={`mt-1 font-sans-bold text-3xl ${balanceColor}`}>
            {balanceLabel}
          </Text>
        </View>

        {trip && user && (youOwe.length > 0 || owedYou.length > 0) ? (
          <View className="mb-6">
            {youOwe.map((b) => {
              const name =
                trip.members.find((m) => m.uid === b.toUid)?.displayName ??
                "Someone";
              return (
                <View
                  key={`owe-${b.fromUid}-${b.toUid}`}
                  className="mb-1 flex-row items-center justify-between border-b border-line py-3.5"
                >
                  <View className="flex-1 pr-3">
                    <Text className="font-sans-medium text-base text-ink">
                      You owe {name}
                    </Text>
                    <Text className="mt-0.5 font-sans-bold text-lg text-terracotta">
                      ${b.amount.toFixed(2)}
                    </Text>
                  </View>
                  <AnimatedPressable
                    disabled={saving}
                    onPress={() =>
                      onRecordPayment(b.fromUid, b.toUid, b.amount)
                    }
                    className="rounded-card bg-accent-soft px-3 py-2"
                  >
                    <Text className="font-sans-medium text-sm text-accent">
                      Settle
                    </Text>
                  </AnimatedPressable>
                </View>
              );
            })}
            {owedYou.map((b) => {
              const name =
                trip.members.find((m) => m.uid === b.fromUid)?.displayName ??
                "Someone";
              return (
                <View
                  key={`owed-${b.fromUid}-${b.toUid}`}
                  className="mb-1 flex-row items-center justify-between border-b border-line py-3.5"
                >
                  <View className="flex-1 pr-3">
                    <Text className="font-sans-medium text-base text-ink">
                      {name} owes you
                    </Text>
                    <Text className="mt-0.5 font-sans-bold text-lg text-sage">
                      ${b.amount.toFixed(2)}
                    </Text>
                  </View>
                  <AnimatedPressable
                    disabled={saving}
                    onPress={() =>
                      onRecordPayment(b.fromUid, b.toUid, b.amount)
                    }
                    className="rounded-card bg-accent-soft px-3 py-2"
                  >
                    <Text className="font-sans-medium text-sm text-accent">
                      Settle
                    </Text>
                  </AnimatedPressable>
                </View>
              );
            })}
          </View>
        ) : null}

        <Pressable
          onPress={() => setHistoryOpen((open) => !open)}
          className="mb-3 flex-row items-center justify-between py-1"
          accessibilityRole="button"
          accessibilityLabel={historyOpen ? "Collapse history" : "Expand history"}
        >
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            History
          </Text>
          <Ionicons
            name={historyOpen ? "chevron-up" : "chevron-down"}
            size={18}
            color={accent}
          />
        </Pressable>
        {historyOpen ? (
          <>
            {expenses.length === 0 ? (
              <Text className="mb-4 font-sans text-base text-muted">
                No expenses or payments yet.
              </Text>
            ) : null}
            {expenses.map((e) => {
              const settlement = isSettlement(e);
              const commentsLabel = commentCountLabel(e.comments?.length ?? 0);
              return (
                <Link
                  key={e.id}
                  href={`/trip/${tripId}/expenses/${e.id}`}
                  asChild
                >
                  <AnimatedPressable className="mb-3 rounded-panel border border-line bg-card px-4 py-4">
                    <Text className="font-sans text-xs uppercase tracking-wide text-muted">
                      {settlement ? "Payment" : e.category}
                      {e.isEstimate ? " · estimate" : ""}
                    </Text>
                    <Text className="mt-1 font-sans-bold text-xl text-ink">
                      {e.title}
                    </Text>
                    <Text className="mt-1 font-sans text-base text-ink">
                      ${e.amount.toFixed(2)}
                      {settlement ? "" : ` · paid by ${e.payerName}`}
                    </Text>
                    {commentsLabel ? (
                      <Text className="mt-1 font-sans text-sm text-muted">
                        {commentsLabel}
                      </Text>
                    ) : null}
                  </AnimatedPressable>
                </Link>
              );
            })}
          </>
        ) : null}

        {bookingsWithCost.length > 0 ? (
          <View className="mb-6 mt-4">
            <Text className="mb-3 font-sans-bold text-xl text-ink">
              Group booking costs
            </Text>
            {bookingsWithCost.map((b) => (
              <AnimatedPressable
                key={b.id}
                onPress={() => router.push(`/trip/${tripId}/bookings/${b.id}`)}
                className="mb-1 flex-row items-center justify-between border-b border-line py-3.5"
              >
                <View className="flex-1 pr-3">
                  <Text className="font-sans-medium text-base text-ink">
                    {b.title}
                  </Text>
                  <Text className="mt-0.5 font-sans text-sm text-muted">
                    {typeLabel(b.type)}
                    {b.expenseId ? " · in ledger" : ""}
                  </Text>
                </View>
                <Text className="font-sans-medium text-base text-ink">
                  ${(b.cost ?? 0).toFixed(2)}
                </Text>
              </AnimatedPressable>
            ))}
          </View>
        ) : null}

        <View className="mb-6 mt-2">
          <Text className="mb-3 font-sans-bold text-xl text-ink">
            Trip spending
          </Text>
          <View className="flex-row border-b border-line pb-2">
            <Text className="flex-1 font-sans-medium text-xs uppercase tracking-wide text-muted">
              Category
            </Text>
            <Text className="w-20 text-right font-sans-medium text-xs uppercase tracking-wide text-muted">
              Est
            </Text>
            <Text className="w-20 text-right font-sans-medium text-xs uppercase tracking-wide text-muted">
              Actual
            </Text>
          </View>
          {CATEGORIES.map((cat) => (
            <View
              key={cat}
              className="flex-row items-center border-b border-line py-3"
            >
              <Text className="flex-1 font-sans capitalize text-ink">{cat}</Text>
              <Text className="w-20 text-right font-sans text-ink">
                ${(totals.estimated[cat] ?? 0).toFixed(0)}
              </Text>
              <Text className="w-20 text-right font-sans-medium text-ink">
                ${(totals.actual[cat] ?? 0).toFixed(0)}
              </Text>
            </View>
          ))}
          <View className="flex-row items-center pt-3">
            <Text className="flex-1 font-sans-medium text-ink">Total</Text>
            <Text className="w-20 text-right font-sans-medium text-muted">
              ${estTotal.toFixed(0)}
            </Text>
            <Text className="w-20 text-right font-sans-bold text-ink">
              ${actualTotal.toFixed(0)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-canvas/95 px-5 pb-8 pt-3">
        <Link href={`/trip/${tripId}/expenses/new`} asChild>
          <Button label="Add expense" />
        </Link>
      </View>
    </InsetScreen>
  );
}
