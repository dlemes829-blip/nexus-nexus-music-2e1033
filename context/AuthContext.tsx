// AuthContext — real credential auth (register + login with hashed passwords)
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUri?: string;
  plan: "free" | "premium";
  joinedAt: number;
}

interface StoredUser extends User {
  passwordHash: string;
}

export type AuthError =
  | "EMAIL_NOT_FOUND"
  | "WRONG_PASSWORD"
  | "EMAIL_TAKEN"
  | "WEAK_PASSWORD"
  | "INVALID_EMAIL"
  | "UNKNOWN";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signIn:    (email: string, password: string) => Promise<{ error?: AuthError }>;
  signUp:    (name: string, email: string, password: string) => Promise<{ error?: AuthError }>;
  signOut:   () => Promise<void>;
  updateUser:(updates: Partial<User>) => Promise<void>;
}

const AuthContext    = createContext<AuthContextType | null>(null);
const SESSION_KEY    = "@nexus_session_v3";
const REGISTRY_KEY   = "@nexus_registry_v3";

// ─── Deterministic hash (no native crypto needed) ────────────────────────────
function hashPassword(password: string, salt: string): string {
  const str = salt + password + "NexusMusicSecret2025";
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
    h = h >>> 0;
  }
  // 4 more rounds to strengthen
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) ^ (str.charCodeAt(i) + r);
      h = h >>> 0;
    }
  }
  return h.toString(16).padStart(8, "0");
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validatePassword(pw: string): boolean {
  return pw.length >= 6;
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

async function getRegistry(): Promise<StoredUser[]> {
  try {
    const raw = await AsyncStorage.getItem(REGISTRY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function saveRegistry(users: StoredUser[]): Promise<void> {
  await AsyncStorage.setItem(REGISTRY_KEY, JSON.stringify(users)).catch(() => {});
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]       = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY)
      .then(raw => { if (raw) setUser(JSON.parse(raw)); })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const saveSession = async (u: User) => {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u)).catch(() => {});
    setUser(u);
  };

  const signIn = useCallback(async (email: string, password: string): Promise<{ error?: AuthError }> => {
    const e = email.trim().toLowerCase();
    if (!validateEmail(e)) return { error: "INVALID_EMAIL" };

    const registry = await getRegistry();
    const found = registry.find(u => u.email.toLowerCase() === e);
    if (!found) return { error: "EMAIL_NOT_FOUND" };

    const hash = hashPassword(password, found.id);
    if (hash !== found.passwordHash) return { error: "WRONG_PASSWORD" };

    const { passwordHash: _, ...publicUser } = found;
    await saveSession(publicUser);
    return {};
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<{ error?: AuthError }> => {
    const e = email.trim().toLowerCase();
    const n = name.trim();

    if (!validateEmail(e))     return { error: "INVALID_EMAIL" };
    if (!validatePassword(password)) return { error: "WEAK_PASSWORD" };

    const registry = await getRegistry();
    if (registry.find(u => u.email.toLowerCase() === e)) return { error: "EMAIL_TAKEN" };

    const id   = genId();
    const salt = id;
    const newStored: StoredUser = {
      id,
      name:         n || e.split("@")[0],
      email:        e,
      passwordHash: hashPassword(password, salt),
      plan:         "free",
      joinedAt:     Date.now(),
    };

    await saveRegistry([...registry, newStored]);
    const { passwordHash: _, ...publicUser } = newStored;
    await saveSession(publicUser);
    return {};
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    setUser(null);
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    await saveSession(updated);
    // Also update registry record (non-password fields)
    const registry = await getRegistry();
    const updated2 = registry.map(u => u.id === user.id ? { ...u, ...updates } : u);
    await saveRegistry(updated2);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
