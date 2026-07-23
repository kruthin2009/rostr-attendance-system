// One-time bootstrap: creates the first admin doc so someone can actually
// log in as Admin (the app itself can't do this — Firestore rules require
// isAdmin() to write to /admins, which is exactly the chicken-and-egg this
// script exists to solve, running with the Admin SDK which bypasses rules).
//
// Usage:
//   1. Firebase Console -> Project settings -> Service accounts ->
//      "Generate new private key" -> save as serviceAccountKey.json in this
//      folder (already gitignored — never commit it).
//   2. node scripts/seed-admin.mjs you@gmail.com "Your Name"
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));

const email = process.argv[2];
const name = process.argv[3] || "Administrator";

if (!email) {
  console.error("Usage: node scripts/seed-admin.mjs <email> [\"Full Name\"]");
  process.exit(1);
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(join(__dirname, "serviceAccountKey.json"), "utf-8"));
} catch {
  console.error(
    "Missing scripts/serviceAccountKey.json.\n" +
      "Get one from Firebase Console -> Project settings -> Service accounts -> Generate new private key."
  );
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const id = email.trim().toLowerCase();
await db.doc(`admins/${id}`).set({ email: id, name, createdAt: Date.now() });

console.log(`✓ ${id} is now an admin. Sign in with this Google account to reach /admin.`);
