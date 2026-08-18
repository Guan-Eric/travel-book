import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Redirect, router, Stack } from "expo-router";
import { useIncomingShare } from "expo-sharing";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { listTripsForUser } from "@/services/trips";
import { BRAND } from "@/theme/palette";
import type { Trip } from "@/types/models";

function looksLikeUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export default function ShareIntoScreen() {
  const { user, loading: authLoading } = useAuth();
  const {
    resolvedSharedPayloads,
    isResolving,
    clearSharedPayloads,
    error,
  } = useIncomingShare();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    setLoadingTrips(true);
    try {
      setTrips(await listTripsForUser(user.uid));
    } finally {
      setLoadingTrips(false);
    }
  }, [user]);

  useEffect(() => {
    loadTrips().catch(console.error);
  }, [loadTrips]);

  const shared = useMemo(() => {
    let link = "";
    let imageUri = "";
    let imageName = "";
    for (const payload of resolvedSharedPayloads) {
      if (
        !link &&
        (payload.contentType === "website" ||
          payload.shareType === "url" ||
          (payload.contentType === "text" &&
            looksLikeUrl(payload.value ?? "")))
      ) {
        link =
          payload.contentUri?.trim() ||
          payload.value?.trim() ||
          "";
      } else if (
        !link &&
        payload.contentType === "text" &&
        payload.value?.trim()
      ) {
        const maybeUrl = payload.value.trim().match(/https?:\/\/\S+/i)?.[0];
        if (maybeUrl) link = maybeUrl;
      }
      if (
        !imageUri &&
        (payload.contentType === "image" || payload.shareType === "image")
      ) {
        imageUri = payload.contentUri?.trim() || payload.value?.trim() || "";
        imageName = payload.originalName?.trim() || "Shared photo.jpg";
      }
    }
    return { link, imageUri, imageName };
  }, [resolvedSharedPayloads]);

  function continueToTrip(tripId: string) {
    const params: Record<string, string> = {};
    if (shared.link) params.link = shared.link;
    if (shared.imageUri) {
      params.imageUri = shared.imageUri;
      params.imageName = shared.imageName || "Shared photo.jpg";
    }
    clearSharedPayloads();
    router.replace({
      pathname: "/trip/[tripId]/proposals/new",
      params: { tripId, ...params },
    });
  }

  if (authLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={BRAND.accent} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/welcome" />;
  }

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
      >
        <Text className="mb-6 font-sans text-base leading-6 text-muted">
          Choose a trip to turn this into a proposal.
        </Text>

        {isResolving ? (
          <View className="items-center py-10">
            <ActivityIndicator color={BRAND.accent} />
          </View>
        ) : null}

        {error ? (
          <Text className="mb-4 font-sans text-sm text-terracotta">
            {error.message}
          </Text>
        ) : null}

        {!isResolving && (shared.link || shared.imageUri) ? (
          <View className="mb-6 border-b border-line pb-5">
            {shared.link ? (
              <Text className="font-sans text-base text-ink" numberOfLines={3}>
                {shared.link}
              </Text>
            ) : null}
            {shared.imageUri ? (
              <Text className="mt-2 font-sans text-sm text-muted">
                Includes a shared image
              </Text>
            ) : null}
          </View>
        ) : null}

        {!isResolving && !shared.link && !shared.imageUri ? (
          <Text className="mb-6 font-sans text-base text-muted">
            No supported link or image was found in this share.
          </Text>
        ) : null}

        {loadingTrips ? (
          <ActivityIndicator color={BRAND.accent} />
        ) : trips.length === 0 ? (
          <View>
            <Text className="mb-4 font-sans text-base text-muted">
              You don’t have a trip yet. Create one first.
            </Text>
            <Button
              label="Create trip"
              onPress={() => {
                clearSharedPayloads();
                router.replace("/trip/create");
              }}
            />
          </View>
        ) : (
          trips.map((trip) => (
            <AnimatedPressable
              key={trip.id}
              onPress={() => continueToTrip(trip.id)}
              className="border-b border-line py-4"
            >
              <Text className="font-sans-bold text-xl text-ink">
                {trip.name}
              </Text>
              <Text className="mt-1 font-sans text-sm text-muted">
                {trip.legs.map((leg) => leg.city).filter(Boolean).join(" · ") ||
                  "No cities yet"}
              </Text>
            </AnimatedPressable>
          ))
        )}

        <View className="mt-8">
          <Button
            label="Cancel"
            variant="ghost"
            onPress={() => {
              clearSharedPayloads();
              router.replace("/home");
            }}
          />
        </View>
      </ScrollView>
    </>
  );
}
