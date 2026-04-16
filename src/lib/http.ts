import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }

  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim() || "unknown";
}

export function isAllowedOrigin(request: NextRequest): boolean {
  if (env.allowedOrigins.length === 0) {
    return true;
  }
  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }
  return env.allowedOrigins.includes(origin);
}

export function hasValidApiKey(request: NextRequest): boolean {
  if (!env.trackingApiKey) {
    return true;
  }
  return request.headers.get("x-tracking-api-key") === env.trackingApiKey;
}

export function isLikelyBot(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return /(bot|crawl|spider|preview|facebookexternalhit|slurp)/i.test(userAgent);
}

export function corsHeaders(request: NextRequest): HeadersInit {
  const origin = request.headers.get("origin");
  const allowOrigin =
    origin && (env.allowedOrigins.length === 0 || env.allowedOrigins.includes(origin))
      ? origin
      : env.allowedOrigins[0] ?? "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-tracking-api-key",
    Vary: "Origin",
  };
}

export function withCors(response: NextResponse, request: NextRequest): NextResponse {
  const headers = corsHeaders(request);
  Object.entries(headers).forEach(([key, value]) => {
    if (value) {
      response.headers.set(key, value);
    }
  });
  return response;
}

export function jsonError(
  request: NextRequest,
  message: string,
  status: number,
): NextResponse {
  return withCors(NextResponse.json({ ok: false, message }, { status }), request);
}

export function jsonOk<T>(
  request: NextRequest,
  data: T,
  init?: ResponseInit,
): NextResponse {
  return withCors(NextResponse.json(data, init), request);
}

export function optionsOk(request: NextRequest): NextResponse {
  return withCors(new NextResponse(null, { status: 204 }), request);
}
