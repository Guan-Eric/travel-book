import { useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { createManualBooking } from "@/services/bookings";
import type { ProposalType } from "@/types/models";

const TYPE_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Flight" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food" },
];

export default function NewBookingScreen() {
  const tripId = useTripId();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProposalType>("hotel");
  const [address, setAddress] = useState("");
  const [confirmationNumber, setConfirmationNumber] = useState("");
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [number, setNumber] = useState("");
  const [cost, setCost] = useState("");
  const [saving, setSaving] = useState(false);

  async function onAdd() {
    if (!title.trim()) {
      Alert.alert("Title required");
      return;
    }
    setSaving(true);
    try {
      await createManualBooking({
        tripId,
        type,
        title,
        address: address || null,
        confirmationNumber: confirmationNumber || null,
        checkIn: checkIn || null,
        checkOut: checkOut || null,
        number: number || null,
        cost: cost ? Number(cost) : null,
        link: null,
        departureAt: null,
        arrivalAt: null,
      });
      router.replace(`/trip/${tripId}/bookings`);
    } catch (e) {
      Alert.alert(
        "Could not add booking",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas px-5"
      contentContainerClassName="pb-12 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Add a confirmed stay or transit manually when you already booked outside
        the app.
      </Text>

      <Field label="Title" value={title} onChangeText={setTitle} placeholder="Hotel Name" />
      <SelectField
        label="Type"
        value={type}
        options={TYPE_OPTIONS}
        onChange={setType}
      />
      <Field label="Address / place" value={address} onChangeText={setAddress} />
      <Field
        label="Confirmation #"
        value={confirmationNumber}
        onChangeText={setConfirmationNumber}
        autoCapitalize="characters"
      />
      <DateField label="Check-in / depart date" value={checkIn} onChange={setCheckIn} />
      <DateField
        label="Check-out / arrive date"
        value={checkOut}
        onChange={setCheckOut}
        minimumDate={checkIn ? new Date(checkIn + "T00:00:00") : undefined}
      />
      <Field label="Flight / train #" value={number} onChangeText={setNumber} />
      <Field
        label="Cost"
        value={cost}
        onChangeText={setCost}
        keyboardType="decimal-pad"
      />
      <Button
        label={saving ? "Saving…" : "Save booking"}
        onPress={onAdd}
        disabled={saving}
      />
    </ScrollView>
  );
}
