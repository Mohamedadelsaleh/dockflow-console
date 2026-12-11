import { getDb, C } from "./db";

export type Box = {
  code: string;
  spec: string;
  terminal: string;
  state: "in_transit" | "in_yard" | "cleared" | "delayed" | "on_hold";
  slot: string | null;
  weightKg: number;
  customer: string;
  updatedAt: string;
};

export type Terminal = { code: string; name: string; country: string; berths: number; capacity: number; used: number };

export type Call = { port: string; arrive: string; depart: string; state: "done" | "now" | "next" };

export type Voyage = { code: string; vessel: string; service: string; progress: number; calls: Call[] };

export type Shift = { week: string; calls: number; boxes: number; turnaroundH: number; berthKeptPct: number };

export async function getBoxes(state?: string): Promise<Box[]> {
  const db = await getDb();
  const where: Record<string, unknown> = state && state !== "all" ? { state } : {};
  return db.collection<Box>(C.boxes).find(where as never, { projection: { _id: 0 } }).sort({ code: 1 }).limit(60).toArray();
}

export async function getTerminals(): Promise<Terminal[]> {
  const db = await getDb();
  return db.collection<Terminal>(C.terminals).find({}, { projection: { _id: 0 } }).sort({ name: 1 }).toArray();
}

export async function getVoyage(): Promise<Voyage | null> {
  const db = await getDb();
  return db.collection<Voyage>(C.voyages).findOne({}, { projection: { _id: 0 } });
}

export async function getShifts(): Promise<Shift[]> {
  const db = await getDb();
  return db.collection<Shift>(C.shifts).find({}, { projection: { _id: 0 } }).sort({ week: -1 }).limit(6).toArray();
}

export type Kpis = {
  boxes: number;
  inTransit: number;
  inYard: number;
  delayed: number;
  onHold: number;
  utilisation: number;
  berths: number;
  terminals: number;
  onTimePct: number;
  turnaroundH: number;
};

export async function getKpis(): Promise<Kpis> {
  const db = await getDb();
  const [byState, terminals, voyage, shifts] = await Promise.all([
    db.collection<Box>(C.boxes).aggregate<{ _id: string; n: number }>([{ $group: { _id: "$state", n: { $sum: 1 } } }]).toArray(),
    getTerminals(),
    getVoyage(),
    getShifts(),
  ]);
  const n = (s: string) => byState.find((b) => b._id === s)?.n ?? 0;
  const boxes = byState.reduce((sum, b) => sum + b.n, 0);
  const capacity = terminals.reduce((s, t) => s + t.capacity, 0);
  const used = terminals.reduce((s, t) => s + t.used, 0);
  const done = voyage?.calls.filter((c) => c.state === "done").length ?? 0;
  return {
    boxes,
    inTransit: n("in_transit"),
    inYard: n("in_yard") + n("cleared") + n("on_hold"),
    delayed: n("delayed"),
    onHold: n("on_hold"),
    utilisation: capacity ? Math.round((used / capacity) * 100) : 0,
    berths: terminals.reduce((s, t) => s + t.berths, 0),
    terminals: terminals.length,
    onTimePct: voyage?.calls.length ? Math.round((done / voyage.calls.length) * 100) : 0,
    turnaroundH: shifts[0]?.turnaroundH ?? 0,
  };
}
