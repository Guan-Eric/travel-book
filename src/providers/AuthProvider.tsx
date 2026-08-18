import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateEmail,
  updatePassword as firebaseUpdatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { createId } from "@/lib/ids";
import {
  completeOnboarding as persistOnboarding,
  ensureUserProfile,
  getUserProfile,
  type UserProfile,
} from "@/services/users";

export type AuthUser = {
  uid: string;
  email: string | null;
  displayName: string;
  isAnonymous: boolean;
  onboardingCompleted: boolean;
};

type AuthContextValue = {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  usingLocalMode: boolean;
  authError: string | null;
  signUp: (input: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<AuthUser>;
  signIn: (input: { email: string; password: string }) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  updateEmailAddress: (
    email: string,
    currentPassword: string
  ) => Promise<void>;
  updatePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
  completeOnboarding: (displayName: string) => Promise<void>;
  ensureSignedIn: () => Promise<AuthUser>;
};

function authErrorMessage(err: unknown): string {
  const code =
    typeof err === "object" && err && "code" in err
      ? String((err as { code: string }).code)
      : "";
  switch (code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "Current password is incorrect.";
    case "auth/email-already-in-use":
      return "That email is already in use.";
    case "auth/weak-password":
      return "Use at least 6 characters.";
    case "auth/requires-recent-login":
      return "Enter your current password and try again.";
    case "auth/invalid-email":
      return "Enter a valid email.";
    case "auth/missing-password":
      return "Enter your current password.";
    default:
      return err instanceof Error
        ? err.message.replace(/^Firebase:\s*/i, "").replace(/\s*\(.*\)$/, "")
        : "Unknown error";
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);
const LOCAL_USER_KEY = "travelbook.local.user";

async function getOrCreateLocalUser(): Promise<AuthUser> {
  const raw = await AsyncStorage.getItem(LOCAL_USER_KEY);
  let base: AuthUser;
  if (raw) {
    base = JSON.parse(raw) as AuthUser;
  } else {
    base = {
      uid: createId("local"),
      email: null,
      displayName: "Traveler",
      isAnonymous: true,
      onboardingCompleted: false,
    };
    await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(base));
  }
  const profile = await ensureUserProfile({
    uid: base.uid,
    displayName: base.displayName,
  });
  return {
    ...base,
    displayName: profile.displayName,
    onboardingCompleted: profile.onboardingCompleted,
  };
}

function mapFirebaseUser(
  firebaseUser: User,
  profile: UserProfile | null
): AuthUser {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName:
      profile?.displayName || firebaseUser.displayName || "Traveler",
    isAnonymous: firebaseUser.isAnonymous,
    onboardingCompleted: profile?.onboardingCompleted ?? false,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const usingLocalMode = !isFirebaseConfigured;

  useEffect(() => {
    let unsub: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      if (!isFirebaseConfigured) {
        // Local mode still supports a soft "account" + onboarding for UI testing.
        if (!cancelled) {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      try {
        const auth = getFirebaseAuth();
        unsub = onAuthStateChanged(auth, async (firebaseUser) => {
          try {
            if (!firebaseUser || firebaseUser.isAnonymous) {
              if (firebaseUser?.isAnonymous) {
                await firebaseSignOut(auth).catch(() => undefined);
              }
              if (!cancelled) {
                setUser(null);
                setProfile(null);
                setAuthError(null);
              }
              return;
            }

            const nextProfile = await ensureUserProfile({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || undefined,
            });
            if (cancelled) return;
            setProfile(nextProfile);
            setUser(mapFirebaseUser(firebaseUser, nextProfile));
            setAuthError(null);
          } catch (err) {
            const message =
              err instanceof Error ? err.message : "Auth state failed";
            console.warn(message, err);
            if (!cancelled) {
              setUser(null);
              setProfile(null);
              setAuthError(message);
            }
          } finally {
            if (!cancelled) setLoading(false);
          }
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Firebase Auth init failed";
        console.warn(message, err);
        if (!cancelled) {
          setUser(null);
          setAuthError(message);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      usingLocalMode,
      authError,
      async signUp({ email, password, displayName }) {
        const trimmedName = displayName.trim() || "Traveler";
        const normalizedEmail = email.trim().toLowerCase();

        if (!isFirebaseConfigured) {
          const local: AuthUser = {
            uid: createId("local"),
            email: normalizedEmail,
            displayName: trimmedName,
            isAnonymous: false,
            onboardingCompleted: false,
          };
          await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(local));
          const nextProfile = await ensureUserProfile({
            uid: local.uid,
            email: normalizedEmail,
            displayName: trimmedName,
          });
          setProfile(nextProfile);
          setUser({
            ...local,
            onboardingCompleted: nextProfile.onboardingCompleted,
          });
          return local;
        }

        const auth = getFirebaseAuth();
        const cred = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password
        );
        await updateProfile(cred.user, { displayName: trimmedName });
        const nextProfile = await ensureUserProfile({
          uid: cred.user.uid,
          email: normalizedEmail,
          displayName: trimmedName,
        });
        const mapped = mapFirebaseUser(cred.user, nextProfile);
        setProfile(nextProfile);
        setUser(mapped);
        setAuthError(null);
        return mapped;
      },
      async signIn({ email, password }) {
        const normalizedEmail = email.trim().toLowerCase();

        if (!isFirebaseConfigured) {
          const local = await getOrCreateLocalUser();
          const withEmail = {
            ...local,
            email: normalizedEmail,
            isAnonymous: false,
          };
          await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(withEmail));
          setUser(withEmail);
          return withEmail;
        }

        const auth = getFirebaseAuth();
        const cred = await signInWithEmailAndPassword(
          auth,
          normalizedEmail,
          password
        );
        const nextProfile =
          (await getUserProfile(cred.user.uid)) ??
          (await ensureUserProfile({
            uid: cred.user.uid,
            email: cred.user.email,
            displayName: cred.user.displayName || undefined,
          }));
        const mapped = mapFirebaseUser(cred.user, nextProfile);
        setProfile(nextProfile);
        setUser(mapped);
        setAuthError(null);
        return mapped;
      },
      async signOut() {
        if (!isFirebaseConfigured) {
          await AsyncStorage.removeItem(LOCAL_USER_KEY);
          setUser(null);
          setProfile(null);
          return;
        }
        await firebaseSignOut(getFirebaseAuth());
        setUser(null);
        setProfile(null);
      },
      async updateEmailAddress(email: string, currentPassword: string) {
        if (!user) throw new Error("Not signed in");
        const normalized = email.trim().toLowerCase();
        if (!normalized) throw new Error("Enter a valid email.");

        if (!isFirebaseConfigured) {
          const next = { ...user, email: normalized };
          await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(next));
          const nextProfile = await ensureUserProfile({
            uid: user.uid,
            email: normalized,
            displayName: user.displayName,
          });
          setProfile(nextProfile);
          setUser({
            ...next,
            onboardingCompleted: nextProfile.onboardingCompleted,
          });
          return;
        }

        const auth = getFirebaseAuth();
        const current = auth.currentUser;
        if (!current?.email) throw new Error("Not signed in");
        try {
          const cred = EmailAuthProvider.credential(
            current.email,
            currentPassword
          );
          await reauthenticateWithCredential(current, cred);
          await updateEmail(current, normalized);
          const nextProfile = await ensureUserProfile({
            uid: current.uid,
            email: normalized,
            displayName: current.displayName || user.displayName,
          });
          setProfile(nextProfile);
          setUser(mapFirebaseUser(current, nextProfile));
        } catch (err) {
          throw new Error(authErrorMessage(err));
        }
      },
      async updatePassword(currentPassword: string, newPassword: string) {
        if (!user) throw new Error("Not signed in");
        if (!isFirebaseConfigured) {
          throw new Error(
            "Passwords can only be changed when signed in with Firebase."
          );
        }
        const auth = getFirebaseAuth();
        const current = auth.currentUser;
        if (!current?.email) throw new Error("Not signed in");
        try {
          const cred = EmailAuthProvider.credential(
            current.email,
            currentPassword
          );
          await reauthenticateWithCredential(current, cred);
          await firebaseUpdatePassword(current, newPassword);
        } catch (err) {
          throw new Error(authErrorMessage(err));
        }
      },
      async setDisplayName(name: string) {
        const trimmed = name.trim() || "Traveler";
        if (!user) return;

        if (!isFirebaseConfigured) {
          const next = { ...user, displayName: trimmed };
          await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(next));
          const nextProfile = await ensureUserProfile({
            uid: user.uid,
            displayName: trimmed,
            email: user.email,
          });
          setProfile(nextProfile);
          setUser({
            ...next,
            onboardingCompleted: nextProfile.onboardingCompleted,
          });
          return;
        }

        const auth = getFirebaseAuth();
        if (auth.currentUser) {
          await updateProfile(auth.currentUser, { displayName: trimmed });
          const nextProfile = await ensureUserProfile({
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            displayName: trimmed,
          });
          setProfile(nextProfile);
          setUser(mapFirebaseUser(auth.currentUser, nextProfile));
        }
      },
      async completeOnboarding(displayName: string) {
        if (!user) throw new Error("Not signed in");
        const nextProfile = await persistOnboarding(user.uid, displayName);
        if (!isFirebaseConfigured) {
          const next = {
            ...user,
            displayName: nextProfile.displayName,
            onboardingCompleted: true,
          };
          await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(next));
          setProfile(nextProfile);
          setUser(next);
          return;
        }
        const auth = getFirebaseAuth();
        if (auth.currentUser) {
          await updateProfile(auth.currentUser, {
            displayName: nextProfile.displayName,
          });
          setProfile(nextProfile);
          setUser(mapFirebaseUser(auth.currentUser, nextProfile));
        }
      },
      async ensureSignedIn() {
        if (user && !user.isAnonymous) return user;
        throw new Error("Please sign in to continue.");
      },
    }),
    [user, profile, loading, usingLocalMode, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
