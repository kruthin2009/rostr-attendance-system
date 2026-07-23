import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_SETTINGS, type SettingsDoc } from "@/types";

const REF = () => doc(db, "settings", "app");

export async function getSettings(): Promise<SettingsDoc> {
  const snap = await getDoc(REF());
  if (!snap.exists()) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<SettingsDoc>) };
}

export async function saveSettings(settings: SettingsDoc): Promise<void> {
  await setDoc(REF(), settings, { merge: true });
}
