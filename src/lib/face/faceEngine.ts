// Real face detection + recognition, powered by face-api.js (a TensorFlow.js
// wrapper). Runs entirely in the browser — no images ever leave the device
// except the descriptor (a 128-number vector) that gets stored in Firestore.
//
// Model weights are NOT bundled in this repo (they're ~15MB of binary
// files) — download them once per the README and drop them in /public/models.
"use client";
import * as faceapi from "face-api.js";

let modelsLoaded = false;
let loadingPromise: Promise<void> | null = null;

export function areModelsLoaded(): boolean {
  return modelsLoaded;
}

/** Loads the three models we need: face detector, 68-point landmarks (for
 *  liveness/blink detection), and the recognition net (128-d embeddings). */
export async function loadFaceModels(modelUrl = "/models"): Promise<void> {
  if (modelsLoaded) return;
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
      faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl),
      faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl)
    ]);
    modelsLoaded = true;
  })();
  return loadingPromise;
}

const DETECTOR_OPTIONS = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });

export interface DetectedFace {
  descriptor: Float32Array;
  landmarks: faceapi.FaceLandmarks68;
  box: faceapi.Box;
  detectionScore: number;
}

/** Detects every face in a video/image element and returns descriptor + landmarks for each. */
export async function detectAllFaces(input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement): Promise<DetectedFace[]> {
  if (!modelsLoaded) throw new Error("Face models not loaded — call loadFaceModels() first.");
  const results = await faceapi
    .detectAllFaces(input, DETECTOR_OPTIONS)
    .withFaceLandmarks()
    .withFaceDescriptors();
  return results.map((r) => ({
    descriptor: r.descriptor,
    landmarks: r.landmarks,
    box: r.detection.box,
    detectionScore: r.detection.score
  }));
}

/** Detects a single, best face — used during enrollment when a student uploads one photo. */
export async function detectSingleFace(input: HTMLImageElement): Promise<DetectedFace | null> {
  if (!modelsLoaded) throw new Error("Face models not loaded — call loadFaceModels() first.");
  const result = await faceapi
    .detectSingleFace(input, DETECTOR_OPTIONS)
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!result) return null;
  return {
    descriptor: result.descriptor,
    landmarks: result.landmarks,
    box: result.detection.box,
    detectionScore: result.detection.score
  };
}

export function euclideanDistance(a: Float32Array | number[], b: Float32Array | number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/** Converts a raw euclidean distance (0 = identical, ~1.2 = very different faces)
 *  into an intuitive 0-1 "confidence" score for the UI. */
export function distanceToConfidence(distance: number): number {
  const clamped = Math.max(0, Math.min(1.2, distance));
  return Math.round((1 - clamped / 1.2) * 1000) / 1000;
}

export interface MatchCandidate {
  id: string; // student doc id
  name: string;
  descriptor: number[];
}

export interface MatchResult {
  candidate: MatchCandidate | null;
  distance: number;
  confidence: number;
  isMatch: boolean;
}

/** Compares one detected face descriptor against every enrolled student in a class
 *  and returns the closest match, gated by the settings threshold. */
export function findBestMatch(
  descriptor: Float32Array,
  candidates: MatchCandidate[],
  confidenceThreshold: number
): MatchResult {
  let best: MatchCandidate | null = null;
  let bestDistance = Infinity;
  for (const c of candidates) {
    if (!c.descriptor || c.descriptor.length !== 128) continue;
    const d = euclideanDistance(descriptor, c.descriptor);
    if (d < bestDistance) {
      bestDistance = d;
      best = c;
    }
  }
  const confidence = Number.isFinite(bestDistance) ? distanceToConfidence(bestDistance) : 0;
  return {
    candidate: best,
    distance: bestDistance,
    confidence,
    isMatch: best !== null && confidence >= confidenceThreshold
  };
}
