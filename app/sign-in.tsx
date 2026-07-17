import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";

export default function SignInScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit() {
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }

    setSaving(true);
    try {
      const nextUser = await signIn({ email, password });
      router.replace(nextUser.onboardingCompleted ? "/home" : "/onboarding");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not sign in";
      Alert.alert("Sign in failed", message.replace("Firebase: ", ""));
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
        <Text className="font-display text-3xl text-ink">Welcome back</Text>
        <Text className="mt-2 mb-6 font-sans text-base leading-6 text-muted">
          Sign in to pick up planning with your group.
        </Text>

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
          placeholder="Your password"
          secureTextEntry
          autoComplete="password"
        />

        <Button
          label={saving ? "Signing in…" : "Sign in"}
          onPress={onSubmit}
          disabled={saving}
        />

        <View className="mt-6 flex-row justify-center gap-1">
          <Text className="font-sans text-muted">New here?</Text>
          <Link href="/sign-up" asChild>
            <Pressable>
              <Text className="font-sans-medium text-accent">Create account</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
