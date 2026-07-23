# ROSTR — AI Smart Attendance System

A full-stack, face-recognition attendance platform: Google Sign-In, three
role-based dashboards (Admin / Teacher / Student), real-time face detection
and matching in the browser, Firestore-backed data, liveness checks, and
CSV/Excel/PDF reporting.

This README is written so a fresh clone becomes a running app in under 15
minutes, assuming you have a Firebase project.

---

## 1. What's real vs. what needs your input

**Fully implemented and working the moment you add your Firebase keys:**
- Google (Gmail-only) Sign-In, with role auto-resolved from Firestore
- Admin: student/teacher/class CRUD, face enrollment on upload, settings,
  global search across students/teachers/classes
- Teacher: live camera face-recognition session with real-time bounding
  boxes, confidence scores, dedupe-per-day logic, manual override
- Student: real attendance %, calendar heat-map, history, notifications
- Firestore security rules enforcing the role model server-side
- **Liveness / basic anti-spoofing**: blink detection (eye-aspect-ratio) +
  head-movement variance gate attendance confirmation
- **Reporting**: CSV, Excel (.xlsx), and PDF export — all three, real,
  from the same data, on both the Admin Reports page and Teacher History
- **Analytics**: bar chart by class, attendance heat map (class × weekday),
  department-level breakdown
- **Notifications**: real Firestore writes fire the moment attendance is
  marked (face-recognition or manual) — students see them on their dashboard
- Face detection/recognition models are **already downloaded** into
  `/public/models` — no separate model-download step needed

**Needs your input before it's live:**
- A Firebase project + its config keys (`.env.local`)
- Google Sign-In enabled in Firebase Auth
- Your first Admin account (one command, see below)
- Real teacher/student records (via the Admin UI, or bulk-import your own
  script against `src/lib/firestore/*`)

**Honest limitations** — read section 8 before treating this as final.

---

## 2. Firebase project setup

1. [console.firebase.google.com](https://console.firebase.google.com) → Create project.
2. **Authentication** → Sign-in method → enable **Google**.
3. **Firestore Database** → Create database (production mode, any region).
4. **Storage** → Get started (used for student profile photos).
5. Project settings → General → "Your apps" → Add app → Web (`</>`) → copy
   the config object.
6. `cp .env.local.example .env.local` and paste in those values.

Deploy the security rules (requires the [Firebase CLI](https://firebase.google.com/docs/cli)):

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # point it at this project, keep the existing firestore.rules
firebase deploy --only firestore:rules
```

---

## 3. Install & run

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you'll see the (preserved) marketing landing
page. Click **Sign in** to reach `/login`.

---

## 4. Bootstrap your first Admin

The app can't create its own first Admin — Firestore rules require you to
already *be* an admin to write to `/admins`. Break the chicken-and-egg with
the Admin SDK, which bypasses rules:

1. Firebase Console → Project settings → Service accounts → **Generate new
   private key** → save the file as `scripts/serviceAccountKey.json`
   (already git-ignored, never commit it).
2. Run:
   ```bash
   npm run seed:admin -- you@gmail.com "Your Name"
   ```
3. Sign in with that Gmail account → you land on `/admin`.

From the Admin dashboard you can now add Teachers and Students normally —
no more scripts needed after this one bootstrap step.

---

## 5. Enrolling a student's face

Admin → Students → **+ Add Student** → fill in the fields → upload a clear,
front-facing photo. The browser runs face-api.js right there in the form,
detects the face, generates a 128-number embedding, and stores it on the
student's Firestore doc. If detection fails (no face found), the student is
still created — just re-upload a clearer photo later to enroll them.

## 6. Running a live attendance session

Teacher → pick a class → **Start Attendance**. The browser asks for camera
permission, then continuously scans: green box + name + confidence % for a
recognized, live (blinked or moved) face; red box + "Unknown" otherwise.
A student is marked present automatically the first time they're recognized
that day — later recognitions of the same student resolve to a no-op
automatically (one Firestore doc per student/class/day). The moment
attendance is marked, a notification is written for that student and shows
up on their dashboard.

## 7. Reports & exports

Admin → Reports (or Teacher → Attendance History): filter by class, then
export the exact same dataset as **CSV**, **Excel**, or **PDF** — all three
buttons produce a real file, not a stub. The Reports page also shows a
class × weekday attendance heat map and a department-level breakdown.

---

## 8. Project structure

```
src/
  app/
    page.tsx                landing page (preserved design)
    login/                  Google sign-in + role resolution
    admin/                  admin dashboards (RoleGate-protected)
      search/                global search across students/teachers/classes
      reports/                charts, heat map, department breakdown, exports
    teacher/                teacher dashboards + live session
    student/                student dashboard
  components/                AuthProvider, RoleGate, AppShell, ThemeToggle, ui
  lib/
    firebase.ts              Firebase app init (reads .env.local)
    auth.ts                  Google sign-in + Firestore role resolution
    firestore/                typed CRUD per collection (incl. notifications)
    face/
      faceEngine.ts           face-api.js detection/matching wrapper
      liveness.ts              blink + head-movement heuristics
    export/
      csv.ts                   CSV download helper
      excel.ts                 SheetJS .xlsx export (single + multi-sheet)
      pdf.ts                   jsPDF + autotable report export
  types/index.ts               shared TypeScript types
firestore.rules                 server-side security rules
scripts/seed-admin.mjs          first-admin bootstrap script
public/models/                  face-api.js model weights (pre-downloaded)
```

---

## 9. Known limitations — read before treating this as final

- **Anti-spoofing is real but basic.** Blink detection (eye-aspect-ratio)
  and head-movement variance meaningfully block a static printed photo.
  They do **not** reliably defeat a video replay on a phone/tablet or a
  well-made deepfake — that needs depth/IR cameras or a dedicated
  server-side liveness model, which is a genuinely hard, separate project.
- **Rule-level teacher scoping costs an extra read.** `canTeacherReadStudent()`
  in `firestore.rules` does a `get()` per document to confirm a teacher owns
  the student's class. Fine at classroom scale; consider custom auth claims
  (via a Cloud Function) if you scale to many institutions.
- **Notifications are in-app only** (Firestore-backed, shown on the student
  dashboard, written automatically on every attendance mark) — no email/SMS
  delivery is wired up. `notifyUser()` in `lib/firestore/notifications.ts`
  is the hook point if you add that later (e.g. call a Cloud Function that
  forwards to SendGrid/Twilio on document create).
- **The `xlsx` npm package has known, unpatched CVEs** (prototype pollution /
  ReDoS) — SheetJS stopped publishing patched builds to the public npm
  registry and now distributes them from their own CDN, which this sandboxed
  environment couldn't reach to verify for you. Since we only ever *write*
  files we generate ourselves (never parse untrusted uploads), exposure here
  is low — but if you want to remove the risk entirely, fetch a current
  build from `https://cdn.sheetjs.com` per SheetJS's own install instructions
  and swap it in, or drop Excel export and keep CSV + PDF.
- **Multi-face performance** depends on your device; `tinyFaceDetector` is
  chosen for speed over the (slower, more accurate) full detector — tune
  `inputSize`/`scoreThreshold` in `faceEngine.ts` if accuracy matters more
  than frame rate for your camera setup.
- **Google Workspace domains**: only `@gmail.com` is allowed by default. To
  allow an institution's own domain, add it to the `domains` array in a
  Firestore doc at `settings/allowedDomains`.

