import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { withTelemetry } from "@/lib/observability/telemetry";

const handlers = toNextJsHandler(auth);

/**
 * How long Vercel's CDN keeps the public signing keys. /mcp checks every
 * access token against /api/auth/jwks, and each new function instance fetches
 * it again; without the CDN copy every one of those fetches runs a function
 * that reads the keys from Postgres and keeps the database awake. A deploy
 * clears the CDN, and the keys never rotate on their own.
 */
const JWKS_CDN_CACHE = "max-age=86400";

async function get(request: Request): Promise<Response> {
  const response = await handlers.GET(request);
  if (!response.ok || new URL(request.url).pathname !== "/api/auth/jwks") return response;
  const headers = new Headers(response.headers);
  headers.set("vercel-cdn-cache-control", JWKS_CDN_CACHE);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export const GET = withTelemetry(get);
export const POST = withTelemetry(handlers.POST);
