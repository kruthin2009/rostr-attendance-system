import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, getDoc, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { TeacherDoc } from "@/types";

const COL = "teachers";

// Keyed by email, same rationale as students.ts — O(1) lookups everywhere,
// and simple, fast Firestore security rules with no query support needed.

export async function listTeachers(): Promise<TeacherDoc[]> {
  const snap = await getDocs(query(collection(db, COL), orderBy("name")));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherDoc, "id">) }));
}

export async function getTeacher(id: string): Promise<TeacherDoc | null> {
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<TeacherDoc, "id">) }) : null;
}

export async function createTeacher(data: Omit<TeacherDoc, "id" | "createdAt" | "assignedClassIds">): Promise<string> {
  const id = data.email.trim().toLowerCase();
  await setDoc(doc(db, COL, id), { ...data, email: id, assignedClassIds: [], createdAt: Date.now() });
  return id;
}

export async function updateTeacher(id: string, data: Partial<TeacherDoc>): Promise<void> {
  await updateDoc(doc(db, COL, id), data as any);
}

export async function deleteTeacher(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
