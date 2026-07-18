import { Text, View } from "react-native";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import type {
  SplitDetail,
  SplitType,
  TripMember,
} from "@/types/models";

const SPLIT_OPTIONS: { value: SplitType; label: string }[] = [
  { value: "equal", label: "Split equally" },
  { value: "percent", label: "Custom percentages" },
  { value: "itemized", label: "Custom amounts" },
];

type Props = {
  members: TripMember[];
  payerId: string;
  onPayerChange: (uid: string) => void;
  splitType: SplitType;
  onSplitTypeChange: (type: SplitType) => void;
  shares: Record<string, string>;
  onSharesChange: (shares: Record<string, string>) => void;
};

export function ExpenseSplitFields({
  members,
  payerId,
  onPayerChange,
  splitType,
  onSplitTypeChange,
  shares,
  onSharesChange,
}: Props) {
  return (
    <>
      <SelectField
        label="Paid by"
        value={payerId}
        options={members.map((member) => ({
          value: member.uid,
          label: member.displayName,
        }))}
        onChange={onPayerChange}
      />
      <SelectField
        label="Split"
        value={splitType}
        options={SPLIT_OPTIONS}
        onChange={onSplitTypeChange}
      />
      {splitType !== "equal" ? (
        <View className="mb-2 rounded-card border border-line bg-card p-4">
          <Text className="mb-3 font-sans text-sm leading-5 text-muted">
            {splitType === "percent"
              ? "Enter each traveler’s percentage. The total must equal 100%."
              : "Enter the amount assigned to each traveler. The total must match the booking cost."}
          </Text>
          {members.map((member) => (
            <Field
              key={member.uid}
              label={`${member.displayName} ${
                splitType === "percent" ? "(%)" : "(amount)"
              }`}
              value={shares[member.uid] ?? ""}
              onChangeText={(value) =>
                onSharesChange({ ...shares, [member.uid]: value })
              }
              keyboardType="decimal-pad"
              placeholder="0"
            />
          ))}
        </View>
      ) : null}
    </>
  );
}

export function buildSplitDetails(input: {
  members: TripMember[];
  amount: number;
  splitType: SplitType;
  shares: Record<string, string>;
}): SplitDetail[] | undefined {
  if (input.splitType === "equal") return undefined;
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Enter a valid booking cost before splitting it.");
  }

  const values = input.members.map((member) => ({
    member,
    value: Number(input.shares[member.uid] || 0),
  }));
  if (values.some(({ value }) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Split values must be valid positive numbers.");
  }

  if (input.splitType === "percent") {
    const totalPercent = values.reduce((sum, item) => sum + item.value, 0);
    if (Math.abs(totalPercent - 100) > 0.01) {
      throw new Error(`Custom percentages must total 100% (currently ${totalPercent}%).`);
    }
    const details = values.map(({ member, value }) => ({
      uid: member.uid,
      percent: value,
      amount: Math.round(input.amount * value) / 100,
    }));
    const assigned = details.reduce((sum, detail) => sum + detail.amount, 0);
    const difference = Math.round((input.amount - assigned) * 100) / 100;
    if (details.length > 0) {
      details[details.length - 1]!.amount += difference;
    }
    return details;
  }

  const totalAmount = values.reduce((sum, item) => sum + item.value, 0);
  if (Math.abs(totalAmount - input.amount) > 0.01) {
    throw new Error(
      `Custom amounts must total $${input.amount.toFixed(2)} (currently $${totalAmount.toFixed(2)}).`
    );
  }
  return values.map(({ member, value }) => ({
    uid: member.uid,
    amount: Math.round(value * 100) / 100,
    label: "Booking share",
  }));
}
