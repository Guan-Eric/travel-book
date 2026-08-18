import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Redirect, router } from "expo-router";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { NeutralThemeProvider } from "@/providers/TripThemeProvider";
import { NEUTRAL } from "@/theme/palette";

export default function ProfileScreen() {
  const {
    user,
    loading,
    usingLocalMode,
    setDisplayName,
    updateEmailAddress,
    updatePassword,
    signOut,
  } = useAuth();
  const [name, setName] = useState(user?.displayName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.displayName) setName(user.displayName);
    if (user?.email) setEmail(user.email);
  }, [user?.displayName, user?.email]);

  if (loading) {
    return (
      <NeutralThemeProvider>
        <View className="flex-1 items-center justify-center bg-canvas">
          <ActivityIndicator color={NEUTRAL.accent} />
        </View>
      </NeutralThemeProvider>
    );
  }

  if (!user) {
    return <Redirect href="/welcome" />;
  }

  async function onSave() {
    if (!user) return;
    if (!name.trim()) {
      Alert.alert("Name required", "Add the name your friends will see.");
      return;
    }

    const nextEmail = email.trim().toLowerCase();
    const currentEmail = (user.email ?? "").trim().toLowerCase();
    const emailChanged = nextEmail !== currentEmail;
    const passwordChanged = Boolean(newPassword || confirmPassword);

    if (emailChanged && !nextEmail) {
      Alert.alert("Email required", "Enter a valid email.");
      return;
    }
    if (
      (emailChanged || passwordChanged) &&
      !usingLocalMode &&
      !currentPassword
    ) {
      Alert.alert(
        "Password required",
        "Enter your current password to change email or password."
      );
      return;
    }
    if (passwordChanged) {
      if (newPassword !== confirmPassword) {
        Alert.alert("Passwords don’t match", "Re-enter the new password.");
        return;
      }
      if (newPassword.length < 6) {
        Alert.alert("Password too short", "Use at least 6 characters.");
        return;
      }
    }

    setSaving(true);
    try {
      await setDisplayName(name);
      if (emailChanged) {
        await updateEmailAddress(nextEmail, currentPassword);
      }
      if (passwordChanged) {
        if (usingLocalMode) {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          Alert.alert(
            "Password not updated",
            "Passwords can only be changed when signed in with Firebase.",
            [{ text: "OK", onPress: () => router.back() }]
          );
          return;
        }
        await updatePassword(currentPassword, newPassword);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.back();
    } catch (e) {
      Alert.alert(
        "Could not save",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function onSignOut() {
    try {
      await signOut();
      router.replace("/welcome");
    } catch (e) {
      Alert.alert(
        "Could not sign out",
        e instanceof Error ? e.message : "Unknown error"
      );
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
          This is how you show up on trips, votes, and expense splits.
        </Text>

        <Field
          variant="box"
          label="Display name"
          value={name}
          onChangeText={setName}
          placeholder="Alex"
          autoCapitalize="words"
          autoComplete="name"
        />
        <Field
          variant="box"
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <Field
          variant="box"
          label="Current password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder="Needed to change email or password"
          secureTextEntry
          autoComplete="password"
        />
        <Field
          variant="box"
          label="New password"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Leave blank to keep current"
          secureTextEntry
          autoComplete="new-password"
        />
        <Field
          variant="box"
          label="Confirm new password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter new password"
          secureTextEntry
          autoComplete="new-password"
        />

        <Button
          label={saving ? "Saving…" : "Save"}
          onPress={onSave}
          disabled={saving}
        />
        <Button
          label="Sign out"
          variant="ghost"
          onPress={onSignOut}
          className="mt-3"
        />
      </ScrollView>
    </NeutralThemeProvider>
  );
}
