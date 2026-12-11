import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "dockflow";

declare global {
  // eslint-disable-next-line no-var
  var __dockflowClient: MongoClient | undefined;
}

export async function getDb(): Promise<Db> {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (!global.__dockflowClient) {
    global.__dockflowClient = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    await global.__dockflowClient.connect();
  }
  return global.__dockflowClient.db(dbName);
}

export const C = {
  boxes: "boxes",
  terminals: "terminals",
  voyages: "voyages",
  shifts: "shifts",
  events: "events",
} as const;
