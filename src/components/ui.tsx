"use client";
import { motion } from "framer-motion";

export function StatCard({ num, label }: { num: string | number; label: string }) {
  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="num mono">{num}</div>
      <div className="lbl">{label}</div>
    </motion.div>
  );
}

export function Badge({ status }: { status: "present" | "absent" | "late" | "excused" | "neutral" }) {
  const labelMap: Record<string, string> = {
    present: "Present",
    absent: "Absent",
    late: "Late",
    excused: "Excused",
    neutral: "—"
  };
  return <span className={`badge ${status}`}>{labelMap[status]}</span>;
}

export function PageHeader({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <motion.div
      style={{ marginBottom: 28 }}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="eyebrow">{eyebrow}</div>
      <h1 style={{ fontSize: 30, marginBottom: desc ? 8 : 0 }}>{title}</h1>
      {desc ? <p className="muted" style={{ fontSize: 14 }}>{desc}</p> : null}
    </motion.div>
  );
}
