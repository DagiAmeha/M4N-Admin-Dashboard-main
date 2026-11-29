import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import api from "../api/axios";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getFirebaseSignInErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: string }).code)
      : "";

  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Incorrect email or password. Please try again.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network issue detected. Check your internet connection and try again.";
    default:
      return "Unable to sign in right now. Please try again.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function getAdminProfile(fbUser: FirebaseUser): Promise<User> {
    const token = await fbUser.getIdToken();
    const res = await api.post("/api/auth/session", { idToken: token });
    const profile: User = res.data?.user ?? res.data?.data;
    if (!profile || (profile.role !== "admin" && !profile.is_admin)) {
      throw new Error("Access denied. Admin account required.");
    }
    localStorage.setItem("admin_token", token);
    localStorage.setItem("admin_user", JSON.stringify(profile));
    return profile;
  }

  // Keep token fresh whenever Firebase refreshes it
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(
      auth,
      async (fbUser: FirebaseUser | null) => {
        if (fbUser) {
          try {
            const profile = await getAdminProfile(fbUser);
            if (active) setUser(profile);
          } catch {
            if (active) setUser(null);
            localStorage.removeItem("admin_user");
            localStorage.removeItem("admin_token");
            await signOut(auth);
          }
        } else {
          localStorage.removeItem("admin_token");
          localStorage.removeItem("admin_user");
          setUser(null);
        }
        if (active) setLoading(false);
      },
    );
    return () => { active = false; unsubscribe(); };
  }, []);

  async function login(email: string, password: string) {
    // 1. Firebase sign-in
    let credential;
    try {
      credential = await signInWithEmailAndPassword(auth, email, password);
    } catch (error: unknown) {
      throw new Error(getFirebaseSignInErrorMessage(error));
    }

    let profile: User;
    try {
      profile = await getAdminProfile(credential.user);
    } catch (error) {
      await signOut(auth);
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
      throw error;
    }
    setUser(profile);
  }

  async function logout() {
    await signOut(auth);
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
