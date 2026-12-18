import { issueJwtFromHeaders } from "../../../../lib/jwt-bridge.ts";

/**
 * GET /api/auth/get-jwt
 * Issues a short-lived HS256 JWT for Express API calls ONLY when a valid
 * BetterAuth session is present.
 */
export async function GET(request: Request) {
  const result = await issueJwtFromHeaders(request.headers);
  return Response.json(result.body, { status: result.status });
}
