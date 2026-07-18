import { AddressField } from "@/components/AddressField";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { TimeField } from "@/components/TimeField";
import { extractAddressFromMapsLink } from "@/lib/links";
import type { ProposalType } from "@/types/models";

const TYPE_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Flight / transit" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Restaurant" },
];

export type BookingDraft = {
  title: string;
  type: ProposalType;
  address: string;
  link: string;
  confirmationNumber: string;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  number: string;
  cost: string;
};

type Props = {
  value: BookingDraft;
  onChange: (next: BookingDraft) => void;
  lockedType?: boolean;
  tripId: string;
  cityHint?: string;
};

export function BookingFields({
  value,
  onChange,
  lockedType,
  tripId,
  cityHint,
}: Props) {
  const set = <K extends keyof BookingDraft>(
    key: K,
    next: BookingDraft[K]
  ) => onChange({ ...value, [key]: next });

  return (
    <>
      <Field
        label="Title"
        value={value.title}
        onChangeText={(text) => set("title", text)}
        placeholder="Hotel Name"
      />
      <SelectField
        label="Type"
        value={value.type}
        options={TYPE_OPTIONS}
        onChange={(type) => set("type", type)}
        disabled={lockedType}
      />
      <AddressField
        value={value.address}
        onChange={(address) => set("address", address)}
        tripId={tripId}
        link={value.link}
        queryHint={value.title}
        cityHint={cityHint}
      />
      <Field
        label="Booking link"
        value={value.link}
        onChangeText={(text) => {
          const extracted = extractAddressFromMapsLink(text);
          onChange({
            ...value,
            link: text,
            address: value.address || extracted || "",
          });
        }}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://"
      />
      <Field
        label="Confirmation #"
        value={value.confirmationNumber}
        onChangeText={(text) => set("confirmationNumber", text)}
        autoCapitalize="characters"
      />
      <DateField
        label={
          value.type === "hotel"
            ? "Check-in date"
            : value.type === "flight"
              ? "Departure date"
              : "Scheduled date"
        }
        value={value.startDate}
        onChange={(date) => set("startDate", date)}
      />
      <TimeField
        label={
          value.type === "hotel"
            ? "Check-in time"
            : value.type === "flight"
              ? "Departure time"
              : "Start time"
        }
        value={value.startTime}
        onChange={(time) => set("startTime", time)}
      />
      {value.type === "hotel" || value.type === "flight" ? (
        <>
          <DateField
            label={value.type === "hotel" ? "Check-out date" : "Arrival date"}
            value={value.endDate}
            onChange={(date) => set("endDate", date)}
            minimumDate={
              value.startDate
                ? new Date(`${value.startDate}T00:00:00`)
                : undefined
            }
          />
          <TimeField
            label={value.type === "hotel" ? "Check-out time" : "Arrival time"}
            value={value.endTime}
            onChange={(time) => set("endTime", time)}
          />
        </>
      ) : null}
      {value.type === "flight" ? (
        <Field
          label="Flight / train #"
          value={value.number}
          onChangeText={(text) => set("number", text)}
          autoCapitalize="characters"
        />
      ) : null}
      <Field
        label="Cost"
        value={value.cost}
        onChangeText={(text) => set("cost", text)}
        keyboardType="decimal-pad"
      />
    </>
  );
}
