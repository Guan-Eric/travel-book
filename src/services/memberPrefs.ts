import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "@/lib/firebase";

export type TripNotificationPrefs = {
  expenses: boolean;
  agenda: boolean;
  proposals: boolean;
  bookings: boolean;
};

export type MemberPrefs = {
  uid: string;
  notifications: TripNotificationPrefs;
  updatedAt: number;
};

export const DEFAULT_NOTIFICATION_PREFS: TripNotificationPrefs = {
  expenses: true,
  agenda: true,
  proposals: true,
  bookings: true,
};

function localKey(tripId: string, uid: string) {
  return `travelbook.memberPrefs.${tripId}.${uid}`;
}

export async function getMemberPrefs(
  tripId: string,
  uid: string
): Promise<MemberPrefs> {
  if (!isFirebaseConfigured) {
    const raw = await AsyncStorage.getItem(localKey(tripId, uid));
    if (!raw) {
      return {
        uid,
        notifications: { ...DEFAULT_NOTIFICATION_PREFS },
        updatedAt: 0,
      };
    }
    try {
      return JSON.parse(raw) as MemberPrefs;
    } catch {
      return {
        uid,
        notifications: { ...DEFAULT_NOTIFICATION_PREFS },
        updatedAt: 0,
      };
    }
  }

  const snap = await getDoc(
    doc(getDb(), "trips", tripId, "memberPrefs", uid)
  );
  if (!snap.exists()) {
    return {
      uid,
      notifications: { ...DEFAULT_NOTIFICATION_PREFS },
      updatedAt: 0,
    };
  }
  const data = snap.data() as Omit<MemberPrefs, "uid">;
  return {
    uid,
    notifications: {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...data.notifications,
    },
    updatedAt: data.updatedAt ?? 0,
  };
}

export async function updateMemberPrefs(
  tripId: string,
  uid: string,
  notifications: Partial<TripNotificationPrefs>
): Promise<MemberPrefs> {
  const current = await getMemberPrefs(tripId, uid);
  const next: MemberPrefs = {
    uid,
    notifications: { ...current.notifications, ...notifications },
    updatedAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    await AsyncStorage.setItem(localKey(tripId, uid), JSON.stringify(next));
    return next;
  }

  await setDoc(doc(getDb(), "trips", tripId, "memberPrefs", uid), next, {
    merge: true,
  });
  return next;
}
