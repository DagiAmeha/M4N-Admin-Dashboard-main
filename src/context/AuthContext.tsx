import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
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
import { signInErrorMessage, UserFacingError } from "../api/errors";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionError: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function getAdminProfile(firebaseUser: FirebaseUser): Promise<User> {
  const idToken = await firebaseUser.getIdToken();
  const { data } = await api.post<{ user?: User; data?: User }>("/api/auth/session", { idToken });
  const profile = data.user ?? data.data;
  if (!profile || (profile.role !== "admin" && profile.is_admin !== true)) {
    throw new UserFacingError("Admin access is required.");
  }
  return profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const signingIn = useRef(false);

  useEffect(() => {
    // Firebase manages session persistence and supplies the current ID token.
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active || signingIn.current) return;
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await getAdminProfile(firebaseUser);
        if (active && auth.currentUser?.uid === firebaseUser.uid) setUser(profile);
      } catch (error) {
        if (active && auth.currentUser?.uid === firebaseUser.uid) {
          setUser(null);
          setSessionError(signInErrorMessage(error));
          await signOut(auth).catch(() => undefined);
        }
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  async function login(email: string, password: string) {
    signingIn.current = true;
    setSessionError("");
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      try {
        const profile = await getAdminProfile(credential.user);
        if (auth.currentUser?.uid !== credential.user.uid) {
          throw new UserFacingError("Sign-in ended. Try again.");
        }
        setUser(profile);
      } catch (error) {
        if (auth.currentUser?.uid === credential.user.uid) {
          await signOut(auth).catch(() => undefined);
        }
        setUser(null);
        throw error;
      }
    } finally {
      signingIn.current = false;
    }
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
