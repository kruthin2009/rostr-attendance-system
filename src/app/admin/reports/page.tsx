"use client";
import { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { PageHeader } from "@/components/ui";
import { listClasses } from "@/lib/firestore/classes";
import { listStudents } from "@/lib/firestore/students";
import { listAttendanceForClass, computeAttendanceStats } from "@/lib/firestore/attendance";
import { downloadCSV } from "@/lib/export/csv";
import { downloadPDF } from "@/lib/export/pdf";
import { downloadExcel } from "@/lib/export/excel";
import type { ClassDoc, StudentDoc, AttendanceRecord } from "@/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AdminReportsPage() {
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [students, setStudents] = useState<StudentDoc[]>([]);
  const [classId, setClassId] = useState<string>("all");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listClasses(), listStudents()]).then(([c, s]) => {
      setClasses(c);
      setStudents(s);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (classId === "all") {
      if (classes.length === 0) return;
      setLoading(true);
      Promise.all(classes.map((c) => listAttendanceForClass(c.id))).then((lists) => {
        setRecords(lists.flat());
        setLoading(false);
      });
    } else {
      setLoading(true);
      listAttendanceForClass(classId).then((r) => {
        setRecords(r);
        setLoading(false);
      });
    }
  }, [classId, classes]);

  const chartData = useMemo(() => {
    return classes.map((c) => {
      const recs = records.filter((r) => r.classId === c.id);
      const stats = computeAttendanceStats(recs);
      return { name: c.name, attendance: stats.pct };
    });
  }, [classes, records]);

  const departmentData = useMemo(() => {
    const deptOf = new Map(students.map((s) => [s.id, s.department || "Unassigned"]));
    const byDept = new Map<string, AttendanceRecord[]>();
    records.forEach((r) => {
      const dept = deptOf.get(r.studentId) || "Unassigned";
      if (!byDept.has(dept)) byDept.set(dept, []);
      byDept.get(dept)!.push(r);
    });
    return Array.from(byDept.entries()).map(([dept, recs]) => ({
      dept,
      ...computeAttendanceStats(recs)
    }));
  }, [records, students]);

  // Heat map: attendance % per class per weekday
  const heatMap = useMemo(() => {
    return classes.map((c) => {
      const recs = records.filter((r) => r.classId === c.id);
      const byDay = WEEKDAYS.map((_, dayIdx) => {
        const dayRecs = recs.filter((r) => new Date(r.date + "T00:00:00").getDay() === dayIdx);
        return computeAttendanceStats(dayRecs).pct;
      });
      return { className: c.name, byDay };
    });
  }, [classes, records]);

  const overall = computeAttendanceStats(records);

  function reportRows() {
    return records.map((r) => ({
      date: r.date,
      time: r.time,
      student: r.studentName,
      class: classes.find((c) => c.id === r.classId)?.name || r.classId,
      status: r.status,
      method: r.method,
      confidence: r.confidence !== null ? Math.round(r.confidence * 100) + "%" : "manual"
    }));
  }

  function handleExportCSV() {
    downloadCSV(`rostr-attendance-${classId}-${new Date().toISOString().slice(0, 10)}.csv`, reportRows());
  }

  function handleExportPDF() {
    downloadPDF({
      title: "ROSTR — Attendance Report",
      subtitle: `${classId === "all" ? "All classes" : classes.find((c) => c.id === classId)?.name} · Generated ${new Date().toLocaleString()}`,
      columns: ["Date", "Time", "Student", "Class", "Status", "Method", "Confidence"],
      rows: reportRows().map((r) => [r.date, r.time, r.student, r.class, r.status, r.method, r.confidence]),
      summary: [
        { label: "Total records", value: overall.total },
        { label: "Present", value: overall.present },
        { label: "Absent", value: overall.absent },
        { label: "Attendance rate", value: `${overall.pct}%` }
      ],
      filename: `rostr-attendance-${classId}-${new Date().toISOString().slice(0, 10)}.pdf`
    });
  }

  function handleExportExcel() {
    downloadExcel(`rostr-attendance-${classId}-${new Date().toISOString().slice(0, 10)}.xlsx`, "Attendance", reportRows());
  }

  function heatColor(pct: number) {
    if (pct === 0) return "var(--surface-2)";
    const alpha = 0.15 + (pct / 100) * 0.65;
    return `rgba(63,191,176,${alpha.toFixed(2)})`;
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Reports" desc="Attendance summaries across every class — exportable as CSV, Excel, or PDF." />

      <div style={{ display: "flex", gap: 12, marginBottom: 22, alignItems: "center", flexWrap: "wrap" }}>
        <select
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          style={{ padding: "10px 14px", background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)" }}
        >
          <option value="all">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button className="btn btn-ghost" onClick={handleExportCSV} disabled={records.length === 0}>⬇ CSV</button>
        <button className="btn btn-ghost" onClick={handleExportExcel} disabled={records.length === 0}>⬇ Excel</button>
        <button className="btn btn-ghost" onClick={handleExportPDF} disabled={records.length === 0}>⬇ PDF</button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card"><div className="num mono">{overall.total}</div><div className="lbl">Total records</div></div>
            <div className="stat-card"><div className="num mono">{overall.present}</div><div className="lbl">Present</div></div>
            <div className="stat-card"><div className="num mono">{overall.absent}</div><div className="lbl">Absent</div></div>
            <div className="stat-card"><div className="num mono">{overall.pct}%</div><div className="lbl">Attendance rate</div></div>
          </div>

          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 15, marginBottom: 18 }}>Attendance % by class</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="name" stroke="var(--fg-muted)" fontSize={12} />
                <YAxis stroke="var(--fg-muted)" fontSize={12} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 6, color: "var(--fg)" }} />
                <Bar dataKey="attendance" fill="#C9A227" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Attendance heat map</h3>
            <p className="muted" style={{ fontSize: 12, marginBottom: 16 }}>Attendance % by class and day of week.</p>
            <div style={{ overflowX: "auto" }}>
              <table style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", fontSize: 11, color: "var(--fg-muted)", padding: "4px 10px" }} className="mono">CLASS</th>
                    {WEEKDAYS.map((d) => (
                      <th key={d} style={{ fontSize: 11, color: "var(--fg-muted)", padding: "4px 10px" }} className="mono">{d}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatMap.map((row) => (
                    <tr key={row.className}>
                      <td className="mono" style={{ fontSize: 12, padding: "4px 10px" }}>{row.className}</td>
                      {row.byDay.map((pct, i) => (
                        <td key={i} style={{ padding: 4 }}>
                          <div
                            title={`${pct}%`}
                            style={{
                              background: heatColor(pct),
                              borderRadius: 5,
                              height: 32,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 10.5,
                              fontFamily: "'IBM Plex Mono', monospace",
                              color: pct > 40 ? "var(--ink)" : "var(--fg-muted)"
                            }}
                          >
                            {pct > 0 ? `${pct}%` : "—"}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                  {heatMap.length === 0 && (
                    <tr><td colSpan={8} className="muted" style={{ padding: 16 }}>No classes yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 15, marginBottom: 16 }}>By department</h3>
            <div style={{ display: "grid", gap: 10 }}>
              {departmentData.map((d) => (
                <div key={d.dept} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 140, fontSize: 13 }}>{d.dept}</span>
                  <div style={{ flex: 1, background: "var(--surface-2)", borderRadius: 4, height: 10, overflow: "hidden" }}>
                    <div style={{ width: `${d.pct}%`, background: "var(--gold)", height: "100%" }} />
                  </div>
                  <span className="mono" style={{ fontSize: 12, width: 46, textAlign: "right" }}>{d.pct}%</span>
                </div>
              ))}
              {departmentData.length === 0 && <p className="muted" style={{ fontSize: 12.5 }}>No data yet.</p>}
            </div>
          </div>

          <div className="card" style={{ padding: 0 }}>
            <table className="reg-table">
              <thead>
                <tr><th>Date</th><th>Time</th><th>Student</th><th>Class</th><th>Status</th><th>Method</th><th>Confidence</th></tr>
              </thead>
              <tbody>
                {records.slice(0, 100).map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.date}</td>
                    <td className="mono">{r.time}</td>
                    <td>{r.studentName}</td>
                    <td>{classes.find((c) => c.id === r.classId)?.name || r.classId}</td>
                    <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                    <td className="muted" style={{ fontSize: 12 }}>{r.method}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{r.confidence !== null ? Math.round(r.confidence * 100) + "%" : "—"}</td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr><td colSpan={7} className="muted" style={{ textAlign: "center", padding: 24 }}>No attendance records yet.</td></tr>
                )}
              </tbody>
            </table>
            {records.length > 100 && (
              <p className="muted" style={{ fontSize: 12, padding: "12px 16px" }}>
                Showing first 100 of {records.length} — export for the full set.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
