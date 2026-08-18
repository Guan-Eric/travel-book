import { useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { NeutralThemeProvider } from "@/providers/TripThemeProvider";
import { joinTripByCode } from "@/services/trips";

export default function JoinTripScreen() {
  const { user, ensureSignedIn } = useAuth();
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  async function onJoin() {
    setSaving(true);
    try {
      const authUser = user ?? (await ensureSignedIn());
      const trip = await joinTripByCode({
        code,
        member: {
          uid: authUser.uid,
          displayName: authUser.displayName,
        },
      });
      router.replace(`/trip/${trip.id}`);
    } catch (e) {
      Alert.alert("Could not join", e instanceof Error ? e.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <NeutralThemeProvider>
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <Text className="mb-6 font-sans text-base leading-6 text-muted">
        Enter the invite code from your trip organizer (e.g. TB-K7M2).
      </Text>
      <Field
        label="Invite code"
        autoCapitalize="characters"
        value={code}
        onChangeText={setCode}
        placeholder="TB-XXXX"
      />
      <Button label={saving ? "Joining…" : "Join trip"} onPress={onJoin} disabled={saving} />
    </ScrollView>
    </NeutralThemeProvider>
  );
}
