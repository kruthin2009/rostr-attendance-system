export type Role = "admin" | "teacher" | "student";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: Role | null;
}

export interface StudentDoc {
  id: string; // firestore doc id
  studentId: string; // human roll/registration number
  name: string;
  email: string;
  classId: string;
  department: string;
  semester: string;
  rollNumber: string;
  photoURL?: string;
  photoPublicId?: string; // Cloudinary public_id, used to delete the asset when the student is removed
  faceDescriptor: number[] | null; // 128-d face-api.js descriptor, null until enrolled
  createdAt: number;
  active: boolean;
}

export interface TeacherDoc {
  id: string;
  name: string;
  email: string;
  assignedClassIds: string[];
  createdAt: number;
}

export interface ClassDoc {
  id: string;
  name: string; // e.g. CS-301
  subject: string;
  teacherId: string | null;
  studentIds: string[];
  schedule?: string;
  createdAt: number;
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  id: string;
  studentId: string; // StudentDoc.id
  studentName: string;
  classId: string;
  teacherId: string;
  date: string; // YYYY-MM-DD, one record per student per class per date
  time: string;
  status: AttendanceStatus;
  confidence: number | null; // recognition confidence 0-1, null if manual
  method: "face-recognition" | "manual";
  createdAt: number;
}

export interface NotificationDoc {
  id: string;
  userEmail: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
}

export interface SettingsDoc {
  recognitionThreshold: number; // 0-1, lower distance = stricter; we store as similarity threshold
  attendanceWindowMinutes: number;
  requireLiveness: boolean;
  cameraQuality: "low" | "medium" | "high";
  scanIntervalMs: number;
  defaultExportFormat: "csv" | "excel" | "pdf";
}

export const DEFAULT_SETTINGS: SettingsDoc = {
  recognitionThreshold: 0.55,
  attendanceWindowMinutes: 15,
  requireLiveness: true,
  cameraQuality: "medium",
  scanIntervalMs: 700,
  defaultExportFormat: "csv"
};
