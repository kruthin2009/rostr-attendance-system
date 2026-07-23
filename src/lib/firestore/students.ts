import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { StudentDoc } from "@/types";

const COL = "students";

// Student docs are keyed by email (their login identity), not an
// auto-generated id — this makes both client lookups and Firestore security
// rules O(1) get()/exists() calls instead of queries, and keeps "the email
// IS the identity" (per spec) enforced structurally rather than by convention.

export async function listStudents(classId?: string): Promise<StudentDoc[]> {
  const base = collection(db, COL);
  const q = classId ? query(base, where("classId", "==", classId)) : query(base, orderBy("name"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentDoc, "id">) }));
}

export async function getStudent(id: string): Promise<StudentDoc | null> {
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<StudentDoc, "id">) }) : null;
}

export async function getStudentsByIds(ids: string[]): Promise<StudentDoc[]> {
  if (!ids.length) return [];
  const results = await Promise.all(ids.map((id) => getStudent(id)));
  return results.filter((s): s is StudentDoc => s !== null);
}

export async function createStudent(
  data: Omit<StudentDoc, "id" | "createdAt" | "faceDescriptor" | "active">
): Promise<string> {
  const id = data.email.trim().toLowerCase();
  await setDoc(doc(db, COL, id), {
    ...data,
    email: id,
    faceDescriptor: null,
    active: true,
    createdAt: Date.now()
  });
  return id;
}

export async function updateStudent(id: string, data: Partial<StudentDoc>): Promise<void> {
  await updateDoc(doc(db, COL, id), data as any);
}

export async function setStudentFaceDescriptor(id: string, descriptor: number[]): Promise<void> {
  await updateDoc(doc(db, COL, id), { faceDescriptor: descriptor });
}

export async function deleteStudent(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}

export async function findStudentByEmail(email: string): Promise<StudentDoc | null> {
  return getStudent(email.trim().toLowerCase());
}
