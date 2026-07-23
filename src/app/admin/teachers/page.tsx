"use client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { listTeachers, createTeacher, deleteTeacher } from "@/lib/firestore/teachers";
import { listClasses } from "@/lib/firestore/classes";
import type { TeacherDoc, ClassDoc } from "@/types";

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<TeacherDoc[]>([]);
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const [t, c] = await Promise.all([listTeachers(), listClasses()]);
    setTeachers(t);
    setClasses(c);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email) return;
    setBusy(true);
    await createTeacher({ name, email });
    setName("");
    setEmail("");
    setShowForm(false);
    setBusy(false);
    refresh();
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Teachers" desc="Add teachers and see which classes they're assigned to." />

      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close" : "+ Add Teacher"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card" style={{ marginBottom: 24, display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 14, alignItems: "end" }}>
          <div className="form-row" style={{ margin: 0 }}>
            <label>Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-row" style={{ margin: 0 }}>
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Saving..." : "Save"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <table className="reg-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Assigned Classes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{t.email}</td>
                  <td>
                    {t.assignedClassIds.length === 0
                      ? <span className="muted">None</span>
                      : t.assignedClassIds.map((id) => classes.find((c) => c.id === id)?.name).filter(Boolean).join(", ")}
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={async () => {
                        if (confirm(`Remove ${t.name}?`)) {
                          await deleteTeacher(t.id);
                          refresh();
                        }
                      }}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {teachers.length === 0 && (
                <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>No teachers yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
