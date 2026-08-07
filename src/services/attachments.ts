import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import {
  getFirebaseStorage,
  isFirebaseConfigured,
} from "@/lib/firebase";
import { createId } from "@/lib/ids";
import { ensureTripMemberIds } from "@/services/trips";
import type { Attachment } from "@/types/models";

export const MAX_ATTACHMENTS = 8;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const ALLOWED_MIME = /^(image\/(jpeg|jpg|png|webp|heic|heif)|application\/pdf)$/i;

export type PendingAttachment = {
  id?: string;
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
  url?: string | null;
};

function extensionFor(mimeType?: string | null, name?: string): string {
  if (mimeType === "application/pdf" || name?.toLowerCase().endsWith(".pdf")) {
    return "pdf";
  }
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/heic" || mimeType === "image/heif") return "heic";
  return "jpg";
}

export function legacyUrisToAttachments(
  uris?: string[] | null,
  createdBy = "legacy"
): Attachment[] {
  return (uris ?? []).map((url, index) => ({
    id: `legacy_${index}`,
    name: `Image ${index + 1}`,
    url,
    mimeType: "image/jpeg",
    size: 0,
    createdAt: 0,
    createdBy,
  }));
}

export function attachmentsFromEntity(entity: {
  attachments?: Attachment[] | null;
  noteImageUris?: string[] | null;
  photoUri?: string | null;
}): Attachment[] {
  if (entity.attachments?.length) return entity.attachments;
  const fromNotes = legacyUrisToAttachments(entity.noteImageUris);
  if (fromNotes.length) return fromNotes;
  if (entity.photoUri) {
    return legacyUrisToAttachments([entity.photoUri]);
  }
  return [];
}

export function pendingFromAttachments(
  attachments: Attachment[]
): PendingAttachment[] {
  return attachments.map((item) => ({
    id: item.id,
    uri: item.url,
    name: item.name,
    mimeType: item.mimeType,
    size: item.size,
    url: item.url,
  }));
}

export async function uploadAttachments(input: {
  tripId: string;
  uid: string;
  items: PendingAttachment[];
}): Promise<Attachment[]> {
  const selected = input.items.slice(0, MAX_ATTACHMENTS);

  if (!isFirebaseConfigured) {
    return selected.map((item, index) => ({
      id: item.id ?? createId("att"),
      name: item.name || `Attachment ${index + 1}`,
      url: item.url ?? item.uri,
      mimeType: item.mimeType || "application/octet-stream",
      size: item.size ?? 0,
      createdAt: Date.now(),
      createdBy: input.uid,
    }));
  }

  await ensureTripMemberIds(input.tripId);

  return Promise.all(
    selected.map(async (item, index) => {
      if (item.url?.startsWith("http") || item.uri.startsWith("http")) {
        return {
          id: item.id ?? createId("att"),
          name: item.name || `Attachment ${index + 1}`,
          url: item.url ?? item.uri,
          mimeType: item.mimeType || "application/octet-stream",
          size: item.size ?? 0,
          createdAt: Date.now(),
          createdBy: input.uid,
        } satisfies Attachment;
      }

      const mimeType = item.mimeType || "image/jpeg";
      if (!ALLOWED_MIME.test(mimeType)) {
        throw new Error("Only images and PDF tickets are supported.");
      }
      if ((item.size ?? 0) > MAX_ATTACHMENT_BYTES) {
        throw new Error("Each attachment must be under 10 MB.");
      }

      const response = await fetch(item.uri);
      if (!response.ok) throw new Error("Could not read a selected file.");
      const blob = await response.blob();
      if (blob.size > MAX_ATTACHMENT_BYTES) {
        throw new Error("Each attachment must be under 10 MB.");
      }

      const id = item.id ?? createId("att");
      const ext = extensionFor(mimeType, item.name);
      const storageRef = ref(
        getFirebaseStorage(),
        `trips/${input.tripId}/attachments/${id}.${ext}`
      );
      await uploadBytes(storageRef, blob, { contentType: mimeType });
      const url = await getDownloadURL(storageRef);
      return {
        id,
        name: item.name || `Attachment ${index + 1}`,
        url,
        mimeType,
        size: blob.size,
        createdAt: Date.now(),
        createdBy: input.uid,
      } satisfies Attachment;
    })
  );
}
