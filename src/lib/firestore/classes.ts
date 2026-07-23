import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  arrayUnion,
  arrayRemove
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ClassDoc } from "@/types";
import { updateTeacher, getTeacher } from "./teachers";

const COL = "classes";

export async function listClasses(): Promise<ClassDoc[]> {
  const snap = await getDocs(query(collection(db, COL), orderBy("name")));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassDoc, "id">) }));
}

export async function listClassesForTeacher(teacherId: string): Promise<ClassDoc[]> {
  const q = query(collection(db, COL), where("teacherId", "==", teacherId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassDoc, "id">) }));
}

export async function getClass(id: string): Promise<ClassDoc | null> {
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<ClassDoc, "id">) }) : null;
}

export async function createClass(data: Omit<ClassDoc, "id" | "createdAt" | "studentIds">): Promise<string> {
  const ref = await addDoc(collection(db, COL), { ...data, studentIds: [], createdAt: Date.now() });
  return ref.id;
}

export async function deleteClass(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}

export async function addStudentToClass(classId: string, studentDocId: string): Promise<void> {
  await updateDoc(doc(db, COL, classId), { studentIds: arrayUnion(studentDocId) });
}

export async function removeStudentFromClass(classId: string, studentDocId: string): Promise<void> {
  await updateDoc(doc(db, COL, classId), { studentIds: arrayRemove(studentDocId) });
}

/** Assigns a teacher to a class and keeps the teacher's assignedClassIds list in sync. */
export async function assignTeacherToClass(classId: string, teacherId: string): Promise<void> {
  const cls = await getClass(classId);
  if (cls?.teacherId && cls.teacherId !== teacherId) {
    const prev = await getTeacher(cls.teacherId);
    if (prev) {
      await updateTeacher(prev.id, { assignedClassIds: prev.assignedClassIds.filter((c) => c !== classId) });
    }
  }
  await updateDoc(doc(db, COL, classId), { teacherId });
  const teacher = await getTeacher(teacherId);
  if (teacher && !teacher.assignedClassIds.includes(classId)) {
    await updateTeacher(teacherId, { assignedClassIds: [...teacher.assignedClassIds, classId] });
  }
}
