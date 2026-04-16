import { NextRequest } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";
import { sendVisitAlert } from "@/lib/email";
import { hashIp } from "@/lib/hash";
import {
  getClientIp,
  hasValidApiKey,
  isAllowedOrigin,
  isLikelyBot,
  jsonError,
  jsonOk,
  optionsOk,
} from "@/lib/http";
import { trackVisitSchema } from "@/lib/schemas";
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

    const userAgent = request.headers.get("user-agent") ?? "";
    if (isLikelyBot(userAgent)) {
      return jsonOk(request, { ok: true, skipped: "bot" });
    }

    const parsed = trackVisitSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError(request, "Invalid payload", 400);
    }

    await ensureIndexes();
    const db = await getDb();
    const visits = db.collection<VisitDoc>("visits");
    const events = db.collection<EventDoc>("events");
    const alertLogs = db.collection("alert_logs");

    const now = new Date();
    const eventTime = parsed.data.eventAt ? new Date(parsed.data.eventAt) : now;
    const ipHash = hashIp(getClientIp(request));

    const visitFilter = {
      appId: parsed.data.appId,
      sessionId: parsed.data.sessionId,
    };

    const existingVisit = await visits.findOne(visitFilter);
    const isNewSession = !existingVisit;

    if (!existingVisit) {
      await visits.insertOne({
        appId: parsed.data.appId,
        sessionId: parsed.data.sessionId,
        visitorId: parsed.data.visitorId,
        ipHash,
        userAgent,
        referrer: parsed.data.referrer ?? "",
        landingPage: parsed.data.path,
        timezone: parsed.data.timezone,
        screen: parsed.data.screen,
        firstSeenAt: eventTime,
        lastSeenAt: eventTime,
      });
    } else {
      await visits.updateOne(visitFilter, {
        $set: {
          lastSeenAt: eventTime,
          userAgent,
          referrer: parsed.data.referrer ?? existingVisit.referrer,
        },
      });
    }

    await events.insertOne({
      appId: parsed.data.appId,
      sessionId: parsed.data.sessionId,
      visitorId: parsed.data.visitorId,
      eventName: "page_view",
      path: parsed.data.path,
      createdAt: eventTime,
      metadata: {
        source: "track-visit",
      },
    });

    let emailSent = false;
    if (isNewSession) {
      try {
        await alertLogs.insertOne({
          appId: parsed.data.appId,
          sessionId: parsed.data.sessionId,
          alertType: "new_session",
          sentAt: now,
          status: "pending",
        });

        await sendVisitAlert({
          appId: parsed.data.appId,
          sessionId: parsed.data.sessionId,
          path: parsed.data.path,
          referrer: parsed.data.referrer ?? "",
          userAgent,
          ipHash,
          visitedAt: eventTime,
        });

        await alertLogs.updateOne(
          {
            appId: parsed.data.appId,
            sessionId: parsed.data.sessionId,
            alertType: "new_session",
          },
          { $set: { status: "sent" } },
        );

        emailSent = true;
      } catch (error) {
        await alertLogs.updateOne(
          {
            appId: parsed.data.appId,
            sessionId: parsed.data.sessionId,
            alertType: "new_session",
          },
          {
            $set: {
              status: "failed",
              errorMessage:
                error instanceof Error ? error.message : "Unknown email error",
            },
          },
        );
      }
    }

    return jsonOk(request, { ok: true, isNewSession, emailSent });
  } catch (error) {
    return jsonError(
      request,
      error instanceof Error ? error.message : "Unexpected error",
      500,
    );
  }
}
