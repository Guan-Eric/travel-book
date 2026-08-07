// Temporary diagnostic: reproduce attachment upload against live rules.
// Creates a throwaway auth user + trip, uploads a tiny image, then cleans up.
import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  deleteUser,
} from "firebase/auth";
import {
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  deleteDoc,
} from "firebase/firestore";
import {
  getStorage,
  ref,
  uploadBytes,
  deleteObject,
} from "firebase/storage";

const app = initializeApp({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const email = `diag-${Date.now()}@example.com`;
const cred = await createUserWithEmailAndPassword(auth, email, "Diag-12345!");
const uid = cred.user.uid;
console.log("signed up throwaway user", uid);

const tripId = `diag_trip_${Date.now()}`;
await setDoc(doc(db, "trips", tripId), {
  name: "Diag Trip",
  ownerId: uid,
  memberIds: [uid],
  members: { [uid]: { displayName: "Diag", role: "owner" } },
  legs: [],
  balances: {},
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
console.log("created trip", tripId);

// 1x1 px JPEG-ish payload; content type is what the rule checks.
const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0xff, 0xd9]);
const path = `trips/${tripId}/attachments/diag_test.jpg`;
try {
  await uploadBytes(ref(storage, path), bytes, { contentType: "image/jpeg" });
  console.log("UPLOAD OK ->", path);
  await deleteObject(ref(storage, path));
  console.log("cleaned up storage object");
} catch (error) {
  console.error("UPLOAD FAILED:", error.code, error.message);
}

await deleteDoc(doc(db, "trips", tripId));
await deleteUser(cred.user);
console.log("cleaned up trip doc and user");
process.exit(0);
