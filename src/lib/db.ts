import { MongoClient, ServerApiVersion } from "mongodb";
import { getRequiredEnv } from "@/lib/env";

declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoClient() {
  const mongoUri = getRequiredEnv("MONGODB_URI");
  return new MongoClient(mongoUri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: false,
      deprecationErrors: false,
    },
  });
}

function getClientPromise() {
  if (!global.mongoClientPromise) {
    global.mongoClientPromise = getMongoClient().connect();
  }
  return global.mongoClientPromise;
}

export async function getDb() {
  const connectedClient = await getClientPromise();
  return connectedClient.db(getRequiredEnv("MONGODB_DB_NAME"));
}

let indexesEnsured = false;

export async function ensureIndexes() {
  if (indexesEnsured) return;
  const db = await getDb();
  await Promise.all([
    db
      .collection("visits")
      .createIndex({ appId: 1, sessionId: 1 }, { unique: true }),
    db.collection("visits").createIndex({ appId: 1, visitorId: 1 }),
    db.collection("visits").createIndex({ lastSeenAt: -1 }),
    db
      .collection("events")
      .createIndex({ appId: 1, sessionId: 1, createdAt: -1 }),
    db.collection("events").createIndex({ createdAt: -1 }),
    db
      .collection("alert_logs")
      .createIndex({ appId: 1, sessionId: 1, alertType: 1 }, { unique: true }),
  ]);
  indexesEnsured = true;
}
