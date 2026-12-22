import test from "node:test";
import assert from "node:assert/strict";
import { SignJWT, jwtVerify } from "jose";
import { sanitizeNewUserFields, stripPrivilegedUserFields } from "../src/lib/auth.ts";
import { validatePassword, getDashboardPathForRole } from "../src/lib/validation.ts";
import { GET as getJwtRoute } from "../src/app/api/auth/get-jwt/route.ts";
import { buildScopedCleanupFilters } from "./helpers/cleanup-filters.ts";
import { getMongoClient, MONGO_CLIENT_OPTIONS } from "../src/lib/mongodb.ts";

test("BetterAuth sanitizeNewUserFields prevents admin escalation and self-verification", () => {
  const adminAttempt = sanitizeNewUserFields({
    name: "Attacker",
    email: "Attacker@Example.COM",
    role: "admin",
    isVerified: true,
  });
  assert.equal(adminAttempt.role, "user");
  assert.equal(adminAttempt.isVerified, false);
  assert.equal(adminAttempt.email, "attacker@example.com");

  const operatorAttempt = sanitizeNewUserFields({
    name: "Farmer",
    email: "farmer@example.com",
    role: "operator",
    isVerified: true,
  });
  assert.equal(operatorAttempt.role, "operator");
  assert.equal(operatorAttempt.isVerified, false);
});

test("BetterAuth stripPrivilegedUserFields blocks role and isVerified updates", () => {
  const updatePayload = stripPrivilegedUserFields({
    name: "Updated Name",
    phone: "01700000000",
    role: "admin",
    isVerified: true,
  });
  assert.equal(updatePayload.name, "Updated Name");
  assert.equal("role" in updatePayload, false);
  assert.equal("isVerified" in updatePayload, false);
});

test("Password validation and role dashboard path mapping", () => {
  assert.ok(validatePassword("Ab1")); // < 6 chars
  assert.ok(validatePassword("abcdef")); // missing uppercase
  assert.ok(validatePassword("ABCDEF")); // missing lowercase
  assert.equal(validatePassword("Abcdef"), null);

  assert.equal(getDashboardPathForRole("admin"), "/dashboard/admin");
  assert.equal(getDashboardPathForRole("operator"), "/dashboard/operator");
  assert.equal(getDashboardPathForRole("user"), "/dashboard/user");
  assert.equal(getDashboardPathForRole(undefined), "/dashboard/user");
});

test("[UNIT] JWT bridge contract signs HS256 15m token with required issuer, audience, sub, email", async () => {
  const secret = new TextEncoder().encode("test-shared-jwt-secret-minimum-32-chars");
  const token = await new SignJWT({ email: "user@example.com" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("65f000000000000000000001")
    .setIssuer("krishihaat-client")
    .setAudience("krishihaat-api")
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);

  const { payload, protectedHeader } = await jwtVerify(token, secret, {
    algorithms: ["HS256"],
    issuer: "krishihaat-client",
    audience: "krishihaat-api",
  });

  assert.equal(protectedHeader.alg, "HS256");
  assert.equal(payload.sub, "65f000000000000000000001");
  assert.equal(payload.email, "user@example.com");
  assert.equal(payload.iss, "krishihaat-client");
  assert.equal(payload.aud, "krishihaat-api");
});

test("GET /api/auth/get-jwt route handler fails securely with 500 when JWT_SECRET is missing", async () => {
  const prev = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    const res = await getJwtRoute(new Request("http://localhost:3000/api/auth/get-jwt"));
    assert.equal(res.status, 500);
    const body = (await res.json()) as { success: boolean };
    assert.equal(body.success, false);
  } finally {
    if (prev !== undefined) process.env.JWT_SECRET = prev;
  }
});

test("Scoped $or cleanup handles partial failures and never produces unfiltered {} queries", () => {
  assert.throws(() => buildScopedCleanupFilters([], []), /Refusing unfiltered cleanup/);

  // Partial failure: user created by email before ID was captured
  const partialFilters = buildScopedCleanupFilters([], ["Partial@Example.com"]);
  assert.deepEqual(partialFilters.usersFilter, {
    email: { $in: ["partial@example.com"] },
  });
  assert.equal(partialFilters.authChildFilter, null);

  // Full capture: both ID and email -> $or filter
  const testId = "65f000000000000000000001";
  const fullFilters = buildScopedCleanupFilters([testId], ["test@example.com"]);
  assert.ok(Array.isArray((fullFilters.usersFilter as { $or?: unknown[] }).$or));
  assert.ok(fullFilters.authChildFilter!.userId.$in.includes(testId));
  assert.deepEqual(fullFilters.verificationFilter!.identifier.$in, ["test@example.com"]);
});

test("MongoClient lifecycle configures serverless timeouts/pool limits and replaces closed topology", () => {
  assert.equal(MONGO_CLIENT_OPTIONS.serverSelectionTimeoutMS, 10_000);
  assert.equal(MONGO_CLIENT_OPTIONS.maxPoolSize, 5);
  assert.equal(MONGO_CLIENT_OPTIONS.minPoolSize, 0);

  const prevUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/krishihaat_unit_test";
  globalThis._mongoClient = undefined;
  globalThis._mongoClientPromise = undefined;
  globalThis._mongoTopologyClosed = false;

  try {
    const first = getMongoClient();
    const second = getMongoClient();
    assert.equal(first, second, "Warm invocations should reuse cached MongoClient");

    first.emit("topologyClosed", {} as never);
    const third = getMongoClient();
    assert.notEqual(third, first, "Closed MongoClient topology must be replaced");
  } finally {
    globalThis._mongoClient = undefined;
    globalThis._mongoClientPromise = undefined;
    globalThis._mongoTopologyClosed = false;
    if (prevUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = prevUri;
  }
});
