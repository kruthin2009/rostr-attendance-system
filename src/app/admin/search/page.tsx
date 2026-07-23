"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { listStudents } from "@/lib/firestore/students";
import { listTeachers } from "@/lib/firestore/teachers";
import { listClasses } from "@/lib/firestore/classes";
import type { StudentDoc, TeacherDoc, ClassDoc } from "@/types";

export default function AdminSearchPage() {
  const [q, setQ] = useState("");
  const [students, setStudents] = useState<StudentDoc[]>([]);
  const [teachers, setTeachers] = useState<TeacherDoc[]>([]);
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listStudents(), listTeachers(), listClasses()]).then(([s, t, c]) => {
      setStudents(s);
      setTeachers(t);
      setClasses(c);
      setLoading(false);
    });
  }, []);

  const f = q.trim().toLowerCase();
  const classNameOf = (id: string) => classes.find((c) => c.id === id)?.name || id;

  const matchedStudents = f
    ? students.filter(
        (s) =>
          s.name.toLowerCase().includes(f) ||
          s.studentId.toLowerCase().includes(f) ||
          s.rollNumber.toLowerCase().includes(f) ||
          s.email.toLowerCase().includes(f) ||
          classNameOf(s.classId).toLowerCase().includes(f)
      )
    : [];
  const matchedTeachers = f
    ? teachers.filter((t) => t.name.toLowerCase().includes(f) || t.email.toLowerCase().includes(f))
    : [];
  const matchedClasses = f
    ? classes.filter((c) => c.name.toLowerCase().includes(f) || c.subject.toLowerCase().includes(f))
    : [];

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Global Search" desc="Search across students, teachers, and classes by name, ID, roll number, email, or subject." />

      <input
        autoFocus
        placeholder="Search everything..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ width: "100%", padding: "13px 16px", fontSize: 15, background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 6, color: "var(--fg)", marginBottom: 26 }}
      />

      {loading ? (
        <div className="spinner" />
      ) : !f ? (
        <p className="muted">Start typing to search across {students.length} students, {teachers.length} teachers, and {classes.length} classes.</p>
      ) : (
        <div style={{ display: "grid", gap: 24 }}>
          <ResultSection title="Students" count={matchedStudents.length}>
            <table className="reg-table">
              <thead><tr><th>Name</th><th>Roll</th><th>Class</th><th>Email</th></tr></thead>
              <tbody>
                {matchedStudents.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td className="mono">{s.rollNumber}</td>
                    <td>{classNameOf(s.classId)}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{s.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResultSection>

          <ResultSection title="Teachers" count={matchedTeachers.length}>
            <table className="reg-table">
              <thead><tr><th>Name</th><th>Email</th><th>Classes</th></tr></thead>
              <tbody>
                {matchedTeachers.map((t) => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{t.email}</td>
                    <td>{t.assignedClassIds.map(classNameOf).join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResultSection>

          <ResultSection title="Classes" count={matchedClasses.length}>
            <table className="reg-table">
              <thead><tr><th>Class</th><th>Subject</th><th>Students</th></tr></thead>
              <tbody>
                {matchedClasses.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.name}</td>
                    <td>{c.subject}</td>
                    <td>{c.studentIds.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResultSection>

          {matchedStudents.length + matchedTeachers.length + matchedClasses.length === 0 && (
            <p className="muted">No results for &ldquo;{q}&rdquo;.</p>
          )}
        </div>
      )}
    </div>
  );
}

function ResultSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <div className="card" style={{ padding: 0 }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)", fontSize: 13, fontWeight: 600 }}>
        {title} <span className="muted">({count})</span>
      </div>
      {children}
    </div>
  );
}
