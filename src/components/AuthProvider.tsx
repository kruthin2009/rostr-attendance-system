"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { resolveRole } from "@/lib/auth";
import type { Role } from "@/types";

interface AuthState {
  user: User | null;
  role: Role | null;
  docId: string | null; // the Firestore doc id tied to this user (teacher/student doc, or email for admin)
  loading: boolean;
  refreshRole: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  role: null,
  docId: null,
  loading: true,
  refreshRole: async () => {}
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshRole() {
    if (!auth.currentUser?.email) return;
    const { role, docId } = await resolveRole(auth.currentUser.email);
    setRole(role);
    setDocId(docId);
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u?.email) {
        const { role, docId } = await resolveRole(u.email);
        setRole(role);
        setDocId(docId);
      } else {
        setRole(null);
        setDocId(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, docId, loading, refreshRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
