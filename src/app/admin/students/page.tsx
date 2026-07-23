"use client";
import { useEffect, useRef, useState } from "react";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { PageHeader } from "@/components/ui";
import {
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  setStudentFaceDescriptor
} from "@/lib/firestore/students";
import { listClasses, addStudentToClass } from "@/lib/firestore/classes";
import { loadFaceModels, detectSingleFace, areModelsLoaded } from "@/lib/face/faceEngine";
import type { StudentDoc, ClassDoc } from "@/types";

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentDoc[]>([]);
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const [s, c] = await Promise.all([listStudents(), listClasses()]);
    setStudents(s);
    setClasses(c);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = students.filter((s) => {
    const f = search.trim().toLowerCase();
    if (!f) return true;
    return (
      s.name.toLowerCase().includes(f) ||
      s.studentId.toLowerCase().includes(f) ||
      s.rollNumber.toLowerCase().includes(f) ||
      s.email.toLowerCase().includes(f)
    );
  });

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Students" desc="Enroll students and generate their face-recognition profile." />

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <input
          placeholder="Search by name, ID, roll number, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1,
            padding: "11px 14px",
            background: "var(--surface-2)",
            border: "1px solid var(--line-strong)",
            borderRadius: 5,
            color: "var(--fg)"
          }}
        />
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close" : "+ Add Student"}
        </button>
      </div>

      {showForm && (
        <AddStudentForm
          classes={classes}
          onDone={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <table className="reg-table">
            <thead>
              <tr>
                <th>Roll</th>
                <th>Name</th>
                <th>Class</th>
                <th>Email</th>
                <th>Face Enrolled</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.rollNumber}</td>
                  <td>{s.name}</td>
                  <td>{classes.find((c) => c.id === s.classId)?.name || "—"}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{s.email}</td>
                  <td>
                    <span className={`badge ${s.faceDescriptor ? "present" : "absent"}`}>
                      {s.faceDescriptor ? "Enrolled" : "Not enrolled"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${s.active ? "present" : "neutral"}`}>
                      {s.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={async () => {
                        if (confirm(`Remove ${s.name}? This cannot be undone.`)) {
                          await deleteStudent(s.id);
                          refresh();
                        }
                      }}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="muted" style={{ textAlign: "center", padding: 24 }}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AddStudentForm({ classes, onDone }: { classes: ClassDoc[]; onDone: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [modelsReady, setModelsReady] = useState(areModelsLoaded());
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!modelsReady) {
      loadFaceModels()
        .then(() => setModelsReady(true))
        .catch((e) => setError("Could not load face-recognition models: " + e.message));
    }
  }, [modelsReady]);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name || !email || !studentId || !rollNumber || !classId) {
      setError("Please fill in all required fields.");
      return;
    }
    setBusy(true);
    try {
      setStatus("Creating student record...");
      const id = await createStudent({
        name,
        email,
        studentId,
        rollNumber,
        department,
        semester,
        classId
      });
      await addStudentToClass(classId, id);

      if (photoFile) {
        setStatus("Uploading photo...");
        const upload = await uploadToCloudinary(photoFile);

await updateStudent(id, {
  photoURL: upload.url,
});

        setStatus("Detecting face and generating embedding...");
        if (!modelsReady) await loadFaceModels();
        if (imgRef.current) {
          const detection = await detectSingleFace(imgRef.current);
          if (detection) {
            await setStudentFaceDescriptor(id, Array.from(detection.descriptor));
            setStatus("Face enrolled successfully.");
          } else {
            setStatus("Student created, but no face was detected in the photo — enroll a clearer photo later.");
          }
        }
      } else {
        setStatus("Student created without a photo — face recognition needs one to be enrolled later.");
      }

      setTimeout(onDone, 900);
    } catch (e: any) {
      setError(e?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card fade-in" style={{ marginBottom: 24 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="form-row">
          <label>Full name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Email (login identity) *</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Student ID *</label>
          <input value={studentId} onChange={(e) => setStudentId(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Roll number *</label>
          <input value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Department</label>
          <input value={department} onChange={(e) => setDepartment(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Semester</label>
          <input value={semester} onChange={(e) => setSemester(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Class *</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} required>
            <option value="" disabled>Select a class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Face photo (clear, front-facing)</label>
          <input type="file" accept="image/*" onChange={onFileChange} />
        </div>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={imgRef} src={preview} alt="preview" crossOrigin="anonymous" style={{ maxWidth: 160, borderRadius: 8, marginTop: 4, marginBottom: 12 }} />
      )}

      {!modelsReady && <p className="muted" style={{ fontSize: 12 }}>Loading face-recognition models…</p>}
      {status && <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>{status}</p>}
      {error && <p style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 8 }}>{error}</p>}

      <div style={{ marginTop: 16 }}>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Saving..." : "Save Student"}
        </button>
      </div>
    </form>
  );
}
