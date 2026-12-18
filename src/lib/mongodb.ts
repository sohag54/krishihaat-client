import { MongoClient, type Db } from "mongodb";

declare global {
  var _mongoClient: MongoClient | undefined;
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

/**
 * Returns the single shared MongoClient instance for BetterAuth and server utilities.
 */
export function getMongoClient(): MongoClient {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured in environment variables.");
  }

  if (!global._mongoClient) {
    global._mongoClient = new MongoClient(uri);
  }
  return global._mongoClient;
}

export function getMongoDb(): Db {
  return getMongoClient().db();
}

export async function getConnectedMongoDb(): Promise<Db> {
  const client = getMongoClient();
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = client.connect();
  }
  const connectedClient = await global._mongoClientPromise;
  return connectedClient.db();
}
