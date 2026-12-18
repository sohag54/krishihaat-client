import test from "node:test";
import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { getAuth } from "../src/lib/auth.ts";
import { getConnectedMongoDb } from "../src/lib/mongodb.ts";
import { GET as getJwtRoute } from "../src/app/api/auth/get-jwt/route.ts";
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
 * Builds strictly scoped MongoDB delete filters using a `$or` filter combining
 * captured test user IDs and exact unique test emails.
 * Never returns an unfiltered `{}` query.
 */
export function buildScopedCleanupFilters(userIds: string[], emails: string[]) {
  const cleanIds = userIds.map((id) => id.trim()).filter(Boolean);
  const cleanEmails = emails.map((e) => e.toLowerCase().trim()).filter(Boolean);

  if (cleanIds.length === 0 && cleanEmails.length === 0) {
    throw new Error("Refusing unfiltered cleanup: no test user IDs or emails provided.");
  }

  const objectIds = cleanIds
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  const idVariants: Array<string | ObjectId> = [...cleanIds, ...objectIds];

  const orClauses: Array<Record<string, unknown>> = [];
  if (objectIds.length > 0) {
    orClauses.push({ _id: { $in: objectIds } });
  }
  if (cleanEmails.length > 0) {
    orClauses.push({ email: { $in: cleanEmails } });
  }

  const usersFilter = orClauses.length === 1 ? orClauses[0] : { $or: orClauses };

  return {
    usersFilter,
    authChildFilter:
      idVariants.length > 0 ? { userId: { $in: idVariants } } : null,
    verificationFilter:
      cleanEmails.length > 0 ? { identifier: { $in: cleanEmails } } : null,
  };
}

function runMiddlewareChain(
  middlewares: Array<
    (
      req: Record<string, unknown>,
      res: Record<string, unknown>,
      next: (err?: unknown) => void
    ) => unknown
  >,
  req: Record<string, unknown>
) {
  return new Promise<{ statusCode: number; body: unknown; nextReached: boolean }>(
    (resolve, reject) => {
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
    }
  );
}

test(
  "[LIVE MONGODB + BETTERAUTH + MONGOOSE + EXPRESS] Full end-to-end auth, route-level GET /api/auth/get-jwt, _id binding, and scoped $or cleanup",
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

      // 1. Register Buyer with admin escalation attempt -> coerced to 'user', isVerified=false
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

      // 2. Read the exact BetterAuth-created user using Mongoose User.findById
      const mongooseBuyer = await User.findById(buyerSignup.user.id).lean();
      assert.ok(mongooseBuyer, "Mongoose must read user created by BetterAuth by _id");
      assert.equal(String(mongooseBuyer._id), String(buyerSignup.user.id));
      assert.equal(mongooseBuyer.email, buyerEmail);
      assert.equal(mongooseBuyer.role, "user");
      assert.equal(mongooseBuyer.isVerified, false);
      assert.ok(mongooseBuyer.createdAt instanceof Date);
      assert.ok(mongooseBuyer.updatedAt instanceof Date);

      // 3. Create a user via Mongoose and read it back through BetterAuth's adapter context API
      // Limitation documented: BetterAuth stores password hashes in `account` (`providerId: 'credential'`),
      // so a bare Mongoose-created User can be read via BetterAuth's adapter by ID,
      // but cannot sign in via `signInEmail` without a matching `account` record.
      const createdByMongoose = await User.create({
        name: "Mongoose Created User",
        email: mongooseEmail,
        role: "user",
        isVerified: false,
      });
      createdUserIds.push(String(createdByMongoose._id));
      const ctx = await auth.$context;
      const betterAuthUser = await ctx.adapter.findOne<{
        id: string;
        email: string;
        role?: string;
        isVerified?: boolean;
      }>({
        model: "user",
        where: [{ field: "id", value: String(createdByMongoose._id) }],
      });
      assert.ok(betterAuthUser, "BetterAuth adapter must read Mongoose-created user by ID");
      assert.equal(betterAuthUser.email, mongooseEmail);
      assert.equal(betterAuthUser.role, "user");
      assert.equal(betterAuthUser.isVerified, false);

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

      // 5. Route-handler test of exported Next.js GET /api/auth/get-jwt handler
      const unauthRes = await getJwtRoute(
        new Request("http://localhost:3000/api/auth/get-jwt")
      );
      assert.equal(unauthRes.status, 401);

      const invalidCookieRes = await getJwtRoute(
        new Request("http://localhost:3000/api/auth/get-jwt", {
          headers: { cookie: "better-auth.session_token=invalid-token" },
        })
      );
      assert.equal(invalidCookieRes.status, 401);

      // Sign in as buyer -> get real session cookie -> call GET /api/auth/get-jwt route handler
      const signInRes = await auth.api.signInEmail({
        body: { email: buyerEmail, password },
        asResponse: true,
      });
      assert.equal(signInRes.status, 200);
      const buyerCookie = signInRes.headers.get("set-cookie");
      assert.ok(buyerCookie);

      const buyerJwtRes = await getJwtRoute(
        new Request("http://localhost:3000/api/auth/get-jwt", {
          headers: { cookie: buyerCookie },
        })
      );
      assert.equal(buyerJwtRes.status, 200);
      const buyerJwtJson = (await buyerJwtRes.json()) as { token?: string };
      assert.ok(buyerJwtJson.token);

      // Genuine expired BetterAuth session test: expire the buyer's DB session and verify 401
      const buyerObjId = new ObjectId(String(buyerSignup.user.id));
      await db.collection("session").updateMany(
        { userId: { $in: [String(buyerSignup.user.id), buyerObjId] } },
        { $set: { expiresAt: new Date(Date.now() - 60_000) } }
      );
      const expiredSessionRes = await getJwtRoute(
        new Request("http://localhost:3000/api/auth/get-jwt", {
          headers: { cookie: buyerCookie },
        })
      );
      assert.equal(expiredSessionRes.status, 401);

      // 6. Verify bridge-issued JWT against real Express middlewares + real MongoDB _id lookup
      const buyerPass = await runMiddlewareChain([verifyToken, verifyUser], {
        headers: { authorization: `Bearer ${buyerJwtJson.token}` },
      });
      assert.equal(buyerPass.nextReached, true);

      const buyerAsAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerJwtJson.token}` },
      });
      assert.equal(buyerAsAdmin.statusCode, 403);

      // Promote to admin in MongoDB, verify pass, then demote back to user -> immediate 403
      await User.updateOne({ _id: buyerSignup.user.id }, { $set: { role: "admin" } });
      const promotedAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerJwtJson.token}` },
      });
      assert.equal(promotedAdmin.nextReached, true);

      await User.updateOne({ _id: buyerSignup.user.id }, { $set: { role: "user" } });
      const demotedAdmin = await runMiddlewareChain([verifyToken, verifyAdmin], {
        headers: { authorization: `Bearer ${buyerJwtJson.token}` },
      });
      assert.equal(demotedAdmin.statusCode, 403);

      // Unverified operator JWT -> denied on verifyVerifiedOperator
      const opSignInRes = await auth.api.signInEmail({
        body: { email: opEmail, password },
        asResponse: true,
      });
      const opCookie = opSignInRes.headers.get("set-cookie");
      assert.ok(opCookie);
      const opJwtRes = await getJwtRoute(
        new Request("http://localhost:3000/api/auth/get-jwt", {
          headers: { cookie: opCookie },
        })
      );
      assert.equal(opJwtRes.status, 200);
      const opJwtJson = (await opJwtRes.json()) as { token?: string };
      assert.ok(opJwtJson.token);

      const unverifiedOpCheck = await runMiddlewareChain(
        [verifyToken, verifyVerifiedOperator],
        { headers: { authorization: `Bearer ${opJwtJson.token}` } }
      );
      assert.equal(unverifiedOpCheck.statusCode, 403);

      // Deleted user record -> denied with 403 even with valid JWT
      await User.deleteOne({ _id: buyerSignup.user.id });
      const deletedUserCheck = await runMiddlewareChain([verifyToken, verifyUser], {
        headers: { authorization: `Bearer ${buyerJwtJson.token}` },
      });
      assert.equal(deletedUserCheck.statusCode, 403);
    } finally {
      // Discover any test user IDs by email in case a failure occurred before createdUserIds.push()
      const preFilters = buildScopedCleanupFilters(createdUserIds, createdEmails);
      const leftoverUsers = await db
        .collection("users")
        .find(preFilters.usersFilter, { projection: { _id: 1 } })
        .toArray();
      const allTestUserIds = Array.from(
        new Set([
          ...createdUserIds,
          ...leftoverUsers.map((u) => String(u._id)),
        ])
      );
      const finalFilters = buildScopedCleanupFilters(allTestUserIds, createdEmails);
      if (finalFilters.authChildFilter) {
        await db.collection("session").deleteMany(finalFilters.authChildFilter);
        await db.collection("account").deleteMany(finalFilters.authChildFilter);
      }
      if (finalFilters.verificationFilter) {
        await db.collection("verification").deleteMany(finalFilters.verificationFilter);
      }
      await db.collection("users").deleteMany(finalFilters.usersFilter);
    }
  }
);
