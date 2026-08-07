import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { openExternalUrl } from "@/lib/links";
import { useAccentColor } from "@/providers/TripThemeProvider";
import {
  fetchLinkPreview,
  type LinkPreview,
} from "@/services/preview";

type Props = {
  tripId: string;
  link?: string | null;
};

function hostnameLabel(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

/**
 * iMessage-style rich link card. Falls back to a domain chip when the site
 * blocks unfurling (common for Booking.com).
 */
export function LinkPreviewCard({ tripId, link }: Props) {
  const accent = useAccentColor();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<LinkPreview | null>(null);

  useEffect(() => {
    let cancelled = false;
    const trimmed = link?.trim();
    if (!trimmed || !tripId) {
      setPreview(null);
      return;
    }

    setLoading(true);
    fetchLinkPreview({ tripId, link: trimmed })
      .then((result) => {
        if (!cancelled) setPreview(result);
      })
      .catch(() => {
        if (!cancelled) {
          setPreview({
            url: trimmed,
            title: null,
            description: null,
            imageUrl: null,
            siteName: hostnameLabel(trimmed),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId, link]);

  if (!link?.trim()) return null;

  if (loading && !preview) {
    return (
      <View className="items-center rounded-card border border-line bg-card py-6">
        <ActivityIndicator size="small" color={accent} />
      </View>
    );
  }

  const title =
    preview?.title?.trim() ||
    preview?.siteName ||
    hostnameLabel(link);
  const subtitle =
    preview?.description?.trim() ||
    preview?.siteName ||
    hostnameLabel(link);
  const openUrl = preview?.url || link;

  return (
    <Pressable
      onPress={() => openExternalUrl(openUrl)}
      className="overflow-hidden rounded-card border border-line bg-card"
    >
      {preview?.imageUrl ? (
        <Image
          source={{ uri: preview.imageUrl }}
          className="h-40 w-full bg-slate-100"
          resizeMode="cover"
        />
      ) : null}
      <View className="gap-1 px-4 pb-4 pt-3">
        <Text className="font-sans-medium text-base text-ink" numberOfLines={2}>
          {title}
        </Text>
        {subtitle && subtitle !== title ? (
          <Text className="font-sans text-sm text-muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        <Text className="font-sans text-xs uppercase tracking-wide text-muted">
          {hostnameLabel(openUrl)}
        </Text>
      </View>
    </Pressable>
  );
}
