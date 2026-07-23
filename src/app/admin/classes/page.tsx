"use client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { listClasses, createClass, deleteClass, assignTeacherToClass } from "@/lib/firestore/classes";
import { listTeachers } from "@/lib/firestore/teachers";
import { listStudents } from "@/lib/firestore/students";
import type { ClassDoc, TeacherDoc, StudentDoc } from "@/types";

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [teachers, setTeachers] = useState<TeacherDoc[]>([]);
  const [students, setStudents] = useState<StudentDoc[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [schedule, setSchedule] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const [c, t, s] = await Promise.all([listClasses(), listTeachers(), listStudents()]);
    setClasses(c);
    setTeachers(t);
    setStudents(s);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !subject) return;
    setBusy(true);
    await createClass({ name, subject, teacherId: null, schedule });
    setName("");
    setSubject("");
    setSchedule("");
    setShowForm(false);
    setBusy(false);
    refresh();
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Classes" desc="Create classes and assign a teacher to each." />

      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close" : "+ Add Class"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card" style={{ marginBottom: 24, display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 14, alignItems: "end" }}>
          <div className="form-row" style={{ margin: 0 }}>
            <label>Class name (e.g. CS-301)</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-row" style={{ margin: 0 }}>
            <label>Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div className="form-row" style={{ margin: 0 }}>
            <label>Schedule (optional)</label>
            <input value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Mon/Wed/Fri 9:00" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        </form>
      )}

      {loading ? (
        <div className="spinner" />
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {classes.map((c) => (
            <div key={c.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <h3 className="mono" style={{ fontSize: 17 }}>{c.name}</h3>
                  <p className="muted" style={{ fontSize: 13 }}>{c.subject} {c.schedule ? `· ${c.schedule}` : ""}</p>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    if (confirm(`Delete class ${c.name}?`)) {
                      await deleteClass(c.id);
                      refresh();
                    }
                  }}
                >
                  Delete
                </button>
              </div>
              <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ minWidth: 220 }}>
                  <label className="mono" style={{ fontSize: 11, color: "var(--fg-muted)", display: "block", marginBottom: 6 }}>
                    TEACHER
                  </label>
                  <select
                    value={c.teacherId || ""}
                    onChange={async (e) => {
                      await assignTeacherToClass(c.id, e.target.value);
                      refresh();
                    }}
                    style={{
                      padding: "8px 12px",
                      background: "var(--surface-2)",
                      border: "1px solid var(--line-strong)",
                      borderRadius: 5,
                      color: "var(--fg)"
                    }}
                  >
                    <option value="" disabled>Assign a teacher</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="mono" style={{ fontSize: 11, color: "var(--fg-muted)" }}>ENROLLED</span>
                  <div style={{ fontSize: 20, fontFamily: "'Space Grotesk'", color: "var(--gold-light)" }}>
                    {c.studentIds.length} <span style={{ fontSize: 12, color: "var(--fg-muted)" }}>students</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {classes.length === 0 && <p className="muted">No classes yet — add one above.</p>}
        </div>
      )}
    </div>
  );
}
