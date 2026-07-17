import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string;
  onboardingCompleted: boolean;
  createdAt: number;
  updatedAt: number;
};

const LOCAL_PROFILE_KEY = "travelbook.profile.v1";

async function readLocalProfile(uid: string): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(`${LOCAL_PROFILE_KEY}.${uid}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

async function writeLocalProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(
    `${LOCAL_PROFILE_KEY}.${profile.uid}`,
    JSON.stringify(profile)
  );
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured) {
    return readLocalProfile(uid);
  }
  const snap = await getDoc(doc(getDb(), "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function ensureUserProfile(input: {
  uid: string;
  email?: string | null;
  displayName?: string;
}): Promise<UserProfile> {
  const existing = await getUserProfile(input.uid);
  if (existing) {
    const next: UserProfile = {
      ...existing,
      email: input.email ?? existing.email,
      displayName: input.displayName?.trim() || existing.displayName,
      updatedAt: Date.now(),
    };
    if (!isFirebaseConfigured) {
      await writeLocalProfile(next);
      return next;
    }
    await setDoc(doc(getDb(), "users", input.uid), next, { merge: true });
    return next;
  }

  const profile: UserProfile = {
    uid: input.uid,
    email: input.email ?? null,
    displayName: input.displayName?.trim() || "Traveler",
    onboardingCompleted: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await writeLocalProfile(profile);
    return profile;
  }

  await setDoc(doc(getDb(), "users", input.uid), profile);
  return profile;
}

export async function completeOnboarding(
  uid: string,
  displayName: string
): Promise<UserProfile> {
  const trimmed = displayName.trim() || "Traveler";
  const existing = await ensureUserProfile({ uid, displayName: trimmed });
  const next: UserProfile = {
    ...existing,
    displayName: trimmed,
    onboardingCompleted: true,
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await writeLocalProfile(next);
    return next;
  }

  await updateDoc(doc(getDb(), "users", uid), {
    displayName: trimmed,
    onboardingCompleted: true,
    updatedAt: next.updatedAt,
  });
  return next;
}
