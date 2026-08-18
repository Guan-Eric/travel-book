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
  /** Compact square thumbnail for list rows. */
  compact?: boolean;
  /** Compact square size in px (default 128). */
  compactSize?: number;
};

function hostnameLabel(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

/**
 * Rich link card. Falls back to a domain chip when the site blocks unfurling.
 */
export function LinkPreviewCard({
  tripId,
  link,
  compact,
  compactSize = 128,
}: Props) {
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

  const squareStyle = {
    width: compactSize,
    height: compactSize,
    borderRadius: 20,
  };

  if (loading && !preview) {
    return (
      <View
        className={
          compact
            ? "items-center justify-center bg-accent-soft"
            : "items-center rounded-[20px] bg-accent-soft py-6"
        }
        style={compact ? squareStyle : undefined}
      >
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

  if (compact) {
    return (
      <Pressable
        onPress={() => openExternalUrl(openUrl)}
        className="overflow-hidden bg-accent-soft"
        style={squareStyle}
      >
        {preview?.imageUrl ? (
          <Image
            source={{ uri: preview.imageUrl }}
            className="h-full w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-full w-full items-center justify-center px-2">
            <Text
              className="text-center font-sans-medium text-xs text-accent"
              numberOfLines={3}
            >
              {hostnameLabel(openUrl)}
            </Text>
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => openExternalUrl(openUrl)}
      className="overflow-hidden rounded-[20px] bg-card"
    >
      {preview?.imageUrl ? (
        <Image
          source={{ uri: preview.imageUrl }}
          className="h-44 w-full bg-accent-soft"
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
        <Text className="font-sans text-xs text-muted">
          {hostnameLabel(openUrl)}
        </Text>
      </View>
    </Pressable>
  );
}
