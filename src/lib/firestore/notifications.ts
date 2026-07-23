import { collection, addDoc, updateDoc, doc, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { NotificationDoc } from "@/types";

const COL = "notifications";

export async function notifyUser(userEmail: string, title: string, body: string): Promise<void> {
  await addDoc(collection(db, COL), { userEmail, title, body, read: false, createdAt: Date.now() });
}

export async function listNotifications(userEmail: string, take = 25): Promise<NotificationDoc[]> {
  const q = query(
    collection(db, COL),
    where("userEmail", "==", userEmail),
    orderBy("createdAt", "desc"),
    limit(take)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationDoc, "id">) }));
}

export async function markNotificationRead(id: string): Promise<void> {
  await updateDoc(doc(db, COL, id), { read: true });
}
