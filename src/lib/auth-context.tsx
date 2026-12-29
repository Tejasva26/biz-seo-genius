
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

import { auth } from "./firebase";
import { setStorageOwner } from "./seo-store";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const AUTH_MIGRATION_KEY = "rankforge_session_auth_migrated_v1";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const firebaseAuth = auth;

    if (!firebaseAuth) {
      setLoading(false);
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    const initializeAuth = async () => {
      try {
        await setPersistence(firebaseAuth, inMemoryPersistence);
        await signOut(firebaseAuth);

        if (cancelled) return;

        const migrationDone =
          window.localStorage.getItem(AUTH_MIGRATION_KEY) === "true";

        if (!migrationDone) {
          await signOut(firebaseAuth);

          window.localStorage.setItem(AUTH_MIGRATION_KEY, "true");
        }

        if (cancelled) return;

        unsubscribe = onAuthStateChanged(
          firebaseAuth,
          (currentUser) => {
            setStorageOwner(currentUser?.uid ?? null);
            setUser(currentUser);
            setLoading(false);
          },
          (error) => {
            console.error("Authentication state error:", error);
            setUser(null);
            setLoading(false);
          },
        );
      } catch (error) {
        console.error("Authentication initialization failed:", error);
        setUser(null);
        setLoading(false);
      }
    };

    void initializeAuth();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const signUp = async (email: string, password: string) => {
    if (!auth) throw new Error("Authentication is unavailable.");
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const logIn = async (email: string, password: string) => {
    if (!auth) throw new Error("Authentication is unavailable.");
    await signInWithEmailAndPassword(auth, email, password);
  };

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error("Authentication is unavailable.");
    await sendPasswordResetEmail(auth, email);
  };

  const logOut = async () => {
    if (!auth) throw new Error("Authentication is unavailable.");
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signUp, logIn, resetPassword, logOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
