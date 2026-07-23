"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/ui";
import { listClassesForTeacher } from "@/lib/firestore/classes";
import { listAttendanceForClass, overrideAttendance } from "@/lib/firestore/attendance";
import { downloadCSV } from "@/lib/export/csv";
import { downloadPDF } from "@/lib/export/pdf";
import { downloadExcel } from "@/lib/export/excel";
import type { ClassDoc, AttendanceRecord, AttendanceStatus } from "@/types";

export default function TeacherHistoryPage() {
  const { docId } = useAuth();
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [classId, setClassId] = useState<string>("");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!docId) return;
    listClassesForTeacher(docId).then((c) => {
      setClasses(c);
      if (c[0]) setClassId(c[0].id);
      setLoading(false);
    });
  }, [docId]);

  useEffect(() => {
    if (!classId) return;
    setLoading(true);
    listAttendanceForClass(classId).then((r) => {
      setRecords(r);
      setLoading(false);
    });
  }, [classId]);

  async function handleOverride(id: string, status: AttendanceStatus) {
    await overrideAttendance(id, status);
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status, method: "manual" } : r)));
  }

  return (
    <div>
      <PageHeader eyebrow="Teacher" title="Attendance History" desc="Review and correct attendance for your classes." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          style={{ padding: "10px 14px", background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)" }}
        >
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button
          className="btn btn-ghost"
          disabled={records.length === 0}
          onClick={() =>
            downloadCSV(
              `attendance-${classId}.csv`,
              records.map((r) => ({ date: r.date, time: r.time, student: r.studentName, status: r.status, method: r.method }))
            )
          }
        >
          ⬇ CSV
        </button>
        <button
          className="btn btn-ghost"
          disabled={records.length === 0}
          onClick={() =>
            downloadExcel(
              `attendance-${classId}.xlsx`,
              "Attendance",
              records.map((r) => ({ date: r.date, time: r.time, student: r.studentName, status: r.status, method: r.method }))
            )
          }
        >
          ⬇ Excel
        </button>
        <button
          className="btn btn-ghost"
          disabled={records.length === 0}
          onClick={() =>
            downloadPDF({
              title: `Attendance — ${classes.find((c) => c.id === classId)?.name || classId}`,
              columns: ["Date", "Time", "Student", "Status", "Method"],
              rows: records.map((r) => [r.date, r.time, r.studentName, r.status, r.method]),
              filename: `attendance-${classId}.pdf`
            })
          }
        >
          ⬇ PDF
        </button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <table className="reg-table">
            <thead>
              <tr><th>Date</th><th>Time</th><th>Student</th><th>Status</th><th>Method</th><th>Edit</th></tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.date}</td>
                  <td className="mono">{r.time}</td>
                  <td>{r.studentName}</td>
                  <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                  <td className="muted" style={{ fontSize: 12 }}>{r.method}</td>
                  <td>
                    <select
                      value={r.status}
                      onChange={(e) => handleOverride(r.id, e.target.value as AttendanceStatus)}
                      style={{ padding: "5px 8px", fontSize: 12, background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)" }}
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                      <option value="excused">Excused</option>
                    </select>
                  </td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: "center", padding: 24 }}>No records for this class yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
