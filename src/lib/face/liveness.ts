// Basic liveness heuristics: eye-blink detection (eye-aspect-ratio) and
// head-movement variance. These raise the bar against a static printed
// photo held up to the camera — they do NOT reliably defeat a video replay
// or a high-quality deepfake. Treat this as a real but first-pass layer,
// not a guarantee. See README "Known Limitations" for what production
// anti-spoofing typically adds on top (IR/depth cameras, challenge-response,
// server-side model scoring).
import type { FaceLandmarks68 } from "face-api.js";

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Eye Aspect Ratio (Soukupová & Čech): drops sharply during a blink. */
function eyeAspectRatio(eye: { x: number; y: number }[]): number {
  const p = eye;
  const vertical1 = dist(p[1], p[5]);
  const vertical2 = dist(p[2], p[4]);
  const horizontal = dist(p[0], p[3]);
  if (horizontal === 0) return 0;
  return (vertical1 + vertical2) / (2 * horizontal);
}

export function averageEAR(landmarks: FaceLandmarks68): number {
  const leftEye = landmarks.getLeftEye();
  const rightEye = landmarks.getRightEye();
  return (eyeAspectRatio(leftEye) + eyeAspectRatio(rightEye)) / 2;
}

const BLINK_EAR_THRESHOLD = 0.24;
const BLINK_CONSEC_FRAMES = 2;

/** Tracks EAR + nose position across frames for one face and reports whether
 *  a genuine blink and/or head movement occurred in the tracked window —
 *  used as the liveness signal before an attendance mark is confirmed. */
export class LivenessTracker {
  private earHistory: number[] = [];
  private noseHistory: { x: number; y: number }[] = [];
  private consecLowFrames = 0;
  private blinkDetected = false;
  private createdAt = Date.now();

  update(landmarks: FaceLandmarks68) {
    const ear = averageEAR(landmarks);
    this.earHistory.push(ear);
    if (this.earHistory.length > 30) this.earHistory.shift();

    if (ear < BLINK_EAR_THRESHOLD) {
      this.consecLowFrames++;
    } else {
      if (this.consecLowFrames >= BLINK_CONSEC_FRAMES) this.blinkDetected = true;
      this.consecLowFrames = 0;
    }

    const nose = landmarks.getNose();
    const tip = nose[Math.floor(nose.length / 2)];
    this.noseHistory.push({ x: tip.x, y: tip.y });
    if (this.noseHistory.length > 30) this.noseHistory.shift();
  }

  hasBlinked(): boolean {
    return this.blinkDetected;
  }

  /** Variance in nose position across recent frames — near-zero means the
   *  "face" hasn't moved at all, which is suspicious for a live human. */
  headMovementVariance(): number {
    if (this.noseHistory.length < 5) return 0;
    const xs = this.noseHistory.map((p) => p.x);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    return xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
  }

  /** Overall pass/fail used by the session UI before confirming attendance. */
  isLive(minTrackMs = 1500): boolean {
    const tracked = Date.now() - this.createdAt >= minTrackMs;
    return tracked && (this.hasBlinked() || this.headMovementVariance() > 2);
  }

  reset() {
    this.earHistory = [];
    this.noseHistory = [];
    this.consecLowFrames = 0;
    this.blinkDetected = false;
    this.createdAt = Date.now();
  }
}
