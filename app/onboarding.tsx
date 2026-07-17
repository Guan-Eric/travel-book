import { useEffect, useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";
import { Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

const STEPS = [
  {
    title: "Plan together",
    body: "One place for the itinerary, the budget, and the group chat decisions — so nobody loses the thread.",
  },
  {
    title: "Propose, then vote",
    body: "Anyone can suggest a hotel, flight, or dinner. The group votes and discusses before anything becomes a booking.",
  },
  {
    title: "Split fairly",
    body: "Log expenses as you go. Balances stay clear and trustworthy — who owes whom, without the awkward spreadsheet.",
  },
] as const;

export default function OnboardingScreen() {
  const { user, loading, completeOnboarding } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.displayName ?? "");

  useEffect(() => {
    if (user?.displayName) setName(user.displayName);
  }, [user?.displayName]);
  const [saving, setSaving] = useState(false);

  const isLastIntro = step === STEPS.length - 1;
  const isNameStep = step === STEPS.length;
  const progress = useMemo(
    () => `${Math.min(step + 1, STEPS.length + 1)} / ${STEPS.length + 1}`,
    [step]
  );

  if (!loading && !user) {
    return <Redirect href="/welcome" />;
  }
  if (!loading && user?.onboardingCompleted) {
    return <Redirect href="/home" />;
  }

  async function finish() {
    if (!name.trim()) {
      Alert.alert("Name required", "Add the name your friends will see.");
      return;
    }
    setSaving(true);
    try {
      await completeOnboarding(name);
      router.replace("/home");
    } catch (e) {
      Alert.alert(
        "Could not finish setup",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-1 justify-between px-6 pb-8 pt-10">
        <View>
          <Text className="font-sans text-sm text-muted">{progress}</Text>
          {isNameStep ? (
            <>
              <Text className="mt-4 font-display text-4xl text-ink">
                What should we call you?
              </Text>
              <Text className="mt-3 font-sans text-base leading-6 text-muted">
                This is how you show up on trips, votes, and expense splits.
              </Text>
              <View className="mt-8">
                <Field
                  label="Display name"
                  value={name}
                  onChangeText={setName}
                  placeholder="Alex"
                  autoCapitalize="words"
                />
              </View>
            </>
          ) : (
            <>
              <Text className="mt-4 font-display text-4xl leading-tight text-ink">
                {STEPS[step].title}
              </Text>
              <Text className="mt-4 font-sans text-lg leading-7 text-muted">
                {STEPS[step].body}
              </Text>
            </>
          )}
        </View>

        <View className="gap-3">
          {isNameStep ? (
            <Button
              label={saving ? "Saving…" : "Start planning"}
              onPress={finish}
              disabled={saving}
            />
          ) : (
            <Button
              label={isLastIntro ? "Almost done" : "Continue"}
              onPress={() => setStep((s) => s + 1)}
            />
          )}
          {!isNameStep ? (
            <Button
              label="Skip"
              variant="ghost"
              onPress={() => setStep(STEPS.length)}
            />
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
