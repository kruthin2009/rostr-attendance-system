"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/ui";
import { listClassesForTeacher } from "@/lib/firestore/classes";
import type { ClassDoc } from "@/types";

export default function TeacherDashboard() {
  const { docId } = useAuth();
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!docId) return;
    listClassesForTeacher(docId).then((c) => {
      setClasses(c);
      setLoading(false);
    });
  }, [docId]);

  return (
    <div>
      <PageHeader eyebrow="Teacher" title="My Classes" desc="Open a class to start a live attendance session." />
      {loading ? (
        <div className="spinner" />
      ) : classes.length === 0 ? (
        <p className="muted">No classes assigned to you yet — ask an admin to assign one.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
          {classes.map((c) => (
            <Link key={c.id} href={`/teacher/class/${c.id}/session`} className="card" style={{ display: "block" }}>
              <div className="mono" style={{ fontSize: 12, color: "var(--gold-light)", marginBottom: 6 }}>{c.name}</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{c.subject}</div>
              <div className="muted" style={{ fontSize: 12.5 }}>{c.studentIds.length} students {c.schedule ? `· ${c.schedule}` : ""}</div>
              <div style={{ marginTop: 14 }}>
                <span className="btn btn-primary btn-sm">Start Session →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
