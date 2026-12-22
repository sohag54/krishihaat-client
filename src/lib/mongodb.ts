import { MongoClient, type Db, type MongoClientOptions } from "mongodb";

export const MONGO_CLIENT_OPTIONS: MongoClientOptions = {
  serverSelectionTimeoutMS: 10_000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 20_000,
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 30_000,
};

declare global {
  var _mongoClient: MongoClient | undefined;
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  var _mongoTopologyClosed: boolean | undefined;
}

function clearMongoGlobals() {
  global._mongoClient = undefined;
  global._mongoClientPromise = undefined;
  global._mongoTopologyClosed = false;
}

/**
 * Returns a cached MongoClient instance for BetterAuth and server utilities.
 * Automatically replaces the cached client if its topology has closed.
 */
export function getMongoClient(): MongoClient {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured in environment variables.");
  }

  if (!global._mongoClient || global._mongoTopologyClosed) {
    clearMongoGlobals();
    const client = new MongoClient(uri, MONGO_CLIENT_OPTIONS);
    client.once("topologyClosed", () => {
      global._mongoTopologyClosed = true;
    });
    client.once("close", () => {
      global._mongoTopologyClosed = true;
    });
    global._mongoClient = client;
  }

  return global._mongoClient;
}

export function getMongoDb(): Db {
  return getMongoClient().db();
}

/**
 * Connects and caches the MongoClient connection promise across warm invocations.
 * Never permanently caches a rejected connection promise or a closed client.
 */
export async function getConnectedMongoDb(): Promise<Db> {
  const client = getMongoClient();

  if (!global._mongoClientPromise) {
    global._mongoClientPromise = client.connect().catch((error) => {
      if (global._mongoClient === client) {
        clearMongoGlobals();
      }
      throw error;
    });
  }

  const connectedClient = await global._mongoClientPromise;
  if (global._mongoTopologyClosed) {
    clearMongoGlobals();
    const freshClient = getMongoClient();
    global._mongoClientPromise = freshClient.connect().catch((error) => {
      if (global._mongoClient === freshClient) {
        clearMongoGlobals();
      }
      throw error;
    });
    const reconnected = await global._mongoClientPromise;
    return reconnected.db();
  }

  return connectedClient.db();
}
