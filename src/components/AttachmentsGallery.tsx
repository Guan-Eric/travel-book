import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { openExternalUrl } from "@/lib/links";
import type { Attachment } from "@/types/models";

type Props = {
  attachments: Attachment[];
};

function isImage(mimeType: string, name: string) {
  return (
    mimeType.startsWith("image/") ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(name)
  );
}

export function AttachmentsGallery({ attachments }: Props) {
  if (!attachments.length) return null;

  return (
    <View className="mt-4">
      <Text className="mb-2 font-sans-medium text-sm uppercase tracking-wide text-muted">
        Attachments
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3"
      >
        {attachments.map((item) =>
          isImage(item.mimeType, item.name) ? (
            <Pressable
              key={item.id}
              onPress={() => openExternalUrl(item.url)}
            >
              <Image
                source={{ uri: item.url }}
                className="h-52 w-72 rounded-panel bg-accent-soft"
                resizeMode="cover"
              />
            </Pressable>
          ) : (
            <Pressable
              key={item.id}
              onPress={() => openExternalUrl(item.url)}
              className="h-52 w-48 justify-center rounded-panel border border-line bg-card px-4"
            >
              <Text className="font-sans-medium text-base text-accent">
                Open ticket / PDF
              </Text>
              <Text
                numberOfLines={3}
                className="mt-2 font-sans text-sm text-muted"
              >
                {item.name}
              </Text>
            </Pressable>
          )
        )}
      </ScrollView>
    </View>
  );
}
