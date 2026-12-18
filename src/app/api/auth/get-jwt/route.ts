import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { getAuth } from "@/lib/auth";

export const JWT_ISSUER = "krishihaat-client";
export const JWT_AUDIENCE = "krishihaat-api";
export const JWT_EXPIRATION = "15m";

/**
 * Issues a short-lived HS256 JWT for Express API calls ONLY when a valid
 * BetterAuth session is present.
 */
export async function GET() {
  try {
    const jwtSecret = process.env.JWT_SECRET?.trim();
    if (!jwtSecret) {
      return NextResponse.json(
        { success: false, message: "JWT_SECRET is not configured." },
        { status: 500 }
      );
    }

    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id || !session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Active session required." },
        { status: 401 }
      );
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

    return NextResponse.json({ success: true, token }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to issue JWT.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
