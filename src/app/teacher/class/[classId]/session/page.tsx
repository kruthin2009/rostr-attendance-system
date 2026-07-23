"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PageHeader } from "@/components/ui";
import { getClass } from "@/lib/firestore/classes";
import { getStudentsByIds } from "@/lib/firestore/students";
import { markAttendance, listAttendanceForClassDate, overrideAttendance } from "@/lib/firestore/attendance";
import { getSettings } from "@/lib/firestore/settings";
import { notifyUser } from "@/lib/firestore/notifications";
import { loadFaceModels, detectAllFaces, findBestMatch, type MatchCandidate } from "@/lib/face/faceEngine";
import { LivenessTracker } from "@/lib/face/liveness";
import type { ClassDoc, StudentDoc, SettingsDoc, AttendanceRecord } from "@/types";

interface RecognizedEvent {
  studentId: string;
  name: string;
  confidence: number;
  time: string;
  alreadyMarked: boolean;
}

export default function AttendanceSessionPage({ params }: { params: { classId: string } }) {
  const { docId: teacherId } = useAuth();
  const [cls, setCls] = useState<ClassDoc | null>(null);
  const [roster, setRoster] = useState<StudentDoc[]>([]);
  const [settings, setSettings] = useState<SettingsDoc | null>(null);
  const [todaysRecords, setTodaysRecords] = useState<AttendanceRecord[]>([]);
  const [events, setEvents] = useState<RecognizedEvent[]>([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelsReady, setModelsReady] = useState(false);
  const [manualQuery, setManualQuery] = useState("");
  const [unknownCount, setUnknownCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const livenessMap = useRef<Map<string, LivenessTracker>>(new Map());

  useEffect(() => {
    (async () => {
      const [c, s] = await Promise.all([getClass(params.classId), getSettings()]);
      setCls(c);
      setSettings(s);
      if (c) {
        const students = await getStudentsByIds(c.studentIds);
        setRoster(students);
        const records = await listAttendanceForClassDate(c.id, new Date().toISOString().slice(0, 10));
        setTodaysRecords(records);
      }
      loadFaceModels()
        .then(() => setModelsReady(true))
        .catch((e) => setCameraError("Could not load face-recognition models: " + e.message));
    })();
    return () => stopSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.classId]);

  async function startSession() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setSessionActive(true);
      livenessMap.current = new Map();
      intervalRef.current = setInterval(scanFrame, settings?.scanIntervalMs || 700);
    } catch (e: any) {
      if (e?.name === "NotAllowedError") {
        setCameraError("Camera permission was denied. Allow camera access in your browser to start a session.");
      } else if (e?.name === "NotFoundError") {
        setCameraError("No camera was found on this device.");
      } else {
        setCameraError(e?.message || "Could not access the camera.");
      }
    }
  }

  function stopSession() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setSessionActive(false);
  }

  async function scanFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let faces;
    try {
      faces = await detectAllFaces(video);
    } catch {
      return;
    }

    const candidates: MatchCandidate[] = roster
      .filter((s) => s.faceDescriptor)
      .map((s) => ({ id: s.id, name: s.name, descriptor: s.faceDescriptor as number[] }));

    let unknownThisFrame = 0;

    for (const face of faces) {
      const threshold = settings?.recognitionThreshold ?? 0.55;
      const match = findBestMatch(face.descriptor, candidates, threshold);

      ctx.strokeStyle = match.isMatch ? "#3FBFB0" : "#E2685C";
      ctx.lineWidth = 2;
      ctx.strokeRect(face.box.x, face.box.y, face.box.width, face.box.height);
      ctx.fillStyle = match.isMatch ? "#3FBFB0" : "#E2685C";
      ctx.font = "14px 'IBM Plex Mono', monospace";
      const label = match.isMatch
        ? `${match.candidate!.name} (${Math.round(match.confidence * 100)}%)`
        : "Unknown";
      ctx.fillText(label, face.box.x, Math.max(14, face.box.y - 8));

      if (!match.isMatch || !match.candidate) {
        unknownThisFrame++;
        continue;
      }

      const studentId = match.candidate.id;
      let tracker = livenessMap.current.get(studentId);
      if (!tracker) {
        tracker = new LivenessTracker();
        livenessMap.current.set(studentId, tracker);
      }
      tracker.update(face.landmarks);

      const livenessOk = settings?.requireLiveness ? tracker.isLive() : true;
      if (!livenessOk) continue;

      const already = todaysRecords.some((r) => r.studentId === studentId);
      if (already) continue;

      const result = await markAttendance({
        studentDocId: studentId,
        studentName: match.candidate.name,
        classId: params.classId,
        teacherId: teacherId || "",
        status: "present",
        confidence: match.confidence,
        method: "face-recognition"
      });

      if (!result.alreadyMarked) {
        setTodaysRecords((prev) => [
          ...prev,
          {
            id: result.id,
            studentId,
            studentName: match.candidate!.name,
            classId: params.classId,
            teacherId: teacherId || "",
            date: new Date().toISOString().slice(0, 10),
            time: new Date().toTimeString().slice(0, 8),
            status: "present",
            confidence: match.confidence,
            method: "face-recognition",
            createdAt: Date.now()
          }
        ]);
        setEvents((prev) => [
          {
            studentId,
            name: match.candidate!.name,
            confidence: match.confidence,
            time: new Date().toTimeString().slice(0, 8),
            alreadyMarked: false
          },
          ...prev
        ]);
        notifyUser(
          studentId, // student docs are keyed by email
          "Attendance recorded",
          `Marked present in ${cls?.name} (${cls?.subject}) at ${new Date().toTimeString().slice(0, 8)}.`
        ).catch(() => {
          /* non-critical — don't block the scan loop if this write fails */
        });
      }
    }
    setUnknownCount(unknownThisFrame);
  }

  async function manualMark(studentId: string, name: string) {
    const result = await markAttendance({
      studentDocId: studentId,
      studentName: name,
      classId: params.classId,
      teacherId: teacherId || "",
      status: "present",
      confidence: null,
      method: "manual"
    });
    if (!result.alreadyMarked) {
      setTodaysRecords((prev) => [
        ...prev,
        {
          id: result.id, studentId, studentName: name, classId: params.classId, teacherId: teacherId || "",
          date: new Date().toISOString().slice(0, 10), time: new Date().toTimeString().slice(0, 8),
          status: "present", confidence: null, method: "manual", createdAt: Date.now()
        }
      ]);
      notifyUser(studentId, "Attendance recorded", `Marked present (manual) in ${cls?.name} at ${new Date().toTimeString().slice(0, 8)}.`).catch(() => {});
    }
  }

  const presentIds = new Set(todaysRecords.map((r) => r.studentId));
  const filteredRoster = roster.filter((s) => s.name.toLowerCase().includes(manualQuery.toLowerCase()));

  if (!cls) return <div className="spinner" />;

  return (
    <div>
      <PageHeader eyebrow="Teacher · Live Session" title={`${cls.name} — ${cls.subject}`} desc={`${roster.length} enrolled · ${presentIds.size} marked present today`} />

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 20, alignItems: "start" }}>
        <div>
          <div className="camera-frame">
            <video ref={videoRef} muted playsInline />
            <canvas ref={canvasRef} className="scan-overlay" />
            {!sessionActive && (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.55)" }}>
                <button className="btn btn-primary" onClick={startSession} disabled={!modelsReady}>
                  {modelsReady ? "Start Attendance" : "Loading models…"}
                </button>
              </div>
            )}
          </div>
          {cameraError && <p style={{ color: "var(--danger)", fontSize: 13, marginTop: 10 }}>{cameraError}</p>}
          {sessionActive && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
              <span className="status-pill"><span className="status-dot" /> SCANNING · {unknownCount} unknown face{unknownCount === 1 ? "" : "s"} in frame</span>
              <button className="btn btn-ghost btn-sm" onClick={stopSession}>End Session</button>
            </div>
          )}

          <div className="card" style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 14, marginBottom: 12 }}>Manual override</h3>
            <input
              placeholder="Search a student to mark manually..."
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              style={{ width: "100%", padding: "9px 12px", background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)", marginBottom: 10 }}
            />
            <div style={{ maxHeight: 180, overflowY: "auto" }}>
              {filteredRoster.slice(0, 8).map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 4px" }}>
                  <span style={{ fontSize: 13 }}>{s.name}</span>
                  {presentIds.has(s.id) ? (
                    <span className="badge present">Present</span>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => manualMark(s.id, s.name)}>Mark present</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 14, marginBottom: 14 }}>Live feed</h3>
          <div className="recognized-feed">
            {events.length === 0 && <p className="muted" style={{ fontSize: 12.5 }}>Recognized students will appear here as they're marked present.</p>}
            {events.map((e, i) => (
              <div key={i} className="recognized-row">
                <span className="badge present">✓</span>
                <span style={{ fontSize: 13 }}>{e.name}</span>
                <span className="muted mono" style={{ fontSize: 11 }}>{e.time}</span>
                <span className="conf mono">{Math.round(e.confidence * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <Link href="/teacher" className="btn btn-ghost btn-sm">← Back to my classes</Link>
      </div>
    </div>
  );
}
