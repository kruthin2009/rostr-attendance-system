"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader, StatCard } from "@/components/ui";
import { getStudent } from "@/lib/firestore/students";
import { getClass } from "@/lib/firestore/classes";
import { listAttendanceForStudent, computeAttendanceStats } from "@/lib/firestore/attendance";
import { listNotifications, markNotificationRead } from "@/lib/firestore/notifications";
import type { StudentDoc, ClassDoc, AttendanceRecord, NotificationDoc } from "@/types";

export default function StudentDashboard() {
  const { docId, user } = useAuth();
  const [student, setStudent] = useState<StudentDoc | null>(null);
  const [cls, setCls] = useState<ClassDoc | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  if (!docId || !user?.email) return;

  (async () => {
    try {
      console.log("docId:", docId);
      console.log("email:", user.email);

      const s = await getStudent(docId);
      console.log("Student:", s);

      setStudent(s);

      if (s) {
        const c = await getClass(s.classId);
        console.log("Class:", c);

        const r = await listAttendanceForStudent(docId);
        console.log("Attendance:", r);

        setCls(c);
        setRecords(r);
      }

      if (!user?.email) return;

const n = await listNotifications(user.email);
      console.log("Notifications:", n);

      setNotifications(n);
    } catch (err) {
      console.error("🔥 Student Dashboard Error:", err);
    } finally {
      setLoading(false);
    }
  })();
}, [docId, user?.email]);

  if (loading) return <div className="spinner" />;
  if (!student) return <p className="muted">Student profile not found.</p>;

  const stats = computeAttendanceStats(records);
  const calendarDays = buildCalendar(records);

  return (
    <div>
      <PageHeader eyebrow="Student" title={student.name} desc={`${cls?.name || "—"} · Roll No. ${student.rollNumber}`} />

      <div style={{ display: "flex", gap: 20, marginBottom: 26, alignItems: "center" }}>
        {student.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={student.photoURL} alt={student.name} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--gold)" }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--surface-2)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Space Grotesk'", fontSize: 22 }}>
            {student.name[0]}
          </div>
        )}
        <div>
          <div className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>{student.studentId} · {student.department} · Sem {student.semester}</div>
          <div className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>{student.email}</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard num={`${stats.pct}%`} label="Attendance percentage" />
        <StatCard num={stats.present} label="Present days" />
        <StatCard num={stats.absent} label="Absent days" />
        <StatCard num={stats.late} label="Late days" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 14 }}>Last 28 days</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 5 }}>
            {calendarDays.map((d) => (
              <div
                key={d.date}
                title={`${d.date} — ${d.status || "no class"}`}
                style={{
                  aspectRatio: "1",
                  borderRadius: 4,
                  background:
                    d.status === "present" || d.status === "late"
                      ? "rgba(63,191,176,0.55)"
                      : d.status === "absent"
                        ? "rgba(226,104,92,0.5)"
                        : "var(--surface-2)",
                  fontSize: 9,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--fg-muted)"
                }}
              >
                {d.date.slice(8)}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 14 }}>Notifications</h3>
          <div style={{ maxHeight: 220, overflowY: "auto" }}>
            {notifications.length === 0 && <p className="muted" style={{ fontSize: 12.5 }}>No notifications yet.</p>}
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.read && markNotificationRead(n.id)}
                style={{ padding: "10px 8px", borderBottom: "1px solid var(--line)", cursor: n.read ? "default" : "pointer", opacity: n.read ? 0.6 : 1 }}
              >
                <div style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</div>
                <div className="muted" style={{ fontSize: 12 }}>{n.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20, padding: 0 }}>
        <table className="reg-table">
          <thead><tr><th>Date</th><th>Time</th><th>Status</th></tr></thead>
          <tbody>
            {records.slice(0, 20).map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.date}</td>
                <td className="mono">{r.time}</td>
                <td><span className={`badge ${r.status}`}>{r.status}</span></td>
              </tr>
            ))}
            {records.length === 0 && <tr><td colSpan={3} className="muted" style={{ textAlign: "center", padding: 24 }}>No attendance recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function buildCalendar(records: AttendanceRecord[]) {
  const byDate = new Map(records.map((r) => [r.date, r.status]));
  const days: { date: string; status: string | undefined }[] = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, status: byDate.get(key) });
  }
  return days;
}
