import { AddressField } from "@/components/AddressField";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { TimeField } from "@/components/TimeField";
import type { ProposalType, TripLeg } from "@/types/models";
import { isTransportType } from "@/lib/legs";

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
  /** Trip-level date bounds (YMD). */
  tripStartDate?: string | null;
  tripEndDate?: string | null;
  legs?: TripLeg[];
};

function ymdToDate(ymd?: string | null): Date | undefined {
  if (!ymd) return undefined;
  return new Date(`${ymd}T00:00:00`);
}

function maxYmd(a?: string | null, b?: string | null): string | null {
  if (a && b) return a >= b ? a : b;
  return a ?? b ?? null;
}

function minYmd(a?: string | null, b?: string | null): string | null {
  if (a && b) return a <= b ? a : b;
  return a ?? b ?? null;
}

export function BookingFields({
  value,
  onChange,
  lockedType,
  legOptions = [],
  tripStartDate,
  tripEndDate,
  legs = [],
}: Props) {
  const set = <K extends keyof BookingDraft>(
    key: K,
    next: BookingDraft[K]
  ) => onChange({ ...value, [key]: next });
  const transport = isTransportType(value.type);

  const boundLegId = transport ? value.fromLegId : value.legId;
  const boundLeg = legs.find((leg) => leg.id === boundLegId);

  const rangeStart =
    boundLeg?.startDate || tripStartDate || null;
  const rangeEnd = boundLeg?.endDate || tripEndDate || null;

  const startMin = ymdToDate(rangeStart);
  const startMax = ymdToDate(
    minYmd(value.endDate, rangeEnd) ?? rangeEnd
  );
  const endMin = ymdToDate(
    maxYmd(value.startDate, rangeStart) ?? rangeStart
  );
  const endMax = ymdToDate(rangeEnd);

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
        onChangeText={(text) => set("link", text)}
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
        onChange={(date) => {
          const next = { ...value, startDate: date };
          if (next.endDate && date && next.endDate < date) {
            next.endDate = date;
          }
          onChange(next);
        }}
        minimumDate={startMin}
        maximumDate={startMax}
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
            minimumDate={endMin}
            maximumDate={endMax}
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
