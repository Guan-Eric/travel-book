import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import {
  MAX_ATTACHMENTS,
  type PendingAttachment,
} from "@/services/attachments";
import { openExternalUrl } from "@/lib/links";

type Props = {
  attachments: PendingAttachment[];
  onChange: (attachments: PendingAttachment[]) => void;
  disabled?: boolean;
  label?: string;
};

function isImage(mimeType?: string | null, name?: string) {
  return (
    mimeType?.startsWith("image/") ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(name ?? "")
  );
}

export function AttachmentsField({
  attachments,
  onChange,
  disabled,
  label = "Screenshots & tickets (optional)",
}: Props) {
  const remaining = MAX_ATTACHMENTS - attachments.length;

  async function addPending(items: PendingAttachment[]) {
    if (!items.length) return;
    onChange([...attachments, ...items].slice(0, MAX_ATTACHMENTS));
  }

  async function pickImages() {
    if (remaining <= 0) {
      Alert.alert(
        "Attachment limit reached",
        `You can add up to ${MAX_ATTACHMENTS} files.`
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.canceled) return;
    await addPending(
      result.assets.slice(0, remaining).map((asset) => ({
        uri: asset.uri,
        name: asset.fileName || "Photo.jpg",
        mimeType: asset.mimeType,
        size: asset.fileSize,
      }))
    );
  }

  async function pickDocuments() {
    if (remaining <= 0) {
      Alert.alert(
        "Attachment limit reached",
        `You can add up to ${MAX_ATTACHMENTS} files.`
      );
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*"],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    await addPending(
      result.assets.slice(0, remaining).map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
      }))
    );
  }

  return (
    <View className="mb-4 gap-2">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      {attachments.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-3"
        >
          {attachments.map((item, index) => (
            <View key={`${item.uri}-${index}`} className="relative">
              {isImage(item.mimeType, item.name) ? (
                <Image
                  source={{ uri: item.uri }}
                  className="h-28 w-28 rounded-card bg-accent-soft"
                  resizeMode="cover"
                />
              ) : (
                <Pressable
                  onPress={() => openExternalUrl(item.url ?? item.uri)}
                  className="h-28 w-28 items-center justify-center rounded-card border border-line bg-accent-soft px-2"
                >
                  <Text className="text-center font-sans-medium text-xs text-accent">
                    PDF
                  </Text>
                  <Text
                    numberOfLines={2}
                    className="mt-1 text-center font-sans text-[10px] text-muted"
                  >
                    {item.name}
                  </Text>
                </Pressable>
              )}
              {!disabled ? (
                <Pressable
                  accessibilityLabel={`Remove ${item.name}`}
                  onPress={() =>
                    onChange(
                      attachments.filter((_, itemIndex) => itemIndex !== index)
                    )
                  }
                  className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-black/60"
                >
                  <Text className="font-sans-medium text-white">×</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </ScrollView>
      ) : null}
      {!disabled && remaining > 0 ? (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Pressable
              onPress={pickImages}
              className="items-center rounded-card border border-dashed border-accent bg-accent-soft px-3 py-3"
            >
              <Text className="font-sans-medium text-sm text-accent">
                Add photos
              </Text>
            </Pressable>
          </View>
          <View className="flex-1">
            <Pressable
              onPress={pickDocuments}
              className="items-center rounded-card border border-dashed border-accent bg-accent-soft px-3 py-3"
            >
              <Text className="font-sans-medium text-sm text-accent">
                Add PDF / file
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <Text className="font-sans text-xs text-muted">
        {attachments.length}/{MAX_ATTACHMENTS} · images & PDFs up to 10 MB
      </Text>
    </View>
  );
}
