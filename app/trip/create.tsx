import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { ColorPicker } from "@/components/ColorPicker";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { NeutralThemeProvider } from "@/providers/TripThemeProvider";
import { createTrip } from "@/services/trips";
import { createId } from "@/lib/ids";
import { BRAND } from "@/theme/palette";

export default function CreateTripScreen() {
  const { user, ensureSignedIn } = useAuth();
  const [name, setName] = useState("");
  const [cities, setCities] = useState("");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [datesTbd, setDatesTbd] = useState(false);
  const [coverPhotoUri, setCoverPhotoUri] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState<string>(BRAND.accent);
  const [saving, setSaving] = useState(false);

  async function pickCover() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setCoverPhotoUri(result.assets[0].uri);
    }
  }

  async function onCreate() {
    if (!name.trim()) {
      Alert.alert("Name required", "Give the trip a name.");
      return;
    }
    if (!datesTbd && startDate && endDate && endDate < startDate) {
      Alert.alert("Invalid dates", "End date must be on or after the start date.");
      return;
    }
    setSaving(true);
    try {
      const authUser = user ?? (await ensureSignedIn());
      const legs = cities
        .split(/[\s,]+/)
        .map((c) => c.trim())
        .filter(Boolean)
        .map((city) => ({
          id: createId("leg"),
          city,
          startDate: null,
          endDate: null,
        }));

      const trip = await createTrip({
        name,
        owner: {
          uid: authUser.uid,
          displayName: authUser.displayName,
          role: "owner",
          joinedAt: Date.now(),
        },
        startDate: datesTbd ? null : startDate,
        endDate: datesTbd ? null : endDate,
        datesTbd,
        coverPhotoUri,
        accentColor,
        legs,
      });
      router.replace(`/trip/${trip.id}`);
    } catch (e) {
      Alert.alert(
        "Could not create trip",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <NeutralThemeProvider>
    <ScrollView
      className="flex-1 bg-canvas px-5"
      contentContainerClassName="pb-12 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="mb-8 font-sans text-base leading-6 text-muted">
        Start with a name, a few cities, and optional dates. You can invite the
        group next.
      </Text>

      <Field
        label="Trip name"
        value={name}
        onChangeText={setName}
        placeholder="Lisbon with friends"
      />
      <Field
        label="Cities / legs"
        value={cities}
        onChangeText={setCities}
        placeholder={"Lisbon Porto\nor one city per line"}
        multiline
      />
      <Text className="-mt-2 mb-4 font-sans text-sm text-muted">
        Separate cities with spaces, commas, or new lines.
      </Text>

      <DateField
        label="Start date"
        value={startDate}
        onChange={(ymd) => {
          setStartDate(ymd);
          if (endDate && endDate < ymd) setEndDate(ymd);
        }}
        disabled={datesTbd}
      />
      <DateField
        label="End date"
        value={endDate}
        onChange={setEndDate}
        minimumDate={startDate ? new Date(startDate + "T00:00:00") : undefined}
        disabled={datesTbd}
      />

      <View className="mb-4 flex-row gap-3">
        <View className="flex-1">
          <Button
            label={datesTbd ? "Dates TBD ✓" : "Mark dates TBD"}
            variant={datesTbd ? "primary" : "secondary"}
            onPress={() => setDatesTbd((v) => !v)}
          />
        </View>
        <View className="flex-1">
          <Button
            label={coverPhotoUri ? "Cover set ✓" : "Cover photo"}
            variant="secondary"
            onPress={pickCover}
          />
        </View>
      </View>

      <ColorPicker value={accentColor} onChange={setAccentColor} />

      <Button
        label={saving ? "Creating…" : "Create trip"}
        onPress={onCreate}
        disabled={saving}
      />
    </ScrollView>
    </NeutralThemeProvider>
  );
}
