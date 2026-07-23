import { collection, doc, setDoc, updateDoc, getDoc, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AttendanceRecord, AttendanceStatus } from "@/types";

const COL = "attendance";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Deterministic doc id => one attendance record per student per class per day, which
 *  is what makes "no duplicate attendance in a session" enforceable with a plain write
 *  instead of a race-prone read-then-write. */
function attendanceDocId(studentDocId: string, classId: string, date: string): string {
  return `${classId}_${studentDocId}_${date}`;
}

export async function hasMarkedToday(studentDocId: string, classId: string): Promise<boolean> {
  const id = attendanceDocId(studentDocId, classId, todayStr());
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists();
}

export interface MarkAttendanceInput {
  studentDocId: string;
  studentName: string;
  classId: string;
  teacherId: string;
  status: AttendanceStatus;
  confidence: number | null;
  method: "face-recognition" | "manual";
}

/**
 * Marks attendance. Uses a deterministic doc id (class+student+date) so a second
 * recognition of the same face in the same session is a no-op overwrite of the
 * same record rather than a duplicate row — satisfying "one attendance per
 * student per session" without needing a transaction.
 */
export async function markAttendance(input: MarkAttendanceInput): Promise<{ id: string; alreadyMarked: boolean }> {
  const date = todayStr();
  const id = attendanceDocId(input.studentDocId, input.classId, date);
  const existing = await hasMarkedToday(input.studentDocId, input.classId);
  if (existing) return { id, alreadyMarked: true };

  await setDoc(doc(db, COL, id), {
    studentId: input.studentDocId,
    studentName: input.studentName,
    classId: input.classId,
    teacherId: input.teacherId,
    date,
    time: new Date().toTimeString().slice(0, 8),
    status: input.status,
    confidence: input.confidence,
    method: input.method,
    createdAt: Date.now()
  });
  return { id, alreadyMarked: false };
}

export async function overrideAttendance(id: string, status: AttendanceStatus): Promise<void> {
  await updateDoc(doc(db, COL, id), { status, method: "manual" });
}

export async function listAttendanceForClassDate(classId: string, date: string): Promise<AttendanceRecord[]> {
  const q = query(collection(db, COL), where("classId", "==", classId), where("date", "==", date));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, "id">) }));
}

export async function listAttendanceForStudent(studentDocId: string): Promise<AttendanceRecord[]> {
  const q = query(collection(db, COL), where("studentId", "==", studentDocId), orderBy("date", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, "id">) }));
}

export async function listAttendanceForClass(classId: string): Promise<AttendanceRecord[]> {
  const q = query(collection(db, COL), where("classId", "==", classId), orderBy("date", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, "id">) }));
}

export function computeAttendanceStats(records: AttendanceRecord[]) {
  const total = records.length;
  const present = records.filter((r) => r.status === "present" || r.status === "late").length;
  const absent = records.filter((r) => r.status === "absent").length;
  const late = records.filter((r) => r.status === "late").length;
  const excused = records.filter((r) => r.status === "excused").length;
  const pct = total ? Math.round((present / total) * 1000) / 10 : 0;
  return { total, present, absent, late, excused, pct };
}
