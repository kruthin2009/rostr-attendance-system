"use client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { getSettings, saveSettings } from "@/lib/firestore/settings";
import { DEFAULT_SETTINGS, type SettingsDoc } from "@/types";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsDoc>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s);
      setLoading(false);
    });
  }, []);

  async function handleSave() {
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Settings" desc="Tune recognition sensitivity and system behavior." />

      <div className="card" style={{ maxWidth: 560, display: "grid", gap: 20 }}>
        <div>
          <label className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>
            Recognition confidence threshold — {Math.round(settings.recognitionThreshold * 100)}%
          </label>
          <input
            type="range"
            min={0.3}
            max={0.85}
            step={0.01}
            value={settings.recognitionThreshold}
            onChange={(e) => setSettings({ ...settings, recognitionThreshold: parseFloat(e.target.value) })}
            style={{ width: "100%", marginTop: 8 }}
          />
          <p className="muted" style={{ fontSize: 12 }}>Higher = stricter matching, fewer false positives, more "unknown face" results.</p>
        </div>

        <div>
          <label className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>Scan interval (ms) — {settings.scanIntervalMs}</label>
          <input
            type="range"
            min={300}
            max={2000}
            step={100}
            value={settings.scanIntervalMs}
            onChange={(e) => setSettings({ ...settings, scanIntervalMs: parseInt(e.target.value) })}
            style={{ width: "100%", marginTop: 8 }}
          />
          <p className="muted" style={{ fontSize: 12 }}>How often each camera frame is analyzed during a live session.</p>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Require liveness check</div>
            <div className="muted" style={{ fontSize: 12 }}>Blink / head-movement detection before confirming attendance.</div>
          </div>
          <div
            className={"switch" + (settings.requireLiveness ? " on" : "")}
            onClick={() => setSettings({ ...settings, requireLiveness: !settings.requireLiveness })}
          />
        </div>

        <div>
          <label className="mono" style={{ fontSize: 12, color: "var(--fg-muted)" }}>Attendance window (minutes)</label>
          <input
            type="number"
            value={settings.attendanceWindowMinutes}
            onChange={(e) => setSettings({ ...settings, attendanceWindowMinutes: parseInt(e.target.value) || 0 })}
            style={{
              width: "100%", marginTop: 8, padding: "10px 12px",
              background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)"
            }}
          />
        </div>

        <div>
          <label className="mono" style={{ fontSize: 12, color: "var(--fg-muted)", display: "block", marginBottom: 8 }}>Camera quality</label>
          <select
            value={settings.cameraQuality}
            onChange={(e) => setSettings({ ...settings, cameraQuality: e.target.value as SettingsDoc["cameraQuality"] })}
            style={{ padding: "10px 12px", background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)" }}
          >
            <option value="low">Low (faster)</option>
            <option value="medium">Medium</option>
            <option value="high">High (slower, more accurate)</option>
          </select>
        </div>

        <div>
          <label className="mono" style={{ fontSize: 12, color: "var(--fg-muted)", display: "block", marginBottom: 8 }}>Default export format</label>
          <select
            value={settings.defaultExportFormat}
            onChange={(e) => setSettings({ ...settings, defaultExportFormat: e.target.value as SettingsDoc["defaultExportFormat"] })}
            style={{ padding: "10px 12px", background: "var(--surface-2)", border: "1px solid var(--line-strong)", borderRadius: 5, color: "var(--fg)" }}
          >
            <option value="csv">CSV</option>
            <option value="excel">Excel (.xlsx)</option>
            <option value="pdf">PDF</option>
          </select>
        </div>

        <button className="btn btn-primary" onClick={handleSave}>{saved ? "✓ Saved" : "Save settings"}</button>
      </div>
    </div>
  );
}
