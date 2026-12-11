import { MongoClient } from "mongodb";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n").filter((l) => l.includes("="))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
);

const terminals = [
  { code: "RTM", name: "Rotterdam Maasvlakte", country: "Netherlands", berths: 12, capacity: 3200, used: 2440 },
  { code: "ANR", name: "Antwerp Left Bank", country: "Belgium", berths: 9, capacity: 2600, used: 1910 },
  { code: "HAM", name: "Hamburg Waltershof", country: "Germany", berths: 8, capacity: 2200, used: 1580 },
  { code: "LEH", name: "Le Havre Ocean", country: "France", berths: 6, capacity: 1500, used: 890 },
];

const specs = ["40ft High Cube", "40ft Standard", "20ft Standard", "40ft Reefer"];
const customers = ["Northsea Retail", "Rhine Chemical", "Baltic Foods", "Maas Auto Parts", "Flemish Textiles", "Hansa Pharma", "Atlantic Home", "Seine Wines"];
const states = ["in_transit", "in_transit", "in_yard", "in_yard", "cleared", "delayed", "on_hold"];

let seed = 77120261;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const boxes = [];
const seen = new Set();
for (let i = 0; i < 48; i++) {
  let code;
  do { code = `PSDU ${int(100000, 999999)} ${int(0, 9)}`; } while (seen.has(code));
  seen.add(code);
  const t = pick(terminals);
  const state = pick(states);
  boxes.push({
    code,
    spec: pick(specs),
    terminal: t.code,
    state,
    slot: ["in_yard", "cleared", "on_hold"].includes(state) ? `${pick(["A", "B", "C"])}${int(1, 9)}-${int(1, 24)}-${int(1, 3)}` : null,
    weightKg: int(4200, 30480),
    customer: pick(customers),
    updatedAt: new Date(Date.now() - int(1, 96) * 3600_000).toISOString(),
  });
}

const h = (n) => new Date(Date.now() + n * 3600_000).toISOString();
const voyage = {
  code: "DF-2412W",
  vessel: "Dockflow Meridian",
  service: "North Sea rotation",
  progress: 50,
  calls: [
    { port: "Rotterdam Maasvlakte", arrive: h(-20), depart: h(-12), state: "done" },
    { port: "Antwerp Left Bank", arrive: h(-4), depart: h(6), state: "now" },
    { port: "Hamburg Waltershof", arrive: h(30), depart: h(42), state: "next" },
    { port: "Le Havre Ocean", arrive: h(68), depart: h(80), state: "next" },
  ],
};

const shifts = [
  { week: "This week", calls: 38, boxes: 9412, turnaroundH: 21.4, berthKeptPct: 94 },
  { week: "Last week", calls: 41, boxes: 10086, turnaroundH: 22.8, berthKeptPct: 91 },
  { week: "Two weeks ago", calls: 36, boxes: 8904, turnaroundH: 23.6, berthKeptPct: 89 },
];

const client = new MongoClient(env.MONGODB_URI);
await client.connect();
const db = client.db(env.MONGODB_DB || "dockflow");
for (const c of ["boxes", "terminals", "voyages", "shifts", "events"]) await db.collection(c).deleteMany({});
await db.collection("boxes").insertMany(boxes);
await db.collection("terminals").insertMany(terminals);
await db.collection("voyages").insertOne(voyage);
await db.collection("shifts").insertMany(shifts);
console.log(JSON.stringify({
  boxes: await db.collection("boxes").countDocuments(),
  terminals: await db.collection("terminals").countDocuments(),
  voyages: await db.collection("voyages").countDocuments(),
  shifts: await db.collection("shifts").countDocuments(),
}));
await client.close();
