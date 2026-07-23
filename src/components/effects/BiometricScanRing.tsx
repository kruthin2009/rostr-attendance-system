"use client";
import { motion } from "framer-motion";

/**
 * Lightweight SVG "biometric scan" ring — layered over the login orb while
 * verification is in progress. Pure CSS/SVG, no extra WebGL canvas, so it
 * has no measurable cost on top of the existing HolographicOrb render.
 */
export function BiometricScanRing({ state }: { state: "verifying" | "success" }) {
  const color = state === "success" ? "#34D399" : "#22D3EE";

  return (
    <motion.svg
      viewBox="0 0 200 200"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <defs>
        <linearGradient id="scanGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="50%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* static reference ring */}
      <circle cx="100" cy="100" r="86" fill="none" stroke={color} strokeOpacity="0.18" strokeWidth="1.5" />

      {/* rotating scan arc */}
      <motion.circle
        cx="100"
        cy="100"
        r="86"
        fill="none"
        stroke="url(#scanGradient)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="70 470"
        animate={
          state === "verifying"
            ? { rotate: 360 }
            : { rotate: 360, scale: [1, 1.04, 1] }
        }
        transition={
          state === "verifying"
            ? { rotate: { duration: 1.1, repeat: Infinity, ease: "linear" } }
            : { rotate: { duration: 2.2, repeat: Infinity, ease: "linear" }, scale: { duration: 0.6, repeat: Infinity } }
        }
        style={{ transformOrigin: "100px 100px" }}
      />

      {/* inner pulse ring, ticks up on success */}
      <motion.circle
        cx="100"
        cy="100"
        r="60"
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeOpacity="0.35"
        animate={{ r: state === "success" ? [60, 92] : [58, 64, 58], opacity: state === "success" ? [0.5, 0] : [0.35, 0.6, 0.35] }}
        transition={{ duration: state === "success" ? 0.7 : 1.6, repeat: state === "success" ? 0 : Infinity, ease: "easeOut" }}
      />
    </motion.svg>
  );
}
