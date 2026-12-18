import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

function createBetterAuthInstance(
  mongodbUri: string,
  betterAuthSecret: string,
  betterAuthUrl: string
) {
  if (!cachedClient) {
    cachedClient = new MongoClient(mongodbUri);
  }
  const db = cachedClient.db();

  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  return betterAuth({
    database: mongodbAdapter(db),
    secret: betterAuthSecret,
    baseURL: betterAuthUrl,
    trustedOrigins: [betterAuthUrl, "http://localhost:3000"].filter(Boolean),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          }
        : undefined,
    user: {
      modelName: "users",
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        district: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        address: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        farmName: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: sanitizeNewUserFields(user),
          }),
        },
      },
    },
  });
}

let cachedAuth: ReturnType<typeof createBetterAuthInstance> | null = null;
let cachedClient: MongoClient | null = null;

/**
 * Coerces registration role to 'user' or 'operator' only and forces isVerified=false.
 * Prevents public registration from creating 'admin' accounts or self-verifying.
 */
export function sanitizeNewUserFields<T extends Record<string, unknown>>(user: T) {
  const role = user.role === "operator" ? "operator" : "user";
  return {
    ...user,
    role,
    isVerified: false,
  };
}

export function getAuth() {
  if (cachedAuth) return cachedAuth;

  const mongodbUri = process.env.MONGODB_URI?.trim();
  const betterAuthSecret = process.env.BETTER_AUTH_SECRET?.trim();
  const betterAuthUrl = process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";

  if (!mongodbUri) {
    throw new Error("MONGODB_URI is not configured for BetterAuth.");
  }
  if (!betterAuthSecret) {
    throw new Error("BETTER_AUTH_SECRET is not configured for BetterAuth.");
  }

  cachedAuth = createBetterAuthInstance(mongodbUri, betterAuthSecret, betterAuthUrl);
  return cachedAuth;
}
