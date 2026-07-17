import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit() {
    if (!displayName.trim()) {
      Alert.alert("Name required", "What should friends call you?");
      return;
    }
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter an email and password.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Password too short", "Use at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      await signUp({ email, password, displayName });
      router.replace("/onboarding");
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not create account";
      Alert.alert("Sign up failed", message.replace("Firebase: ", ""));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["bottom"]}>
      <ScrollView
        className="flex-1 px-6"
        contentContainerClassName="pb-12 pt-4"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-display text-3xl text-ink">Create account</Text>
        <Text className="mt-2 mb-6 font-sans text-base leading-6 text-muted">
          One account for every trip you plan with friends.
        </Text>

        <Field
          label="Your name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Alex"
          autoCapitalize="words"
        />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="At least 6 characters"
          secureTextEntry
          autoComplete="new-password"
        />

        <Button
          label={saving ? "Creating…" : "Create account"}
          onPress={onSubmit}
          disabled={saving}
        />

        <View className="mt-6 flex-row justify-center gap-1">
          <Text className="font-sans text-muted">Already have an account?</Text>
          <Link href="/sign-in" asChild>
            <Pressable>
              <Text className="font-sans-medium text-accent">Sign in</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
