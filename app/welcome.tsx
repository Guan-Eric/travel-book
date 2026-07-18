import { Text, View } from "react-native";
import { Link, Redirect } from "expo-router";
import { Button } from "@/components/ui";
import { InsetScreen } from "@/components/InsetScreen";
import { useAuth } from "@/providers/AuthProvider";

export default function WelcomeScreen() {
  const { user, loading } = useAuth();

  if (!loading && user?.onboardingCompleted) {
    return <Redirect href="/home" />;
  }
  if (!loading && user && !user.onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <InsetScreen top>
      <View className="flex-1 justify-between px-6 pb-8 pt-16">
        <View>
          <Text className="font-display text-5xl leading-tight text-ink">
            Travel Book
          </Text>
          <Text className="mt-4 font-sans text-lg leading-7 text-muted">
            Plan with your group, vote on where to go, and split costs without
            the spreadsheet chaos.
          </Text>
        </View>

        <View className="gap-3">
          <Link href="/sign-up" asChild>
            <Button label="Create account" />
          </Link>
          <Link href="/sign-in" asChild>
            <Button label="Sign in" variant="secondary" />
          </Link>
        </View>
      </View>
    </InsetScreen>
  );
}
