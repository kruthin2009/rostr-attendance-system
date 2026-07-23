"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/AuthProvider";
import { signInWithGoogle, signOutUser } from "@/lib/auth";
import { MagneticButton } from "@/components/effects/MagneticButton";
import { BiometricScanRing } from "@/components/effects/BiometricScanRing";
import styles from "./login.module.css";

const HolographicOrb = dynamic(
  () => import("@/components/effects/HolographicOrb").then((m) => m.HolographicOrb),
  { ssr: false }
);

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="center-screen"><div className="spinner" /></div>}>
      <LoginPageInner />
    </Suspense>
  );
}

type Phase = "idle" | "verifying" | "success";

function LoginPageInner() {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const pending = params.get("pending") === "1";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");

  // Same redirect condition/target as before (`/${role}`) — only difference is
  // a short "success" beat is shown before navigating, per the requested
  // biometric-success transition. Role resolution itself is untouched.
  useEffect(() => {
    if (!loading && user && role) {
      setPhase("success");
      const t = setTimeout(() => router.replace(`/${role}`), 650);
      return () => clearTimeout(t);
    }
  }, [loading, user, role, router]);

  async function handleSignIn() {
    setBusy(true);
    setError(null);
    setPhase("verifying");
    try {
      await signInWithGoogle();
      // role resolution + redirect handled by the effect above once
      // AuthProvider's onAuthStateChanged listener fires.
    } catch (e: any) {
      setError(e?.message || "Sign-in failed. Please try again.");
      setPhase("idle");
    } finally {
      setBusy(false);
    }
  }

  const showPendingScreen = !loading && user && role === null && phase === "idle";
  const scanning = phase === "verifying" || phase === "success";

  // Deterministic-looking but varied particle positions, computed once.
  const particles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 11) * 0.6}s`,
        duration: `${6 + (i % 5)}s`,
      })),
    []
  );

  return (
    <div className={`center-screen ${styles.stage}`}>
      <div className={styles.aurora} />
      <div className={styles.rays} />
      <div className={styles.particles} aria-hidden="true">
        {particles.map((p, i) => (
          <span
            key={i}
            className={styles.particle}
            style={{ left: p.left, bottom: 0, animationDelay: p.delay, animationDuration: p.duration }}
          />
        ))}
      </div>

      <motion.div
        className={`card glass ${styles.card}`}
        style={{ width: 420, textAlign: "center", padding: "36px 32px" }}
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.11, delayChildren: 0.1 } },
        }}
      >
        <motion.div
          className="login-orb-stage"
          style={{ position: "relative" }}
          variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } } }}
        >
          <HolographicOrb size="small" />
          <AnimatePresence>
            {scanning && <BiometricScanRing key="scan" state={phase === "success" ? "success" : "verifying"} />}
          </AnimatePresence>
        </motion.div>

        <motion.div
          className={styles.logoWrap}
          style={{ justifyContent: "center", marginBottom: 6 }}
          variants={{
            hidden: { opacity: 0, y: 10, filter: "blur(6px)" },
            show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55 } },
          }}
        >
          <div className="logo" style={{ justifyContent: "center" }}>
            <span className="logo-mark" />
            ROSTR
          </div>
          <span className={styles.logoSweep} aria-hidden="true" />
        </motion.div>

        <motion.div
          style={{ margin: "10px auto 22px", width: "fit-content" }}
          variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}
        >
          <div className="status-pill">
            <span className="status-dot" /> SECURE AI AUTHENTICATION
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {phase === "verifying" || phase === "success" ? (
            <motion.div
              key="scanning-copy"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <h2 style={{ fontSize: 19, marginBottom: 10 }}>
                {phase === "success" ? "Access granted" : "Verifying identity"}
              </h2>
              <p
                className="muted"
                style={{
                  fontSize: 13.5,
                  marginBottom: 22,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <span className={styles.pulseDot} />
                {phase === "success" ? "Redirecting to your dashboard…" : "Confirming your credentials…"}
              </p>
            </motion.div>
          ) : showPendingScreen ? (
            <motion.div
              key="pending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <h2 style={{ fontSize: 19, marginBottom: 10 }}>Account not registered</h2>
              <p className="muted" style={{ fontSize: 13.5, marginBottom: 22 }}>
                <span className="mono">{user?.email}</span> isn&apos;t linked to an Admin, Teacher, or Student
                record yet. Ask your institution&apos;s administrator to add this email before signing in.
              </p>
              <MagneticButton>
                <button
                  className="btn btn-ghost"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={async () => {
                    await signOutUser();
                  }}
                >
                  Try a different account
                </button>
              </MagneticButton>
            </motion.div>
          ) : (
            <motion.div
              key="signin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <h2 style={{ fontSize: 19, marginBottom: 10 }}>Sign in to continue</h2>
              <p className="muted" style={{ fontSize: 13.5, marginBottom: 22 }}>
                {pending
                  ? "Your previous account wasn't registered — sign in with your institutional Gmail account."
                  : "Google (Gmail) sign-in only. Your role — Admin, Teacher, or Student — is determined automatically from our records."}
              </p>
              <motion.div whileTap={{ scale: 0.97 }}>
                <MagneticButton>
                  <button
                    className="btn btn-primary"
                    style={{ width: "100%", justifyContent: "center" }}
                    onClick={handleSignIn}
                    disabled={busy || loading}
                  >
                    {busy ? <span className="spinner" style={{ width: 16, height: 16 }} /> : "Continue with Google"}
                  </button>
                </MagneticButton>
              </motion.div>
              {error ? (
                <p style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 14 }}>{error}</p>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
