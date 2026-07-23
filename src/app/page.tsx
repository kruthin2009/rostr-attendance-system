"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, MouseEvent } from "react";
import { motion } from "framer-motion";
import { MagneticButton } from "@/components/effects/MagneticButton";

const HolographicOrb = dynamic(
  () => import("@/components/effects/HolographicOrb").then((m) => m.HolographicOrb),
  { ssr: false }
);

const REG_STUDENTS = [
  { roll: "07", name: "Aarav Mehta" },
  { roll: "08", name: "Priya Nair" },
  { roll: "09", name: "Kabir Sen" },
  { roll: "10", name: "Lena Fischer" },
  { roll: "11", name: "Omar Idris" },
  { roll: "12", name: "Zoë Bennett" }
];

function HeroRegister() {
  const [marked, setMarked] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    function run() {
      setMarked({});
      REG_STUDENTS.forEach((s, i) => {
        setTimeout(() => {
          if (cancelled) return;
          setMarked((m) => ({ ...m, [s.roll]: new Date().toTimeString().slice(0, 8) }));
        }, 900 * (i + 1));
      });
    }
    run();
    const interval = setInterval(run, 8000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <motion.div
      className="register"
      initial={{ opacity: 0, y: 24, rotateX: 6 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1], delay: 0.2 }}
      style={{ perspective: 1000 }}
    >
      <div className="register-head">
        <span>CS-301 · Data Structures · Section B</span>
        <span className="live">
          <span className="live-dot" /> SCANNING
        </span>
      </div>
      <div className="register-cols">
        <span>Roll</span>
        <span>Student</span>
        <span>Status</span>
        <span>Time</span>
      </div>
      <div>
        {REG_STUDENTS.map((s) => (
          <div key={s.roll} className={"reg-row" + (marked[s.roll] ? " present" : "")}>
            <span className="roll">{s.roll}</span>
            <span>{s.name}</span>
            <span className="status">{marked[s.roll] ? "Present" : "—"}</span>
            <span className="time">{marked[s.roll] || ""}</span>
          </div>
        ))}
      </div>
      <div className="register-foot">
        <span>Illustrative preview · live scan</span>
        <span>
          <span className="count">{Object.keys(marked).length}</span>/{REG_STUDENTS.length} marked present
        </span>
      </div>
    </motion.div>
  );
}

function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setInView(true)),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={"reveal" + (inView ? " in" : "")}>
      {children}
    </div>
  );
}

const MODULES = [
  { n: "01", t: "Face Recognition", d: "Matches a live camera frame against enrolled student profiles in real time, even across changes in lighting, angle, or accessories." },
  { n: "02", t: "Attendance Reports", d: "Turns raw logs into per-class, per-student, and per-term summaries — exportable in the format your institution already works with." },
  { n: "03", t: "Student Database", d: "A single, searchable record of every enrolled student — profile photo, roll number, class, and attendance history in one place." },
  { n: "04", t: "Admin Dashboard", d: "Oversight for the people running the system: attendance trends, camera status, and configuration in one control panel." }
];

function HeroOrbStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: relX * 18, y: relY * 14 });
  }

  return (
    <div
      ref={stageRef}
      className="hero-orb-stage"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      style={{
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        transition: "transform 0.4s cubic-bezier(.2,.8,.2,1)"
      }}
    >
      <HolographicOrb size="large" />
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <nav className="app-nav">
        <div className="nav-inner wrap" style={{ padding: "16px 0" }}>
          <div className="logo">
            <span className="logo-mark" />
            ROSTR
          </div>
          <div className="nav-links" style={{ gap: 30 }}>
            <a href="#features" className="nav-link">Features</a>
            <a href="#how" className="nav-link">How it works</a>
          </div>
          <MagneticButton>
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in →</Link>
          </MagneticButton>
        </div>
      </nav>

      <section className="hero">
        <HeroOrbStage />
        <div className="wrap hero-grid">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="status-pill">
              <span className="status-dot" /> LIVE · FACE-RECOGNITION ATTENDANCE
            </div>
            <h1>
              Roll call, <span className="accent">automated.</span>
            </h1>
            <p className="lede">
              ROSTR marks attendance the moment a student walks into class using on-device facial
              recognition — no queues, no shouted names, no attendance sheet passed row to row.
            </p>
            <div className="hero-actions">
              <MagneticButton>
                <Link href="/login" className="btn btn-primary">Sign in to your dashboard</Link>
              </MagneticButton>
              <MagneticButton>
                <a href="#how" className="btn btn-ghost">See how it works ↓</a>
              </MagneticButton>
            </div>
            <div className="hero-meta">
              <div><span className="num mono">&lt;1s</span><span className="lbl">Per-student recognition*</span></div>
              <div><span className="num mono">4</span><span className="lbl">Core modules</span></div>
              <div><span className="num mono">3</span><span className="lbl">Role-based dashboards</span></div>
            </div>
          </motion.div>
          <HeroRegister />
        </div>
      </section>

      <section id="features" className="landing-section">
        <div className="wrap">
          <Reveal>
            <div className="section-head">
              <div className="eyebrow">What it does</div>
              <h2>Four modules, one register</h2>
              <p>Each module handles one part of the attendance workflow, from the moment a face is captured to the report that lands in an administrator&apos;s inbox.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="modules-grid">
              {MODULES.map((m) => (
                <div key={m.n} className="module-card">
                  <div className="n mono">{m.n}</div>
                  <h3>{m.t}</h3>
                  <p>{m.d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="how" className="landing-section">
        <div className="wrap">
          <Reveal>
            <div className="section-head">
              <div className="eyebrow">The sequence</div>
              <h2>From doorway to report, in order</h2>
              <p>Attendance moves through the same four stages every time — the order is what makes the automation reliable.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="modules-grid">
              <div className="module-card"><div className="n mono">01</div><h3>Capture</h3><p>A classroom camera captures a frame as students arrive, with no action required from them.</p></div>
              <div className="module-card"><div className="n mono">02</div><h3>Match</h3><p>Each face is matched against the enrolled student database for that class section.</p></div>
              <div className="module-card"><div className="n mono">03</div><h3>Log</h3><p>A confirmed match is written to the attendance register with a timestamp, instantly.</p></div>
              <div className="module-card"><div className="n mono">04</div><h3>Report</h3><p>Logs roll up automatically into the reports admins and faculty actually read.</p></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="landing-section">
        <div className="wrap" style={{ textAlign: "center" }}>
          <Reveal>
            <div className="eyebrow" style={{ justifyContent: "center" }}>Get started</div>
            <h2 style={{ marginBottom: 14 }}>Sign in to your ROSTR dashboard</h2>
            <p className="muted" style={{ marginBottom: 28 }}>Admins, teachers, and students all sign in the same way — with Google.</p>
            <MagneticButton>
              <Link href="/login" className="btn btn-primary">Continue with Google →</Link>
            </MagneticButton>
          </Reveal>
        </div>
      </section>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <span className="mono muted" style={{ fontSize: 13 }}>ROSTR © {new Date().getFullYear()} · Smart Attendance System</span>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <Link href="/login">Sign in</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
