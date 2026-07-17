"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  onIdTokenChanged,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { pushSession, clearSession } from "./session-client";
import type { UserDoc } from "@/lib/data/types";

interface AuthState {
  user: User | null;
  profile: (UserDoc & { id: string }) | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
});

/** Push (or clear) the httpOnly session cookie so SSR/edge see the same auth. */
async function syncSessionCookie(user: User | null) {
  try {
    if (user) await pushSession(user);
    else await clearSession();
  } catch {
    // Non-fatal: the client still knows the auth state; SSR guards degrade to
    // sending the user through sign-in again.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<(UserDoc & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onIdTokenChanged(auth(), async (u) => {
      setUser(u);
      setLoading(false);
      await syncSessionCookie(u);
    });
  }, []);

  // Live profile doc (role, username, avatar, subscription) for the current user.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }
    return onSnapshot(
      doc(db(), "users", user.uid),
      (snap) => setProfile(snap.exists() ? { id: snap.id, ...(snap.data() as UserDoc) } : null),
      () => setProfile(null),
    );
  }, [user]);

  const signOut = useCallback(async () => {
    await fbSignOut(auth());
    await syncSessionCookie(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
