"use client";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PageHeader, StatCard } from "@/components/ui";
import { listClasses } from "@/lib/firestore/classes";
import type { ClassDoc } from "@/types";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [studentCount, setStudentCount] = useState(0);
  const [teacherCount, setTeacherCount] = useState(0);
  const [classes, setClasses] = useState<ClassDoc[]>([]);
  const [todayPresent, setTodayPresent] = useState(0);
  const [todayTotal, setTodayTotal] = useState(0);

  useEffect(() => {
    (async () => {
      const [studentsSnap, teachersSnap, classList, attendanceTodaySnap] = await Promise.all([
        getDocs(collection(db, "students")),
        getDocs(collection(db, "teachers")),
        listClasses(),
        getDocs(query(collection(db, "attendance"), where("date", "==", todayStr())))
      ]);
      setStudentCount(studentsSnap.size);
      setTeacherCount(teachersSnap.size);
      setClasses(classList);
      setTodayTotal(attendanceTodaySnap.size);
      setTodayPresent(attendanceTodaySnap.docs.filter((d) => ["present", "late"].includes(d.data().status)).length);
      setLoading(false);
    })();
  }, []);

  const attendancePct = todayTotal ? Math.round((todayPresent / todayTotal) * 100) : 0;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Overview" desc="Live snapshot across every class and role." />
      {loading ? (
        <div className="spinner" />
      ) : (
        <>
          <div className="stat-grid">
            <StatCard num={studentCount} label="Total students" />
            <StatCard num={teacherCount} label="Total teachers" />
            <StatCard num={classes.length} label="Total classes" />
            <StatCard num={`${attendancePct}%`} label="Attendance today" />
            <StatCard num={todayPresent} label="Present today" />
            <StatCard num={Math.max(0, todayTotal - todayPresent)} label="Absent / other today" />
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 14 }}>Classes</h3>
            {classes.length === 0 ? (
              <p className="muted" style={{ fontSize: 13.5 }}>
                No classes yet — create one from the Classes tab.
              </p>
            ) : (
              <table className="reg-table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Students</th>
                    <th>Teacher assigned</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id}>
                      <td className="mono">{c.name}</td>
                      <td>{c.subject}</td>
                      <td>{c.studentIds.length}</td>
                      <td>
                        <span className={`badge ${c.teacherId ? "present" : "neutral"}`}>
                          {c.teacherId ? "Assigned" : "Unassigned"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
