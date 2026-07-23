import {
  signInWithPopup,
  signOut,
  type User
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import type { Role } from "@/types";

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const email = result.user.email || "";
  const isGmail = email.endsWith("@gmail.com");
  const isAllowedWorkspace = isGmail ? true : await isWorkspaceDomainAllowed(email);
  if (!isGmail && !isAllowedWorkspace) {
    await signOut(auth);
    throw new Error(
      "This app only accepts Gmail sign-in (or an approved Google Workspace domain). Please sign in with a Gmail account."
    );
  }
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

async function isWorkspaceDomainAllowed(email: string): Promise<boolean> {
  try {
    const domain = email.split("@")[1];
    const snap = await getDoc(doc(db, "settings", "allowedDomains"));
    const domains: string[] = snap.exists() ? snap.data().domains || [] : [];
    return domains.includes(domain);
  } catch {
    return false;
  }
}

/**
 * Resolves a signed-in user's role by checking Firestore — never trusts the
 * client. Order: admins -> teachers -> students. All three collections are
 * keyed by email, so this is three cheap get()s, not queries. Returns
 * role: null if the email isn't registered anywhere yet (the UI shows an
 * "access pending" screen).
 */
export async function resolveRole(email: string): Promise<{ role: Role | null; docId: string | null }> {
  const id = email.trim().toLowerCase();

  const adminSnap = await getDoc(doc(db, "admins", id));
  if (adminSnap.exists()) return { role: "admin", docId: id };

  const teacherSnap = await getDoc(doc(db, "teachers", id));
  if (teacherSnap.exists()) return { role: "teacher", docId: id };

  const studentSnap = await getDoc(doc(db, "students", id));
  if (studentSnap.exists()) return { role: "student", docId: id };

  return { role: null, docId: null };
}
