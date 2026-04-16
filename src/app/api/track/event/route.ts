import { NextRequest } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";
import {
  hasValidApiKey,
  isAllowedOrigin,
  isLikelyBot,
  jsonError,
  jsonOk,
  optionsOk,
} from "@/lib/http";
import { trackEventSchema } from "@/lib/schemas";
import type { EventDoc, VisitDoc } from "@/lib/tracking";

export async function OPTIONS(request: NextRequest) {
  return optionsOk(request);
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedOrigin(request)) {
      return jsonError(request, "Origin not allowed", 403);
    }

    if (!hasValidApiKey(request)) {
      return jsonError(request, "Invalid API key", 401);
    }

    if (isLikelyBot(request.headers.get("user-agent"))) {
      return jsonOk(request, { ok: true, skipped: "bot" });
    }

    const parsed = trackEventSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError(request, "Invalid payload", 400);
    }

    await ensureIndexes();
    const db = await getDb();
    const events = db.collection<EventDoc>("events");
    const visits = db.collection<VisitDoc>("visits");

    const eventTime = parsed.data.eventAt ? new Date(parsed.data.eventAt) : new Date();

    await events.insertOne({
      appId: parsed.data.appId,
      sessionId: parsed.data.sessionId,
      visitorId: parsed.data.visitorId,
      eventName: parsed.data.eventName,
      path: parsed.data.path,
      metadata: parsed.data.metadata,
      createdAt: eventTime,
    });

    await visits.updateOne(
      {
        appId: parsed.data.appId,
        sessionId: parsed.data.sessionId,
      },
      {
        $set: {
          lastSeenAt: eventTime,
        },
      },
    );

    return jsonOk(request, { ok: true });
  } catch (error) {
    return jsonError(
      request,
      error instanceof Error ? error.message : "Unexpected error",
      500,
    );
  }
}
