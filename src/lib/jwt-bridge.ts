import { SignJWT } from "jose";
import { getReadyAuth } from "./auth.ts";
import { JWT_AUDIENCE, JWT_EXPIRATION, JWT_ISSUER } from "./jwt-constants.ts";

export interface JwtBridgeResult {
  status: number;
  body: {
    success: boolean;
    token?: string;
    message?: string;
  };
}

/**
 * Core JWT bridge logic executed by GET /api/auth/get-jwt.
 * Issues a short-lived HS256 JWT ONLY after verifying a valid BetterAuth session.
 */
export async function issueJwtFromHeaders(requestHeaders: Headers): Promise<JwtBridgeResult> {
  try {
    const jwtSecret = process.env.JWT_SECRET?.trim();
    if (!jwtSecret) {
      return {
        status: 500,
        body: { success: false, message: "JWT_SECRET is not configured." },
      };
    }

    const auth = await getReadyAuth();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id || !session?.user?.email) {
      return {
        status: 401,
        body: { success: false, message: "Unauthorized. Active session required." },
      };
    }

    const secretKey = new TextEncoder().encode(jwtSecret);
    const token = await new SignJWT({
      email: session.user.email.toLowerCase(),
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(session.user.id))
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(JWT_EXPIRATION)
      .sign(secretKey);

    return {
      status: 200,
      body: { success: true, token },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to issue JWT.";
    return {
      status: 500,
      body: { success: false, message },
    };
  }
}
