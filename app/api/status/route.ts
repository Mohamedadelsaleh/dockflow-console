import { NextResponse } from "next/server";
import { getDb, C } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    const counts: Record<string, number> = {};
    for (const key of Object.keys(C) as (keyof typeof C)[]) counts[key] = await db.collection(C[key]).countDocuments();
    return NextResponse.json({ ok: true, service: "dockflow", database: db.databaseName, at: new Date().toISOString(), counts });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "unknown" }, { status: 500 });
  }
}
