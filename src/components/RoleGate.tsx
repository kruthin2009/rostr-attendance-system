"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import type { Role } from "@/types";

/**
 * Client-side route guard. This is a UX convenience (fast redirect, no
 * flash of wrong content) — it is NOT the security boundary. The real
 * enforcement lives in firestore.rules, which checks the same admins/
 * teachers/students collections server-side on every read and write.
 */
export function RoleGate({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (role === null) {
      router.replace("/login?pending=1");
      return;
    }
    if (!allow.includes(role)) {
      router.replace(`/${role}`);
    }
  }, [loading, user, role, allow, router]);

  if (loading || !user || role === null || !allow.includes(role)) {
    return (
      <div className="center-screen">
        <div className="spinner" />
      </div>
    );
  }

  return <>{children}</>;
}
