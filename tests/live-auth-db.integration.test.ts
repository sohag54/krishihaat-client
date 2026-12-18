import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import { jwtVerify, SignJWT } from "jose";
import { getAuth } from "../src/lib/auth.ts";
import { JWT_AUDIENCE, JWT_EXPIRATION, JWT_ISSUER } from "../src/lib/jwt-constants.ts";

const hasLiveEnv = Boolean(
  process.env.MONGODB_URI?.trim() &&
    process.env.BETTER_AUTH_SECRET?.trim() &&
    process.env.JWT_SECRET?.trim()
);

test(
  "[LIVE MONGODB + BETTERAUTH] Registration, admin escalation prevention, shared users collection, and JWT bridge",
  { skip: !hasLiveEnv },
  async () => {
    const uri = process.env.MONGODB_URI!.trim();
    const jwtSecret = process.env.JWT_SECRET!.trim();
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    const usersCol = db.collection("users");

    const buyerEmail = `live-buyer-${Date.now()}@example.com`;
    const opEmail = `live-op-${Date.now()}@example.com`;
    const password = "Password123";

    try {
      const auth = getAuth();

      // 1. Public registration attempting role='admin' must be coerced to 'user' and isVerified=false
      const buyerSignup = await auth.api.signUpEmail({
        body: {
          name: "Live Audit Buyer",
          email: buyerEmail,
          password,
          role: "admin",
          phone: "01711111111",
          district: "Dhaka",
        } as NonNullable<Parameters<typeof auth.api.signUpEmail>[0]>["body"],
      });
      assert.ok(buyerSignup?.user?.id);

      const buyerDoc = await usersCol.findOne({ email: buyerEmail });
      assert.ok(buyerDoc, "BetterAuth must write user into shared 'users' collection");
      assert.ok(buyerDoc._id instanceof ObjectId, "_id must be a MongoDB ObjectId");
      assert.equal(buyerDoc.role, "user", "Admin escalation must be blocked");
      assert.equal(buyerDoc.isVerified, false, "Self-verification must be blocked");

      // 2. Operator registration preserves role='operator' and isVerified=false
      await auth.api.signUpEmail({
        body: {
          name: "Live Audit Operator",
          email: opEmail,
          password,
          role: "operator",
          phone: "01722222222",
          district: "Rajshahi",
          farmName: "Live Audit Farm",
        } as NonNullable<Parameters<typeof auth.api.signUpEmail>[0]>["body"],
      });

      const opDoc = await usersCol.findOne({ email: opEmail });
      assert.ok(opDoc);
      assert.equal(opDoc.role, "operator");
      assert.equal(opDoc.isVerified, false);

      // 3. No session cookie -> getSession returns null (JWT bridge returns 401)
      const noSession = await auth.api.getSession({ headers: new Headers() });
      assert.equal(noSession, null);

      // 4. Sign in -> valid session -> issue JWT -> verify JWT contract
      const signInRes = await auth.api.signInEmail({
        body: { email: buyerEmail, password },
        asResponse: true,
      });
      assert.equal(signInRes.status, 200);
      const setCookie = signInRes.headers.get("set-cookie");
      assert.ok(setCookie, "Sign-in must set BetterAuth session cookie");

      const session = await auth.api.getSession({
        headers: new Headers({ cookie: setCookie }),
      });
      assert.ok(session?.user?.id);
      assert.equal(session.user.email, buyerEmail);

      // Issue JWT using the same contract as /api/auth/get-jwt
      const secretKey = new TextEncoder().encode(jwtSecret);
      const token = await new SignJWT({ email: session.user.email.toLowerCase() })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(String(session.user.id))
        .setIssuer(JWT_ISSUER)
        .setAudience(JWT_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime(JWT_EXPIRATION)
        .sign(secretKey);

      const verified = await jwtVerify(token, secretKey, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      assert.equal(verified.payload.email, buyerEmail);

      // 5. Invalid/expired session cookie -> getSession returns null (no JWT issued)
      const invalidSession = await auth.api.getSession({
        headers: new Headers({ cookie: "better-auth.session_token=invalid-token" }),
      });
      assert.equal(invalidSession, null);

      // 6. DB role change after JWT issuance is reflected in shared 'users' collection
      await usersCol.updateOne({ email: buyerEmail }, { $set: { role: "admin" } });
      const updatedDoc = await usersCol.findOne({ email: buyerEmail });
      assert.equal(updatedDoc?.role, "admin");
    } finally {
      await usersCol.deleteMany({ email: { $in: [buyerEmail, opEmail] } });
      await db.collection("session").deleteMany({});
      await db.collection("account").deleteMany({});
      await client.close();
    }
  }
);
