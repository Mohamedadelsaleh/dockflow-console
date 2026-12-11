"use server";

import { revalidatePath } from "next/cache";
import { getDb, C } from "./db";
import type { Box, Voyage } from "./data";

async function log(kind: string, code: string, note: string) {
  const db = await getDb();
  await db.collection(C.events).insertOne({ kind, code, note, at: new Date().toISOString() });
}

export async function setBoxState(formData: FormData): Promise<void> {
  const code = String(formData.get("code") ?? "");
  const next = String(formData.get("state") ?? "") as Box["state"];
  if (!code || !["in_yard", "cleared", "on_hold", "in_transit", "delayed"].includes(next)) return;
  const db = await getDb();
  await db.collection<Box>(C.boxes).updateOne({ code }, { $set: { state: next, updatedAt: new Date().toISOString() } });
  await log("state", code, `Moved to ${next.replace("_", " ")} from the dock desk`);
  revalidatePath("/");
  revalidatePath("/containers");
  revalidatePath("/performance");
}

export async function advanceCall(formData: FormData): Promise<void> {
  const code = String(formData.get("voyage") ?? "");
  if (!code) return;
  const db = await getDb();
  const voyage = await db.collection<Voyage>(C.voyages).findOne({ code });
  if (!voyage) return;
  const idx = voyage.calls.findIndex((c) => c.state === "now");
  if (idx === -1) return;
  const calls = voyage.calls.map((c, i) => ({
    ...c,
    state: i <= idx ? ("done" as const) : i === idx + 1 ? ("now" as const) : ("next" as const),
  }));
  const progress = Math.round((calls.filter((c) => c.state === "done").length / calls.length) * 100);
  await db.collection<Voyage>(C.voyages).updateOne({ code }, { $set: { calls, progress } });
  await log("call", code, `Confirmed arrival at ${voyage.calls[idx].port}`);
  revalidatePath("/");
  revalidatePath("/route");
  revalidatePath("/performance");
}
