import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { issueJwtFromHeaders } from "@/lib/jwt-bridge";

/**
 * GET /api/auth/get-jwt
 * Issues a short-lived HS256 JWT for Express API calls ONLY when a valid
 * BetterAuth session is present.
 */
export async function GET() {
  const result = await issueJwtFromHeaders(await headers());
  return NextResponse.json(result.body, { status: result.status });
}
