import { AddressField } from "@/components/AddressField";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { TimeField } from "@/components/TimeField";
import { extractAddressFromMapsLink } from "@/lib/links";
import { isTransportType } from "@/lib/legs";
import type { ProposalType } from "@/types/models";

const TYPE_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Restaurant" },
];

export type BookingDraft = {
  title: string;
  type: ProposalType;
  address: string;
  link: string;
  legId: string | null;
  fromLegId: string | null;
  toLegId: string | null;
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
  legOptions?: { value: string; label: string }[];
};

export function BookingFields({
  value,
  onChange,
  lockedType,
  legOptions = [],
}: Props) {
  const set = <K extends keyof BookingDraft>(
    key: K,
    next: BookingDraft[K]
  ) => onChange({ ...value, [key]: next });
  const transport = isTransportType(value.type);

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
        onChange={(type) =>
          onChange({
            ...value,
            type,
            legId: isTransportType(type) ? null : value.legId,
            fromLegId: isTransportType(type) ? value.fromLegId : null,
            toLegId: isTransportType(type) ? value.toLegId : null,
          })
        }
        disabled={lockedType}
      />
      {legOptions.length > 0 ? (
        transport ? (
          <>
            <SelectField
              label="From leg"
              value={value.fromLegId ?? ""}
              options={[
                { value: "", label: "Select departure city" },
                ...legOptions,
              ]}
              onChange={(fromLegId) => set("fromLegId", fromLegId || null)}
            />
            <SelectField
              label="To leg"
              value={value.toLegId ?? ""}
              options={[
                { value: "", label: "Select arrival city" },
                ...legOptions,
              ]}
              onChange={(toLegId) => set("toLegId", toLegId || null)}
            />
          </>
        ) : (
          <SelectField
            label="Leg (city)"
            value={value.legId ?? ""}
            options={[
              { value: "", label: "None / whole trip" },
              ...legOptions,
            ]}
            onChange={(legId) => set("legId", legId || null)}
          />
        )
      ) : null}
      <AddressField
        value={value.address}
        onChange={(address) => set("address", address)}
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
      <DateField
        label={
          value.type === "hotel"
            ? "Check-in date"
            : transport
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
            : transport
              ? "Departure time"
              : "Start time"
        }
        value={value.startTime}
        onChange={(time) => set("startTime", time)}
      />
      {value.type === "hotel" || transport ? (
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
      {transport ? (
        <Field
          label="Flight / train / bus #"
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
