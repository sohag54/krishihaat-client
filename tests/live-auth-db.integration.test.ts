import test from "node:test";
import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { getAuth } from "../src/lib/auth.ts";
import { getConnectedMongoDb } from "../src/lib/mongodb.ts";
import { issueJwtFromHeaders } from "../src/lib/jwt-bridge.ts";
import { connectDB } from "../../krishihaat-server/src/config/db.js";
import User from "../../krishihaat-server/src/modules/user/user.model.js";
import {
  verifyToken,
  verifyUser,
  verifyVerifiedOperator,
  verifyAdmin,
} from "../../krishihaat-server/src/middlewares/auth.middleware.js";

const hasLiveEnv = Boolean(
  process.env.MONGODB_URI?.trim() &&
    process.env.BETTER_AUTH_SECRET?.trim() &&
    process.env.JWT_SECRET?.trim()
);

/**
 * Builds strictly scoped MongoDB delete filters for test-created records only.
 * Never returns an empty filter `{}`.
 */
export function buildScopedCleanupFilters(userIds: string[], emails: string[]) {
  if (userIds.length === 0 && emails.length === 0) {
    throw new Error("Refusing unfiltered cleanup: no test user IDs or emails provided.");
  }

  const objectIds = userIds
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  const idVariants: Array<string | ObjectId> = [...userIds, ...objectIds];

  return {
    usersFilter: objectIds.length > 0 ? { _id: { $in: objectIds } } : { email: { $in: emails } },
    authChildFilter: { userId: { $in: idVariants } },
    verificationFilter: { identifier: { $in: emails } },
  };
}

function runMiddlewareChain(
  middlewares: Array<(req: Record<string, unknown>, res: Record<string, unknown>, next: (err?: unknown) => void) => unknown>,
  req: Record<string, unknown>
) {
  return new Promise<{ statusCode: number; body: unknown; nextReached: boolean }>((resolve, reject) => {
    let settled = false;
    const res = {
      statusCode: 200,
      body: null as unknown,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.body = payload;
        if (!settled) {
          settled = true;
          resolve({ statusCode: this.statusCode, body: this.body, nextReached: false });
        }
        return this;
      },
    };

    let idx = 0;
    const next = (err?: unknown) => {
      if (err) return reject(err);
      const mw = middlewares[idx++];
      if (!mw) {
        if (!settled) {
          settled = true;
          resolve({ statusCode: res.statusCode, body: res.body, nextReached: true });
        }
        return;
      }
      Promise.resolve(mw(req, res, next)).catch(reject);
    };
    next();
  });
}

test(
  "[LIVE MONGODB + BETTERAUTH + MONGOOSE + EXPRESS] Full end-to-end auth, JWT bridge, and scoped cleanup",
  { skip: !hasLiveEnv },
  async () => {
    const db = await getConnectedMongoDb();
    await connectDB();

    const ts = Date.now();
    const buyerEmail = `live-buyer-${ts}@example.com`;
    const opEmail = `live-op-${ts}@example.com`;
    const mongooseEmail = `live-mongoose-${ts}@example.com`;
    const password = "Password123";

    const createdUserIds: string[] = [];
    const createdEmails = [buyerEmail, opEmail, mongooseEmail];

    try {
      const auth = getAuth();

      // 1. Register Buyer with admin escalation attempt -> must become 'user', isVerified=false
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
      createdUserIds.push(String(buyerSignup.user.id));

      // 2. Read the exact BetterAuth-created user using Mongoose User model
      const mongooseBuyer = await User.findOne({ email: buyerEmail }).lean();
      assert.ok(mongooseBuyer, "Mongoose must read user created by BetterAuth in 'users'");
      assert.equal(String(mongooseBuyer._id), String(buyerSignup.user.id));
      assert.equal(mongooseBuyer.email, buyerEmail);
      assert.equal(mongooseBuyer.role, "user");
      assert.equal(mongooseBuyer.isVerified, false);
      assert.ok(mongooseBuyer.createdAt instanceof Date);
      assert.ok(mongooseBuyer.updatedAt instanceof Date);

      // 3. Create a user via Mongoose and verify it is readable in the shared 'users' collection
      const createdByMongoose = await User.create({
        name: "Mongoose Created User",
        email: mongooseEmail,
        role: "user",
        isVerified: false,
      });
      createdUserIds.push(String(createdByMongoose._id));
      const rawRead = await db.collection("users").findOne({ _id: createdByMongoose._id });
      assert.ok(rawRead);
      assert.equal(rawRead.email, mongooseEmail);

      // 4. Register Operator -> preserves role='operator', isVerified=false
      const opSignup = await auth.api.signUpEmail({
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
      assert.ok(opSignup?.user?.id);
      createdUserIds.push(String(opSignup.user.id));

      // 5. Test actual /api/auth/get-jwt bridge handler
      const unauthBridge = await issueJwtFromHeaders(new Headers());
      assert.equal(unauthBridge.status, 401);

      const invalidCookieBridge = await issueJwtFromHeaders(
        new Headers({ cookie: "better-auth.session_token=invalid-expired-token" })
      );
      assert.equal(invalidCookieBridge.status, 401);

      // Sign in as buyer -> get real session cookie -> call real bridge
      const signInRes = await auth.api.signInEmail({
        body: { email: buyerEmail, password },
        asResponse: true,
      });
      assert.equal(signInRes.status, 200);
      const buyerCookie = signInRes.headers.get("set-cookie");
      assert.ok(buyerCookie);

      const buyerBridge = await issueJwtFromHeaders(new Headers({ cookie: buyerCookie }));
      assert.equal(buyerBridge.status, 200);
      assert.ok(buyerBridge.body.token);

      // 6. Verify bridge-issued JWT against real Express middlewares + real MongoDB lookup
      const buyerPass = await runMiddlewareChain([verifyToken, verifyUser], {
        headers: { authorization: `Bearer ${buyerBridge.body.token}` },
      });
      assert.equal(buyerPass.nextReached, true);

      const buyerAsAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerBridge.body.token}` },
      });
      assert.equal(buyerAsAdmin.statusCode, 403);

      // Promote to admin in MongoDB, verify pass, then demote back to user -> immediate 403
      await User.updateOne({ email: buyerEmail }, { $set: { role: "admin" } });
      const promotedAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerBridge.body.token}` },
      });
      assert.equal(promotedAdmin.nextReached, true);

      await User.updateOne({ email: buyerEmail }, { $set: { role: "user" } });
      const demotedAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerBridge.body.token}` },
      });
      assert.equal(demotedAdmin.statusCode, 403);

      // Unverified operator JWT -> denied on verifyVerifiedOperator
      const opSignInRes = await auth.api.signInEmail({
        body: { email: opEmail, password },
        asResponse: true,
      });
      const opCookie = opSignInRes.headers.get("set-cookie");
      assert.ok(opCookie);
      const opBridge = await issueJwtFromHeaders(new Headers({ cookie: opCookie }));
      assert.equal(opBridge.status, 200);

      const unverifiedOpCheck = await runMiddlewareChain(
        [verifyToken, verifyVerifiedOperator],
        { headers: { authorization: `Bearer ${opBridge.body.token}` } }
      );
      assert.equal(unverifiedOpCheck.statusCode, 403);

      // Deleted user record -> denied with 403 even with valid JWT
      await User.deleteOne({ email: buyerEmail });
      const deletedUserCheck = await runMiddlewareChain([verifyToken, verifyUser], {
        headers: { authorization: `Bearer ${buyerBridge.body.token}` },
      });
      assert.equal(deletedUserCheck.statusCode, 403);
    } finally {
      if (createdUserIds.length > 0 || createdEmails.length > 0) {
        const filters = buildScopedCleanupFilters(createdUserIds, createdEmails);
        await db.collection("session").deleteMany(filters.authChildFilter);
        await db.collection("account").deleteMany(filters.authChildFilter);
        await db.collection("verification").deleteMany(filters.verificationFilter);
        await db.collection("users").deleteMany(filters.usersFilter);
      }
    }
  }
);
